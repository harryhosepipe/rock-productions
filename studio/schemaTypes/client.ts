import { UsersIcon } from "@sanity/icons/Users";
import { orderRankField } from "@sanity/orderable-document-list";
import { defineField, defineType } from "sanity";

export const client = defineType({
  name: "client",
  title: "Client",
  type: "document",
  icon: UsersIcon,
  fields: [
    orderRankField({ type: "client" }),
    defineField({
      name: "name",
      title: "Client name",
      type: "string",
      description: "The client's public name, for example Coca-Cola or Ralph Lauren.",
      validation: (rule) =>
        rule.required().custom((value) => Boolean(value?.trim()) || "Add the client's name."),
    }),
    defineField({
      name: "sourceUrl",
      title: "Original logo URL",
      type: "url",
      hidden: true,
      readOnly: true,
      description: "The original logo URL used to identify this client during imports.",
    }),
    defineField({
      name: "logo",
      title: "Client logo",
      type: "image",
      description:
        "Upload the complete logo, with space around the artwork. An SVG or transparent PNG works well; JPEG and WebP are also supported. Keep the original proportions.",
      options: { accept: "image/svg+xml,image/png,image/jpeg,image/webp" },
      validation: (rule) => rule.required().assetRequired().error("Upload a client logo."),
      fields: [
        defineField({
          name: "alt",
          title: "Image description",
          type: "string",
          description:
            "Identify the client for people who cannot see the logo, for example Coca-Cola. You do not need to describe its colors or lettering.",
          validation: (rule) =>
            rule
              .required()
              .custom((value) => Boolean(value?.trim()) || "Add a description for the logo."),
        }),
      ],
    }),
  ],
  orderings: [
    {
      title: "Ticker order",
      name: "tickerOrder",
      by: [
        { field: "orderRank", direction: "asc" },
        { field: "name", direction: "asc" },
      ],
    },
    { title: "Client name (A–Z)", name: "nameAsc", by: [{ field: "name", direction: "asc" }] },
    { title: "Client name (Z–A)", name: "nameDesc", by: [{ field: "name", direction: "desc" }] },
  ],
  preview: {
    select: { title: "name", media: "logo" },
  },
});
