import { Card, Stack, Text } from "@sanity/ui";
import { createElement, useEffect, useState } from "react";
import { useClient, useFormValue, type FieldProps } from "sanity";
import {
  SEARCH_DESCRIPTION_LIMIT,
  SEARCH_TITLE_LIMIT,
  searchDescription,
  searchTitle,
  summarize,
  type SearchDefaults,
} from "../../src/lib/searchText";

type PageDocument = Record<string, unknown>;

export interface SearchPreviewOptions {
  /** The page's website address, for example /work/boden/. */
  path: (document: PageDocument) => string | undefined;
  /** Shown before the website name when Search title is empty. Omit to use the default title. */
  name?: (document: PageDocument) => string | undefined;
  /** Page copy summarized when Search description is empty. */
  description?: (document: PageDocument, defaults: SearchDefaults) => unknown;
}

interface WebsiteDefaults extends SearchDefaults {
  hideWebsiteFromSearch?: boolean;
}

const SETTINGS_QUERY = `*[_id == "websiteSettings"][0]{
  siteName, defaultTitle, defaultDescription, hideWebsiteFromSearch
}`;

function useWebsiteDefaults() {
  const client = useClient({ apiVersion: "2026-10-16" });
  const [defaults, setDefaults] = useState<WebsiteDefaults | null>(null);
  useEffect(() => {
    const subscription = client.observable
      .fetch<WebsiteDefaults | null>(SETTINGS_QUERY)
      .subscribe({ next: setDefaults, error: () => setDefaults(null) });
    return () => subscription.unsubscribe();
  }, [client]);
  return defaults;
}

function count(text: string, limit: number) {
  return `${text.length} of about ${limit} characters`;
}

// Shown above the Search title so editors see the result search engines will use as they type.
export function SearchPreviewField({
  preview,
  ...props
}: FieldProps & { preview: SearchPreviewOptions }) {
  const document = (useFormValue([]) ?? {}) as PageDocument;
  const website = useWebsiteDefaults();
  const defaults: SearchDefaults = {
    siteName: website?.siteName || "Rock Productions",
    defaultTitle: website?.defaultTitle || "",
    defaultDescription: website?.defaultDescription || "",
  };
  const customTitle = typeof document.searchTitle === "string" ? document.searchTitle : "";
  const customDescription =
    typeof document.searchDescription === "string" ? document.searchDescription : "";
  const title = searchTitle(customTitle, preview.name?.(document), defaults);
  const description = searchDescription(
    customDescription,
    preview.description?.(document, defaults),
    defaults,
  );
  const path = preview.path(document) ?? "/";
  const hidden = Boolean(website?.hideWebsiteFromSearch || document.hideFromSearch);

  const line = (text: string, props: Record<string, unknown> = {}) =>
    createElement(Text, { size: 1, ...props }, text);
  return createElement(
    Stack,
    { gap: 4 },
    createElement(
      Card,
      { padding: 4, radius: 2, border: true, tone: hidden ? "caution" : "default" },
      createElement(
        Stack,
        { gap: 3 },
        line("Search result preview", { weight: "semibold" }),
        line(`${defaults.siteName} › ${path.split("/").filter(Boolean).join(" › ") || "Home"}`, {
          muted: true,
        }),
        createElement(
          Text,
          { size: 3, weight: "medium", style: { color: "var(--card-link-color)" } },
          summarize(title, SEARCH_TITLE_LIMIT + 1) || "Add a search title",
        ),
        line(summarize(description) || "Add a search description"),
        line(
          `Title: ${count(title, SEARCH_TITLE_LIMIT)}${customTitle.trim() ? "" : " · suggested automatically"}. ` +
            `Description: ${count(description, SEARCH_DESCRIPTION_LIMIT)}${customDescription.trim() ? "" : " · suggested automatically from this page"}.`,
          { muted: true },
        ),
        hidden &&
          line(
            website?.hideWebsiteFromSearch
              ? "The whole website is hidden from search engines in Website settings."
              : "This page is hidden from search engines.",
            { weight: "semibold" },
          ),
      ),
    ),
    props.renderDefault(props),
  );
}
