import { CaseIcon } from "@sanity/icons/Case";
import { ALL_FIELDS_GROUP, defineField, defineType } from "sanity";
import { seoFields, seoGroup, text } from "./seo";

export const workPage = defineType({
  name: "workPage",
  title: "Work page",
  type: "document",
  icon: CaseIcon,
  groups: [
    { ...ALL_FIELDS_GROUP, hidden: true },
    { name: "content", title: "Page introduction", default: true },
    seoGroup,
  ],
  fields: [
    defineField({
      name: "title",
      title: "Page name",
      type: "string",
      group: "content",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "eyebrow",
      title: "Opening label",
      type: "string",
      group: "content",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "heading",
      title: "Main heading",
      type: "text",
      group: "content",
      rows: 2,
      description: "Use a new line where you want a deliberate line break.",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "introduction",
      title: "Introduction",
      type: "text",
      group: "content",
      rows: 3,
      validation: (rule) => rule.required(),
    }),
    ...seoFields({
      path: () => "/work/",
      name: (document) => text(document.title),
      description: (document) => document.introduction,
    }),
  ],
  preview: {
    prepare: () => ({
      title: "Work page",
      subtitle: "Introduction and search information. Manage the portfolio in Projects.",
    }),
  },
});
