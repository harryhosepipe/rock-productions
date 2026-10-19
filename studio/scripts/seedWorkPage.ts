import { writeFile } from "node:fs/promises";
import { getCliClient } from "sanity/cli";
import { workPageInitialValue } from "../workPageDefaults";

interface MenuLink {
  _key: string;
  label: string;
  destinationType: string;
  section?: string;
  page?: string;
  externalUrl?: string;
}

async function main() {
  const apply = process.argv.includes("--apply");
  const client = getCliClient({ apiVersion: "2026-10-16" }).withConfig({
    useCdn: false,
    perspective: "raw",
  });
  if (client.config().projectId !== "youin7wv" || client.config().dataset !== "production")
    throw new Error("Expected the Rock Productions production dataset.");
  const existing = await client.fetch<{ _id: string }[]>(
    `*[_id in ["workPage", "drafts.workPage"]]{_id}`,
  );
  const settings = await client.fetch<{ _id: string; _rev: string; mainNavigation?: MenuLink[] }[]>(
    `*[_id in ["websiteSettings", "drafts.websiteSettings"]]{_id, _rev, mainNavigation}`,
  );
  const updates = settings
    .map((doc) => ({
      ...doc,
      links: (doc.mainNavigation ?? []).map((link) => {
        if (
          (link.destinationType === "section" && link.section === "work") ||
          (link.destinationType === "external" &&
            /^https?:\/\/(www\.)?rockproductionsmalta\.com\/work\.html\/?$/.test(
              link.externalUrl ?? "",
            ))
        ) {
          return { ...link, destinationType: "page", page: "work" };
        }
        return link;
      }),
    }))
    .filter((doc) => JSON.stringify(doc.mainNavigation ?? []) !== JSON.stringify(doc.links));
  console.log(
    JSON.stringify({
      mode: apply ? "apply" : "dry-run",
      createWorkPage: existing.length === 0,
      updateNavigation: updates.map((doc) => doc._id),
    }),
  );
  if (!apply) return;
  if (updates.length)
    await writeFile("/tmp/rock-work-navigation-before.json", JSON.stringify(settings, null, 2));
  const transaction = client.transaction();
  if (!existing.length)
    transaction.createIfNotExists({ _id: "workPage", _type: "workPage", ...workPageInitialValue });
  for (const doc of updates)
    transaction.patch(doc._id, (patch) =>
      patch.ifRevisionId(doc._rev).set({ mainNavigation: doc.links }),
    );
  if (!existing.length || updates.length) await transaction.commit();
  console.log(
    "Work page is ready. Existing page content and other menu destinations were preserved.",
  );
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
