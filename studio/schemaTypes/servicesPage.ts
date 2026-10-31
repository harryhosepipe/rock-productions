import { ComposeIcon } from "@sanity/icons/Compose";
import { ALL_FIELDS_GROUP, defineArrayMember, defineField, defineType } from "sanity";
import { seoFields, seoGroup, text } from "./seo";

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
    seoGroup,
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
    ...seoFields({
      path: () => "/services/",
      name: (document) => text(document.title),
      description: (document) => document.approachText,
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
