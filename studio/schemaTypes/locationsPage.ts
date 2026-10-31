import { MarkerIcon } from "@sanity/icons/Marker";
import { defineType } from "sanity";
import { pageSearchFallbacks } from "../../src/lib/searchText";
import { seoFields, seoGroup } from "./seo";

export const locationsPage = defineType({
  name: "locationsPage",
  title: "Locations page",
  type: "document",
  icon: MarkerIcon,
  groups: [{ ...seoGroup, default: true }],
  fields: seoFields({
    path: () => "/locations/",
    name: () => pageSearchFallbacks.locations.name,
    description: () => pageSearchFallbacks.locations.description,
  }),
  preview: {
    prepare: () => ({
      title: "Locations page",
      subtitle: "Search and sharing. Manage individual locations in Locations.",
    }),
  },
});
