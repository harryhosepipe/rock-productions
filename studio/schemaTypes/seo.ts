import { createElement } from "react";
import { defineField, type FieldProps } from "sanity";
import { SearchPreviewField, type SearchPreviewOptions } from "../components/SearchPreview";
import { SEARCH_DESCRIPTION_LIMIT, SEARCH_TITLE_LIMIT } from "../../src/lib/searchText";

export const seoGroup = { name: "sharing", title: "Search & sharing" };

interface SeoOptions extends SearchPreviewOptions {
  /** What a shared link shows when Sharing image is empty. */
  imageFallback?: string;
}

/** The same "Search & sharing" tab on every page editor. Field names are read by the website. */
export function seoFields({
  imageFallback = "the default sharing image in Website settings",
  ...preview
}: SeoOptions) {
  return [
    defineField({
      name: "searchTitle",
      title: "Search title",
      type: "string",
      group: seoGroup.name,
      description:
        "The headline shown in Google, browser tabs, and shared links. Leave blank to use the suggestion in the preview.",
      components: {
        field: (props: FieldProps) => createElement(SearchPreviewField, { ...props, preview }),
      },
      validation: (rule) =>
        rule
          .max(SEARCH_TITLE_LIMIT)
          .warning(
            `Aim for ${SEARCH_TITLE_LIMIT} characters or fewer so the title is not cut off.`,
          ),
    }),
    defineField({
      name: "searchDescription",
      title: "Search description",
      type: "text",
      rows: 3,
      group: seoGroup.name,
      description:
        "The short summary under the headline in search results and shared links. Leave blank to use the suggestion in the preview.",
      validation: (rule) => [
        rule
          .max(SEARCH_DESCRIPTION_LIMIT)
          .warning(
            `Aim for ${SEARCH_DESCRIPTION_LIMIT} characters or fewer. Longer text may be cut off.`,
          ),
        rule.min(50).warning("Aim for at least 50 characters so the summary is useful."),
      ],
    }),
    defineField({
      name: "sharingImage",
      title: "Sharing image",
      type: "image",
      group: seoGroup.name,
      description: `Shown when this page is shared on social media or in messaging apps. A landscape image around 1200 × 630 pixels works well. Leave empty to use ${imageFallback}.`,
      options: {
        accept: "image/jpeg,image/png,image/webp",
        hotspot: { previews: [{ title: "Sharing image (1200:630)", aspectRatio: 1200 / 630 }] },
      },
      validation: (rule) => rule.assetRequired(),
      fields: [
        defineField({
          name: "alt",
          title: "Image description",
          type: "string",
          description: "Describe the image for people who cannot see it.",
          validation: (rule) =>
            rule.custom((value, context) =>
              (context.parent as { asset?: unknown } | undefined)?.asset && !value?.trim()
                ? "Describe the sharing image."
                : true,
            ),
        }),
      ],
    }),
    defineField({
      name: "hideFromSearch",
      title: "Hide this page from search engines",
      type: "boolean",
      group: seoGroup.name,
      initialValue: false,
      description:
        "Turn on only if this page should not appear in Google or other search engines. Visitors can still open it from the website or a link.",
    }),
  ];
}

export const text = (value: unknown) => (typeof value === "string" ? value : undefined);
export const slugPath = (prefix: string) => (document: Record<string, unknown>) => {
  const slug = (document.slug as { current?: unknown } | undefined)?.current;
  return typeof slug === "string" && slug ? `${prefix}${slug}/` : prefix;
};
