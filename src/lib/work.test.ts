import { evaluate, parse } from "groq-js";
import { expect, test } from "vite-plus/test";
import { filterProjects, WORK_QUERY, type PortfolioProject } from "./work";
import { navigationHref, siteHref } from "./homepage";

const coverImage = { asset: { _ref: "photo" }, alt: "Campaign cover" };
const dataset = [
  { _id: "workPage", _type: "workPage", title: "Work" },
  {
    _id: "photo",
    _type: "sanity.imageAsset",
    url: "https://cdn.sanity.io/images/youin7wv/production/photo.jpg",
    metadata: { dimensions: { width: 1200, height: 800 } },
  },
  {
    _id: "film",
    _type: "project",
    title: "Film",
    categories: ["motion"],
    sortOrder: 1,
    slug: { current: "film" },
    coverImage,
  },
  {
    _id: "both",
    _type: "project",
    title: "Both",
    categories: ["motion", "photo"],
    sortOrder: 2,
    sourceUrl: "https://example.com/both",
    slug: { current: "both" },
    coverImage,
  },
  {
    _id: "stills",
    _type: "project",
    title: "Stills",
    categories: ["photo"],
    sortOrder: 3,
    sourceUrl: "https://example.com/stills",
    slug: { current: "stills" },
    coverImage,
  },
  {
    _id: "uncategorized",
    _type: "project",
    title: "Uncategorized",
    sourceUrl: "https://example.com/uncategorized",
    slug: { current: "uncategorized" },
    coverImage,
  },
  {
    _id: "no-image",
    _type: "project",
    title: "Missing image",
    sortOrder: 1,
    sourceUrl: "https://example.com/missing",
  },
];

async function projects() {
  const result = await evaluate(parse(WORK_QUERY), { dataset });
  return ((await result.get()) as { projects: PortfolioProject[] }).projects;
}

test("lists valid portfolio projects in editorial order, with unordered projects last", async () => {
  expect((await projects()).map((project) => project._id)).toEqual([
    "film",
    "both",
    "stills",
    "uncategorized",
  ]);
});

test("includes a mixed production in both views and keeps uncategorized work in the full portfolio", async () => {
  const all = await projects();
  expect(filterProjects(all, "motion").map((project) => project._id)).toEqual(["film", "both"]);
  expect(filterProjects(all, "photo").map((project) => project._id)).toEqual(["both", "stills"]);
  expect(filterProjects(all, "all")).toHaveLength(4);
});

test("links projects internally even when an original source URL exists", async () => {
  expect((await projects()).map((project) => project.url).slice(0, 2)).toEqual([
    "/work/film/",
    "/work/both/",
  ]);
});

test("routes internal CMS page links to the built website", () => {
  expect(
    navigationHref({
      label: "Work",
      destinationType: "page",
      page: "work",
      section: null,
      externalUrl: null,
    }),
  ).toBe("/work/");
  expect(
    navigationHref({
      label: "Why Malta",
      destinationType: "section",
      section: "why-malta",
      externalUrl: null,
    }),
  ).toBe("/#why-malta");
});

test("moves legacy portfolio links locally while preserving other destinations", () => {
  expect(siteHref("https://rockproductionsmalta.com/work.html")).toBe("/work/");
  expect(siteHref("https://example.com/work.html")).toBe("https://example.com/work.html");
  expect(siteHref("https://rockproductionsmalta.com/work/campaign.html")).toBe(
    "/work/campaign.html",
  );
  expect(siteHref("https://www.rockproductionsmalta.com/work/campaign.html?from=home#film")).toBe(
    "/work/campaign.html?from=home#film",
  );
  expect(siteHref("https://rockproductionsmalta.com/aboutus.html")).toBe("/about/");
});
