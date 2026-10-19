import { evaluate, parse } from "groq-js";
import { expect, test } from "vite-plus/test";
import { LOCATIONS_QUERY, type ScoutLocation } from "./locations";
import {
  locationFilterUrl,
  locationSearchText,
  matchesLocation,
  readLocationFilters,
  type SearchableLocation,
} from "./locationSearch";
import { navigationHref, siteHref } from "./homepage";

const town: SearchableLocation = {
  _id: "town",
  name: "Ħal-Saflieni courtyard",
  description: "Old limestone walls",
  categories: ["towns", "heritage"],
  searchTerms: ["period"],
  image: { alt: "A courtyard with blue shutters", caption: "Morning light" },
};
const coast: SearchableLocation = {
  _id: "coast",
  name: "Comino beach",
  description: null,
  categories: ["coast"],
  searchTerms: [],
  image: { alt: "Turquoise water and rocky islands", caption: null },
};

test("combines selected location types with OR and search words with AND", () => {
  const filters = { query: "blue limestone", types: ["towns", "coast"] };
  expect(matchesLocation(town, filters)).toBe(true);
  expect(matchesLocation(coast, filters)).toBe(false);
  expect(matchesLocation(town, { query: "", types: ["coast"] })).toBe(false);
  expect(
    [town, coast].filter((item) => matchesLocation(item, { query: "", types: ["towns", "coast"] })),
  ).toHaveLength(2);
});

test("searches descriptions, type labels, captions, and scouting keywords without depending on accents or punctuation", () => {
  for (const query of ["HAL SAFLIENI", "BLUE shutters", "architecture", "morning light", "period"])
    expect(matchesLocation(town, { query, types: [] })).toBe(true);
  expect(matchesLocation(coast, { query: "beach", types: [] })).toBe(true);
  expect(matchesLocation(town, { query: "zzzz", types: [] }, locationSearchText(town))).toBe(false);
});

test("deduplicates valid URL types and ignores unknown filters", () => {
  expect(
    readLocationFilters(
      new URL(
        "https://example.test/locations/?q=blue&type=towns&type=coast&type=unknown&type=coast",
      ),
    ),
  ).toEqual({ query: "blue", types: ["coast", "towns"] });
});

test("shares search, type selection and a stable document reference while preserving unrelated URL state", () => {
  const url = locationFilterUrl(
    new URL("https://example.test/locations/?utm_source=brief&q=old&location=old#location-library"),
    { query: " blue shutters ", types: ["heritage", "towns", "unknown"] },
    "document-id",
  );
  expect(url.searchParams.get("q")).toBe("blue shutters");
  expect(url.searchParams.getAll("type")).toEqual(["towns", "heritage"]);
  expect(url.searchParams.get("location")).toBe("document-id");
  expect(url.searchParams.get("utm_source")).toBe("brief");
  expect(url.hash).toBe("#location-library");
  const reset = locationFilterUrl(url, { query: "", types: [] });
  expect(
    reset.searchParams.has("q") ||
      reset.searchParams.has("type") ||
      reset.searchParams.has("location"),
  ).toBe(false);
});

test("loads published photography in editorial order, resolves crops and credits, and excludes missing assets", async () => {
  const image = {
    asset: { _ref: "photo" },
    alt: "A coastal setting",
    caption: "At dawn",
    credit: "Photographer",
    crop: { left: 0.1, right: 0, top: 0, bottom: 0 },
  };
  const location = { _type: "location", image };
  const value = await evaluate(parse(LOCATIONS_QUERY), {
    dataset: [
      {
        _id: "photo",
        _type: "sanity.imageAsset",
        url: "https://cdn.sanity.io/photo.jpg",
        metadata: { dimensions: { width: 1200, height: 800 } },
      },
      { ...location, _id: "second", name: "Second", sortOrder: 2 },
      { ...location, _id: "first", name: "First", sortOrder: 1, searchTerms: ["water"] },
      { ...location, _id: "drafts.hidden", name: "Draft" },
      { ...location, _id: "versions.release.hidden", name: "Release" },
      { ...location, _id: "no-asset", name: "Missing", image: { asset: { _ref: "missing" } } },
      { ...location, _id: "unnamed" },
    ],
  });
  const locations = (await value.get()) as ScoutLocation[];
  expect(locations.map((item) => item._id)).toEqual(["first", "second"]);
  expect(locations[0]).toMatchObject({
    searchTerms: ["water"],
    categories: [],
    image: { credit: "Photographer", crop: { left: 0.1 }, asset: { width: 1200 } },
  });
  expect(locations[1]?.searchTerms).toEqual([]);
});

test("routes the new navbar destination and original homepage location link locally", () => {
  expect(
    navigationHref({
      label: "Locations",
      destinationType: "page",
      page: "locations",
      section: null,
      externalUrl: null,
    }),
  ).toBe("/locations/");
  expect(
    siteHref("https://rockproductionsmalta.com/locationsrock.html?q=coast#location-library"),
  ).toBe("/locations/?q=coast#location-library");
});
