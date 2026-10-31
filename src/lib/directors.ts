import { defineQuery } from "groq";
import { sanityClient } from "./sanity";
import { imageFields, type SanityImage } from "./images";
import { directorHref } from "./directorPaths";
import { seoFields, type SeoContent } from "./seo";

export interface DirectorReel {
  _key: string;
  title: string;
  url: string;
  coverImage: SanityImage | null;
}

export interface Director extends SeoContent {
  _id: string;
  name: string;
  slug: string;
  nationality: string;
  role: string;
  portrait: SanityImage;
  biography: string | null;
  reels: DirectorReel[];
  sourceUrl: string | null;
}

export const directorFilter = /* groq */ `_type == "director"
  && !(_id in path("drafts.**")) && !(_id in path("versions.**"))
  && defined(name) && defined(slug.current) && slug.current != "" && defined(portrait.asset->url)`;

export const DIRECTORS_QUERY =
  defineQuery(`*[${directorFilter}] | order(coalesce(sortOrder, 2147483647) asc, name asc, _id asc) {
  _id, name, "slug": slug.current, nationality, role, biography, sourceUrl, ${seoFields},
  portrait{${imageFields}},
  "reels": coalesce(reels[defined(url)]{_key, title, url, coverImage{${imageFields}}}, [])
}`);

export function validateDirectorRoutes(directors: Director[]) {
  const slugs = new Set<string>();
  for (const director of directors) {
    directorHref(director.slug);
    if (slugs.has(director.slug)) throw new Error(`Duplicate director URL name: ${director.slug}`);
    slugs.add(director.slug);
  }
  return directors;
}

export async function getDirectors() {
  return validateDirectorRoutes(await sanityClient.fetch<Director[]>(DIRECTORS_QUERY));
}
