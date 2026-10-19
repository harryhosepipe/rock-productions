import { defineQuery } from "groq";
import { sanityClient } from "./sanity";
import { getHomepageData, type ContentLink } from "./homepage";
import { imageFields, type SanityImage } from "./images";

export interface AboutPageContent {
  title: string;
  sections: {
    _key: string;
    heading: string;
    text: string;
    image: (SanityImage & { linkUrl: string | null }) | null;
    link: ContentLink | null;
  }[];
  galleryHeading: string;
  galleryIntroduction: string | null;
  gallery: (SanityImage & { _key: string; caption: string | null })[];
  searchTitle: string | null;
  searchDescription: string | null;
  sharingImage: SanityImage | null;
}

export const ABOUT_QUERY = defineQuery(`*[_id == "aboutPage" && _type == "aboutPage"][0]{
  title, sections[]{_key, heading, text, image{${imageFields}, linkUrl}, link{label, url}},
  galleryHeading, galleryIntroduction,
  "gallery": gallery[defined(asset->url)]{${imageFields}, _key, caption},
  searchTitle, searchDescription, sharingImage{${imageFields}}
}`);

export async function getAboutPageData() {
  const [site, content] = await Promise.all([
    getHomepageData(),
    sanityClient.fetch<AboutPageContent | null>(ABOUT_QUERY),
  ]);
  if (!content) throw new Error("Publish the About page in Sanity before building the website.");
  return { ...site, content };
}
