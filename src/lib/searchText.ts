// Shared by the website and Studio's search preview so both describe the same search result.

export const SEARCH_TITLE_LIMIT = 60;
export const SEARCH_DESCRIPTION_LIMIT = 160;

export interface SearchDefaults {
  siteName: string;
  defaultTitle: string;
  defaultDescription: string;
}

// Pages without editable copy of their own still need a distinctive search result.
export const pageSearchFallbacks = {
  locations: {
    name: "Filming locations in Malta",
    description:
      "Find your next filming location in Malta. Explore coastlines, streets, historic architecture and interiors in our searchable photo library.",
  },
  directors: {
    name: "Directors",
    description:
      "Meet the directors working with Rock Productions in Malta. Explore their biographies, films, commercials, and showreels.",
  },
} as const;

/** A custom title is used as written; otherwise the page name is followed by the website name. */
export function searchTitle(
  custom: string | null | undefined,
  pageName: string | null | undefined,
  defaults: SearchDefaults,
) {
  return (
    custom?.trim() ||
    (pageName?.trim() ? `${pageName.trim()} — ${defaults.siteName}` : defaults.defaultTitle)
  );
}

/** A custom description is used as written; page copy is shortened to fit search results. */
export function searchDescription(
  custom: string | null | undefined,
  pageText: unknown,
  defaults: SearchDefaults,
) {
  return custom?.trim() || summarize(plainText(pageText)) || defaults.defaultDescription.trim();
}

export function summarize(text: string, limit = SEARCH_DESCRIPTION_LIMIT) {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= limit) return clean;
  const cut = clean.slice(0, limit - 1);
  const wordEnd = cut.lastIndexOf(" ");
  return `${(wordEnd > limit / 2 ? cut.slice(0, wordEnd) : cut).replace(/[\s,;:.—-]+$/, "")}…`;
}

/** Reads plain strings and Portable Text blocks. */
export function plainText(value: unknown): string {
  if (typeof value === "string") return value;
  if (!Array.isArray(value)) return "";
  return value
    .map((block: { children?: { text?: unknown }[] }) =>
      (block?.children ?? [])
        .map((child) => (typeof child?.text === "string" ? child.text : ""))
        .join(""),
    )
    .join(" ");
}

export function projectSearchText(
  project: { title?: string; format?: string | null; description?: string | null },
  siteName: string,
) {
  return (
    project.description?.trim() ||
    `${project.title ?? ""}${project.format ? ` — ${project.format}` : ""}. A production by ${siteName}.`
  );
}

export function directorSearchText(director: {
  name?: string;
  nationality?: string;
  role?: string;
}) {
  return `Meet ${director.name ?? ""}, ${director.nationality ?? ""} ${(director.role ?? "").toLowerCase()}, with Rock Productions Malta. Explore their biography, films, and showreels.`;
}
