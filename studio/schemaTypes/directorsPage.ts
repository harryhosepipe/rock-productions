import { UserIcon } from "@sanity/icons/User";
import { defineType } from "sanity";
import { pageSearchFallbacks } from "../../src/lib/searchText";
import { seoFields, seoGroup } from "./seo";

export const directorsPage = defineType({
  name: "directorsPage",
  title: "Directors page",
  type: "document",
  icon: UserIcon,
  groups: [{ ...seoGroup, default: true }],
  fields: seoFields({
    path: () => "/directors/",
    name: () => pageSearchFallbacks.directors.name,
    description: () => pageSearchFallbacks.directors.description,
  }),
  preview: {
    prepare: () => ({
      title: "Directors page",
      subtitle: "Search and sharing. Manage individual directors in Directors.",
    }),
  },
});
