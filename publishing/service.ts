import type { Build, DeploymentState, PublishedDocument } from "./model.js";
import { logError } from "./log.js";
import { buildExpired, pendingChanges } from "./model.js";

export interface BuildRequest {
  _id: string;
  _type: string;
  _createdAt: string;
  status: string;
}

export interface PublishingStore {
  request(id: string): Promise<BuildRequest | undefined>;
  documents(): Promise<PublishedDocument[]>;
  update(change: (state: DeploymentState) => DeploymentState): Promise<DeploymentState>;
  requestStatus(id: string, status: string, message?: string): Promise<void>;
}

export interface DeploymentEvent {
  type: string;
  createdAt: number | string;
  payload: {
    project?: { id: string };
    target?: string;
    deployment?: { id: string; meta?: Record<string, string> };
  };
}

export class RetryEvent extends Error {}

/** Thrown by a deploy trigger only when Vercel definitely did not queue a deployment. */
export class HookRejected extends Error {}

export async function requestBuild(
  store: PublishingStore,
  id: string,
  trigger: () => Promise<string | undefined>,
  now = new Date(),
) {
  const request = await store.request(id);
  if (!request || request._type !== "websiteBuildRequest") return;
  if (request.status !== "queued") return;
  const snapshot = await store.documents();
  let acquired = false;
  let rejection = "";
  await store.update((state) => {
    acquired = false;
    if (state.active?.requestId === id || state.lastBuild?.requestId === id) return state;
    if (state.active && !buildExpired(state.active, now.getTime())) {
      rejection = "Another website rebuild is already running.";
      return state;
    }
    if (!pendingChanges(state.completedSnapshot, snapshot).length && state.lastSuccessfulAt) {
      rejection = "Your website is already up to date.";
      return state;
    }
    acquired = true;
    return {
      ...state,
      active: { requestId: id, status: "starting", startedAt: now.toISOString(), snapshot },
    };
  });
  if (!acquired) {
    if (rejection) await store.requestStatus(id, "skipped", rejection);
    return;
  }
  // The lock is already persisted, so a retried webhook cannot start a second build. The
  // request status is informational; failing to record it must not strand the lock.
  await store
    .requestStatus(id, "accepted")
    .catch((error) => logError("Could not mark the rebuild request accepted", error));
  let jobId: string | undefined;
  try {
    jobId = await trigger();
  } catch (error) {
    if (!(error instanceof HookRejected)) {
      // Vercel may still have queued the deployment. Keep the lock so its callbacks settle
      // the build; an unconfirmed lock expires after BUILD_TIMEOUT_MS and can be retried.
      logError("The deploy hook response could not be confirmed", error);
      return;
    }
    logError("Vercel did not accept the rebuild", error);
    await store.update((state) => {
      if (state.active?.requestId !== id) return state;
      const failed: Build = {
        ...state.active,
        status: "failed",
        finishedAt: new Date().toISOString(),
        message:
          "The rebuild could not start. Your previous website is still live. Please try again.",
      };
      return { ...state, active: null, lastBuild: failed };
    });
    await store.requestStatus(id, "failed");
    return;
  }
  if (!jobId) return;
  // Callbacks match the deploy hook rather than the job ID, so this record is informational.
  await store
    .update((state) =>
      state.active?.requestId === id ? { ...state, active: { ...state.active, jobId } } : state,
    )
    .catch((error) => logError("Could not record the deployment job", error));
}

export async function deploymentEvent(
  store: PublishingStore,
  event: DeploymentEvent,
  expected: { projectId: string; hookId: string },
) {
  const deployment = event.payload?.deployment;
  if (
    event.payload?.project?.id !== expected.projectId ||
    deployment?.meta?.deployHookId !== expected.hookId
  )
    return;
  if (
    ![
      "deployment.created",
      "deployment.ready",
      "deployment.promoted",
      "deployment.error",
      "deployment.canceled",
    ].includes(event.type)
  )
    return;
  await store.update((state) => {
    const active = state.active;
    if (!active || !deployment) return state;
    const eventTime =
      typeof event.createdAt === "number" ? event.createdAt : Date.parse(event.createdAt);
    if (!Number.isFinite(eventTime) || eventTime < Date.parse(active.startedAt)) return state;
    if (state.lastBuild?.deploymentId === deployment.id) return state;
    if (active.deploymentId && active.deploymentId !== deployment.id) return state;
    if (event.type === "deployment.created") {
      if (active.deploymentId) return state;
      return { ...state, active: { ...active, deploymentId: deployment.id, status: "building" } };
    }
    // Out-of-order callbacks retry after deployment.created records the matching deployment.
    if (!active.deploymentId) throw new RetryEvent("Waiting for deployment.created");
    if (event.type === "deployment.ready") {
      return { ...state, active: { ...active, status: "finishing" } };
    }
    const succeeded = event.type === "deployment.promoted";
    const finishedAt = new Date(eventTime).toISOString();
    return {
      ...state,
      active: null,
      lastBuild: {
        ...active,
        status: succeeded ? "succeeded" : "failed",
        finishedAt,
        ...(succeeded
          ? {}
          : {
              message:
                "The rebuild did not finish. Your previous website is still live. Please try again.",
            }),
      },
      ...(succeeded ? { completedSnapshot: active.snapshot, lastSuccessfulAt: finishedAt } : {}),
    };
  });
}
