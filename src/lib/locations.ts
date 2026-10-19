import { defineQuery } from "groq";
import { imageFields, type SanityImage } from "./images";
import { getHomepageData } from "./homepage";
import { sanityClient } from "./sanity";
import type { SearchableLocation } from "./locationSearch";

export interface ScoutLocation extends SearchableLocation {
  image: SanityImage & { caption: string | null; credit: string | null };
}

export const LOCATIONS_QUERY = defineQuery(`(*[_type == "location"
  && !(_id in path("drafts.**")) && !(_id in path("versions.**")) && defined(name) && defined(image.asset._ref)]
  | order(coalesce(sortOrder, 2147483647) asc, name asc, _id asc) {
    _id, name, description, "categories": coalesce(categories, []), "searchTerms": coalesce(searchTerms, []),
    image{${imageFields}, caption, credit}
  })[defined(image.asset.url) && image.asset.width > 0 && image.asset.height > 0]`);

export async function getLocationsPageData() {
  const [site, locations] = await Promise.all([
    getHomepageData(),
    sanityClient.fetch<ScoutLocation[]>(LOCATIONS_QUERY),
  ]);
  return { ...site, locations };
}
