import { locationCategories, locationTypeLabels } from "./locationCategories";

export interface SearchableLocation {
  _id: string;
  name: string;
  categories: string[];
  description: string | null;
  searchTerms: string[];
  image: { alt: string | null; caption: string | null };
}

export interface LocationFilters {
  query: string;
  types: string[];
}

export function normalizeLocationText(value: string) {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLocaleLowerCase("en")
    .replace(/ħ/g, "h")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

export function locationSearchText(location: SearchableLocation) {
  return normalizeLocationText(
    [
      location.name,
      location.description,
      location.image.alt,
      location.image.caption,
      ...location.searchTerms,
      ...locationTypeLabels(location.categories),
    ]
      .filter(Boolean)
      .join(" "),
  );
}

export function matchesLocation(
  location: SearchableLocation,
  filters: LocationFilters,
  text = locationSearchText(location),
) {
  const terms = normalizeLocationText(filters.query).split(" ").filter(Boolean);
  return (
    terms.every((term) => text.includes(term)) &&
    (filters.types.length === 0 || filters.types.some((type) => location.categories.includes(type)))
  );
}

export function readLocationFilters(url: URL): LocationFilters {
  return {
    query: (url.searchParams.get("q") ?? "").slice(0, 200),
    types: locationCategories
      .filter((category) => url.searchParams.getAll("type").includes(category.value))
      .map((category) => category.value),
  };
}

export function locationFilterUrl(url: URL, filters: LocationFilters, locationId?: string) {
  const next = new URL(url);
  next.searchParams.delete("q");
  next.searchParams.delete("type");
  next.searchParams.delete("location");
  if (filters.query.trim()) next.searchParams.set("q", filters.query.trim());
  for (const category of locationCategories) {
    if (filters.types.includes(category.value)) next.searchParams.append("type", category.value);
  }
  if (locationId) next.searchParams.set("location", locationId);
  return next;
}
