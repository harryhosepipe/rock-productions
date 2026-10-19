import { evaluate, parse } from "groq-js";
import { expect, test } from "vite-plus/test";
import { DIRECTORS_QUERY, validateDirectorRoutes, type Director } from "./directors";
import { directorHref } from "./directorPaths";
import { navigationHref, siteHref } from "./homepage";

const asset = {
  _id: "portrait",
  _type: "sanity.imageAsset",
  url: "https://cdn.sanity.io/portrait.jpg",
  metadata: { dimensions: { width: 800, height: 600 } },
};
const image = {
  asset: { _type: "reference", _ref: "portrait" },
  alt: "Director portrait",
  crop: { left: 0.1, right: 0, top: 0, bottom: 0 },
  hotspot: { x: 0.6, y: 0.5, width: 0.2, height: 0.2 },
};
const director = {
  _id: "director",
  _type: "director",
  name: "First Director",
  slug: { current: "first-director" },
  portrait: image,
  sortOrder: 1,
  reels: [{ _key: "film", title: "Film", url: "https://vimeo.com/123", coverImage: image }],
};

test("lists published profiles in editorial order and resolves portrait and film framing", async () => {
  const result = await evaluate(parse(DIRECTORS_QUERY), {
    dataset: [
      asset,
      director,
      { ...director, _id: "second", name: "Second", slug: { current: "second" }, sortOrder: 2 },
      { ...director, _id: "drafts.hidden" },
      { ...director, _id: "versions.release.hidden" },
      { ...director, _id: "missing-portrait", portrait: null },
      { ...director, _id: "missing-slug", slug: null },
      {
        ...director,
        _id: "unnumbered",
        name: "Alphabetically first",
        slug: { current: "unnumbered" },
        sortOrder: null,
      },
    ],
  });
  const directors = (await result.get()) as Director[];
  expect(directors.map((item) => item._id)).toEqual(["director", "second", "unnumbered"]);
  expect(directors[0]?.portrait).toMatchObject({ ...image, asset: { width: 800, height: 600 } });
  expect(directors[0]?.reels[0]?.coverImage).toMatchObject({
    crop: image.crop,
    hotspot: image.hotspot,
  });
});

test("rejects invalid and duplicate director routes", () => {
  expect(() => directorHref("../escape")).toThrow();
  expect(() => directorHref("index")).toThrow();
  expect(() => validateDirectorRoutes([{ slug: "same" }, { slug: "same" }] as Director[])).toThrow(
    "Duplicate",
  );
});

test("keeps Directors menu and legacy links on this website", () => {
  expect(
    navigationHref({
      label: "Directors",
      destinationType: "page",
      page: "directors",
      section: null,
      externalUrl: null,
    }),
  ).toBe("/directors/");
  expect(siteHref("https://www.rockproductionsmalta.com/directorsrock.html?from=home#main")).toBe(
    "/directors/?from=home#main",
  );
  expect(siteHref("https://rockproductionsmalta.com/directorsrock/greg-bray.html")).toBe(
    "/directorsrock/greg-bray.html",
  );
  expect(siteHref("https://example.com/directorsrock.html")).toBe(
    "https://example.com/directorsrock.html",
  );
});
