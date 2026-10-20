import { defineQuery } from "groq";
import { locationCategories } from "./locationCategories";
import { selectLocationHighlights, type LocationHighlight } from "../src/lib/locationHighlights";
import { matchesLocation } from "../src/lib/locationSearch";

export type LocationPickerItem = LocationHighlight["location"] & {
  _type: "location";
  categories: string[];
  description: string | null;
  searchTerms: string[];
};

export type CategoryImageReferences = Record<string, unknown>;

export const LOCATION_PICKER_QUERY = defineQuery(`(*[_type == "location"
  && !(_id in path("drafts.**")) && !(_id in path("versions.**"))
  && defined(name) && defined(image.asset._ref)]
  | order(coalesce(sortOrder, 2147483647) asc, name asc, _id asc) {
    _id, _type, name, description,
    "categories": coalesce(categories, []), "searchTerms": coalesce(searchTerms, []),
    image{alt, caption, credit, crop, hotspot, asset->{
      _id, url, "width": metadata.dimensions.width, "height": metadata.dimensions.height
    }}
  })[defined(image.asset.url) && image.asset.width > 0 && image.asset.height > 0]`);

export function locationPickerHighlights(
  locations: LocationPickerItem[],
  references: CategoryImageReferences = {},
) {
  const byId = new Map(locations.map((location) => [location._id, location]));
  const selections = Object.fromEntries(
    locationCategories.map(({ value }) => {
      const reference = references[value];
      const id =
        reference && typeof reference === "object" && "_ref" in reference
          ? reference._ref
          : undefined;
      return [value, typeof id === "string" ? (byId.get(id) ?? null) : null];
    }),
  );
  const candidates = locationCategories.map((category) => ({
    ...category,
    locations: locations
      .filter((location) => location.categories.includes(category.value))
      .slice(0, locationCategories.length),
  }));
  return selectLocationHighlights(candidates, selections);
}

export function locationPickerResults(
  locations: LocationPickerItem[],
  category: string,
  query: string,
) {
  return locations.filter((location) => matchesLocation(location, { query, types: [category] }));
}
