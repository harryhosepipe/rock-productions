import { defineQuery } from "groq";
import { directorFilter } from "./directors";
import { directorHref } from "./directorPaths";
import { projectFilter } from "./projects";
import { projectHref } from "./projectPaths";
import { sanityClient } from "./sanity";

// Each fixed page and the Studio document whose "Search & sharing" settings control it.
const pages = [
  { path: "/", id: "homePage" },
  { path: "/work/", id: "workPage" },
  { path: "/work/motion/", id: "workPage" },
  { path: "/work/photo/", id: "workPage" },
  { path: "/locations/", id: "locationsPage" },
  { path: "/directors/", id: "directorsPage" },
  { path: "/services/", id: "servicesPage" },
  { path: "/incentives/", id: "incentivesPage" },
  { path: "/about/", id: "aboutPage" },
];

interface Listing {
  updatedAt: string;
  hideFromSearch: boolean | null;
}

export interface SitemapData {
  hideWebsite: boolean | null;
  pages: (Listing & { _id: string })[];
  projects: (Listing & { slug: string })[];
  directors: (Listing & { slug: string })[];
}

export const SITEMAP_QUERY = defineQuery(`{
  "hideWebsite": *[_id == "websiteSettings" && _type == "websiteSettings"][0].hideWebsiteFromSearch,
  "pages": *[_id in $ids && _type == _id]{_id, "updatedAt": _updatedAt, hideFromSearch},
  "projects": *[${projectFilter}]{"slug": slug.current, "updatedAt": _updatedAt, hideFromSearch},
  "directors": *[${directorFilter}]{"slug": slug.current, "updatedAt": _updatedAt, hideFromSearch}
}`);

export function sitemapEntries(data: SitemapData) {
  if (data.hideWebsite) return [];
  const settings = new Map(data.pages.map((page) => [page._id, page]));
  return [
    ...pages.flatMap(({ path, id }) => {
      // Unpublished search-only pages have no settings yet and remain listed.
      const page = settings.get(id);
      return page?.hideFromSearch ? [] : [{ path, updatedAt: page?.updatedAt }];
    }),
    ...data.projects
      .filter((project) => !project.hideFromSearch)
      .map((project) => ({ path: projectHref(project.slug), updatedAt: project.updatedAt })),
    ...data.directors
      .filter((director) => !director.hideFromSearch)
      .map((director) => ({ path: directorHref(director.slug), updatedAt: director.updatedAt })),
  ];
}

export async function getSitemapEntries() {
  const ids = [...new Set(pages.map((page) => page.id))];
  return sitemapEntries(await sanityClient.fetch<SitemapData>(SITEMAP_QUERY, { ids }));
}
