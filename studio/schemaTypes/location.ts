import { MarkerIcon } from "@sanity/icons/Marker";
import { defineArrayMember, defineField, defineType } from "sanity";
import { locationCategories } from "../locationCategories";

export const location = defineType({
  name: "location",
  title: "Location",
  type: "document",
  icon: MarkerIcon,
  fields: [
    defineField({
      name: "name",
      title: "Location name",
      type: "string",
      description: "A place name or a descriptive label for this location photograph.",
      validation: (rule) =>
        rule.required().custom((value) => Boolean(value?.trim()) || "Add a location name."),
    }),
    defineField({
      name: "image",
      title: "Location photograph",
      type: "image",
      options: { accept: "image/jpeg,image/png,image/webp", hotspot: true },
      validation: (rule) => rule.required().assetRequired().error("Upload a location photograph."),
      fields: [
        defineField({
          name: "alt",
          title: "Image description",
          type: "string",
          description: "Describe the setting for people who cannot see the photograph.",
          validation: (rule) =>
            rule
              .required()
              .custom((value) => Boolean(value?.trim()) || "Describe the location photograph."),
        }),
        defineField({ name: "caption", title: "Caption", type: "string" }),
        defineField({
          name: "credit",
          title: "Photo credit",
          type: "string",
          description: "Photographer or image provider, when known.",
        }),
      ],
    }),
    defineField({
      name: "description",
      title: "Location description",
      type: "text",
      rows: 4,
      description:
        "Optional notes about the setting. Keep image descriptions in the photograph field.",
    }),
    defineField({
      name: "categories",
      title: "Location categories",
      type: "array",
      of: [defineArrayMember({ type: "string" })],
      options: { list: locationCategories },
      validation: (rule) => rule.unique(),
    }),
    defineField({
      name: "searchTerms",
      title: "Scouting keywords",
      type: "array",
      of: [defineArrayMember({ type: "string" })],
      options: { layout: "tags" },
      description:
        "Optional visual details scouts may search for, such as rooftop, limestone, modern, or period. Add only details you can confirm. Names, image descriptions, and location categories are already searchable.",
      validation: (rule) => rule.unique(),
    }),
    defineField({
      name: "sortOrder",
      title: "Listing order",
      type: "number",
      description:
        "Lower numbers appear first. Imported photographs follow the original gallery order.",
      validation: (rule) => rule.integer().min(1),
    }),
    defineField({
      name: "sourceUrl",
      title: "Original photograph URL",
      type: "url",
      hidden: true,
      readOnly: true,
      description: "Import provenance used to avoid duplicate location records.",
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
    { title: "Name (A–Z)", name: "nameAsc", by: [{ field: "name", direction: "asc" }] },
  ],
  preview: { select: { title: "name", media: "image", subtitle: "image.alt" } },
});
