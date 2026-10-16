import { CreditCardIcon } from "@sanity/icons/CreditCard";
import { LinkIcon } from "@sanity/icons/Link";
import { ALL_FIELDS_GROUP, defineArrayMember, defineField, defineType } from "sanity";

export const incentivesPageInitialValue = {
  title: "Incentives",
  heading: "Benefit from incentives for TV & film production",
};

export const incentivesPage = defineType({
  name: "incentivesPage",
  title: "Incentives",
  type: "document",
  icon: CreditCardIcon,
  groups: [
    { ...ALL_FIELDS_GROUP, hidden: true },
    { name: "content", title: "Incentives", default: true },
    { name: "sharing", title: "Search & sharing" },
  ],
  fields: [
    defineField({
      name: "title",
      title: "Page title",
      type: "string",
      group: "content",
      validation: (rule) =>
        rule.required().custom((value) => Boolean(value?.trim()) || "Add the page title."),
    }),
    defineField({
      name: "heading",
      title: "Heading",
      type: "string",
      group: "content",
      validation: (rule) =>
        rule.required().custom((value) => Boolean(value?.trim()) || "Add the heading."),
    }),
    defineField({
      name: "body",
      title: "Incentives information",
      type: "array",
      group: "content",
      description:
        "Explain the available incentives and how to enquire. Use paragraphs, bold or italic emphasis, and links. Keep the information current as schemes change.",
      of: [
        defineArrayMember({
          type: "block",
          styles: [{ title: "Paragraph", value: "normal" }],
          lists: [],
          marks: {
            decorators: [
              { title: "Bold", value: "strong" },
              { title: "Italic", value: "em" },
            ],
            annotations: [
              defineArrayMember({
                name: "link",
                title: "Link",
                type: "object",
                icon: LinkIcon,
                fields: [
                  defineField({
                    name: "href",
                    title: "Destination",
                    type: "url",
                    description: "A complete website address starting with https:// or http://.",
                    validation: (rule) => rule.required().uri({ scheme: ["http", "https"] }),
                  }),
                ],
              }),
            ],
          },
        }),
      ],
      validation: (rule) =>
        rule
          .required()
          .min(1)
          .custom(
            (value) =>
              value?.some((block) =>
                (block as { children?: { text?: string }[] }).children?.some((span) =>
                  span.text?.trim(),
                ),
              ) || "Add the incentives information.",
          ),
    }),
    defineField({
      name: "searchTitle",
      title: "Search title",
      type: "string",
      group: "sharing",
      description: "Optional. Leave blank to use the default search title in Website settings.",
      validation: (rule) => rule.max(60).warning("Aim for around 60 characters or fewer."),
    }),
    defineField({
      name: "searchDescription",
      title: "Search description",
      type: "text",
      rows: 3,
      group: "sharing",
      description:
        "Optional. Leave blank to use the default search description in Website settings.",
      validation: (rule) => rule.max(160).warning("Aim for around 160 characters or fewer."),
    }),
    defineField({
      name: "sharingImage",
      title: "Sharing image",
      type: "image",
      group: "sharing",
      description:
        "Optional. Leave empty to use the default sharing image in Website settings. A landscape image around 1200 × 630 pixels works well.",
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
      name: "sourceUrl",
      title: "Original page URL",
      type: "url",
      hidden: true,
      readOnly: true,
    }),
  ],
  preview: {
    select: { title: "title" },
    prepare: ({ title }) => ({
      title: title || "Incentives",
      subtitle: "TV and film production incentives",
    }),
  },
});
