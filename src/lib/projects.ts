import { defineQuery } from "groq";
import { imageFields, type SanityImage } from "./images";
import { projectHref } from "./projectPaths";
import { sanityClient } from "./sanity";
import { seoFields, type SeoContent } from "./seo";

export interface ProjectSummary {
  _id: string;
  title: string;
  slug: string;
  format: string | null;
  categories: string[] | null;
  url: string;
  coverImage: SanityImage;
  coverVideo?: { url: string; mimeType: string } | null;
}

export interface ProjectImage extends SanityImage {
  _key?: string;
  caption: string | null;
  credit: string | null;
}

export interface Project extends ProjectSummary, SeoContent {
  description: string | null;
  client: { name: string } | null;
  coverImage: ProjectImage;
  gallery: ProjectImage[];
  videos: { _key: string; title: string; url: string }[];
  sourceUrl: string | null;
}

export const projectFilter = /* groq */ `_type == "project"
  && !(_id in path("drafts.**")) && !(_id in path("versions.**"))
  && defined(title) && defined(slug.current) && slug.current != ""
  && defined(coverImage.asset->url)`;

// Both card lists and detail pages use the same URL and required-content rules.
export const projectSummaryFields = /* groq */ `_id, title, format, categories,
  "slug": slug.current, "url": "/work/" + slug.current + "/",
  coverImage{${imageFields}}, "coverVideo": coverVideo.asset->{url, mimeType}`;

export const projectOrder = /* groq */ `coalesce(orderRank, "zzzzzz") asc,
  coalesce(sortOrder, 2147483647) asc, title asc, _id asc`;

export const PROJECTS_QUERY = defineQuery(`* [${projectFilter}] | order(${projectOrder}) {
  ${projectSummaryFields}, description, client->{name}, sourceUrl, ${seoFields},
  coverImage{${imageFields}, caption, credit},
  "gallery": coalesce(gallery[defined(asset->url)]{_key, ${imageFields}, caption, credit}, []),
  "videos": coalesce(videos[defined(url)]{_key, title, url}, [])
}`);

export function validateProjectRoutes(projects: ProjectSummary[]) {
  const slugs = new Set<string>();
  for (const project of projects) {
    projectHref(project.slug);
    if (slugs.has(project.slug)) throw new Error(`Duplicate project URL name: ${project.slug}`);
    slugs.add(project.slug);
  }
  return projects;
}

export async function getProjects() {
  const projects = await sanityClient.fetch<Project[]>(PROJECTS_QUERY);
  validateProjectRoutes(projects);
  return projects;
}
