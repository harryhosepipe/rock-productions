import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { getCliClient } from "sanity/cli";
import { validateVideoUrl } from "../schemaTypes/director";

interface SourceDirector {
  name: string;
  nationality: string;
  role: string;
  sortOrder: number;
  sourceUrl: string;
  portraitUrl: string;
  alt: string;
  biography: string;
  reels: { title: string; url: string }[];
}

interface ExistingDirector {
  _id: string;
  name?: string;
  nationality?: string;
  role?: string;
  sourceUrl?: string;
  portrait?: { alt?: string };
  asset?: { _id: string; metadata?: { dimensions?: { width: number; height: number } } };
}

const normalizeName = (name: string) => name.normalize("NFKC").trim().toLowerCase();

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
  ) as { directors: SourceDirector[] };
  if (!source.length) throw new Error("The source director list is empty.");
  const names = new Set<string>();
  const urls = new Set<string>();
  const orders = new Set<number>();
  for (const entry of source) {
    const name = normalizeName(entry.name);
    const profile = new URL(entry.sourceUrl);
    const portrait = new URL(entry.portraitUrl);
    if (
      !name ||
      !entry.nationality.trim() ||
      !entry.role.trim() ||
      !entry.alt.trim() ||
      !entry.biography.trim() ||
      names.has(name) ||
      urls.has(entry.sourceUrl) ||
      !Number.isInteger(entry.sortOrder) ||
      entry.sortOrder < 1 ||
      orders.has(entry.sortOrder)
    ) {
      throw new Error(`Missing or duplicate source content: ${entry.name}`);
    }
    if (
      profile.origin !== "https://rockproductionsmalta.com" ||
      !profile.pathname.startsWith("/directorsrock/") ||
      portrait.origin !== profile.origin ||
      !portrait.pathname.startsWith("/wp-content/uploads/")
    ) {
      throw new Error(`Unexpected source URL for ${entry.name}.`);
    }
    const reelUrls = new Set<string>();
    for (const reel of entry.reels) {
      if (
        !reel.title.trim() ||
        !reel.url ||
        validateVideoUrl(reel.url) !== true ||
        reelUrls.has(reel.url)
      ) {
        throw new Error(`Invalid or duplicate reel for ${entry.name}: ${reel.url}`);
      }
      reelUrls.add(reel.url);
    }
    names.add(name);
    urls.add(entry.sourceUrl);
    orders.add(entry.sortOrder);
  }

  const query = `*[_type == "director" && !(_id in path("versions.**"))]{
    _id, name, nationality, role, sourceUrl, portrait,
    "asset": portrait.asset->{_id, metadata{dimensions{width, height}}}
  }`;
  const matches = (entry: SourceDirector, records: ExistingDirector[]) =>
    records.filter(
      (record) =>
        record.sourceUrl === entry.sourceUrl ||
        (record.name && normalizeName(record.name) === normalizeName(entry.name)),
    );
  const complete = (record: ExistingDirector) =>
    Boolean(
      record.name?.trim() &&
      record.nationality?.trim() &&
      record.role?.trim() &&
      record.portrait?.alt?.trim() &&
      record.asset?.metadata?.dimensions?.width &&
      record.asset.metadata.dimensions.height,
    );
  const existing = await client.fetch<ExistingDirector[]>(query);
  const pending: SourceDirector[] = [];
  for (const entry of source) {
    const found = matches(entry, existing);
    const identities = new Set(found.map((record) => record._id.replace(/^drafts\./, "")));
    if (identities.size > 1) throw new Error(`Multiple existing directors match ${entry.name}.`);
    if (!found.length) pending.push(entry);
    else if (!found.every(complete))
      throw new Error(`Existing director needs review: ${entry.name}`);
  }
  console.log(
    JSON.stringify({
      mode: apply ? "apply" : "dry-run",
      source: source.length,
      create: pending.length,
      existing: source.length - pending.length,
      reels: source.reduce((count, entry) => count + entry.reels.length, 0),
    }),
  );

  // Verify all pending downloads before changing the dataset.
  const downloads = new Map<string, { bytes: Buffer; contentType: string }>();
  for (const entry of pending) {
    const response = await fetch(entry.portraitUrl, { signal: AbortSignal.timeout(30000) });
    const contentType = response.headers.get("content-type")?.split(";")[0] ?? "";
    if (!response.ok || !["image/jpeg", "image/png", "image/webp"].includes(contentType)) {
      throw new Error(`Could not download ${entry.name}: HTTP ${response.status}, ${contentType}`);
    }
    const bytes = Buffer.from(await response.arrayBuffer());
    if (!bytes.length) throw new Error(`Empty portrait for ${entry.name}.`);
    downloads.set(entry.portraitUrl, { bytes, contentType });
  }
  console.log(`Verified ${downloads.size} source portrait downloads.`);
  if (!apply) return;

  const transaction = client.transaction();
  for (const entry of pending) {
    const download = downloads.get(entry.portraitUrl)!;
    const asset = await client.assets.upload("image", download.bytes, {
      filename: new URL(entry.portraitUrl).pathname.split("/").pop(),
      contentType: download.contentType,
      source: { id: entry.portraitUrl, name: "rockproductionsmalta.com", url: entry.portraitUrl },
    });
    transaction.create({
      _type: "director",
      name: entry.name,
      nationality: entry.nationality,
      role: entry.role,
      sortOrder: entry.sortOrder,
      sourceUrl: entry.sourceUrl,
      biography: entry.biography,
      portrait: { _type: "image", alt: entry.alt, asset: { _type: "reference", _ref: asset._id } },
      reels: entry.reels.map((reel) => ({
        _key: randomUUID(),
        _type: "directorReel",
        title: reel.title,
        url: reel.url,
      })),
    });
    console.log(`Uploaded portrait for ${entry.name}.`);
  }
  // Let Sanity assign document IDs; create the complete roster in one transaction.
  if (pending.length) await transaction.commit({ visibility: "sync" });

  const records = await client.fetch<ExistingDirector[]>(query);
  for (const entry of source) {
    const found = matches(entry, records);
    const identities = new Set(found.map((record) => record._id.replace(/^drafts\./, "")));
    if (identities.size !== 1 || !found.every(complete)) {
      throw new Error(`Post-import verification failed for ${entry.name}.`);
    }
  }
  console.log(
    JSON.stringify({
      verified: source.length,
      created: pending.length,
      skipped: source.length - pending.length,
      status: "complete",
    }),
  );
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Director import failed.");
  process.exitCode = 1;
});
