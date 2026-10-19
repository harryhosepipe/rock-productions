import { randomUUID } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { writeFile } from "node:fs/promises";
import { getCliClient } from "sanity/cli";
import { addLocationsNavigation, type LocationMenuLink } from "./locationsNavigation";

const client = getCliClient({ apiVersion: "2026-10-16" }).withConfig({
  perspective: "raw",
  useCdn: false,
});
if (client.config().projectId !== "youin7wv" || client.config().dataset !== "production")
  throw new Error("Expected the Rock Productions production dataset.");
const settings = await client.fetch<
  { _id: string; _rev: string; mainNavigation: LocationMenuLink[] }[]
>(`*[_id in ["websiteSettings", "drafts.websiteSettings"]]{_id, _rev, mainNavigation}`);
if (!settings.some((record) => record._id === "websiteSettings"))
  throw new Error("Publish Website settings before adding the Locations menu link.");
const updates = settings
  .map((record) => ({
    ...record,
    links: addLocationsNavigation(record.mainNavigation ?? [], randomUUID()),
  }))
  .filter((record) => !isDeepStrictEqual(record.mainNavigation, record.links));
const apply = process.argv.includes("--apply");
console.log(
  JSON.stringify({
    mode: apply ? "apply" : "dry-run",
    updateNavigation: updates.map((record) => record._id),
  }),
);
if (apply && updates.length) {
  await writeFile("/tmp/rock-locations-navigation-before.json", JSON.stringify(settings, null, 2));
  let transaction = client.transaction();
  for (const record of updates)
    transaction = transaction.patch(record._id, (patch) =>
      patch.ifRevisionId(record._rev).set({ mainNavigation: record.links }),
    );
  await transaction.commit();
  const saved = await client.fetch<{ _id: string; mainNavigation: LocationMenuLink[] }[]>(
    `*[_id in $ids]{_id, mainNavigation}`,
    { ids: updates.map((record) => record._id) },
  );
  if (
    saved.length !== updates.length ||
    updates.some(
      (record) =>
        !isDeepStrictEqual(
          saved.find((item) => item._id === record._id)?.mainNavigation,
          record.links,
        ),
    )
  )
    throw new Error("Locations navigation verification failed.");
  console.log(
    "Added Locations to the published menu and existing draft without changing other settings or publishing draft content.",
  );
}
