import { createClient } from "@sanity/client";

export const sanityClient = createClient({
  projectId: "youin7wv",
  dataset: "production",
  apiVersion: "2026-10-16",
  useCdn: false,
  perspective: "published",
});
