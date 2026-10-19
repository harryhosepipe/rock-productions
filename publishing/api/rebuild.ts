import type { IncomingMessage, ServerResponse } from "node:http";
import { isValidSignature, SIGNATURE_HEADER_NAME } from "@sanity/webhook";
import { rawBody, respond } from "../http.js";
import { requestBuild } from "../service.js";
import { publishingStore } from "../store.js";

export const config = { api: { bodyParser: false } };

export default async function rebuild(request: IncomingMessage, response: ServerResponse) {
  if (request.method !== "POST") return respond(response, 405, "Use POST");
  try {
    const secret = process.env.SANITY_WEBHOOK_SECRET;
    const hook = process.env.VERCEL_DEPLOY_HOOK;
    if (!secret || !hook) return respond(response, 503, "Service not configured");
    const body = await rawBody(request);
    const signature = request.headers[SIGNATURE_HEADER_NAME];
    if (typeof signature !== "string" || !(await isValidSignature(body, signature, secret))) {
      return respond(response, 403, "Invalid signature");
    }
    const { requestId } = JSON.parse(body) as { requestId: string };
    if (typeof requestId !== "string" || !/^[\w.-]{1,128}$/.test(requestId)) {
      return respond(response, 400, "Invalid request");
    }
    await requestBuild(publishingStore(), requestId, async () => {
      // The destination comes only from server configuration, never the request body.
      const result = await fetch(hook, { method: "POST", signal: AbortSignal.timeout(20_000) });
      if (!result.ok) throw new Error("Vercel did not accept the rebuild");
      const data = (await result.json()) as { job: { id: string } };
      if (!data.job?.id) throw new Error("Missing deployment job");
      return data.job.id;
    });
    return respond(response, 200, "Request handled");
  } catch {
    return respond(response, 503, "Unable to handle this request yet");
  }
}
