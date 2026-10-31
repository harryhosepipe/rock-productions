import { defineQuery } from "groq";
import { imageFields, type SanityImage } from "./images";
import { sanityClient } from "./sanity";
import type { ContactDetails, WebsiteSettings } from "./homepage";
import { searchDescription, searchTitle } from "./searchText";

// Every page editor in Studio shares these "Search & sharing" fields.
export const seoFields = /* groq */ `searchTitle, searchDescription, hideFromSearch,
  sharingImage{${imageFields}}`;

export interface SeoContent {
  searchTitle?: string | null;
  searchDescription?: string | null;
  hideFromSearch?: boolean | null;
  sharingImage?: SanityImage | null;
}

export interface PageSeo {
  title: string;
  description: string;
  image: SanityImage | null;
  noindex: boolean;
}

export interface SeoFallback {
  /** Shown before the website name when there is no custom title. Omit to use the default title. */
  name?: string | null;
  /** Page copy summarized when there is no custom description. */
  description?: unknown;
  image?: SanityImage | null;
}

export function pageSeo(
  settings: WebsiteSettings,
  seo: SeoContent | null | undefined,
  fallback: SeoFallback = {},
): PageSeo {
  return {
    title: searchTitle(seo?.searchTitle, fallback.name, settings),
    description: searchDescription(seo?.searchDescription, fallback.description, settings),
    image:
      [seo?.sharingImage, fallback.image, settings.sharingImage].find((image) => image?.asset) ??
      null,
    noindex: Boolean(settings.hideWebsiteFromSearch || seo?.hideFromSearch),
  };
}

export const PAGE_SEO_QUERY = defineQuery(`*[_id == $id && _type == $id][0]{${seoFields}}`);

/** Pages whose Studio editor only holds search settings; unpublished settings use the fallbacks. */
export function getPageSeo(id: "locationsPage" | "directorsPage") {
  return sanityClient.fetch<SeoContent | null>(PAGE_SEO_QUERY, { id });
}

/** Structured data that lets search engines show the business name, contact details, and profiles. */
export function organizationData(settings: WebsiteSettings, contact: ContactDetails, site: URL) {
  const { address } = contact;
  const profiles = [
    contact.instagramUrl,
    contact.facebookUrl,
    contact.xUrl,
    contact.pinterestUrl,
    contact.tiktokUrl,
  ].filter((url): url is string => Boolean(url && url.startsWith("https://")));
  const data = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: settings.siteName,
    url: new URL("/", site).href,
    description: settings.defaultDescription,
    email: contact.email,
    telephone: contact.primaryPhone,
    ...(settings.logo?.asset?.url ? { logo: settings.logo.asset.url } : {}),
    ...(address && Object.values(address).some(Boolean)
      ? {
          address: {
            "@type": "PostalAddress",
            streetAddress: address.streetAddress,
            addressLocality: address.locality,
            postalCode: address.postalCode,
            addressCountry: address.country,
          },
        }
      : {}),
    ...(profiles.length ? { sameAs: profiles } : {}),
  };
  // Escape "<" so CMS text cannot close the surrounding script element.
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
