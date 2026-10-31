import type { IncomingMessage, ServerResponse } from "node:http";
import { rawBody, respond, validVercelSignature } from "../http.js";
import { logError } from "../log.js";
import { deploymentEvent, RetryEvent, type DeploymentEvent } from "../service.js";
import { publishingStore } from "../store.js";

export const config = { api: { bodyParser: false } };

export default async function deployment(request: IncomingMessage, response: ServerResponse) {
  if (request.method !== "POST") return respond(response, 405, "Use POST");
  try {
    const secret = process.env.VERCEL_WEBHOOK_SECRET;
    const hookId = process.env.VERCEL_DEPLOY_HOOK_ID;
    if (!secret || !hookId) return respond(response, 503, "Service not configured");
    const body = await rawBody(request);
    const signature = request.headers["x-vercel-signature"];
    if (typeof signature !== "string" || !validVercelSignature(body, signature, secret)) {
      return respond(response, 403, "Invalid signature");
    }
    await deploymentEvent(publishingStore(), JSON.parse(body) as DeploymentEvent, {
      projectId: "prj_8SSlyixFVmJH1wHCAtIgXeiPsjWr",
      hookId,
    });
    return respond(response, 200, "Event handled");
  } catch (error) {
    // Out-of-order callbacks are expected and retried by Vercel, so they are not failures.
    if (!(error instanceof RetryEvent)) logError("Deployment event failed", error);
    return respond(response, 503, "Unable to handle this event yet");
  }
}
