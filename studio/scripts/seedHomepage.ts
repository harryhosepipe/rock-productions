import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { getCliClient } from "sanity/cli";
import { homePageInitialValue } from "../homePageDefaults";
import { websiteSettingsInitialValue } from "../schemaTypes/websiteSettings";

// Run with `vp exec sanity exec scripts/seedHomepage.ts --with-user-token` in studio/.
// Add --apply to create missing content. Existing documents and drafts are never overwritten.
async function main() {
  const apply = process.argv.includes("--apply");
  const client = getCliClient({ apiVersion: "2026-10-16" }).withConfig({
    useCdn: false,
    perspective: "raw",
  });
  if (client.config().projectId !== "youin7wv" || client.config().dataset !== "production") {
    throw new Error("Expected the Rock Productions production dataset.");
  }
  const existing = await client.fetch<{ _id: string }[]>(`*[_id in $ids]{_id}`, {
    ids: ["homePage", "drafts.homePage", "websiteSettings", "drafts.websiteSettings"],
  });
  const hasDocument = (id: string) =>
    existing.some((doc) => doc._id === id || doc._id === `drafts.${id}`);
  const createHome = !hasDocument("homePage");
  const createSettings = !hasDocument("websiteSettings");

  const slugs = ["emilio-pucci-ss20-campaign", "coca-cola-2", "moss-bros"];
  const projects = createHome
    ? await client
        .withConfig({ perspective: "published" })
        .fetch<{ _id: string; slug: string }[]>(
          `*[_type == "project" && slug.current in $slugs]{_id, "slug": slug.current}`,
          { slugs },
        )
    : [];
  if (createHome && slugs.some((slug) => !projects.some((project) => project.slug === slug))) {
    throw new Error("Publish the three current homepage projects before seeding the homepage.");
  }

  const media = [
    {
      key: "hero",
      path: "blue-lagoon.jpg",
      alt: "Turquoise water and a sandy beach framed by low rocky islands.",
    },
    {
      key: "islands",
      path: "malta/islands.png",
      alt: "The islands of Gozo, Comino and Malta, with the ferry crossing and route across Malta marked.",
    },
    {
      key: "world",
      path: "malta/world.png",
      alt: "World map marking Malta in the Mediterranean, between Europe and North Africa.",
    },
    {
      key: "road",
      path: "malta/winding-road.jpg",
      alt: "A winding road through the Maltese countryside, seen from above.",
      name: "Winding countryside road",
      categories: ["countryside"],
    },
    {
      key: "streets",
      path: "malta/limestone-streets.jpg",
      alt: "A limestone courtyard shaded by a tree, with blue doors and shutters.",
      name: "Limestone courtyard with blue shutters",
      categories: ["towns"],
    },
  ];
  // Verify every local file before uploading anything.
  const files = createHome
    ? await Promise.all(
        media.map(async (entry) => ({
          ...entry,
          bytes: await readFile(new URL(`../../src/assets/images/${entry.path}`, import.meta.url)),
        })),
      )
    : [];

  console.log(
    JSON.stringify({
      mode: apply ? "apply" : "dry-run",
      createHome,
      createSettings,
      media: files.length,
      projects: projects.length,
    }),
  );
  if (!apply || (!createHome && !createSettings)) return;

  const images = new Map<
    string,
    { _type: string; alt: string; asset: { _type: string; _ref: string } }
  >();
  const locations = new Map<string, string>();
  for (const file of files) {
    const sha1hash = createHash("sha1").update(file.bytes).digest("hex");
    const found = await client.fetch<{ _id: string } | null>(
      `*[_type == "sanity.imageAsset" && sha1hash == $sha1hash][0]{_id}`,
      { sha1hash },
    );
    const asset =
      found ??
      (await client.assets.upload("image", file.bytes, { filename: file.path.split("/").at(-1) }));
    const image = { _type: "image", alt: file.alt, asset: { _type: "reference", _ref: asset._id } };
    images.set(file.key, image);
    if (file.name) {
      const current = await client
        .withConfig({ perspective: "published" })
        .fetch<{ _id: string } | null>(
          `*[_type == "location" && image.asset._ref == $assetId][0]{_id}`,
          { assetId: asset._id },
        );
      const location =
        current ??
        (await client.create({
          _type: "location",
          name: file.name,
          image,
          categories: file.categories,
        }));
      locations.set(file.key, location._id);
    }
  }

  const transaction = client.transaction();
  if (createHome) {
    transaction.createIfNotExists({
      _id: "homePage",
      _type: "homePage",
      ...homePageInitialValue,
      hero: { ...homePageInitialValue.hero, image: images.get("hero") },
      map: {
        ...homePageInitialValue.map,
        islandsImage: images.get("islands"),
        worldImage: images.get("world"),
      },
      work: {
        ...homePageInitialValue.work,
        projects: slugs.map((slug, index) => ({
          _key: `project-${index}`,
          _type: "reference",
          _ref: projects.find((project) => project.slug === slug)!._id,
        })),
      },
      locations: {
        ...homePageInitialValue.locations,
        featuredLocations: [
          {
            _key: "road",
            _type: "featuredLocation",
            caption: "01 / THE ROAD LESS TRAVELLED",
            location: { _type: "reference", _ref: locations.get("road") },
          },
          {
            _key: "streets",
            _type: "featuredLocation",
            caption: "02 / CENTURIES OF CHARACTER",
            location: { _type: "reference", _ref: locations.get("streets") },
          },
        ],
      },
    });
  }
  if (createSettings) {
    transaction.createIfNotExists({
      _id: "websiteSettings",
      _type: "websiteSettings",
      ...websiteSettingsInitialValue,
      mainNavigation: websiteSettingsInitialValue.mainNavigation.map((link, index) => ({
        ...link,
        _key: `navigation-${index}`,
      })),
    });
  }
  await transaction.commit();
  console.log(
    "Created missing homepage/settings content. Existing documents and drafts were preserved.",
  );
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
