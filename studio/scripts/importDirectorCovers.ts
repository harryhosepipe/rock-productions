import { readFile } from "node:fs/promises";
import { getCliClient } from "sanity/cli";
import {
  planDirectorCovers,
  type CoverDirector,
  type CoverSourceDirector,
} from "./directorCoverImport";

async function main() {
  const apply = process.argv.includes("--apply");
  const client = getCliClient({ apiVersion: "2026-10-16" }).withConfig({
    useCdn: false,
    perspective: "raw",
  });
  if (client.config().projectId !== "youin7wv" || client.config().dataset !== "production") {
    throw new Error("Expected the Rock Productions production dataset.");
  }
  const { directors: source } = JSON.parse(
    await readFile(new URL("../imports/directors.json", import.meta.url), "utf8"),
  ) as { directors: CoverSourceDirector[] };
  if (!source.length) throw new Error("The source director list is empty.");
  const query = `*[_type == "director" && !(_id in path("versions.**"))]{
    _id, _rev, name, sourceUrl, reels
  }`;
  const documents = await client.fetch<CoverDirector[]>(query);
  const plans = planDirectorCovers(source, documents);
  const covers = plans.flatMap((plan) => plan.covers);
  const sourceUrls = [...new Set(covers.map((cover) => cover.coverUrl))];
  const unavailable = source.flatMap((director) =>
    director.reels
      .filter((reel) => !reel.coverUrl)
      .map((reel) => ({ director: director.name, title: reel.title, url: reel.url })),
  );
  console.log(
    JSON.stringify({
      mode: apply ? "apply" : "dry-run",
      documents: plans.length,
      coversToAdd: covers.length,
      uniqueImages: sourceUrls.length,
      unavailable,
    }),
  );

  // Download everything before uploading assets or changing any director document.
  const downloads = new Map<string, { bytes: Buffer; contentType: string }>();
  for (let offset = 0; offset < sourceUrls.length; offset += 6) {
    await Promise.all(
      sourceUrls.slice(offset, offset + 6).map(async (url) => {
        const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
        const contentType = response.headers.get("content-type")?.split(";")[0] ?? "";
        if (!response.ok || !["image/jpeg", "image/png", "image/webp"].includes(contentType)) {
          throw new Error(
            `Could not download cover: HTTP ${response.status}, ${contentType}, ${url}`,
          );
        }
        const bytes = Buffer.from(await response.arrayBuffer());
        if (!bytes.length) throw new Error(`Empty cover: ${url}`);
        downloads.set(url, { bytes, contentType });
      }),
    );
  }
  console.log(`Verified ${downloads.size} source cover downloads.`);
  if (!apply) return;

  const assets = new Map<string, string>();
  for (let offset = 0; offset < sourceUrls.length; offset += 4) {
    await Promise.all(
      sourceUrls.slice(offset, offset + 4).map(async (url) => {
        const download = downloads.get(url)!;
        const asset = await client.assets.upload("image", download.bytes, {
          filename: new URL(url).pathname.split("/").pop(),
          contentType: download.contentType,
          source: { id: url, name: "Rock Productions director covers", url },
        });
        assets.set(url, asset._id);
      }),
    );
    console.log(`Uploaded ${Math.min(offset + 4, sourceUrls.length)}/${sourceUrls.length} covers.`);
  }

  const transaction = client.transaction();
  for (const plan of plans) {
    const images = Object.fromEntries(
      plan.covers.map((cover) => [
        cover.path,
        {
          _type: "image",
          alt: cover.alt,
          asset: { _type: "reference", _ref: assets.get(cover.coverUrl) },
        },
      ]),
    );
    // Address array items by key. Revision guards abort atomically if anyone edits during upload.
    transaction.patch(plan.documentId, (patch) => patch.ifRevisionId(plan.revision).set(images));
  }
  if (plans.length) await transaction.commit({ visibility: "sync" });
  const remaining = planDirectorCovers(source, await client.fetch<CoverDirector[]>(query));
  if (remaining.length)
    throw new Error("Some imported covers are still missing; review before retrying.");

  const uploadedAssets = [...new Set(assets.values())];
  if (uploadedAssets.length) {
    const validAssets = await client.fetch<number>(
      `count(*[_type == "sanity.imageAsset" && _id in $ids && metadata.dimensions.width > 0 && metadata.dimensions.height > 0])`,
      { ids: uploadedAssets },
    );
    if (validAssets !== uploadedAssets.length)
      throw new Error("An imported cover asset has no dimensions.");
  }
  console.log(
    JSON.stringify({
      status: "complete",
      coversAdded: covers.length,
      missingSourceThumbnails: unavailable.length,
    }),
  );
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Director cover import failed.");
  process.exitCode = 1;
});
