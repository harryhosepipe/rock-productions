import { evaluate, parse } from "groq-js";
import { expect, test } from "vite-plus/test";
import {
  LOCATION_HIGHLIGHTS_QUERY,
  selectLocationHighlights,
  type LocationHighlightData,
} from "../src/lib/locations";
import { locationCategories } from "./locationCategories";
import {
  LOCATION_PICKER_QUERY,
  locationPickerHighlights,
  locationPickerResults,
  type LocationPickerItem,
} from "./locationPicker";

const asset = {
  _id: "photo",
  _type: "sanity.imageAsset",
  url: "https://cdn.sanity.io/photo.jpg",
  metadata: { dimensions: { width: 1200, height: 800 } },
};
const location = {
  _id: "shared",
  _type: "location",
  name: "Ħondoq bay",
  categories: ["coast", "harbours"],
  description: "A sheltered cove",
  searchTerms: ["limestone"],
  image: {
    asset: { _ref: "photo" },
    alt: "Boats in turquoise water",
    caption: "Gozo",
    crop: { left: 0.1, right: 0, top: 0, bottom: 0 },
    hotspot: { x: 0.6, y: 0.5, width: 0.2, height: 0.2 },
  },
};
const dataset = [
  asset,
  { ...asset, _id: "other-photo" },
  location,
  {
    ...location,
    _id: "alternative",
    name: "Other beach",
    sortOrder: 2,
    categories: ["coast"],
    image: { ...location.image, asset: { _ref: "other-photo" } },
  },
  { ...location, _id: "drafts.shared", sortOrder: 0 },
  { ...location, _id: "versions.release.shared", sortOrder: 0 },
  { ...location, _id: "missing-image", image: { asset: { _ref: "missing" } } },
  { ...location, _id: "unnamed", name: null },
  { ...location, _id: "no-category", categories: null, searchTerms: null },
];

async function library() {
  return (await (
    await evaluate(parse(LOCATION_PICKER_QUERY), { dataset })
  ).get()) as LocationPickerItem[];
}

test("gallery loads usable published photos in editorial order, with image and search metadata", async () => {
  const photos = await library();
  expect(photos.map(({ _id }) => _id)).toEqual(["alternative", "no-category", "shared"]);
  expect(photos[1]).toMatchObject({ categories: [], searchTerms: [] });
  expect(photos[2]?.image).toMatchObject({
    crop: { left: 0.1 },
    hotspot: { x: 0.6 },
    asset: { width: 1200, height: 800 },
  });
});

test.each([
  {},
  { harbours: { _type: "reference", _ref: "shared" } },
  { coast: { _ref: "shared" }, harbours: { _ref: "shared" } },
  { coast: { _ref: "missing" }, towns: { _ref: "shared" } },
  { coast: { _ref: "drafts.shared" } },
])("Studio previews agree with website selections for %j", async (references) => {
  const data = (await (
    await evaluate(parse(LOCATION_HIGHLIGHTS_QUERY), {
      params: { categories: locationCategories },
      dataset: [
        ...dataset,
        {
          _id: "homePage",
          _type: "homePage",
          locations: { categoryImages: references },
        },
      ],
    })
  ).get()) as LocationHighlightData;
  const summarize = (items: ReturnType<typeof selectLocationHighlights>) =>
    items.map(({ value, location: item }) => ({ value, id: item._id, image: item.image }));
  expect(summarize(locationPickerHighlights(await library(), references))).toEqual(
    summarize(selectLocationHighlights(data.categories, data.selections)),
  );
});

test("gallery search stays inside its category and matches names, descriptions and keywords", async () => {
  const photos = await library();
  expect(
    locationPickerResults(photos, "coast", "hondoq sheltered limestone").map(({ _id }) => _id),
  ).toEqual(["shared"]);
  expect(locationPickerResults(photos, "towns", "hondoq")).toEqual([]);
  expect(locationPickerResults(photos, "coast", "no matches")).toEqual([]);
  expect(locationPickerResults([], "coast", "")).toEqual([]);
});
