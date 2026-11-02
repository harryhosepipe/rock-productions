import { createImageUrlBuilder, type SanityImageSource } from "@sanity/image-url";
import { Card, Flex, Stack, Text } from "@sanity/ui";
import { createElement, useEffect, useMemo, useState } from "react";
import { useClient, useFormValue, type FieldProps } from "sanity";
import {
  SEARCH_DESCRIPTION_LIMIT,
  SEARCH_TITLE_LIMIT,
  searchDescription,
  searchTitle,
  summarize,
  type SearchDefaults,
} from "../../src/lib/searchText";
import { WebsiteLink } from "./WebsiteLink";

type PageDocument = Record<string, unknown>;

export interface SearchPreviewOptions {
  /** The page's website address, for example /work/boden/. */
  path: (document: PageDocument) => string | undefined;
  /** Shown before the website name when Search title is empty. Omit to use the default title. */
  name?: (document: PageDocument) => string | undefined;
  /** Page copy summarized when Search description is empty. */
  description?: (document: PageDocument, defaults: SearchDefaults) => unknown;
  /** The page's own image a shared link uses when Sharing image is empty. */
  fallbackImage?: { label: string; image: (document: PageDocument) => unknown };
}

interface WebsiteDefaults extends SearchDefaults {
  hideWebsiteFromSearch?: boolean;
  sharingImage?: unknown;
  homeImage?: unknown;
}

// Mirrors the website: page image, then the page's own fallback, Website settings, and the Home opening photograph.
const SETTINGS_QUERY = `*[_id == "websiteSettings"][0]{
  siteName, defaultTitle, defaultDescription, hideWebsiteFromSearch, sharingImage,
  "homeImage": *[_id == "homePage"][0].hero.image
}`;

const SHARING_ASPECT_RATIO = "1200 / 630";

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

function hasAsset(image: unknown): image is SanityImageSource {
  const asset = (image as { asset?: { _ref?: unknown } } | null | undefined)?.asset;
  return typeof asset?._ref === "string" && asset._ref.length > 0;
}

function count(text: string, limit: number) {
  return `${text.length} of about ${limit} characters`;
}

function SharingCard({
  imageUrl,
  siteName,
  title,
  description,
}: {
  imageUrl?: string;
  siteName: string;
  title: string;
  description: string;
}) {
  const picture = imageUrl
    ? createElement("img", {
        src: imageUrl,
        alt: "",
        style: {
          display: "block",
          width: "100%",
          aspectRatio: SHARING_ASPECT_RATIO,
          objectFit: "cover",
        },
      })
    : createElement(
        Card,
        { tone: "transparent", style: { aspectRatio: SHARING_ASPECT_RATIO } },
        createElement(
          Flex,
          { align: "center", justify: "center", height: "fill" },
          createElement(Text, { size: 1, muted: true }, "No image"),
        ),
      );
  return createElement(
    Card,
    { radius: 2, border: true, overflow: "hidden", style: { maxWidth: 520 } },
    picture,
    createElement(
      Card,
      { padding: 3, tone: "transparent", borderTop: true },
      createElement(
        Stack,
        { gap: 2 },
        createElement(
          Text,
          { size: 0, muted: true, textOverflow: "ellipsis", style: { textTransform: "uppercase" } },
          siteName,
        ),
        createElement(
          Text,
          { size: 1, weight: "semibold", textOverflow: "ellipsis" },
          title || "Add a search title",
        ),
        createElement(
          Text,
          { size: 1, muted: true, textOverflow: "ellipsis" },
          description || "Add a search description",
        ),
      ),
    ),
  );
}

// Shown above the Search title so editors see what search engines and shared links will use as they type.
export function SearchPreviewField({
  preview,
  ...props
}: FieldProps & { preview: SearchPreviewOptions }) {
  const client = useClient({ apiVersion: "2026-10-16" });
  const imageBuilder = useMemo(() => createImageUrlBuilder(client), [client]);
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

  const imageSources = [
    { image: document.sharingImage, label: "" },
    {
      image: preview.fallbackImage?.image(document),
      label: preview.fallbackImage?.label ?? "",
    },
    { image: website?.sharingImage, label: "the default sharing image in Website settings" },
    { image: website?.homeImage, label: "the opening photograph from the Home page" },
  ];
  const sharing = imageSources.find(({ image }) => hasAsset(image));
  const imageUrl =
    sharing &&
    imageBuilder
      .image(sharing.image as SanityImageSource)
      .width(1200)
      .height(630)
      .fit("crop")
      .auto("format")
      .url();

  const line = (text: string, props: Record<string, unknown> = {}) =>
    createElement(Text, { size: 1, ...props }, text);
  const imageNote = !sharing
    ? "No image yet. Add a sharing image below so the link stands out."
    : sharing.label
      ? `Sharing image is empty, so the link uses ${sharing.label}.`
      : "Using this page's sharing image.";
  return createElement(
    Stack,
    { gap: 4 },
    createElement(
      Card,
      { padding: 3, radius: 2, border: true, tone: "primary" },
      createElement(
        Text,
        { size: 1 },
        "Changes here reach the live website after you publish and then choose Rebuild website in ",
        createElement(WebsiteLink, { path: "updates", children: "Website updates" }),
        ".",
      ),
    ),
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
    createElement(
      Card,
      { padding: 4, radius: 2, border: true },
      createElement(
        Stack,
        { gap: 3 },
        line("Shared link preview", { weight: "semibold" }),
        line(
          "Roughly how a link to this page looks on Facebook, LinkedIn, WhatsApp, and similar apps. Each app styles it a little differently.",
          { muted: true },
        ),
        createElement(SharingCard, {
          imageUrl,
          siteName: defaults.siteName,
          title,
          description: summarize(description),
        }),
        line(
          `${imageNote} Apps that have already shown this link may keep the old preview for a few days.`,
          { muted: true },
        ),
      ),
    ),
    props.renderDefault(props),
  );
}
