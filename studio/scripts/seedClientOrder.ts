import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { LexoRank } from "lexorank";
import { getCliClient } from "sanity/cli";

interface ClientDocument {
  _id: string;
  _rev: string;
  name: string;
  orderRank?: string;
  [key: string]: unknown;
}

const client = getCliClient({ apiVersion: "2026-10-16" }).withConfig({
  perspective: "raw",
  useCdn: false,
});
if (client.config().projectId !== "youin7wv" || client.config().dataset !== "production") {
  throw new Error("Expected the Rock Productions production dataset.");
}
const apply = process.argv.includes("--apply");
const names = JSON.parse(
  await readFile(new URL("../imports/clientOrder.json", import.meta.url), "utf8"),
) as string[];
if (!names.length || new Set(names).size !== names.length) {
  throw new Error("Expected a nonempty client order with unique names.");
}
const records = await client.fetch<ClientDocument[]>(
  '*[_type == "client" && !(_id in path("versions.**"))]',
);
const identities = new Map<string, string>();
for (const record of records) {
  const id = record._id.replace(/^drafts\./, "");
  if (!names.includes(record.name)) throw new Error(`Unlisted client: ${record.name}`);
  if (identities.has(record.name) && identities.get(record.name) !== id) {
    throw new Error(`Multiple clients named ${record.name}.`);
  }
  identities.set(record.name, id);
}
for (const name of names) {
  if (!identities.has(name)) throw new Error(`Client not found: ${name}`);
}
let rank = LexoRank.middle();
const ranks = new Map(
  names.map((name) => {
    rank = rank.genNext().genNext();
    return [name, rank.toString()];
  }),
);
const pending = records.filter((record) => record.orderRank !== ranks.get(record.name));
console.log(
  JSON.stringify({
    mode: apply ? "apply" : "dry-run",
    clients: identities.size,
    update: pending.length,
    first: names.slice(0, 15),
  }),
);
if (apply && pending.length) {
  const backup = join(await mkdtemp(join(tmpdir(), "rock-client-order-")), "before.json");
  await writeFile(backup, JSON.stringify(pending, null, 2), { mode: 0o600 });
  console.log(`Saved previous client documents to ${backup}`);
  let transaction = client.transaction();
  for (const record of pending) {
    transaction = transaction.patch(record._id, (patch) =>
      patch.ifRevisionId(record._rev).set({ orderRank: ranks.get(record.name)! }),
    );
  }
  await transaction.commit({ visibility: "sync" });
  const saved = await client.fetch<ClientDocument[]>("*[_id in $ids]", {
    ids: pending.map((record) => record._id),
  });
  const content = ({ _rev, _updatedAt, orderRank: _orderRank, ...document }: ClientDocument) =>
    JSON.stringify(Object.entries(document).sort(([a], [b]) => a.localeCompare(b)));
  for (const before of pending) {
    const after = saved.find((record) => record._id === before._id);
    if (
      !after ||
      after.orderRank !== ranks.get(before.name) ||
      content(before) !== content(after)
    ) {
      throw new Error(`Client order verification failed for ${before.name}.`);
    }
  }
  console.log(`Verified ${saved.length} client ranks; all other client content is unchanged.`);
}
