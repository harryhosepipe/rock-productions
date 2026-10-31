import { defineQuery } from "groq";
import { sanityClient } from "./sanity";
import { getHomepageData } from "./homepage";
import { seoFields, type SeoContent } from "./seo";

export interface ServicesPageContent extends SeoContent {
  title: string;
  approachHeading: string;
  approachText: string;
  servicesHeading: string;
  servicesIntroduction: string;
  services: { _key: string; title: string }[];
}

export const SERVICES_QUERY = defineQuery(`*[_id == "servicesPage" && _type == "servicesPage"][0]{
  title, approachHeading, approachText, servicesHeading, servicesIntroduction,
  services[]{_key, title}, ${seoFields}
}`);

export async function getServicesPageData() {
  const [site, content] = await Promise.all([
    getHomepageData(),
    sanityClient.fetch<ServicesPageContent | null>(SERVICES_QUERY),
  ]);
  if (!content) throw new Error("Publish the Services page in Sanity before building the website.");
  return { ...site, content };
}
