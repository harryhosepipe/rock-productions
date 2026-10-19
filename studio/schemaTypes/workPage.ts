import { CaseIcon } from "@sanity/icons/Case";
import { defineField, defineType } from "sanity";

export const workPage = defineType({
  name: "workPage",
  title: "Work page",
  type: "document",
  icon: CaseIcon,
  fields: [
    defineField({
      name: "title",
      title: "Page name",
      type: "string",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "eyebrow",
      title: "Opening label",
      type: "string",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "heading",
      title: "Main heading",
      type: "text",
      rows: 2,
      description: "Use a new line where you want a deliberate line break.",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "introduction",
      title: "Introduction",
      type: "text",
      rows: 3,
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "searchTitle",
      title: "Search title",
      type: "string",
      description: "Leave blank to use the page name and website name.",
      validation: (rule) => rule.max(60).warning("Aim for around 60 characters or fewer."),
    }),
    defineField({
      name: "searchDescription",
      title: "Search description",
      type: "text",
      rows: 3,
      description: "Leave blank to use the introduction.",
      validation: (rule) => rule.max(160).warning("Aim for around 160 characters or fewer."),
    }),
  ],
  preview: {
    prepare: () => ({
      title: "Work page",
      subtitle: "Introduction and search information. Manage the portfolio in Projects.",
    }),
  },
});
