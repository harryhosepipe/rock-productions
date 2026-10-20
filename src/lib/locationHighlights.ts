import type { SanityImage } from "./images";

export interface LocationHighlight {
  title: string;
  value: string;
  location: {
    _id: string;
    name: string;
    image: SanityImage & { caption: string | null; credit: string | null };
  };
}

interface LocationHighlightCandidates {
  title: string;
  value: string;
  locations: LocationHighlight["location"][];
}

type LocationHighlightSelection = LocationHighlight["location"] & {
  _type: string;
  categories: string[] | null;
};

export interface LocationHighlightData {
  categories: LocationHighlightCandidates[];
  selections: Record<string, LocationHighlightSelection | null> | null;
}

function validSelection(
  selection: LocationHighlightSelection | null | undefined,
  category: string,
) {
  return (
    selection?._type === "location" &&
    !selection._id.startsWith("drafts.") &&
    !selection._id.startsWith("versions.") &&
    selection.categories?.includes(category) &&
    Boolean(selection.name && selection.image?.asset?.url) &&
    selection.image.asset.width > 0 &&
    selection.image.asset.height > 0
  );
}

export function selectLocationHighlights(
  categories: LocationHighlightCandidates[],
  selections: LocationHighlightData["selections"] = null,
): LocationHighlight[] {
  const selected = new Map(
    categories.flatMap(({ value }) => {
      const selection = selections?.[value];
      return selection && validSelection(selection, value) ? [[value, selection] as const] : [];
    }),
  );
  // Reserve chosen photographs before filling empty categories automatically.
  const usedImages = new Set([...selected.values()].map((item) => item.image.asset._id));
  return categories.flatMap(({ title, value, locations }) => {
    // Prefer a different photograph for each category while retaining editorial order.
    const location =
      selected.get(value) ??
      locations.find((item) => !usedImages.has(item.image.asset._id)) ??
      locations[0];
    if (!location) return [];
    usedImages.add(location.image.asset._id);
    return [{ title, value, location }];
  });
}
