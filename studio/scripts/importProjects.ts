import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { isDeepStrictEqual } from "node:util";
import { getCliClient } from "sanity/cli";
import {
  buildProjectDocument,
  findProjectClient,
  planProjectImport,
  validateProjectSource,
  type ExistingProject,
  type ImportClient,
  type ProjectSource,
} from "./projectImport";

type Download = { bytes: Buffer; contentType: string };
const cacheDirectory = join(tmpdir(), "rock-project-import-cache");
const digest = (value: string | Buffer) => createHash("sha256").update(value).digest("hex");

async function downloadImage(url: string): Promise<Download> {
  const dataPath = join(cacheDirectory, `${digest(url)}.bin`);
  const metaPath = `${dataPath}.json`;
  try {
    const meta = JSON.parse(await readFile(metaPath, "utf8")) as {
      url: string;
      sha256: string;
      contentType: string;
    };
    const bytes = await readFile(dataPath);
    if (
      meta.url === url &&
      meta.sha256 === digest(bytes) &&
      bytes.length &&
      meta.contentType.startsWith("image/")
    )
      return { bytes, contentType: meta.contentType };
  } catch {
    // Missing or incomplete cache entries are downloaded again.
  }
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const response = await fetch(new URL(url).href, { signal: AbortSignal.timeout(45000) });
      const contentType = response.headers.get("content-type")?.split(";")[0] ?? "";
      if (!response.ok || !contentType.startsWith("image/"))
        throw new Error(`HTTP ${response.status}, ${contentType}`);
      const bytes = Buffer.from(await response.arrayBuffer());
      if (!bytes.length) throw new Error("Empty project image.");
      await mkdir(cacheDirectory, { recursive: true });
      const temporaryPath = `${dataPath}.${randomUUID()}.tmp`;
      await writeFile(temporaryPath, bytes);
      await rename(temporaryPath, dataPath);
      await writeFile(metaPath, JSON.stringify({ url, contentType, sha256: digest(bytes) }));
      return { bytes, contentType };
    } catch (error) {
      if (attempt === 3)
        throw new Error(`Could not download project image ${url}.`, { cause: error });
    }
  }
  throw new Error(`Could not download ${url}.`);
}

async function main() {
  const apply = process.argv.includes("--apply");
  const client = getCliClient({ apiVersion: "2026-10-16" }).withConfig({
    useCdn: false,
    perspective: "raw",
  });
  if (client.config().projectId !== "youin7wv" || client.config().dataset !== "production")
    throw new Error("Expected the Rock Productions production dataset.");
  const source = validateProjectSource(
    JSON.parse(
      await readFile(new URL("../imports/projects.json", import.meta.url), "utf8"),
    ) as ProjectSource,
  );
  const query = `*[_type == "project" && !(_id in path("versions.**"))]`;
  const existing = await client.fetch<ExistingProject[]>(query);
  const pending = planProjectImport(source, existing);
  const clients = await client.fetch<ImportClient[]>(
    `*[_type == "client" && !(_id in path("drafts.**")) && !(_id in path("versions.**"))]{_id, name}`,
  );
  const clientIds = new Map(
    pending.map((entry) => [entry.sourceUrl, findProjectClient(entry, clients)]),
  );
  const imageUrls = [
    ...new Set(
      pending.flatMap((entry) => [
        entry.coverImage.url,
        ...entry.gallery.map((image) => image.url),
      ]),
    ),
  ];
  console.log(
    JSON.stringify({
      mode: apply ? "apply" : "dry-run",
      source: source.length,
      create: pending.length,
      existing: source.length - pending.length,
      images: imageUrls.length,
      clientReferences: [...clientIds.values()].filter(Boolean).length,
    }),
  );
  if (!pending.length) {
    console.log(
      "All source projects already exist. Preserved published content and drafts without changes.",
    );
    return;
  }

  // Verify every source file before uploading assets or creating documents.
  for (let index = 0; index < imageUrls.length; index += 24) {
    await Promise.all(imageUrls.slice(index, index + 24).map(downloadImage));
    if (index % 120 === 0 || index + 24 >= imageUrls.length)
      console.log(
        `Verified ${Math.min(index + 24, imageUrls.length)}/${imageUrls.length} original images.`,
      );
  }
  if (!apply) return;
  const assets = new Map<string, string>();
  const hashes = new Map<string, string>();
  for (const url of imageUrls) {
    const { bytes } = await downloadImage(url);
    hashes.set(url, createHash("sha1").update(bytes).digest("hex"));
  }
  const existingAssets = await client.fetch<{ _id: string; sha1hash: string }[]>(
    `*[_type == "sanity.imageAsset" && sha1hash in $hashes && metadata.dimensions.width > 0 && metadata.dimensions.height > 0]{_id, sha1hash}`,
    { hashes: [...new Set(hashes.values())] },
  );
  const assetsByHash = new Map(existingAssets.map((asset) => [asset.sha1hash, asset._id]));
  for (const [url, hash] of hashes) {
    const id = assetsByHash.get(hash);
    if (id) assets.set(url, id);
  }
  console.log(
    `Reused ${assets.size}/${imageUrls.length} previously uploaded images by content hash.`,
  );
  const pendingUploads = imageUrls.filter((url) => !assets.has(url));
  for (let index = 0; index < pendingUploads.length; index += 8) {
    await Promise.all(
      pendingUploads.slice(index, index + 8).map(async (url) => {
        const download = await downloadImage(url);
        for (let attempt = 1; attempt <= 3; attempt++) {
          try {
            const asset = await client.assets.upload("image", download.bytes, {
              filename: decodeURIComponent(new URL(url).pathname.split("/").pop()!),
              contentType: download.contentType,
              source: { id: url, name: "rockproductionsmalta.com", url: new URL(url).href },
            });
            assets.set(url, asset._id);
            return;
          } catch (error) {
            if (attempt === 3)
              throw new Error(
                `Could not upload ${url}: ${error instanceof Error ? error.message : "Upload failed"}`,
                { cause: error },
              );
            await delay(attempt * 1000);
          }
        }
      }),
    );
    if (index % 80 === 0 || index + 8 >= pendingUploads.length)
      console.log(`Ready ${assets.size}/${imageUrls.length} original images.`);
  }
  // Recheck identities after uploads so any new drafts remain untouched.
  const stillPending = planProjectImport(source, await client.fetch<ExistingProject[]>(query));
  if (stillPending.some((entry) => !pending.includes(entry)))
    throw new Error("Projects changed during upload; rerun to build a fresh plan.");
  const documents = stillPending.map((entry) =>
    buildProjectDocument(entry, assets, clientIds.get(entry.sourceUrl)),
  );
  const transaction = client.transaction();
  for (const document of documents) transaction.create(document);
  if (documents.length) await transaction.commit({ visibility: "sync" });

  const records = await client.fetch<(ExistingProject & Record<string, unknown>)[]>(query);
  if (planProjectImport(source, records).length)
    throw new Error("Some source projects are missing after import.");
  for (const expected of documents) {
    const saved = records.find(
      (record) => record.sourceUrl === expected.sourceUrl && !record._id.startsWith("drafts."),
    );
    if (
      !saved ||
      Object.entries(expected).some(([field, value]) => !isDeepStrictEqual(saved[field], value))
    )
      throw new Error(`Imported project differs from its source: ${expected.title}`);
  }
  const imageAssets = await client.fetch<
    { _id: string; metadata?: { dimensions?: { width: number; height: number } } }[]
  >(`*[_id in $ids]{_id, metadata{dimensions{width, height}}}`, {
    ids: [...new Set(assets.values())],
  });
  if (
    imageAssets.length !== new Set(assets.values()).size ||
    imageAssets.some(
      (asset) => !(asset.metadata?.dimensions?.width && asset.metadata.dimensions.height),
    )
  )
    throw new Error("An imported project image is missing its asset or dimensions.");
  console.log(
    JSON.stringify({
      status: "complete",
      verified: source.length,
      created: documents.length,
      uniqueAssets: imageAssets.length,
      galleryImages: source.reduce((sum, entry) => sum + entry.gallery.length, 0),
      videos: source.reduce((sum, entry) => sum + entry.videos.length, 0),
    }),
  );
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Project import failed.");
  process.exitCode = 1;
});
