import { randomUUID } from "node:crypto";
import { validateVideoUrl } from "../schemaTypes/director";

export interface SourceProjectImage {
  url: string;
  alt: string;
  caption?: string;
  credit?: string;
}

export interface SourceProject {
  title: string;
  slug: string;
  format: string;
  categories: string[];
  sortOrder: number;
  sourceUrl: string;
  thumbnailUrl: string;
  description: string;
  clientName?: string;
  coverImage: SourceProjectImage;
  gallery: SourceProjectImage[];
  videos: { title: string; url: string }[];
}

export interface ProjectSource {
  sourcePageUrl: string;
  projects: SourceProject[];
}

export interface ExistingProject {
  _id: string;
  title?: string;
  sourceUrl?: string;
  slug?: { current?: string };
}

export function validateProjectSource(source: ProjectSource) {
  if (
    source.sourcePageUrl !== "https://rockproductionsmalta.com/work.html" ||
    !source.projects?.length
  )
    throw new Error("The project source page is missing or unexpected.");
  const urls = new Set<string>();
  const slugs = new Set<string>();
  for (const [index, entry] of source.projects.entries()) {
    const page = new URL(entry.sourceUrl);
    if (
      page.origin !== "https://rockproductionsmalta.com" ||
      !/^\/work\/[^/]+\.html$/.test(page.pathname)
    )
      throw new Error(`Unexpected project source: ${entry.sourceUrl}`);
    if (!entry.title?.trim() || !/^[a-z0-9-]+$/.test(entry.slug) || entry.sortOrder !== index + 1)
      throw new Error("A project title, URL name, or source listing order is invalid.");
    if (urls.has(page.href) || slugs.has(entry.slug))
      throw new Error("Duplicate project source URL or slug.");
    urls.add(page.href);
    slugs.add(entry.slug);
    if (
      !Array.isArray(entry.categories) ||
      entry.categories.some((value) => !["motion", "photo"].includes(value)) ||
      new Set(entry.categories).size !== entry.categories.length
    )
      throw new Error(`Invalid project categories: ${entry.title}`);
    for (const image of [entry.coverImage, ...entry.gallery]) {
      const url = new URL(image.url);
      if (
        url.origin !== page.origin ||
        !url.pathname.startsWith("/wp-content/uploads/") ||
        !image.alt?.trim()
      )
        throw new Error(`Invalid project image or image description: ${entry.title}`);
    }
    for (const video of entry.videos)
      if (!video.title?.trim() || validateVideoUrl(video.url) !== true)
        throw new Error(`Invalid project video: ${entry.title}`);
  }
  return source.projects;
}

export function planProjectImport(source: SourceProject[], existing: ExistingProject[]) {
  return source.filter((entry) => {
    const found = existing.filter(
      (record) =>
        record.sourceUrl && new URL(record.sourceUrl).href === new URL(entry.sourceUrl).href,
    );
    if (new Set(found.map((record) => record._id.replace(/^drafts\./, ""))).size > 1)
      throw new Error(`Multiple project documents match ${entry.sourceUrl}.`);
    const collision = existing.find(
      (record) =>
        record.slug?.current === entry.slug && !found.some((match) => match._id === record._id),
    );
    if (collision) throw new Error(`Existing project URL name needs review: ${entry.slug}`);
    // A draft is editor content, even when incomplete. Never replace it or create a published copy.
    return !found.length;
  });
}

export interface ImportClient {
  _id: string;
  name: string;
}
const normalizeName = (value: string) => value.normalize("NFKC").trim().toLowerCase();

export function findProjectClient(entry: SourceProject, clients: ImportClient[]) {
  const name = normalizeName(entry.clientName || entry.title);
  const found = clients.filter((client) => normalizeName(client.name) === name);
  if (found.length > 1) throw new Error(`Multiple clients match ${name}.`);
  return found[0]?._id;
}

export function buildProjectDocument(
  entry: SourceProject,
  assets: Map<string, string>,
  clientId?: string,
) {
  const imageValue = (image: SourceProjectImage, type: string) => {
    const id = assets.get(image.url);
    if (!id?.startsWith("image-")) throw new Error(`Missing project image asset: ${image.url}`);
    return {
      _type: type,
      alt: image.alt,
      ...(image.caption ? { caption: image.caption } : {}),
      ...(image.credit ? { credit: image.credit } : {}),
      asset: { _type: "reference", _ref: id },
    };
  };
  return {
    _type: "project",
    title: entry.title,
    slug: { _type: "slug", current: entry.slug },
    format: entry.format,
    categories: entry.categories,
    sortOrder: entry.sortOrder,
    sourceUrl: entry.sourceUrl,
    description: entry.description,
    ...(clientId ? { client: { _type: "reference", _ref: clientId } } : {}),
    coverImage: imageValue(entry.coverImage, "image"),
    gallery: entry.gallery.map((image) => ({
      ...imageValue(image, "projectGalleryImage"),
      _key: randomUUID(),
    })),
    videos: entry.videos.map((video) => ({ ...video, _type: "projectVideo", _key: randomUUID() })),
  };
}
