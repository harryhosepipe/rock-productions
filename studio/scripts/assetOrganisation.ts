export interface OrganisableDocument {
  /** Published ID; drafts and release versions are folded into it. */
  id: string;
  title: string | null;
  format: string | null;
  slug: string | null;
}

export interface OrganisableAsset {
  _id: string;
  tagIds: string[];
  folderId: string | null;
  /** Published IDs of the documents of the chosen type that use this image. */
  documentIds: string[];
}

/** The published ID for a draft (`drafts.x`) or release version (`versions.r.x`). */
export function publishedId(id: string) {
  if (id.startsWith("drafts.")) return id.slice("drafts.".length);
  if (id.startsWith("versions.")) return id.split(".").slice(2).join(".");
  return id;
}

/**
 * A readable, unique name per document for tags and folders. Repeated titles gain the
 * document's format when that tells them apart, otherwise its URL name.
 */
export function documentLabels(documents: OrganisableDocument[]) {
  const title = (document: OrganisableDocument) => document.title?.trim() || document.id;
  const count = (values: string[]) => {
    const counts = new Map<string, number>();
    for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
    return counts;
  };
  const titles = count(documents.map(title));
  const withFormat = (document: OrganisableDocument) =>
    document.format?.trim() ? `${title(document)} — ${document.format.trim()}` : null;
  const formatted = count(documents.flatMap((document) => withFormat(document) ?? []));

  const labels = new Map<string, string>();
  for (const document of documents) {
    const base = title(document);
    const byFormat = withFormat(document);
    labels.set(
      document.id,
      titles.get(base) === 1
        ? base
        : byFormat && formatted.get(byFormat) === 1
          ? byFormat
          : `${base} (${document.slug?.trim() || document.id})`,
    );
  }
  const values = [...labels.values()];
  if (new Set(values.map((value) => value.toLowerCase())).size !== values.length)
    throw new Error("Document names are still ambiguous after adding formats and URL names.");
  return labels;
}

/** Lookup key for a top-level folder, or a subfolder of it. Names compare case-insensitively. */
export function folderKey(parent: string, child: string | null = null) {
  return JSON.stringify([parent.toLowerCase(), child?.toLowerCase() ?? null]);
}

export interface AssetPlan {
  assetId: string;
  addTagNames: string[];
  folder: { parent: string; child: string | null } | null;
}

/**
 * What to add to each image. Tags are only ever added. An image is only filed if it is in
 * no folder yet; images in another folder, or used by several documents when filing per
 * document, are reported instead.
 */
export function planAssets(
  assets: OrganisableAsset[],
  labels: Map<string, string>,
  options: {
    tag?: string;
    folder?: string;
    each: boolean;
    tagIdByName: Map<string, string>;
    folderIdByKey: Map<string, string>;
  },
) {
  const plans: AssetPlan[] = [];
  const inOtherFolder: string[] = [];
  const sharedByDocuments: string[] = [];

  for (const asset of assets) {
    const names = asset.documentIds.map((id) => labels.get(id) ?? id);
    // --each splits whatever was requested by document: name tags only alongside --tag.
    const wanted = options.tag ? [options.tag, ...(options.each ? names : [])] : [];
    const addTagNames = [...new Set(wanted)].filter((name) => {
      const id = options.tagIdByName.get(name.toLowerCase());
      return !id || !asset.tagIds.includes(id);
    });

    let folder: AssetPlan["folder"] = null;
    if (options.folder) {
      const child = options.each ? (names.length === 1 ? names[0] : undefined) : null;
      if (child === undefined) sharedByDocuments.push(asset._id);
      else {
        const targetId = options.folderIdByKey.get(folderKey(options.folder, child));
        if (!asset.folderId) folder = { parent: options.folder, child };
        else if (asset.folderId !== targetId) inOtherFolder.push(asset._id);
      }
    }
    if (addTagNames.length || folder) plans.push({ assetId: asset._id, addTagNames, folder });
  }
  return { plans, inOtherFolder, sharedByDocuments };
}
