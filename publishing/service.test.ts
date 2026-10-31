import { createHmac } from "node:crypto";
import { evaluate, parse } from "groq-js";
import { expect, test } from "vite-plus/test";
import { validVercelSignature } from "./http.js";
import {
  DOCUMENTS_QUERY,
  initialState,
  pendingChanges,
  WEBSITE_TYPES,
  type DeploymentState,
  type PublishedDocument,
} from "./model.js";
import {
  deploymentEvent,
  HookRejected,
  requestBuild,
  RetryEvent,
  type BuildRequest,
  type DeploymentEvent,
  type PublishingStore,
} from "./service.js";

const start = new Date("2026-10-19T10:00:00Z");
const document = (id = "home", revision = "one"): PublishedDocument => ({
  _key: id,
  id,
  revision,
  type: "homePage",
  title: "Home page",
  updatedAt: start.toISOString(),
});

function memory() {
  let state = initialState();
  let documents = [document()];
  const requests = new Map<string, BuildRequest>();
  const store: PublishingStore = {
    request: async (id) => requests.get(id),
    documents: async () => structuredClone(documents),
    update: async (change) => {
      state = structuredClone(change(state));
      return state;
    },
    requestStatus: async (id, status) => {
      const request = requests.get(id);
      if (request) request.status = status;
    },
  };
  return {
    store,
    get state() {
      return state;
    },
    documents: (next: PublishedDocument[]) => {
      documents = next;
    },
    stateIs: (next: DeploymentState) => {
      state = next;
    },
    request: (id: string) =>
      requests.set(id, {
        _id: id,
        _type: "websiteBuildRequest",
        _createdAt: start.toISOString(),
        status: "queued",
      }),
  };
}

const expected = { projectId: "website", hookId: "manual" };
function event(type: string, id = "deployment-1"): DeploymentEvent {
  return {
    type,
    createdAt: start.getTime() + 1000,
    payload: {
      project: { id: expected.projectId },
      target: "production",
      deployment: { id, meta: { deployHookId: expected.hookId } },
    },
  };
}

test("query excludes drafts, release versions, assets and operational records", async () => {
  const tree = parse(DOCUMENTS_QUERY);
  const result = await evaluate(tree, {
    params: { types: WEBSITE_TYPES },
    dataset: [
      { _id: "home", _rev: "a", _type: "homePage", title: "Published" },
      { _id: "drafts.home", _rev: "b", _type: "homePage", title: "Draft" },
      { _id: "versions.release.home", _rev: "c", _type: "homePage", title: "Version" },
      { _id: "image", _type: "sanity.imageAsset" },
      { _id: "request", _type: "websiteBuildRequest" },
    ],
  });
  expect((await result.get()).map((doc: PublishedDocument) => doc.id)).toEqual(["home"]);
});

test("collapses multiple revisions and includes additions and removals", () => {
  const changes = pendingChanges(
    [document("home"), document("removed")],
    [document("home", "third"), document("added")],
  );
  expect(changes.map(({ id, kind }) => ({ id, kind }))).toEqual([
    { id: "home", kind: "updated" },
    { id: "added", kind: "added" },
    { id: "removed", kind: "removed" },
  ]);
});

test("lists the newest publications first, with alphabetical ties", () => {
  const older = { ...document("client"), title: "A client" };
  const newest = {
    ...document("home", "new"),
    updatedAt: "2026-10-28T09:36:35Z",
  };
  const added = { ...document("added"), title: "Z project" };
  const unchanged = document("unchanged");

  const changes = pendingChanges(
    [document("home"), { ...older, revision: "old" }, unchanged],
    [older, added, newest, unchanged],
  );

  expect(changes.map(({ id, kind }) => ({ id, kind }))).toEqual([
    { id: "home", kind: "updated" },
    { id: "client", kind: "updated" },
    { id: "added", kind: "added" },
  ]);
});

test("keeps removals alphabetical after publications because removal times are unknown", () => {
  const removedA = {
    ...document("removed-a"),
    title: "A removed item",
    updatedAt: "2026-10-28T09:36:35Z",
  };
  const removedZ = {
    ...document("removed-z"),
    title: "Z removed item",
    updatedAt: "2026-10-29T09:36:35Z",
  };

  const changes = pendingChanges([removedZ, removedA], [document("added")]);

  expect(changes.map(({ id }) => id)).toEqual(["added", "removed-a", "removed-z"]);
});

test("duplicate delivery and concurrent requests only trigger one deployment", async () => {
  const m = memory();
  m.request("one");
  m.request("two");
  let calls = 0;
  const trigger = async () => {
    calls++;
    return "job";
  };
  await Promise.all([
    requestBuild(m.store, "one", trigger, start),
    requestBuild(m.store, "two", trigger, start),
  ]);
  await requestBuild(m.store, "one", trigger, start);
  expect(calls).toBe(1);
  expect(m.state.active?.jobId).toBe("job");
});

test("does not rebuild with no pending changes", async () => {
  const m = memory();
  m.request("one");
  m.stateIs({
    ...initialState(),
    completedSnapshot: [document()],
    lastSuccessfulAt: start.toISOString(),
  });
  let called = false;
  await requestBuild(
    m.store,
    "one",
    async () => {
      called = true;
      return "job";
    },
    start,
  );
  expect(called).toBe(false);
});

test("an unknown request cannot trigger a deployment", async () => {
  const m = memory();
  let called = false;
  await requestBuild(
    m.store,
    "missing",
    async () => {
      called = true;
      return "job";
    },
    start,
  );
  expect(called).toBe(false);
});

test("a rejected deploy hook preserves the completed snapshot and allows retry", async () => {
  const m = memory();
  m.request("one");
  await requestBuild(
    m.store,
    "one",
    async () => {
      throw new HookRejected("Network error with private URL");
    },
    start,
  );
  expect(m.state.active).toBeNull();
  expect(m.state.lastBuild?.status).toBe("failed");
  expect(m.state.lastBuild?.message).not.toContain("private URL");
  expect(m.state.completedSnapshot).toEqual([]);
  m.request("two");
  await requestBuild(m.store, "two", async () => "job", start);
  expect(m.state.active?.requestId).toBe("two");
});

test("an unconfirmed deploy hook keeps the lock for its callbacks to settle", async () => {
  const m = memory();
  m.request("one");
  await requestBuild(
    m.store,
    "one",
    async () => {
      throw new Error("The operation was aborted due to timeout");
    },
    start,
  );
  expect(m.state.active?.requestId).toBe("one");
  expect(m.state.lastBuild).toBeNull();
  await deploymentEvent(m.store, event("deployment.created"), expected);
  await deploymentEvent(m.store, event("deployment.promoted"), expected);
  expect(m.state.lastBuild?.status).toBe("succeeded");
});

test("bookkeeping failures after Vercel accepts the hook do not fail the build", async () => {
  const m = memory();
  m.request("one");
  const update = m.store.update.bind(m.store);
  let updates = 0;
  m.store.update = async (change) => {
    // The first update takes the lock; the second records the job ID.
    if (++updates === 2) throw new Error("Sanity unavailable");
    return update(change);
  };
  m.store.requestStatus = async () => {
    throw new Error("Sanity unavailable");
  };
  let calls = 0;
  await requestBuild(
    m.store,
    "one",
    async () => {
      calls++;
      return "job";
    },
    start,
  );
  expect(calls).toBe(1);
  expect(m.state.active?.requestId).toBe("one");
  expect(m.state.active?.status).toBe("starting");
  expect(m.state.lastBuild).toBeNull();
});

test("only promotion clears the snapshot, and later publications remain pending", async () => {
  const m = memory();
  m.request("one");
  await requestBuild(m.store, "one", async () => "job", start);
  m.documents([document("home", "two")]);
  await deploymentEvent(m.store, event("deployment.created"), expected);
  await deploymentEvent(m.store, event("deployment.ready"), expected);
  expect(m.state.active?.status).toBe("finishing");
  expect(m.state.completedSnapshot).toEqual([]);
  await deploymentEvent(m.store, event("deployment.promoted"), expected);
  expect(m.state.active).toBeNull();
  expect(m.state.lastBuild?.status).toBe("succeeded");
  expect(pendingChanges(m.state.completedSnapshot, [document("home", "two")])).toHaveLength(1);
});

test.each(["deployment.error", "deployment.canceled"])(
  "%s keeps all changes queued",
  async (type) => {
    const m = memory();
    m.request("one");
    await requestBuild(m.store, "one", async () => "job", start);
    await deploymentEvent(m.store, event("deployment.created"), expected);
    await deploymentEvent(m.store, event(type), expected);
    expect(m.state.active).toBeNull();
    expect(m.state.lastBuild?.status).toBe("failed");
    expect(pendingChanges(m.state.completedSnapshot, [document()])).toHaveLength(1);
  },
);

test("ignores callbacks from another project, deploy hook, deployment or earlier build", async () => {
  const m = memory();
  m.request("one");
  await requestBuild(m.store, "one", async () => "job", start);
  await deploymentEvent(m.store, event("deployment.created"), expected);
  await deploymentEvent(m.store, event("deployment.promoted", "another-deployment"), expected);
  await deploymentEvent(m.store, event("deployment.promoted"), { ...expected, projectId: "other" });
  await deploymentEvent(m.store, event("deployment.promoted"), { ...expected, hookId: "other" });
  await deploymentEvent(
    m.store,
    { ...event("deployment.promoted"), createdAt: start.getTime() - 1 },
    expected,
  );
  expect(m.state.active?.status).toBe("building");
});

test("out-of-order completion requests a retry and duplicate callbacks are harmless", async () => {
  const m = memory();
  m.request("one");
  await requestBuild(m.store, "one", async () => "job", start);
  await expect(
    deploymentEvent(m.store, event("deployment.promoted"), expected),
  ).rejects.toBeInstanceOf(RetryEvent);
  await deploymentEvent(m.store, event("deployment.created"), expected);
  await deploymentEvent(m.store, event("deployment.promoted"), expected);
  const completed = structuredClone(m.state);
  await deploymentEvent(m.store, event("deployment.created"), expected);
  await deploymentEvent(m.store, event("deployment.promoted"), expected);
  expect(m.state).toEqual(completed);
});

test("a stale build lock can be retried without clearing pending changes", async () => {
  const m = memory();
  m.request("one");
  m.request("two");
  await requestBuild(m.store, "one", async () => "job", start);
  await requestBuild(
    m.store,
    "two",
    async () => "new-job",
    new Date(start.getTime() + 31 * 60 * 1000),
  );
  expect(m.state.active?.requestId).toBe("two");
  expect(m.state.completedSnapshot).toEqual([]);
});

test("verifies raw-body webhook signatures and rejects tampering", () => {
  const body = '{"type":"deployment.promoted"}';
  const signature = createHmac("sha1", "secret").update(body).digest("hex");
  expect(validVercelSignature(body, signature, "secret")).toBe(true);
  expect(validVercelSignature(body + " ", signature, "secret")).toBe(false);
  expect(validVercelSignature(body, signature, "wrong")).toBe(false);
  expect(validVercelSignature(body, "bad", "secret")).toBe(false);
});
