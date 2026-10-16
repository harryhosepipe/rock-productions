import { locationCategories } from "../locationCategories";

export interface SourceLocation {
  sourceUrl: string;
  thumbnailUrl: string;
  name: string;
  alt: string;
  categories: string[];
  sortOrder: number;
  credit?: string;
}

export interface LocationSource {
  sourcePageUrl: string;
  locations: SourceLocation[];
}

export interface ExistingLocation {
  _id: string;
  name?: string;
  sourceUrl?: string;
  sortOrder?: number;
  categories?: string[];
  image?: { alt?: string; credit?: string; asset?: { _ref?: string } };
  asset?: { _id: string; metadata?: { dimensions?: { width?: number; height?: number } } };
}

const sourceIdentity = (url: string) => new URL(url).href;

export function validateLocationSource(source: LocationSource) {
  if (
    source.sourcePageUrl !== "https://rockproductionsmalta.com/locationsrock.html" ||
    !source.locations?.length
  ) {
    throw new Error("The location source page is missing or unexpected.");
  }
  const urls = new Set<string>();
  const orders = new Set<number>();
  const categories = new Set(locationCategories.map((category) => category.value));
  for (const entry of source.locations) {
    if (
      !entry.name?.trim() ||
      !entry.alt?.trim() ||
      !Number.isInteger(entry.sortOrder) ||
      entry.sortOrder < 1 ||
      orders.has(entry.sortOrder)
    ) {
      throw new Error("A location name, image description, or unique listing order is missing.");
    }
    for (const value of [entry.sourceUrl, entry.thumbnailUrl]) {
      const url = new URL(value);
      if (
        url.origin !== "https://rockproductionsmalta.com" ||
        !url.pathname.startsWith("/wp-content/uploads/")
      ) {
        throw new Error(`Unexpected location image source: ${value}`);
      }
    }
    const identity = sourceIdentity(entry.sourceUrl);
    if (urls.has(identity)) throw new Error("Duplicate source location photograph.");
    if (
      !Array.isArray(entry.categories) ||
      entry.categories.some((value) => !categories.has(value)) ||
      new Set(entry.categories).size !== entry.categories.length
    ) {
      throw new Error(`Invalid location categories: ${entry.name}`);
    }
    urls.add(identity);
    orders.add(entry.sortOrder);
  }
  if (source.locations.some((entry, index) => entry.sortOrder !== index + 1)) {
    throw new Error("Location listing order must match the source gallery order.");
  }
  return source.locations;
}

export function planLocationImport(source: SourceLocation[], existing: ExistingLocation[]) {
  return source.filter((entry) => {
    const found = existing.filter(
      (record) =>
        record.sourceUrl && sourceIdentity(record.sourceUrl) === sourceIdentity(entry.sourceUrl),
    );
    const identities = new Set(found.map((record) => record._id.replace(/^drafts\./, "")));
    if (identities.size > 1) throw new Error(`Multiple location documents match ${entry.name}.`);
    if (!found.length) return true;
    if (
      !found.every(
        (record) =>
          record.name?.trim() &&
          record.image?.alt?.trim() &&
          record.image.asset?._ref &&
          record.asset?._id &&
          (record.asset.metadata?.dimensions?.width ?? 0) > 0 &&
          (record.asset.metadata?.dimensions?.height ?? 0) > 0,
      )
    ) {
      throw new Error(`Existing location needs review before importing: ${entry.name}`);
    }
    return false;
  });
}

export function buildLocationDocument(entry: SourceLocation, assetId: string) {
  if (!assetId.startsWith("image-")) throw new Error("Expected a Sanity image asset.");
  return {
    _type: "location",
    name: entry.name,
    sourceUrl: entry.sourceUrl,
    sortOrder: entry.sortOrder,
    categories: entry.categories,
    image: {
      _type: "image",
      alt: entry.alt,
      ...(entry.credit ? { credit: entry.credit } : {}),
      asset: { _type: "reference", _ref: assetId },
    },
  };
}
