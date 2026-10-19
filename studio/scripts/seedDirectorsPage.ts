import { randomUUID } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { writeFile } from "node:fs/promises";
import { getCliClient } from "sanity/cli";
import { isDirectorSlug } from "../../src/lib/directorPaths";
import { addDirectorsNavigation, type DirectorsMenuLink } from "./directorsNavigation";

const client = getCliClient({ apiVersion: "2026-10-16" }).withConfig({
  perspective: "raw",
  useCdn: false,
});
if (client.config().projectId !== "youin7wv" || client.config().dataset !== "production")
  throw new Error("Expected the Rock Productions production dataset.");

const [directors, settings] = await Promise.all([
  client.fetch<{ _id: string; _rev: string; name: string; slug?: { current?: string } }[]>(
    `*[_type == "director" && !(_id in path("versions.**"))]{_id, _rev, name, slug}`,
  ),
  client.fetch<{ _id: string; _rev: string; mainNavigation: DirectorsMenuLink[] }[]>(
    `*[_id in ["websiteSettings", "drafts.websiteSettings"]]{_id, _rev, mainNavigation}`,
  ),
]);
if (!directors.some((director) => !director._id.startsWith("drafts.")))
  throw new Error("Publish the directors before adding the page to navigation.");
if (!settings.some((record) => record._id === "websiteSettings"))
  throw new Error("Publish Website settings before adding Directors.");

const identities = new Map<string, string>();
for (const director of directors) {
  const id = director._id.replace(/^drafts\./, "");
  const existing = director.slug?.current;
  if (existing && !isDirectorSlug(existing))
    throw new Error(`Invalid existing URL name for ${director.name}.`);
  if (existing && identities.has(id) && identities.get(id) !== existing)
    throw new Error(
      `Published and draft URL names differ for ${director.name}; review them before seeding.`,
    );
  if (existing) identities.set(id, existing);
}
for (const director of directors) {
  const id = director._id.replace(/^drafts\./, "");
  if (!identities.has(id))
    identities.set(
      id,
      director.name
        .normalize("NFKD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, ""),
    );
}
const slugs = new Set<string>();
for (const slug of identities.values()) {
  if (!isDirectorSlug(slug) || slugs.has(slug))
    throw new Error(`Invalid or duplicate director URL name: ${slug}`);
  slugs.add(slug);
}
const profiles = directors
  .filter((director) => !director.slug?.current)
  .map((director) => ({
    ...director,
    urlName: identities.get(director._id.replace(/^drafts\./, ""))!,
  }));
const menus = settings
  .map((record) => ({
    ...record,
    links: addDirectorsNavigation(record.mainNavigation ?? [], randomUUID()),
  }))
  .filter((record) => !isDeepStrictEqual(record.mainNavigation, record.links));
const apply = process.argv.includes("--apply");
console.log(
  JSON.stringify({
    mode: apply ? "apply" : "dry-run",
    profiles: profiles.map((director) => ({ id: director._id, slug: director.urlName })),
    menus: menus.map((record) => record._id),
  }),
);
if (apply && (profiles.length || menus.length)) {
  await writeFile(
    "/tmp/rock-directors-page-before.json",
    JSON.stringify({ directors, settings }, null, 2),
  );
  let transaction = client.transaction();
  for (const director of profiles)
    transaction = transaction.patch(director._id, (patch) =>
      patch.ifRevisionId(director._rev).set({ slug: { _type: "slug", current: director.urlName } }),
    );
  for (const record of menus)
    transaction = transaction.patch(record._id, (patch) =>
      patch.ifRevisionId(record._rev).set({ mainNavigation: record.links }),
    );
  await transaction.commit();
  const saved = await client.fetch<
    { _id: string; slug?: { current: string }; mainNavigation?: DirectorsMenuLink[] }[]
  >(`*[_id in $ids]{_id, slug, mainNavigation}`, {
    ids: [...profiles.map((record) => record._id), ...menus.map((record) => record._id)],
  });
  if (
    profiles.some(
      (record) => saved.find((item) => item._id === record._id)?.slug?.current !== record.urlName,
    ) ||
    menus.some(
      (record) =>
        !isDeepStrictEqual(
          saved.find((item) => item._id === record._id)?.mainNavigation,
          record.links,
        ),
    )
  )
    throw new Error("Directors page setup verification failed.");
  console.log(
    "Director URLs and navigation verified. Other published content and drafts were preserved.",
  );
}
