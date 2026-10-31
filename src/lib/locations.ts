import { defineQuery } from "groq";
import { imageFields, type SanityImage } from "./images";
import { getHomepageData } from "./homepage";
import { sanityClient } from "./sanity";
import { getPageSeo } from "./seo";
import type { SearchableLocation } from "./locationSearch";
import { locationCategories } from "./locationCategories";
import { selectLocationHighlights, type LocationHighlightData } from "./locationHighlights";
export {
  selectLocationHighlights,
  type LocationHighlight,
  type LocationHighlightData,
} from "./locationHighlights";

export interface ScoutLocation extends SearchableLocation {
  image: SanityImage & { caption: string | null; credit: string | null };
}

export const LOCATION_HIGHLIGHTS_QUERY = defineQuery(`{
  "selections": *[_id == "homePage" && _type == "homePage"][0].locations.categoryImages{
    ${locationCategories.map(({ value }) => `${value}->{_id, _type, categories, name, image{${imageFields}, caption, credit}}`).join(",\n")}
  },
  "categories": $categories[]{
  title, value,
  "locations": (*[_type == "location" && ^.value in categories
    && !(_id in path("drafts.**")) && !(_id in path("versions.**"))
    && defined(name) && defined(image.asset._ref)]
    | order(coalesce(sortOrder, 2147483647) asc, name asc, _id asc) {
      _id, name, image{${imageFields}, caption, credit}
    })[defined(image.asset.url) && image.asset.width > 0 && image.asset.height > 0][0...${locationCategories.length}]
  }
}`);

export async function getLocationHighlights() {
  const { categories, selections } = await sanityClient.fetch<LocationHighlightData>(
    LOCATION_HIGHLIGHTS_QUERY,
    {
      categories: locationCategories,
    },
  );
  return selectLocationHighlights(categories, selections);
}

export const LOCATIONS_QUERY = defineQuery(`(*[_type == "location"
  && !(_id in path("drafts.**")) && !(_id in path("versions.**")) && defined(name) && defined(image.asset._ref)]
  | order(coalesce(sortOrder, 2147483647) asc, name asc, _id asc) {
    _id, name, description, "categories": coalesce(categories, []), "searchTerms": coalesce(searchTerms, []),
    image{${imageFields}, caption, credit}
  })[defined(image.asset.url) && image.asset.width > 0 && image.asset.height > 0]`);

export async function getLocationsPageData() {
  const [site, locations, pageSearch] = await Promise.all([
    getHomepageData(),
    sanityClient.fetch<ScoutLocation[]>(LOCATIONS_QUERY),
    getPageSeo("locationsPage"),
  ]);
  return { ...site, locations, pageSearch };
}
