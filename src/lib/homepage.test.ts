import { evaluate, parse } from "groq-js";
import { expect, test } from "vite-plus/test";
import {
  HOMEPAGE_QUERY,
  navigationHref,
  safeHref,
  siteHref,
  type HomePage,
  type WebsiteSettings,
} from "./homepage";

const image = { alt: "A campaign photograph", asset: { _type: "reference", _ref: "photo" } };
const dataset = [
  {
    _id: "homePage",
    _type: "homePage",
    work: {
      projects: [
        { _ref: "second" },
        { _ref: "unpublished" },
        { _ref: "first" },
        { _ref: "no-photo" },
      ],
    },
    locations: {
      featuredLocations: [
        { _key: "published", caption: "A real location", location: { _ref: "location" } },
        { _key: "unpublished", caption: "A missing location", location: { _ref: "missing" } },
      ],
    },
  },
  {
    _id: "photo",
    _type: "sanity.imageAsset",
    url: "https://cdn.sanity.io/images/youin7wv/production/photo.jpg",
    metadata: { dimensions: { width: 1200, height: 800 } },
  },
  {
    _id: "first",
    _type: "project",
    title: "First",
    sourceUrl: "https://example.com/first",
    slug: { current: "first" },
    coverImage: image,
  },
  {
    _id: "second",
    _type: "project",
    title: "Second",
    slug: { current: "second" },
    coverImage: image,
  },
  {
    _id: "no-photo",
    _type: "project",
    title: "Missing image",
    sourceUrl: "https://example.com/missing",
  },
  { _id: "drafts.unpublished", _type: "project", title: "Draft", coverImage: image },
  { _id: "location", _type: "location", name: "A real location", image },
];

async function queryHome() {
  const result = await evaluate(parse(HOMEPAGE_QUERY), { dataset });
  return ((await result.get()) as { home: HomePage }).home;
}

test("resolves featured projects in the editor's order and excludes unresolved references or missing images", async () => {
  const home = await queryHome();
  expect(home.work.projects.map((project) => project.title)).toEqual(["Second", "First"]);
  expect(home.work.projects[0]?.coverImage.asset).toMatchObject({ width: 1200, height: 800 });
});

test("uses the same internal campaign URLs as the portfolio", async () => {
  const home = await queryHome();
  expect(home.work.projects.map((project) => project.url)).toEqual([
    "/work/second/",
    "/work/first/",
  ]);
});

test("keeps location captions attached to their photographs and omits unresolved locations", async () => {
  const home = await queryHome();
  expect(home.locations.featuredLocations).toMatchObject([
    {
      caption: "A real location",
      location: { name: "A real location", image: { alt: "A campaign photograph" } },
    },
  ]);
  expect(home.locations.featuredLocations).toHaveLength(1);
});

test("resolves the shared published website logo and its intrinsic dimensions", async () => {
  const result = await evaluate(parse(HOMEPAGE_QUERY), {
    dataset: [
      ...dataset,
      { _id: "websiteSettings", _type: "websiteSettings", logo: image },
      {
        _id: "drafts.websiteSettings",
        _type: "websiteSettings",
        logo: { asset: { _ref: "unpublished-logo" } },
      },
    ],
  });
  const { settings } = (await result.get()) as { settings: WebsiteSettings };
  expect(settings.logo?.asset).toEqual({
    _id: "photo",
    url: "https://cdn.sanity.io/images/youin7wv/production/photo.jpg",
    width: 1200,
    height: 800,
  });
});

test("allows existing website settings without a logo to use the original artwork", async () => {
  const result = await evaluate(parse(HOMEPAGE_QUERY), {
    dataset: [...dataset, { _id: "websiteSettings", _type: "websiteSettings" }],
  });
  const { settings } = (await result.get()) as { settings: WebsiteSettings };
  expect(settings.logo).toBeNull();
});

test("keeps existing About menu and service links on the new site", () => {
  expect(
    navigationHref({
      label: "About",
      destinationType: "external",
      section: null,
      externalUrl: "https://rockproductionsmalta.com/aboutus.html",
    }),
  ).toBe("/about/");
  expect(
    navigationHref({
      label: "About",
      destinationType: "page",
      page: "about",
      section: null,
      externalUrl: null,
    }),
  ).toBe("/about/");
  expect(
    siteHref("https://www.rockproductionsmalta.com/aboutus.html?from=home#behind-the-scenes"),
  ).toBe("/about/?from=home#behind-the-scenes");
  expect(siteHref("https://example.com/aboutus.html")).toBe("https://example.com/aboutus.html");
  expect(siteHref("https://rockproductionsmalta.com/contactrock.html")).toBe("/#contact");
  expect(siteHref("https://rockproductionsmalta.com/contactrock.html#budgetform")).toBe(
    "/#contact",
  );
});

test("keeps Services page and legacy links on the new site", () => {
  expect(
    navigationHref({
      label: "Services",
      destinationType: "section",
      section: "services",
      externalUrl: null,
    }),
  ).toBe("/services/");
  expect(
    navigationHref({
      label: "Services",
      destinationType: "page",
      page: "services",
      section: null,
      externalUrl: null,
    }),
  ).toBe("/services/");
  expect(
    siteHref("https://www.rockproductionsmalta.com/services.html?from=home#service-list-title"),
  ).toBe("/services/?from=home#service-list-title");
  expect(siteHref("https://example.com/services.html")).toBe("https://example.com/services.html");
});

test("CMS links render only web, email, phone, and on-site addresses", () => {
  expect(safeHref("https://www.instagram.com/rock/")).toBe("https://www.instagram.com/rock/");
  expect(safeHref("mailto:info@example.com")).toBe("mailto:info@example.com");
  expect(safeHref("tel:+35627359999")).toBe("tel:+35627359999");
  expect(safeHref("/work/")).toBe("/work/");
  expect(safeHref("#contact")).toBe("#contact");
  for (const unsafe of [
    "javascript:alert(1)",
    " JavaScript:alert(1)",
    "data:text/html,hi",
    "//evil.example",
    "",
    null,
  ]) {
    expect(safeHref(unsafe)).toBe("#");
  }
  expect(siteHref("javascript:alert(1)")).toBe("#");
});
