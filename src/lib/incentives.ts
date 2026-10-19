import { defineQuery } from "groq";
import { escapeHTML, toHTML, type PortableTextComponents } from "@portabletext/to-html";
import { sanityClient } from "./sanity";
import { getHomepageData, siteHref } from "./homepage";
import { imageFields, type SanityImage } from "./images";

export interface IncentivesPageContent {
  title: string;
  heading: string;
  body: {
    _type: "block";
    _key: string;
    style: "normal";
    children: { _type: "span"; _key: string; text: string; marks: string[] }[];
    markDefs: { _type: "link"; _key: string; href: string }[];
  }[];
  searchTitle: string | null;
  searchDescription: string | null;
  sharingImage: SanityImage | null;
}

const components: Partial<PortableTextComponents> = {
  marks: {
    link: ({ children, value }) => {
      if (typeof value?.href !== "string") return children;
      try {
        const url = new URL(value.href);
        if (!["https:", "http:"].includes(url.protocol)) return children;
        return `<a href="${escapeHTML(siteHref(value.href))}">${children}</a>`;
      } catch {
        return children;
      }
    },
  },
};

export function renderIncentivesBody(body: IncentivesPageContent["body"]) {
  return toHTML(body ?? [], { components });
}

export const INCENTIVES_QUERY =
  defineQuery(`*[_id == "incentivesPage" && _type == "incentivesPage"][0]{
  title, heading, body[]{_type, _key, style, children[]{_type, _key, text, marks}, markDefs[]{_type, _key, href}},
  searchTitle, searchDescription, sharingImage{${imageFields}}
}`);

export async function getIncentivesPageData() {
  const [site, content] = await Promise.all([
    getHomepageData(),
    sanityClient.fetch<IncentivesPageContent | null>(INCENTIVES_QUERY),
  ]);
  if (!content)
    throw new Error("Publish the Incentives page in Sanity before building the website.");
  return { ...site, content };
}
