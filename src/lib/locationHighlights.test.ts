import { evaluate, parse } from "groq-js";
import { expect, test } from "vite-plus/test";
import {
  LOCATION_HIGHLIGHTS_QUERY,
  selectLocationHighlights,
  type LocationHighlightData,
} from "./locations";

test("showcases each populated category with distinct published photos in editorial order", async () => {
  const photo = {
    _id: "photo",
    _type: "sanity.imageAsset",
    url: "https://cdn.sanity.io/photo.jpg",
    metadata: { dimensions: { width: 1200, height: 800 } },
  };
  const location = {
    _type: "location",
    name: "Harbour terrace",
    categories: ["leisure", "harbours"],
    image: { asset: { _ref: "photo" }, alt: "A terrace overlooking the harbour" },
  };
  const categories = [
    { title: "Pools & terraces", value: "leisure" },
    { title: "Harbours & boats", value: "harbours" },
    { title: "Coast & beaches", value: "coast" },
    { title: "Empty category", value: "empty" },
  ];
  const result = await evaluate(parse(LOCATION_HIGHLIGHTS_QUERY), {
    params: { categories },
    dataset: [
      photo,
      { ...photo, _id: "boats" },
      { ...photo, _id: "broken-photo", metadata: { dimensions: { width: 0, height: 800 } } },
      { ...location, _id: "terrace", sortOrder: 2 },
      { ...location, _id: "drafts.terrace", sortOrder: 0 },
      { ...location, _id: "versions.release.terrace", sortOrder: 0 },
      { ...location, _id: "unnamed", name: null, sortOrder: 0 },
      { ...location, _id: "missing-asset", sortOrder: 0, image: { asset: { _ref: "missing" } } },
      { ...location, _id: "broken", sortOrder: 0, image: { asset: { _ref: "broken-photo" } } },
      {
        ...location,
        _id: "harbour",
        name: "Fishing boats",
        sortOrder: 3,
        categories: ["harbours"],
        image: {
          asset: { _ref: "boats" },
          alt: "Fishing boats moored in the harbour",
          crop: { left: 0.1, right: 0, top: 0, bottom: 0 },
          hotspot: { x: 0.6, y: 0.5, width: 0.2, height: 0.2 },
        },
      },
      // A category with only a shared image should remain represented.
      { ...location, _id: "coast", categories: ["coast"] },
    ],
  });
  const { categories: candidates, selections } = (await result.get()) as LocationHighlightData;
  expect(candidates[0]?.locations.map((item) => item._id)).toEqual(["terrace"]);
  const highlights = selectLocationHighlights(candidates, selections);
  expect(highlights.map(({ value, location: item }) => [value, item._id])).toEqual([
    ["leisure", "terrace"],
    ["harbours", "harbour"],
    ["coast", "coast"],
  ]);
  expect(highlights[1]?.location.image).toMatchObject({
    alt: "Fishing boats moored in the harbour",
    crop: { left: 0.1 },
    hotspot: { x: 0.6 },
    asset: { width: 1200, height: 800 },
  });
});

test("leaves an empty location library empty", () => {
  expect(selectLocationHighlights([])).toEqual([]);
  expect(selectLocationHighlights([{ title: "Coast", value: "coast", locations: [] }])).toEqual([]);
});

test("uses the client's published choice even outside the automatic shortlist, preserving crop and alt text", async () => {
  const image = {
    asset: { _ref: "asset" },
    alt: "Chosen coastal scene",
    crop: { left: 0.2, right: 0, top: 0, bottom: 0 },
  };
  const result = await evaluate(parse(LOCATION_HIGHLIGHTS_QUERY), {
    params: { categories: [{ title: "Coast & beaches", value: "coast" }] },
    dataset: [
      {
        _id: "homePage",
        _type: "homePage",
        locations: { categoryImages: { coast: { _ref: "chosen" } } },
      },
      {
        _id: "asset",
        _type: "sanity.imageAsset",
        url: "https://cdn.sanity.io/chosen.jpg",
        metadata: { dimensions: { width: 1200, height: 800 } },
      },
      ...Array.from({ length: 10 }, (_, index) => ({
        _id: `auto-${index}`,
        _type: "location",
        name: `Automatic ${index}`,
        sortOrder: index,
        categories: ["coast"],
        image,
      })),
      {
        _id: "chosen",
        _type: "location",
        name: "Chosen coast",
        sortOrder: 50,
        categories: ["coast"],
        image,
      },
    ],
  });
  const data = (await result.get()) as LocationHighlightData;
  expect(data.categories[0]?.locations.some(({ _id }) => _id === "chosen")).toBe(false);
  expect(selectLocationHighlights(data.categories, data.selections)[0]?.location).toMatchObject({
    _id: "chosen",
    image: { alt: "Chosen coastal scene", crop: { left: 0.2 } },
  });
});

test("reserves explicitly selected photos before making automatic choices for earlier categories", () => {
  const shared = {
    _id: "shared",
    _type: "location",
    name: "Harbour terrace",
    categories: ["leisure", "harbours"],
    image: {
      alt: "Harbour terrace",
      caption: null,
      credit: null,
      asset: {
        _id: "shared-photo",
        url: "https://cdn.sanity.io/shared.jpg",
        width: 1200,
        height: 800,
      },
    },
  };
  const alternative = {
    ...shared,
    _id: "pool",
    name: "Pool",
    image: { ...shared.image, asset: { ...shared.image.asset, _id: "pool-photo" } },
  };
  const candidates = [
    { title: "Pools & terraces", value: "leisure", locations: [shared, alternative] },
    { title: "Harbours & boats", value: "harbours", locations: [shared] },
  ];
  expect(
    selectLocationHighlights(candidates, { harbours: shared }).map(({ location }) => location._id),
  ).toEqual(["pool", "shared"]);
  // Explicit choices take precedence even if the client deliberately reuses a photograph.
  expect(
    selectLocationHighlights(candidates, { leisure: shared, harbours: shared }).map(
      ({ location }) => location._id,
    ),
  ).toEqual(["shared", "shared"]);
});

test.each([
  "missing",
  "draft",
  "version",
  "wrong-category",
  "wrong-type",
  "missing-image",
  "invalid-dimensions",
])("falls back to a valid category photo when the saved choice is %s", async (condition) => {
  const photo = {
    _id: "photo",
    _type: "sanity.imageAsset",
    url: "https://cdn.sanity.io/photo.jpg",
    metadata: { dimensions: { width: condition === "invalid-dimensions" ? 0 : 1200, height: 800 } },
  };
  const referenceId =
    condition === "draft"
      ? "drafts.chosen"
      : condition === "version"
        ? "versions.release.chosen"
        : "chosen";
  const result = await evaluate(parse(LOCATION_HIGHLIGHTS_QUERY), {
    params: { categories: [{ title: "Coast", value: "coast" }] },
    dataset: [
      {
        _id: "homePage",
        _type: "homePage",
        locations: { categoryImages: { coast: { _ref: referenceId } } },
      },
      photo,
      { ...photo, _id: "good-photo", metadata: { dimensions: { width: 1200, height: 800 } } },
      {
        _id: "fallback",
        _type: "location",
        name: "Fallback",
        categories: ["coast"],
        image: { asset: { _ref: "good-photo" } },
      },
      ...(condition === "missing"
        ? []
        : [
            {
              _id: referenceId,
              _type: condition === "wrong-type" ? "project" : "location",
              name: "Chosen",
              categories: condition === "wrong-category" ? ["towns"] : ["coast"],
              image: { asset: { _ref: condition === "missing-image" ? "missing-asset" : "photo" } },
            },
          ]),
    ],
  });
  const data = (await result.get()) as LocationHighlightData;
  expect(selectLocationHighlights(data.categories, data.selections)[0]?.location._id).toBe(
    "fallback",
  );
});
