import { readFile } from "node:fs/promises";
import { getCliClient } from "sanity/cli";

interface SourceClient {
  name: string;
  alt: string;
  sourceUrl: string;
}

interface ExistingClient {
  _id: string;
  name?: string;
  sourceUrl?: string;
  logo?: { alt?: string; asset?: { _ref?: string } };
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

  const { clients: source } = JSON.parse(
    await readFile(new URL("../imports/clients.json", import.meta.url), "utf8"),
  ) as { clients: SourceClient[] };
  if (!source.length) throw new Error("The source client list is empty.");
  const names = new Set<string>();
  const urls = new Set<string>();
  for (const entry of source) {
    const name = normalizeName(entry.name);
    const url = new URL(entry.sourceUrl);
    if (!name || !entry.alt.trim() || names.has(name) || urls.has(entry.sourceUrl)) {
      throw new Error(`Missing or duplicate source content: ${entry.name}`);
    }
    if (
      url.origin !== "https://rockproductionsmalta.com" ||
      !url.pathname.startsWith("/wp-content/uploads/")
    ) {
      throw new Error(`Unexpected logo source: ${entry.sourceUrl}`);
    }
    names.add(name);
    urls.add(entry.sourceUrl);
  }

  const query = `*[_type == "client" && !(_id in path("versions.**"))]{
    _id, name, sourceUrl, logo,
    "asset": logo.asset->{_id, metadata{dimensions{width, height}}}
  }`;
  const existing = await client.fetch<ExistingClient[]>(query);
  const matches = (entry: SourceClient, records: ExistingClient[]) =>
    records.filter(
      (record) =>
        record.sourceUrl === entry.sourceUrl ||
        (record.name && normalizeName(record.name) === normalizeName(entry.name)),
    );
  const pending: SourceClient[] = [];
  for (const entry of source) {
    const found = matches(entry, existing);
    const identities = new Set(found.map((record) => record._id.replace(/^drafts\./, "")));
    if (identities.size > 1) throw new Error(`Multiple existing clients match ${entry.name}.`);
    if (!found.length) pending.push(entry);
    else if (
      !found.every((record) => record.name?.trim() && record.logo?.alt?.trim() && record.asset?._id)
    ) {
      throw new Error(`Existing client needs review before importing: ${entry.name}`);
    }
  }

  console.log(
    JSON.stringify({
      mode: apply ? "apply" : "dry-run",
      source: source.length,
      create: pending.length,
      existing: source.length - pending.length,
    }),
  );

  // Download every pending logo before making any changes to Sanity.
  const downloads = new Map<string, { bytes: Buffer; contentType: string }>();
  for (const entry of pending) {
    const response = await fetch(entry.sourceUrl, { signal: AbortSignal.timeout(30000) });
    const contentType = response.headers.get("content-type")?.split(";")[0] ?? "";
    if (!response.ok || !contentType.startsWith("image/")) {
      throw new Error(`Could not download ${entry.name}: HTTP ${response.status}, ${contentType}`);
    }
    const bytes = Buffer.from(await response.arrayBuffer());
    if (!bytes.length) throw new Error(`Empty logo for ${entry.name}.`);
    downloads.set(entry.sourceUrl, { bytes, contentType });
  }
  console.log(`Verified ${downloads.size} source logo downloads.`);
  if (!apply) return;

  const transaction = client.transaction();
  for (const [index, entry] of pending.entries()) {
    const download = downloads.get(entry.sourceUrl)!;
    const asset = await client.assets.upload("image", download.bytes, {
      filename: new URL(entry.sourceUrl).pathname.split("/").pop(),
      contentType: download.contentType,
      source: { id: entry.sourceUrl, name: "rockproductionsmalta.com", url: entry.sourceUrl },
    });
    transaction.create({
      _type: "client",
      name: entry.name,
      sourceUrl: entry.sourceUrl,
      logo: { _type: "image", alt: entry.alt, asset: { _type: "reference", _ref: asset._id } },
    });
    if ((index + 1) % 10 === 0 || index === pending.length - 1) {
      console.log(`Uploaded ${index + 1}/${pending.length} logos.`);
    }
  }
  // Sanity assigns ordinary document IDs. Commit all new client records together.
  if (pending.length) await transaction.commit({ visibility: "sync" });

  const records = await client.fetch<ExistingClient[]>(query);
  for (const entry of source) {
    const found = matches(entry, records);
    const identities = new Set(found.map((record) => record._id.replace(/^drafts\./, "")));
    if (
      identities.size !== 1 ||
      !found.every(
        (record) =>
          record.name?.trim() &&
          record.logo?.alt?.trim() &&
          record.asset?.metadata?.dimensions?.width &&
          record.asset.metadata.dimensions.height,
      )
    ) {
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
  console.error(error instanceof Error ? error.message : "Client import failed.");
  process.exitCode = 1;
});
