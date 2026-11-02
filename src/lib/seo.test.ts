import { evaluate, parse } from "groq-js";
import { expect, test } from "vite-plus/test";
import type { ContactDetails, WebsiteSettings } from "./homepage";
import type { SanityImage } from "./images";
import { organizationData, pageSeo } from "./seo";
import { plainText, searchDescription, searchTitle, summarize } from "./searchText";
import { SITEMAP_QUERY, sitemapEntries, type SitemapData } from "./sitemap";

const image = (id: string): SanityImage => ({
  alt: id,
  asset: { _id: id, url: `https://cdn.sanity.io/${id}.jpg`, width: 1200, height: 800 },
});
const settings = {
  siteName: "Rock Productions",
  defaultTitle: "Rock Productions — Your vision. Our island.",
  defaultDescription: "Full-service film, photo and TV production in Malta.",
  sharingImage: image("default"),
  hideWebsiteFromSearch: null,
  logo: null,
} as unknown as WebsiteSettings;

test("custom search text wins, then page text, then the website defaults", () => {
  expect(searchTitle(" Custom title ", "About", settings)).toBe("Custom title");
  expect(searchTitle("", "About", settings)).toBe("About — Rock Productions");
  expect(searchTitle(null, undefined, settings)).toBe(settings.defaultTitle);
  expect(searchDescription(" Custom ", "Page text", settings)).toBe("Custom");
  expect(searchDescription(null, "Page   text", settings)).toBe("Page text");
  expect(searchDescription(null, "", settings)).toBe(settings.defaultDescription);
});

test("page text is shortened at a word boundary and Portable Text is read as plain text", () => {
  const long = `${"Malta production ".repeat(15)}end`;
  const summary = summarize(long);
  expect(summary.length).toBeLessThanOrEqual(160);
  // The cut falls between whole words.
  expect(summary).toMatch(/\w…$/);
  expect(long.startsWith(summary.slice(0, -1))).toBe(true);
  expect(long[summary.length - 1]).toBe(" ");
  expect(
    plainText([
      { children: [{ text: "Benefit from " }, { text: "incentives" }] },
      { children: [{ text: "in Malta." }] },
    ]),
  ).toBe("Benefit from incentives in Malta.");
});

test("sharing images and search visibility fall back from the page to the website", () => {
  const page = pageSeo(settings, { sharingImage: null }, { name: "Boden", image: image("cover") });
  expect(page).toMatchObject({ title: "Boden — Rock Productions", noindex: false });
  expect(page.image?.asset._id).toBe("cover");
  expect(pageSeo(settings, { sharingImage: image("custom") }).image?.asset._id).toBe("custom");
  expect(pageSeo(settings, null).image?.asset._id).toBe("default");
  expect(pageSeo(settings, { hideFromSearch: true }).noindex).toBe(true);
  expect(pageSeo({ ...settings, hideWebsiteFromSearch: true }, null).noindex).toBe(true);
});

test("organization data lists only HTTPS profiles and cannot close its script element", () => {
  const contact = {
    email: "info@example.com",
    primaryPhone: "+356 2735 9999",
    address: { streetAddress: "67 Marina Street", country: "Malta" },
    instagramUrl: "https://www.instagram.com/rock/",
    facebookUrl: "javascript:alert(1)",
    xUrl: null,
  } as unknown as ContactDetails;
  const json = organizationData(
    { ...settings, siteName: "</script><b>" },
    contact,
    new URL("https://rock.example"),
  );
  expect(json).not.toContain("</script>");
  const data = JSON.parse(json) as { name: string; sameAs: string[]; url: string };
  expect(data.name).toBe("</script><b>");
  expect(data.sameAs).toEqual(["https://www.instagram.com/rock/"]);
  expect(data.url).toBe("https://rock.example/");
  expect(json).not.toContain('"logo"');
  const withLogo = JSON.parse(
    organizationData(
      settings,
      contact,
      new URL("https://rock.example"),
      "https://rock.example/_astro/logo.svg",
    ),
  ) as { logo: string };
  expect(withLogo.logo).toBe("https://rock.example/_astro/logo.svg");
});

test("the sitemap lists public pages, projects and directors, and omits hidden ones", async () => {
  const asset = {
    _id: "photo",
    _type: "sanity.imageAsset",
    url: "https://cdn.sanity.io/photo.jpg",
    metadata: { dimensions: { width: 800, height: 600 } },
  };
  const cover = { asset: { _type: "reference", _ref: "photo" } };
  const project = { _type: "project", title: "Boden", coverImage: cover };
  const director = { _type: "director", name: "Greg", portrait: cover };
  const result = await evaluate(parse(SITEMAP_QUERY), {
    dataset: [
      asset,
      { _id: "websiteSettings", _type: "websiteSettings" },
      { _id: "aboutPage", _type: "aboutPage", hideFromSearch: true },
      { _id: "workPage", _type: "workPage", _updatedAt: "2026-10-01T00:00:00Z" },
      { ...project, _id: "boden", slug: { current: "boden" } },
      { ...project, _id: "hidden", slug: { current: "hidden" }, hideFromSearch: true },
      { ...project, _id: "drafts.boden", slug: { current: "draft" } },
      { ...director, _id: "greg", slug: { current: "greg-bray" } },
    ],
    params: { ids: ["aboutPage", "workPage", "homePage"] },
  });
  const data = (await result.get()) as SitemapData;

  const paths = sitemapEntries(data).map((entry) => entry.path);
  expect(paths).toContain("/work/motion/");
  expect(paths).toContain("/locations/");
  expect(paths).toContain("/work/boden/");
  expect(paths).toContain("/directors/greg-bray/");
  expect(paths).not.toContain("/about/");
  expect(paths).not.toContain("/work/hidden/");
  expect(paths).not.toContain("/work/draft/");
  expect(sitemapEntries(data).find((entry) => entry.path === "/work/")?.updatedAt).toBe(
    "2026-10-01T00:00:00Z",
  );
  expect(sitemapEntries({ ...data, hideWebsite: true })).toEqual([]);
});
