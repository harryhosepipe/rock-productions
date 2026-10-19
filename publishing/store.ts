import { createClient } from "@sanity/client";
import {
  DOCUMENTS_QUERY,
  initialState,
  STATE_ID,
  WEBSITE_TYPES,
  type DeploymentState,
  type PublishedDocument,
} from "./model.js";
import type { BuildRequest, PublishingStore } from "./service.js";

export function publishingStore(): PublishingStore {
  if (!process.env.SANITY_WRITE_TOKEN) throw new Error("Publishing service is not configured");
  const client = createClient({
    projectId: "youin7wv",
    dataset: "production",
    apiVersion: "2025-02-19",
    useCdn: false,
    perspective: "raw",
    token: process.env.SANITY_WRITE_TOKEN,
  });
  return {
    request: (id) => client.getDocument<BuildRequest>(id),
    documents: () => client.fetch<PublishedDocument[]>(DOCUMENTS_QUERY, { types: WEBSITE_TYPES }),
    requestStatus: async (id, status, message) => {
      await client
        .patch(id)
        .set({ status, ...(message ? { message } : {}) })
        .commit();
    },
    update: async (change) => {
      await client.createIfNotExists(initialState());
      for (let attempt = 0; attempt < 6; attempt++) {
        const current = await client.getDocument<DeploymentState>(STATE_ID);
        if (!current?._rev) throw new Error("Missing publishing state");
        const next = change(current);
        if (next === current) return current;
        const fields = {
          completedSnapshot: next.completedSnapshot,
          active: next.active,
          lastBuild: next.lastBuild,
          ...(next.lastSuccessfulAt ? { lastSuccessfulAt: next.lastSuccessfulAt } : {}),
        };
        try {
          return await client
            .patch(STATE_ID)
            .ifRevisionId(current._rev)
            .set(fields)
            .commit<DeploymentState>();
        } catch (error) {
          if ((error as { statusCode?: number }).statusCode !== 409 || attempt === 5) throw error;
        }
      }
      throw new Error("Could not update publishing state");
    },
  };
}
