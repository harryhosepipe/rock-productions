import { CaseIcon } from "@sanity/icons/Case";
import { PlayIcon } from "@sanity/icons/Play";
import { defineArrayMember, defineField, defineType } from "sanity";
import { validateVideoUrl } from "./director";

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
  ],
  fields: [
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
        "Use a unique name for each campaign, even when the project titles are the same.",
      options: { source: "title", maxLength: 96 },
      validation: (rule) => rule.required(),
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
      description:
        "Lower numbers appear first. Imported projects follow the original Work page order.",
      validation: (rule) => rule.integer().min(1),
    }),
    defineField({
      name: "coverImage",
      title: "Cover image",
      type: "image",
      group: "media",
      options: { hotspot: true, accept: "image/jpeg,image/png,image/webp" },
      fields: imageFields(),
      validation: (rule) => rule.required().assetRequired().error("Upload a project cover image."),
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
  ],
  orderings: [
    {
      title: "Listing order",
      name: "listingOrder",
      by: [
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
