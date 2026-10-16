import { ComposeIcon } from "@sanity/icons/Compose";
import { ALL_FIELDS_GROUP, defineArrayMember, defineField, defineType } from "sanity";

export const servicesPageInitialValue = {
  title: "Services",
  approachHeading: "Our approach",
  servicesHeading: "Our services",
};

export const servicesPage = defineType({
  name: "servicesPage",
  title: "Services",
  type: "document",
  icon: ComposeIcon,
  groups: [
    { ...ALL_FIELDS_GROUP, hidden: true },
    { name: "approach", title: "Our approach", default: true },
    { name: "services", title: "Our services" },
    { name: "sharing", title: "Search & sharing" },
  ],
  fields: [
    defineField({
      name: "title",
      title: "Page title",
      type: "string",
      group: "approach",
      validation: (rule) =>
        rule.required().custom((value) => Boolean(value?.trim()) || "Add the page title."),
    }),
    defineField({
      name: "approachHeading",
      title: "Approach heading",
      type: "string",
      group: "approach",
      validation: (rule) =>
        rule.required().custom((value) => Boolean(value?.trim()) || "Add the approach heading."),
    }),
    defineField({
      name: "approachText",
      title: "Approach introduction",
      type: "text",
      rows: 8,
      group: "approach",
      description: "Explain how you work with clients. Separate paragraphs with a blank line.",
      validation: (rule) =>
        rule
          .required()
          .custom((value) => Boolean(value?.trim()) || "Add the approach introduction."),
    }),
    defineField({
      name: "servicesHeading",
      title: "Services heading",
      type: "string",
      group: "services",
      validation: (rule) =>
        rule.required().custom((value) => Boolean(value?.trim()) || "Add the services heading."),
    }),
    defineField({
      name: "servicesIntroduction",
      title: "Services introduction",
      type: "text",
      rows: 3,
      group: "services",
      description: "The short introduction above the detailed list of services.",
      validation: (rule) =>
        rule
          .required()
          .custom((value) => Boolean(value?.trim()) || "Add the services introduction."),
    }),
    defineField({
      name: "services",
      title: "Service list",
      type: "array",
      group: "services",
      description:
        "Your detailed production services. Open an item to rename it, drag to reorder, or add and remove items. The home page's four service summaries belong under Home page → Production services.",
      of: [
        defineArrayMember({
          name: "serviceItem",
          title: "Service",
          type: "object",
          icon: ComposeIcon,
          fields: [
            defineField({
              name: "title",
              title: "Service name",
              type: "string",
              validation: (rule) =>
                rule.required().custom((value) => Boolean(value?.trim()) || "Add a service name."),
            }),
          ],
          preview: { select: { title: "title" } },
        }),
      ],
      validation: (rule) => rule.required().min(1).error("Add at least one service."),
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
      title: title || "Services",
      subtitle: "Approach and production services",
    }),
  },
});
