import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { getCliClient } from "sanity/cli";
import {
  buildLocationDocument,
  planLocationImport,
  validateLocationSource,
  type ExistingLocation,
  type LocationSource,
} from "./locationImport";

type Download = { bytes: Buffer; contentType: string };
const digest = (value: string | Buffer) => createHash("sha256").update(value).digest("hex");
const cacheDirectory = join(tmpdir(), "rock-location-import-cache");

async function downloadImage(url: string): Promise<Download> {
  const key = digest(url);
  const dataPath = join(cacheDirectory, `${key}.bin`);
  const metaPath = join(cacheDirectory, `${key}.json`);
  try {
    const metadata = JSON.parse(await readFile(metaPath, "utf8")) as {
      url: string;
      sha256: string;
      contentType: string;
    };
    const bytes = await readFile(dataPath);
    if (
      metadata.url === url &&
      metadata.sha256 === digest(bytes) &&
      bytes.length &&
      metadata.contentType.startsWith("image/")
    ) {
      return { bytes, contentType: metadata.contentType };
    }
  } catch {
    // Missing or interrupted cache entries are downloaded again.
  }
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const response = await fetch(new URL(url).href, { signal: AbortSignal.timeout(45000) });
      const contentType = response.headers.get("content-type")?.split(";")[0] ?? "";
      if (!response.ok || !contentType.startsWith("image/"))
        throw new Error(`HTTP ${response.status}, ${contentType}`);
      const bytes = Buffer.from(await response.arrayBuffer());
      if (!bytes.length) throw new Error("Empty image.");
      await mkdir(cacheDirectory, { recursive: true });
      const temporaryPath = `${dataPath}.${randomUUID()}.tmp`;
      await writeFile(temporaryPath, bytes);
      await rename(temporaryPath, dataPath);
      await writeFile(metaPath, JSON.stringify({ url, contentType, sha256: digest(bytes) }));
      return { bytes, contentType };
    } catch (error) {
      if (attempt === 3)
        throw new Error(`Could not download ${url} after three attempts.`, { cause: error });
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
  if (client.config().projectId !== "youin7wv" || client.config().dataset !== "production") {
    throw new Error("Expected the Rock Productions production dataset.");
  }
  const fixture = JSON.parse(
    await readFile(new URL("../imports/locations.json", import.meta.url), "utf8"),
  ) as LocationSource;
  const source = validateLocationSource(fixture);
  const query = `*[_type == "location" && !(_id in path("versions.**"))]{
    _id, name, sourceUrl, sortOrder, categories, image,
    "asset": image.asset->{_id, metadata{dimensions{width, height}}}
  }`;
  const pending = planLocationImport(source, await client.fetch<ExistingLocation[]>(query));
  console.log(
    JSON.stringify({
      mode: apply ? "apply" : "dry-run",
      source: source.length,
      create: pending.length,
      existing: source.length - pending.length,
    }),
  );
  if (!pending.length) {
    console.log(
      "All source locations already exist. Preserved published content and drafts without changes.",
    );
    return;
  }

  // Verify all full-size downloads before uploading assets or creating any records.
  const downloads = new Map<string, Download>();
  for (let index = 0; index < pending.length; index += 4) {
    await Promise.all(
      pending.slice(index, index + 4).map(async (entry) => {
        downloads.set(entry.sourceUrl, await downloadImage(entry.sourceUrl));
      }),
    );
    if (downloads.size % 20 === 0 || downloads.size === pending.length)
      console.log(`Verified ${downloads.size}/${pending.length} original photographs.`);
  }
  if (!apply) return;

  const assets = new Map<string, string>();
  // Asset uploads are independent and deduplicated by Sanity's content hashes.
  for (let index = 0; index < pending.length; index += 4) {
    await Promise.all(
      pending.slice(index, index + 4).map(async (entry) => {
        const download = downloads.get(entry.sourceUrl)!;
        const asset = await client.assets.upload("image", download.bytes, {
          filename: decodeURIComponent(new URL(entry.sourceUrl).pathname.split("/").pop()!),
          contentType: download.contentType,
          source: {
            id: entry.sourceUrl,
            name: "rockproductionsmalta.com",
            url: new URL(entry.sourceUrl).href,
          },
        });
        assets.set(entry.sourceUrl, asset._id);
      }),
    );
    if (assets.size % 20 === 0 || assets.size === pending.length)
      console.log(`Uploaded ${assets.size}/${pending.length} photographs.`);
  }

  // Preserve any records or drafts an editor created while the assets were uploading.
  const stillPending = planLocationImport(source, await client.fetch<ExistingLocation[]>(query));
  if (stillPending.some((entry) => !assets.has(entry.sourceUrl))) {
    throw new Error("Locations changed during the import; rerun to build a fresh plan.");
  }
  const transaction = client.transaction();
  for (const entry of stillPending)
    transaction.create(buildLocationDocument(entry, assets.get(entry.sourceUrl)!));
  // Ordinary location IDs are generated by Sanity. All records become visible together.
  if (stillPending.length) await transaction.commit({ visibility: "sync" });

  const records = await client.fetch<ExistingLocation[]>(query);
  if (planLocationImport(source, records).length)
    throw new Error("Some source locations are missing after import.");
  for (const entry of stillPending) {
    const record = records.find(
      (item) => item.sourceUrl === entry.sourceUrl && !item._id.startsWith("drafts."),
    )!;
    const expected = buildLocationDocument(entry, assets.get(entry.sourceUrl)!);
    if (
      record.name !== expected.name ||
      record.sortOrder !== expected.sortOrder ||
      !isDeepStrictEqual(record.categories, expected.categories) ||
      !isDeepStrictEqual(record.image, expected.image)
    ) {
      throw new Error(`Imported location differs from its source: ${entry.name}`);
    }
  }
  console.log(
    JSON.stringify({
      status: "complete",
      verified: source.length,
      created: stillPending.length,
      skipped: source.length - stillPending.length,
    }),
  );
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Location import failed.");
  process.exitCode = 1;
});
