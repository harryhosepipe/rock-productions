import { randomUUID } from "node:crypto";
import { writeFile } from "node:fs/promises";
import { getCliClient } from "sanity/cli";
import {
  documentLabels,
  folderKey,
  planAssets,
  publishedId,
  type OrganisableAsset,
  type OrganisableDocument,
} from "./assetOrganisation";

// Tags images, or files them in a folder, for sanity-plugin-media, based on which
// document type uses them.
// Preview: vp exec --filter @rock-productions/studio sanity exec scripts/organiseAssets.ts --with-user-token -- --type=location --tag=Locations --folder=Locations
// Per document: add --each to file each image in a subfolder of --folder named after its
//          document, e.g. Projects/Coca-Cola, and, with --tag, also tag it with that name.
// Apply:   append --apply
// Tags are only ever added. An image can be in only one folder: images already in another
// folder, or used by several documents when filing per document, are reported and left alone.

const client = getCliClient({ apiVersion: "2026-10-16" }).withConfig({
  perspective: "raw",
  useCdn: false,
});
if (client.config().projectId !== "youin7wv" || client.config().dataset !== "production")
  throw new Error("Expected the Rock Productions production dataset.");

// Use --name=value: `sanity exec` reorders space-separated arguments that share a value.
const argument = (name: string) => {
  const match = process.argv.find((item) => item.startsWith(`--${name}=`));
  if (!match) {
    if (process.argv.includes(`--${name}`)) throw new Error(`Use --${name}=<value>.`);
    return undefined;
  }
  const value = match.slice(name.length + 3).trim();
  if (!value) throw new Error(`Pass --${name}=<value>.`);
  return value;
};
const documentType = argument("type");
const tagName = argument("tag");
const folderName = argument("folder");
const each = process.argv.includes("--each");
const apply = process.argv.includes("--apply");
if (!documentType) throw new Error("Pass --type=<document type>.");
if (!tagName && !folderName) throw new Error("Pass --tag=<name>, --folder=<name>, or both.");

type Tag = { _id: string; name: string };
type Folder = { _id: string; name: string; parentId: string | null };

const load = () =>
  client.fetch<{
    documents: (OrganisableDocument & { _id: string })[];
    assets: (Omit<OrganisableAsset, "documentIds"> & { documentIds: string[] })[];
    tags: Tag[];
    folders: Folder[];
  }>(
    // Raw perspective: published documents, drafts, and release versions all count as usage.
    `{
      "documents": *[_type == $documentType]{_id, "title": coalesce(title, name), format, "slug": slug.current},
      "assets": *[_type == "sanity.imageAsset" && count(*[_type == $documentType && references(^._id)]) > 0]{
        _id, "tagIds": coalesce(opt.media.tags[]._ref, []), "folderId": opt.media.folder._ref,
        "documentIds": *[_type == $documentType && references(^._id)]._id
      },
      "tags": *[_type == "media.tag"]{_id, "name": name.current},
      "folders": *[_type == "media.folder"]{_id, name, "parentId": parent._ref}
    }`,
    { documentType },
  );

const lower = (value: string) => value.toLowerCase();
function indexes(tags: Tag[], folders: Folder[]) {
  const tagIdByName = new Map<string, string>();
  for (const tag of tags) {
    if (tagIdByName.has(lower(tag.name)))
      throw new Error(`More than one "${tag.name}" tag exists. Merge them first.`);
    tagIdByName.set(lower(tag.name), tag._id);
  }
  const folderById = new Map(folders.map((folder) => [folder._id, folder]));
  const folderIdByKey = new Map<string, string>();
  for (const folder of folders) {
    const parent = folder.parentId ? folderById.get(folder.parentId) : undefined;
    if (folder.parentId && (!parent || parent.parentId)) continue; // Only two levels are used.
    const key = parent ? folderKey(parent.name, folder.name) : folderKey(folder.name);
    if (folderIdByKey.has(key)) throw new Error(`More than one folder matches ${key}.`);
    folderIdByKey.set(key, folder._id);
  }
  return { tagIdByName, folderIdByKey };
}

function prepare(data: Awaited<ReturnType<typeof load>>) {
  // Fold drafts and versions into one document, preferring the published title.
  const documents = new Map<string, OrganisableDocument>();
  for (const document of [...data.documents].sort((a, b) => b._id.length - a._id.length)) {
    const id = publishedId(document._id);
    if (!documents.has(id) || document._id === id)
      documents.set(id, {
        id,
        title: document.title,
        format: document.format,
        slug: document.slug,
      });
  }
  const labels = documentLabels([...documents.values()]);
  const assets = data.assets.map((asset) => ({
    ...asset,
    documentIds: [...new Set(asset.documentIds.map(publishedId))],
  }));
  return { documents, labels, assets, ...indexes(data.tags, data.folders) };
}

const data = await load();
const state = prepare(data);
if (!state.documents.size) throw new Error(`No "${documentType}" documents found. Check --type.`);
const options = { tag: tagName, folder: folderName, each, ...state };
const { plans, inOtherFolder, sharedByDocuments } = planAssets(state.assets, state.labels, options);

const newTags = [...new Set(plans.flatMap((plan) => plan.addTagNames))].filter(
  (name) => !state.tagIdByName.has(lower(name)),
);
// Missing folders, parents before subfolders.
const newFolders = new Map<string, { parent: string; child: string | null }>();
for (const plan of plans) {
  if (!plan.folder) continue;
  for (const folder of [
    { parent: plan.folder.parent, child: null },
    ...(plan.folder.child ? [plan.folder] : []),
  ]) {
    const key = folderKey(folder.parent, folder.child);
    if (!state.folderIdByKey.has(key)) newFolders.set(key, folder);
  }
}
const folderLabel = (folder: { parent: string; child: string | null }) =>
  folder.child ? `${folder.parent} › ${folder.child}` : folder.parent;

console.log(
  JSON.stringify(
    {
      mode: apply ? "apply" : "dry-run",
      documentType,
      documents: state.documents.size,
      images: state.assets.length,
      imagesToUpdate: plans.length,
      tagsToAdd: plans.reduce((total, plan) => total + plan.addTagNames.length, 0),
      imagesToFile: plans.filter((plan) => plan.folder).length,
      newTags,
      newFolders: [...newFolders.values()].map(folderLabel),
      skippedInOtherFolder: inOtherFolder,
      skippedSharedByDocuments: sharedByDocuments,
      renamedForUniqueness: [...state.documents.values()]
        .filter((document) => state.labels.get(document.id) !== document.title?.trim())
        .map((document) => state.labels.get(document.id)),
    },
    null,
    1,
  ),
);

if (apply && plans.length) {
  const label = [documentType, tagName && `tag-${tagName}`, folderName && `folder-${folderName}`]
    .concat(each ? ["each"] : [])
    .filter(Boolean)
    .join("-")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-");
  const backup = `/tmp/rock-${label}-before.json`;
  const planned = new Set(plans.map((plan) => plan.assetId));
  await writeFile(
    backup,
    JSON.stringify(
      data.assets.filter((asset) => planned.has(asset._id)),
      null,
      2,
    ),
  );

  // Create missing tags and folders first, parents before subfolders.
  let setup = client.transaction();
  for (const name of newTags) {
    const _id = `media-tag-${randomUUID()}`;
    state.tagIdByName.set(lower(name), _id);
    setup = setup.create({ _id, _type: "media.tag", name: { _type: "slug", current: name } });
  }
  for (const [key, folder] of newFolders) {
    const _id = `media.folder.${randomUUID()}`;
    state.folderIdByKey.set(key, _id);
    const parentId = folder.child ? state.folderIdByKey.get(folderKey(folder.parent)) : undefined;
    setup = setup.create({
      _id,
      _type: "media.folder",
      name: folder.child ?? folder.parent,
      ...(parentId && { parent: { _ref: parentId, _type: "reference", _weak: true } }),
    });
  }
  if (newTags.length || newFolders.size) await setup.commit();

  const reference = (_ref: string) => ({ _ref, _type: "reference" as const, _weak: true as const });
  const revisions = new Map(
    (
      await client.fetch<{ _id: string; _rev: string }[]>(`*[_id in $ids]{_id, _rev}`, {
        ids: [...planned],
      })
    ).map((asset) => [asset._id, asset._rev]),
  );
  // Small batches keep each transaction well within API limits.
  for (let start = 0; start < plans.length; start += 100) {
    let transaction = client.transaction();
    for (const plan of plans.slice(start, start + 100))
      transaction = transaction.patch(plan.assetId, (patch) => {
        let next = patch
          .ifRevisionId(revisions.get(plan.assetId) ?? "")
          .setIfMissing({ opt: {} })
          .setIfMissing({ "opt.media": {} });
        if (plan.addTagNames.length)
          next = next.setIfMissing({ "opt.media.tags": [] }).append(
            "opt.media.tags",
            plan.addTagNames.map((name) => ({
              _key: randomUUID(),
              ...reference(state.tagIdByName.get(lower(name))!),
            })),
          );
        if (plan.folder)
          next = next.set({
            "opt.media.folder": reference(
              state.folderIdByKey.get(folderKey(plan.folder.parent, plan.folder.child))!,
            ),
          });
        return next;
      });
    await transaction.commit();
  }

  // A second plan over the saved data must have nothing left to do.
  const after = prepare(await load());
  const remaining = planAssets(after.assets, after.labels, { ...options, ...after });
  if (remaining.plans.length)
    throw new Error(`${remaining.plans.length} images were not fully updated. See ${backup}.`);
  console.log(JSON.stringify({ updated: plans.length, backup }));
}
