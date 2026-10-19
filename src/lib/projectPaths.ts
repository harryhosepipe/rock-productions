// Keep the project URL rules shared by the website and Studio validation.
export const reservedProjectSlugs = ["motion", "photo", "index"];

export function isProjectSlug(value: string) {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) && !reservedProjectSlugs.includes(value);
}

export function projectHref(slug: string) {
  if (!isProjectSlug(slug)) throw new Error(`Invalid or reserved project URL name: ${slug}`);
  return `/work/${slug}/`;
}
