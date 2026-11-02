import { PlayIcon } from "@sanity/icons/Play";
import { UserIcon } from "@sanity/icons/User";
import { defineArrayMember, defineField, defineType } from "sanity";
import { isDirectorSlug } from "../../src/lib/directorPaths";
import { parseVideoUrl } from "../../src/lib/video";
import { directorSearchText } from "../../src/lib/searchText";
import { seoFields, seoGroup, slugPath, text } from "./seo";

export function validateVideoUrl(value: string | undefined) {
  if (!value) return true;
  // The website uses the same parser, so a link that passes here always plays there.
  return (
    Boolean(parseVideoUrl(value)) ||
    "Add a full HTTPS Vimeo or YouTube video link, for example https://vimeo.com/123456789 or https://www.youtube.com/watch?v=…"
  );
}

export const director = defineType({
  name: "director",
  title: "Director",
  type: "document",
  icon: UserIcon,
  groups: [
    { name: "profile", title: "Profile", default: true },
    { name: "work", title: "Biography & work" },
    seoGroup,
  ],
  initialValue: { role: "Director" },
  fields: [
    defineField({
      name: "name",
      title: "Director name",
      type: "string",
      group: "profile",
      validation: (rule) =>
        rule.required().custom((value) => Boolean(value?.trim()) || "Add the director's name."),
    }),
    defineField({
      name: "slug",
      title: "URL name",
      type: "slug",
      group: "profile",
      description:
        "The last part of this director's website address. Keep it stable after publishing.",
      options: { source: "name", maxLength: 96 },
      validation: (rule) =>
        rule
          .required()
          .custom(
            (value) =>
              !value?.current ||
              isDirectorSlug(value.current) ||
              "Use lowercase letters, numbers, and single hyphens.",
          ),
    }),
    defineField({
      name: "nationality",
      title: "Nationality",
      type: "string",
      group: "profile",
      description: "The nationality displayed alongside the name, for example Maltese or Finnish.",
      validation: (rule) =>
        rule.required().custom((value) => Boolean(value?.trim()) || "Add a nationality."),
    }),
    defineField({
      name: "role",
      title: "Role",
      type: "string",
      group: "profile",
      description:
        "For example Director or Director/DOP. Keep the name in the separate name field.",
      validation: (rule) =>
        rule.required().custom((value) => Boolean(value?.trim()) || "Add a role."),
    }),
    defineField({
      name: "portrait",
      title: "Portrait",
      type: "image",
      group: "profile",
      description:
        "Upload the director's portrait. Use the hotspot to keep their face in the crop.",
      options: { hotspot: true, accept: "image/jpeg,image/png,image/webp" },
      validation: (rule) => rule.required().assetRequired().error("Upload a portrait."),
      fields: [
        defineField({
          name: "alt",
          title: "Image description",
          type: "string",
          description: "Identify the person in the portrait, for example Portrait of Greg Bray.",
          validation: (rule) =>
            rule.required().custom((value) => Boolean(value?.trim()) || "Describe the portrait."),
        }),
      ],
    }),
    defineField({
      name: "sortOrder",
      title: "Listing order",
      type: "number",
      group: "profile",
      description:
        "Lower numbers appear first in the Directors list. Leave empty to place after numbered profiles.",
      validation: (rule) => rule.integer().min(1),
    }),
    defineField({
      name: "biography",
      title: "Biography",
      type: "text",
      rows: 10,
      group: "work",
      description:
        "The director's background and experience. Separate paragraphs with a blank line.",
    }),
    defineField({
      name: "reels",
      title: "Films & showreels",
      type: "array",
      group: "work",
      description: "Vimeo or YouTube links, in display order. Drag entries to reorder them.",
      of: [
        defineArrayMember({
          name: "directorReel",
          title: "Film or showreel",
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
              description: "Paste the full HTTPS video link from Vimeo or YouTube.",
              validation: (rule) => rule.required().custom(validateVideoUrl),
            }),
            defineField({
              name: "coverImage",
              title: "Cover image",
              type: "image",
              description:
                "Choose a still for this film. Use the crop and hotspot tool to remove black bars and keep the important subject in view. Check the framing in the Film cover (16:9) preview.",
              options: {
                accept: "image/jpeg,image/png,image/webp",
                hotspot: {
                  previews: [{ title: "Film cover (16:9)", aspectRatio: 16 / 9 }],
                },
              },
              validation: (rule) =>
                rule.required().assetRequired().warning("Add a cover image for this film."),
              fields: [
                defineField({
                  name: "alt",
                  title: "Image description",
                  type: "string",
                  description:
                    "Identify the film or describe the still for someone who cannot see it.",
                  validation: (rule) =>
                    rule.custom((value, context) => {
                      const image = context.parent as { asset?: { _ref?: string } } | undefined;
                      return (
                        !image?.asset?._ref || Boolean(value?.trim()) || "Describe the cover image."
                      );
                    }),
                }),
              ],
            }),
          ],
          preview: { select: { title: "title", subtitle: "url", media: "coverImage" } },
        }),
      ],
    }),
    defineField({
      name: "sourceUrl",
      title: "Original profile URL",
      type: "url",
      hidden: true,
      readOnly: true,
      description: "Identifies the original profile during imports.",
    }),
    ...seoFields({
      path: slugPath("/directors/"),
      name: (document) => text(document.name),
      description: (document) =>
        directorSearchText({
          name: text(document.name),
          nationality: text(document.nationality),
          role: text(document.role),
        }),
      fallbackImage: { label: "the director's portrait", image: (document) => document.portrait },
    }),
  ],
  orderings: [
    {
      title: "Listing order",
      name: "listingOrder",
      by: [
        { field: "sortOrder", direction: "asc" },
        { field: "name", direction: "asc" },
      ],
    },
    { title: "Director name (A–Z)", name: "nameAsc", by: [{ field: "name", direction: "asc" }] },
  ],
  preview: {
    select: { title: "name", nationality: "nationality", role: "role", media: "portrait" },
    prepare({ title, nationality, role, media }) {
      return { title, subtitle: [nationality, role].filter(Boolean).join(" · "), media };
    },
  },
});
