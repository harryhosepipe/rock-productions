import { defineQuery } from "groq";
import { sanityClient } from "./sanity";
import { imageFields, type SanityImage } from "./images";
import { projectFilter, projectSummaryFields, type ProjectSummary } from "./projects";
import { seoFields, type SeoContent } from "./seo";
export { imageFields, type SanityImage } from "./images";
export type FeaturedProject = ProjectSummary;

export interface ContentLink {
  label: string;
  url: string;
}

interface SectionCopy {
  eyebrow: string;
  heading: string;
  introduction: string;
}

interface Summary {
  _key: string;
  title: string;
  detail: string;
}

export interface HomePage extends SeoContent {
  enquiryLink: ContentLink;
  hero: SectionCopy & {
    image: SanityImage;
    showreelLink: ContentLink;
    caption: string;
    scrollLabel: string;
  };
  work: SectionCopy & { link: ContentLink; projects: ProjectSummary[] };
  whyMalta: SectionCopy & { benefits: Summary[] };
  map: SectionCopy & { islandsImage: SanityImage; worldImage: SanityImage; caption: string };
  locations: SectionCopy & {
    link: ContentLink;
    featuredLocations: {
      _key: string;
      caption: string;
      location: { name: string; image: SanityImage };
    }[];
    categoryHighlights: Summary[];
  };
  services: SectionCopy & { link: ContentLink; items: Summary[] };
  contact: SectionCopy;
}

export interface NavigationLink {
  label: string;
  destinationType: "section" | "page" | "external";
  page?: "home" | "work" | "locations" | "services" | "incentives" | "directors" | "about" | null;
  section: string | null;
  externalUrl: string | null;
}

export interface WebsiteSettings {
  siteName: string;
  logo: SanityImage | null;
  tagline: string | null;
  locationLabel: string | null;
  copyrightHolder: string;
  mainNavigation: NavigationLink[];
  footerNavigation: NavigationLink[] | null;
  defaultTitle: string;
  defaultDescription: string;
  sharingImage: SanityImage | null;
  hideWebsiteFromSearch: boolean | null;
}

export interface ContactDetails {
  email: string;
  primaryPhone: string;
  secondaryPhone: string | null;
  address: {
    streetAddress?: string;
    locality?: string;
    postalCode?: string;
    country?: string;
  } | null;
  instagramUrl: string | null;
  facebookUrl: string | null;
  xUrl: string | null;
  pinterestUrl: string | null;
  tiktokUrl: string | null;
}

export const HOMEPAGE_QUERY = defineQuery(`{
  "home": *[_id == "homePage" && _type == "homePage"][0] {
    enquiryLink{label, url},
    hero{eyebrow, heading, introduction, caption, scrollLabel, showreelLink{label, url}, image{${imageFields}}},
    work{eyebrow, heading, introduction, link{label, url},
      "projects": (projects[]->)[${projectFilter}]{${projectSummaryFields}}
    },
    whyMalta{eyebrow, heading, introduction, benefits[]{_key, title, detail}},
    map{eyebrow, heading, introduction, caption, islandsImage{${imageFields}}, worldImage{${imageFields}}},
    locations{eyebrow, heading, introduction, link{label, url}, categoryHighlights[]{_key, title, detail},
      "featuredLocations": (featuredLocations[]{_key, caption, location->{name, image{${imageFields}}}})[defined(location.image.asset.url)]
    },
    services{eyebrow, heading, introduction, link{label, url}, items[]{_key, title, detail}},
    contact{eyebrow, heading, introduction},
    ${seoFields}
  },
  "settings": *[_id == "websiteSettings" && _type == "websiteSettings"][0] {
    siteName, tagline, locationLabel, copyrightHolder, defaultTitle, defaultDescription,
    hideWebsiteFromSearch,
    logo{${imageFields}},
    mainNavigation[]{label, destinationType, page, section, externalUrl},
    footerNavigation[]{label, destinationType, page, section, externalUrl},
    sharingImage{${imageFields}}
  },
  "contact": *[_id == "contactDetails" && _type == "contactDetails"][0] {
    email, primaryPhone, secondaryPhone, address{streetAddress, locality, postalCode, country},
    instagramUrl, facebookUrl, xUrl, pinterestUrl, tiktokUrl
  }
}`);

export async function getHomepageData() {
  const data = await sanityClient.fetch<{
    home: HomePage | null;
    settings: WebsiteSettings | null;
    contact: ContactDetails | null;
  }>(HOMEPAGE_QUERY);
  const { home, settings, contact } = data;
  if (!home || !settings || !contact) {
    throw new Error(
      "Publish Home page, Website settings, and Contact details in Sanity before building the homepage.",
    );
  }
  // Without a default sharing image, shared links use the home page's opening photograph.
  const sharingImage = settings.sharingImage?.asset ? settings.sharingImage : home.hero.image;
  return { home, settings: { ...settings, sharingImage }, contact };
}

export function navigationHref(link: NavigationLink) {
  if (link.destinationType === "section" && link.section === "services") return "/services/";
  if (link.destinationType === "page") {
    return link.page && link.page !== "home" ? `/${link.page}/` : "/";
  }
  return link.destinationType === "section" ? `/#${link.section}` : siteHref(link.externalUrl!);
}

// Studio validates links, but API writes and imports skip that, so render only safe schemes.
export function safeHref(url: string | null | undefined) {
  const value = url?.trim();
  if (!value) return "#";
  if (/^(?:\/(?!\/)|#|\?)/.test(value)) return value;
  return /^(?:https?|mailto|tel):/i.test(value) && URL.canParse(value) ? value : "#";
}

export function siteHref(url: string) {
  if (safeHref(url) === "#") return "#";
  const parsed = new URL(url, "https://rockproductionsmalta.com");
  if (["rockproductionsmalta.com", "www.rockproductionsmalta.com"].includes(parsed.hostname)) {
    if (["/aboutus.html", "/about", "/about/"].includes(parsed.pathname))
      return `/about/${parsed.search}${parsed.hash}`;
    if (parsed.pathname === "/contactrock.html") return `/#contact`;
    if (["/services.html", "/services", "/services/"].includes(parsed.pathname))
      return `/services/${parsed.search}${parsed.hash}`;
    if (["/incentives.html", "/incentives", "/incentives/"].includes(parsed.pathname))
      return `/incentives/${parsed.search}${parsed.hash}`;
    if (["/directorsrock.html", "/directors", "/directors/"].includes(parsed.pathname))
      return `/directors/${parsed.search}${parsed.hash}`;
    if (/^\/directorsrock\/[a-z0-9-]+\.html$/.test(parsed.pathname))
      return `${parsed.pathname}${parsed.search}${parsed.hash}`;
    if (parsed.pathname === "/work.html") return `/work/${parsed.search}${parsed.hash}`;
    if (parsed.pathname === "/locationsrock.html")
      return `/locations/${parsed.search}${parsed.hash}`;
    if (/^\/work\/[a-z0-9-]+\.html$/.test(parsed.pathname)) {
      return `${parsed.pathname}${parsed.search}${parsed.hash}`;
    }
  }
  return url;
}
