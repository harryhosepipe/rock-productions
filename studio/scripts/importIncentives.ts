import { readFile } from "node:fs/promises";
import { isDeepStrictEqual } from "node:util";
import { getCliClient } from "sanity/cli";
import {
  buildIncentivesDocument,
  shouldCreateIncentives,
  type SourceIncentives,
} from "./incentivesImport";

async function main() {
  const apply = process.argv.includes("--apply");
  const client = getCliClient({ apiVersion: "2026-10-16" }).withConfig({
    useCdn: false,
    perspective: "raw",
  });
  if (client.config().projectId !== "youin7wv" || client.config().dataset !== "production") {
    throw new Error("Expected the Rock Productions production dataset.");
  }
  const source = JSON.parse(
    await readFile(new URL("../imports/incentives.json", import.meta.url), "utf8"),
  ) as SourceIncentives;
  const document = buildIncentivesDocument(source);
  const existing = await client.fetch<{ _id: string; _type: string }[]>(
    `*[(_type == "incentivesPage" || _id in ["incentivesPage", "drafts.incentivesPage"]) && !(_id in path("versions.**"))]{_id, _type}`,
  );
  const create = shouldCreateIncentives(existing);
  console.log(
    JSON.stringify({
      mode: apply ? "apply" : "dry-run",
      paragraphs: document.body.length,
      create: create ? 1 : 0,
      existingVersions: existing.length,
    }),
  );
  if (!create) {
    console.log(
      "Incentives already exists. Preserved all published content and drafts without changes.",
    );
    return;
  }
  if (!apply) return;

  // Registered singleton: never replace published content or an editor's draft.
  await client.createIfNotExists(document, { visibility: "sync" });
  const imported = await client.fetch<Record<string, unknown>>(`*[_id == "incentivesPage"][0]`);
  const content = Object.fromEntries(
    Object.entries(imported).filter(
      ([key]) => !key.startsWith("_") || ["_id", "_type"].includes(key),
    ),
  );
  if (!isDeepStrictEqual(content, document)) {
    throw new Error("Incentives differs from the imported content; review the existing document.");
  }
  console.log(
    JSON.stringify({
      status: "complete",
      documentId: "incentivesPage",
      verifiedParagraphs: document.body.length,
    }),
  );
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Incentives import failed.");
  process.exitCode = 1;
});
