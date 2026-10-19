import { expect, test } from "vite-plus/test";
import {
  homePageDestinations,
  validateHomePageDestination,
  validateWebPageUrl,
  sitePages,
  validateSitePage,
} from "./navigationLink";
import { websiteSettingsInitialValue } from "./websiteSettings";

test.each(sitePages)("accepts the internal website page $title", ({ value }) => {
  expect(validateSitePage(value)).toBe(true);
});

test.each([undefined, "", "/work/", "unknown"])(
  "rejects an unknown internal website page: %s",
  (value) => {
    expect(validateSitePage(value)).toContain("Choose a page");
  },
);

test.each(homePageDestinations)("accepts the home page destination $title", ({ value }) => {
  expect(validateHomePageDestination(value)).toBe(true);
});

test.each([undefined, "", "#work", "missing-section"])(
  "rejects an unknown home page destination: %s",
  (value) => {
    expect(validateHomePageDestination(value)).toContain("Choose a section");
  },
);

test.each([
  "https://rockproductionsmalta.com/aboutus.html",
  "http://example.com",
  "https://example.com/work?category=film#project",
])("accepts a complete web page link: %s", (value) => {
  expect(validateWebPageUrl(value)).toBe(true);
});

test.each([
  undefined,
  "",
  "/work",
  "#work",
  "www.example.com",
  "https:example.com",
  "https://",
  "https://invalid host.com",
  "javascript:alert(1)",
  "mailto:info@example.com",
  "data:text/html,hello",
])("rejects an incomplete or unsupported web link: %s", (value) => {
  expect(validateWebPageUrl(value)).toContain("full web page link");
});

test("starter menu destinations are valid", () => {
  for (const link of websiteSettingsInitialValue.mainNavigation) {
    const result =
      link.destinationType === "page"
        ? validateSitePage(link.page)
        : link.destinationType === "section"
          ? validateHomePageDestination(
              "section" in link && typeof link.section === "string" ? link.section : undefined,
            )
          : validateWebPageUrl(link.externalUrl);
    expect(result).toBe(true);
  }
});
