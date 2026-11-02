import { CaseIcon } from "@sanity/icons/Case";
import { PlayIcon } from "@sanity/icons/Play";
import { defineArrayMember, defineField, defineType } from "sanity";
import { orderRankField } from "@sanity/orderable-document-list";
import { isProjectSlug } from "../../src/lib/projectPaths";
import { projectSearchText } from "../../src/lib/searchText";
import { seoFields, seoGroup, slugPath, text } from "./seo";
import { validateVideoUrl } from "./director";
import { validateCoverVideoAsset, type CoverVideoAsset } from "../coverVideo";
import { projectImageSource } from "../components/ProjectImageSource";

const imageFields = () => [
  defineField({
    name: "alt",
    title: "Image description",
    type: "string",
    description: "Describe the photograph or identify the campaign for someone who cannot see it.",
    validation: (rule) =>
      rule.required().custom((value) => Boolean(value?.trim()) || "Describe the image."),
  }),
  defineField({ name: "caption", title: "Caption", type: "string" }),
  defineField({ name: "credit", title: "Photo credit", type: "string" }),
];

export const project = defineType({
  name: "project",
  title: "Project",
  type: "document",
  icon: CaseIcon,
  groups: [
    { name: "details", title: "Project details", default: true },
    { name: "media", title: "Images & films" },
    seoGroup,
  ],
  fields: [
    orderRankField({ type: "project" }),
    defineField({
      name: "title",
      title: "Project title",
      type: "string",
      group: "details",
      validation: (rule) =>
        rule.required().custom((value) => Boolean(value?.trim()) || "Add a project title."),
    }),
    defineField({
      name: "slug",
      title: "Project URL name",
      type: "slug",
      group: "details",
      description:
        "Appears after /work/ in the website address. Use a unique name for each campaign; keep it stable after publishing.",
      options: { source: "title", maxLength: 96 },
      validation: (rule) =>
        rule
          .required()
          .custom(
            (value) =>
              !value?.current ||
              isProjectSlug(value.current) ||
              "Use lowercase letters, numbers, and single hyphens. Motion, photo, and index are reserved.",
          ),
    }),
    defineField({
      name: "format",
      title: "Production type",
      type: "string",
      group: "details",
      description: "For example Stills, TV Commercial, Documentary TV Show, or Music Video.",
    }),
    defineField({
      name: "categories",
      title: "Work categories",
      type: "array",
      group: "details",
      of: [defineArrayMember({ type: "string" })],
      options: {
        list: [
          { title: "Motion", value: "motion" },
          { title: "Photo", value: "photo" },
        ],
      },
      validation: (rule) => rule.unique(),
    }),
    defineField({
      name: "client",
      title: "Client",
      type: "reference",
      group: "details",
      to: [{ type: "client" }],
      description: "Choose an existing client when known. Production credits belong below.",
    }),
    defineField({
      name: "description",
      title: "About & production credits",
      type: "text",
      group: "details",
      rows: 12,
      description:
        "Project background and the credited crew or production companies. Separate paragraphs with a blank line.",
    }),
    defineField({
      name: "sortOrder",
      title: "Listing order",
      type: "number",
      group: "details",
      hidden: true,
      readOnly: true,
      deprecated: { reason: "Use Projects → All projects to drag campaigns into order." },
      description: "Retained to preserve the original imported order.",
      validation: (rule) => rule.integer().min(1),
    }),
    defineField({
      name: "coverImage",
      title: "Cover image",
      type: "image",
      group: "media",
      options: {
        hotspot: true,
        accept: "image/jpeg,image/png,image/webp",
        sources: [projectImageSource],
      },
      fields: imageFields(),
      description:
        "Select an image from this project's gallery or upload a new cover. Also used as the still fallback for a cover video and on the project page.",
      validation: (rule) => rule.required().assetRequired().error("Upload a project cover image."),
    }),
    defineField({
      name: "coverVideo",
      title: "Cover video (optional)",
      type: "file",
      group: "media",
      description:
        "A short, silent preview for the Work page. Upload an MP4 (H.264 recommended) or WebM, up to 10 MB; aim for 5–15 seconds in 16:9. It loops without sound. Keep the cover image for the still fallback; full films belong below.",
      options: { accept: "video/mp4,video/webm" },
      validation: (rule) =>
        rule.custom(async (value, context) => {
          if (!value?.asset?._ref) return true;
          const asset = await context
            .getClient({ apiVersion: "2026-10-16" })
            .fetch<CoverVideoAsset | null>(
              '*[_id == $id && _type == "sanity.fileAsset"][0]{mimeType, size}',
              { id: value.asset._ref },
            );
          return validateCoverVideoAsset(asset);
        }),
    }),
    defineField({
      name: "gallery",
      title: "Photo gallery",
      type: "array",
      group: "media",
      description: "Full-size photographs in display order. Drag images to reorder them.",
      of: [
        defineArrayMember({
          name: "projectGalleryImage",
          title: "Project photograph",
          type: "image",
          options: { hotspot: true, accept: "image/jpeg,image/png,image/webp" },
          fields: imageFields(),
          validation: (rule) => rule.required().assetRequired(),
          preview: { select: { title: "alt", subtitle: "credit", media: "asset" } },
        }),
      ],
    }),
    defineField({
      name: "videos",
      title: "Films & videos",
      type: "array",
      group: "media",
      description: "Vimeo or YouTube links in display order.",
      of: [
        defineArrayMember({
          name: "projectVideo",
          title: "Film or video",
          type: "object",
          icon: PlayIcon,
          fields: [
            defineField({
              name: "title",
              title: "Title",
              type: "string",
              validation: (rule) =>
                rule.required().custom((value) => Boolean(value?.trim()) || "Add a video title."),
            }),
            defineField({
              name: "url",
              title: "Video link",
              type: "url",
              validation: (rule) => rule.required().custom(validateVideoUrl),
            }),
          ],
          preview: { select: { title: "title", subtitle: "url" } },
        }),
      ],
    }),
    defineField({
      name: "sourceUrl",
      title: "Original project URL",
      type: "url",
      hidden: true,
      readOnly: true,
      description: "Identifies the original campaign during imports.",
    }),
    ...seoFields({
      path: slugPath("/work/"),
      name: (document) => text(document.title),
      description: (document, { siteName }) =>
        projectSearchText(
          {
            title: text(document.title),
            format: text(document.format),
            description: text(document.description),
          },
          siteName,
        ),
      fallbackImage: {
        label: "the project cover image",
        image: (document) => document.coverImage,
      },
    }),
  ],
  orderings: [
    {
      title: "Listing order",
      name: "listingOrder",
      by: [
        { field: "orderRank", direction: "asc" },
        { field: "sortOrder", direction: "asc" },
        { field: "title", direction: "asc" },
      ],
    },
    { title: "Project title (A–Z)", name: "titleAsc", by: [{ field: "title", direction: "asc" }] },
  ],
  preview: {
    select: { title: "title", format: "format", slug: "slug.current", media: "coverImage" },
    prepare({ title, format, slug, media }) {
      return { title, subtitle: [format, slug].filter(Boolean).join(" · "), media };
    },
  },
});
