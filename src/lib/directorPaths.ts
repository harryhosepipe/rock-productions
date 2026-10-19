export function isDirectorSlug(value: string) {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) && value !== "index";
}

export function directorHref(slug: string) {
  if (!isDirectorSlug(slug)) throw new Error(`Invalid director URL name: ${slug}`);
  return `/directors/${slug}/`;
}
