import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { isDeepStrictEqual } from "node:util";
import { getCliClient } from "sanity/cli";
import {
  shouldCreateAbout,
  validateAboutSource,
  type SourceAbout,
  type SourceAboutImage,
} from "./aboutImport";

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
    await readFile(new URL("../imports/about.json", import.meta.url), "utf8"),
  ) as SourceAbout;
  const images = validateAboutSource(source);
  const existingQuery = `*[(_type == "aboutPage" || _id in ["aboutPage", "drafts.aboutPage"]) && !(_id in path("versions.**"))]{_id, _type}`;
  const existing = await client.fetch<{ _id: string; _type: string }[]>(existingQuery);
  const create = shouldCreateAbout(existing);
  console.log(
    JSON.stringify({
      mode: apply ? "apply" : "dry-run",
      sections: source.sections.length,
      gallery: source.gallery.length,
      images: images.length,
      create: create ? 1 : 0,
      existingVersions: existing.length,
    }),
  );
  if (!create) {
    console.log(
      "About already exists. Preserved all published content and drafts without changes.",
    );
    return;
  }

  // Verify every source download before uploading assets or creating the page.
  const downloads = new Map<string, { bytes: Buffer; contentType: string }>();
  async function downloadImage(image: SourceAboutImage) {
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const response = await fetch(image.url, { signal: AbortSignal.timeout(45000) });
        const contentType = response.headers.get("content-type")?.split(";")[0] ?? "";
        if (!response.ok || !contentType.startsWith("image/")) {
          throw new Error(`HTTP ${response.status}, ${contentType}`);
        }
        const bytes = Buffer.from(await response.arrayBuffer());
        if (!bytes.length) throw new Error("Empty image.");
        downloads.set(image.url, { bytes, contentType });
        console.log(`Downloaded ${downloads.size}/${images.length} images.`);
        return;
      } catch (error) {
        if (attempt === 3) {
          throw new Error(`Could not download ${image.url} after three attempts.`, {
            cause: error,
          });
        }
      }
    }
  }
  for (let index = 0; index < images.length; index += 4) {
    await Promise.all(images.slice(index, index + 4).map(downloadImage));
  }
  console.log(`Verified ${downloads.size} source image downloads.`);
  if (!apply) return;

  const assets = new Map<string, string>();
  for (const [url, download] of downloads) {
    const asset = await client.assets.upload("image", download.bytes, {
      filename: new URL(url).pathname.split("/").pop(),
      contentType: download.contentType,
      source: { id: url, name: "rockproductionsmalta.com", url },
    });
    assets.set(url, asset._id);
    console.log(`Uploaded ${assets.size}/${downloads.size} images.`);
  }
  // Recheck after uploads in case an editor opened the page during the import.
  if (!shouldCreateAbout(await client.fetch(existingQuery))) {
    console.log("About was created during uploads. Preserved the existing document and draft.");
    return;
  }
  const imageValue = (image: SourceAboutImage, type = "image") => ({
    _type: type,
    alt: image.alt,
    ...(image.linkUrl ? { linkUrl: image.linkUrl } : {}),
    asset: { _type: "reference", _ref: assets.get(image.url)! },
  });
  const document = {
    _id: "aboutPage",
    _type: "aboutPage",
    ...source,
    sections: source.sections.map((section) => ({
      ...section,
      _key: randomUUID(),
      _type: "aboutSection",
      ...(section.image ? { image: imageValue(section.image) } : {}),
    })),
    gallery: source.gallery.map((image) => ({
      ...imageValue(image, "behindScenesImage"),
      _key: randomUUID(),
    })),
  };
  // Registered singleton: create only, never replace published content or an editor's draft.
  await client.createIfNotExists(document, { visibility: "sync" });
  const imported = await client.fetch<Record<string, unknown>>(`*[_id == "aboutPage"][0]`);
  const content = Object.fromEntries(
    Object.entries(imported).filter(
      ([key]) => !key.startsWith("_") || ["_id", "_type"].includes(key),
    ),
  );
  if (!isDeepStrictEqual(content, document)) {
    throw new Error("About differs from the imported content; review the existing document.");
  }
  const dimensions = await client.fetch<{ _id: string }[]>(
    `*[_id in $ids && _type == "sanity.imageAsset" && metadata.dimensions.width > 0 && metadata.dimensions.height > 0]{_id}`,
    { ids: [...assets.values()] },
  );
  if (dimensions.length !== new Set(assets.values()).size) {
    throw new Error("An imported About image is missing its asset or dimensions.");
  }
  console.log(
    JSON.stringify({ status: "complete", documentId: "aboutPage", verifiedImages: images.length }),
  );
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "About import failed.");
  process.exitCode = 1;
});
