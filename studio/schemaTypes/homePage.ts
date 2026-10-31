import { HomeIcon } from "@sanity/icons/Home";
import { ALL_FIELDS_GROUP, defineArrayMember, defineField, defineType } from "sanity";
import { seoFields, seoGroup } from "./seo";
import { locationCategoryImages } from "./locationCategoryImages";

const textField = (name: string, title: string) =>
  defineField({
    name,
    title,
    type: "text",
    rows: name === "introduction" ? 3 : 2,
    description: "Use a new line where you want a deliberate line break.",
    validation: (rule) =>
      rule.required().custom((value) => Boolean(value?.trim()) || `Add ${title.toLowerCase()}.`),
  });

const linkField = (name: string, title: string) =>
  defineField({
    name,
    title,
    type: "object",
    validation: (rule) => rule.required(),
    fields: [
      defineField({
        name: "label",
        title: "Link text",
        type: "string",
        validation: (rule) => rule.required(),
      }),
      defineField({
        name: "url",
        title: "Destination",
        type: "url",
        validation: (rule) => rule.required().uri({ scheme: ["https", "http"] }),
      }),
    ],
  });

const imageField = (name: string, title: string) =>
  defineField({
    name,
    title,
    type: "image",
    options: { hotspot: true, accept: "image/jpeg,image/png,image/webp" },
    validation: (rule) => rule.required().assetRequired(),
    fields: [
      defineField({
        name: "alt",
        title: "Image description",
        type: "string",
        validation: (rule) => rule.required(),
      }),
    ],
  });

const summaryList = (name: string, title: string, max: number) =>
  defineField({
    name,
    title,
    type: "array",
    of: [
      defineArrayMember({
        name: "summary",
        title: "Summary",
        type: "object",
        fields: [textField("title", "Title"), textField("detail", "Description")],
        preview: { select: { title: "title", subtitle: "detail" } },
      }),
    ],
    validation: (rule) => rule.required().min(1).max(max),
  });

const sectionFields = () => [
  textField("eyebrow", "Section label"),
  textField("heading", "Heading"),
  textField("introduction", "Introduction"),
];

export const homePage = defineType({
  name: "homePage",
  title: "Home page",
  type: "document",
  icon: HomeIcon,
  groups: [
    { ...ALL_FIELDS_GROUP, hidden: true },
    { name: "introduction", title: "Opening introduction", default: true },
    { name: "featured-work", title: "Selected work" },
    { name: "why-malta", title: "Why Malta & maps" },
    { name: "featured-locations", title: "Featured locations" },
    { name: "services", title: "Production services" },
    { name: "contact-invitation", title: "Contact invitation" },
    seoGroup,
  ],
  fields: [
    defineField({
      ...linkField("enquiryLink", "Project enquiry button"),
      group: "contact-invitation",
      description: "Shared by the opening introduction and contact invitation.",
    }),
    defineField({
      name: "hero",
      title: "Opening introduction",
      type: "object",
      group: "introduction",
      validation: (rule) => rule.required(),
      fields: [
        ...sectionFields(),
        imageField("image", "Opening photograph"),
        linkField("showreelLink", "Showreel link"),
        textField("caption", "Location caption"),
        textField("scrollLabel", "Scroll invitation"),
      ],
    }),
    defineField({
      name: "work",
      title: "Selected work",
      type: "object",
      group: "featured-work",
      validation: (rule) => rule.required(),
      fields: [
        ...sectionFields(),
        linkField("link", "All work link"),
        defineField({
          name: "projects",
          title: "Featured projects",
          type: "array",
          description:
            "Choose up to three projects. Drag to reorder; the first has the larger image. Edit each project's title, production type, and cover in Projects.",
          of: [defineArrayMember({ type: "reference", to: [{ type: "project" }] })],
          validation: (rule) => rule.required().min(1).max(3).unique(),
        }),
      ],
    }),
    defineField({
      name: "whyMalta",
      title: "Why Malta",
      type: "object",
      group: "why-malta",
      validation: (rule) => rule.required(),
      fields: [...sectionFields(), summaryList("benefits", "Production benefits", 4)],
    }),
    defineField({
      name: "map",
      title: "Malta on the map",
      type: "object",
      group: "why-malta",
      validation: (rule) => rule.required(),
      fields: [
        ...sectionFields(),
        imageField("islandsImage", "Island map"),
        imageField("worldImage", "World map"),
        textField("caption", "Island map caption"),
      ],
    }),
    defineField({
      name: "locations",
      title: "Featured locations",
      type: "object",
      group: "featured-locations",
      validation: (rule) => rule.required(),
      fields: [
        ...sectionFields(),
        linkField("link", "Locations link"),
        locationCategoryImages,
        defineField({
          name: "featuredLocations",
          title: "Previous featured photographs",
          type: "array",
          hidden: true,
          readOnly: true,
          deprecated: {
            reason: "Replaced by Photograph for each category in the homepage carousel.",
          },
          of: [
            defineArrayMember({
              name: "featuredLocation",
              title: "Location photograph",
              type: "object",
              fields: [
                defineField({
                  name: "location",
                  title: "Location",
                  type: "reference",
                  to: [{ type: "location" }],
                  validation: (rule) => rule.required(),
                }),
                textField("caption", "Home page caption"),
              ],
              preview: {
                select: { title: "caption", subtitle: "location.name", media: "location.image" },
              },
            }),
          ],
        }),
        defineField({
          ...summaryList("categoryHighlights", "Text highlights below the carousel", 3),
          description: "The short headings and descriptions displayed beneath the photographs.",
        }),
      ],
    }),
    defineField({
      name: "services",
      title: "Production services",
      type: "object",
      group: "services",
      validation: (rule) => rule.required(),
      fields: [
        ...sectionFields(),
        linkField("link", "About link"),
        summaryList("items", "Service summaries", 4),
      ],
    }),
    defineField({
      name: "contact",
      title: "Contact invitation",
      type: "object",
      group: "contact-invitation",
      validation: (rule) => rule.required(),
      fields: [...sectionFields()],
    }),
    // With no custom text, the home page uses the defaults in Website settings.
    ...seoFields({ path: () => "/" }),
  ],
  preview: {
    prepare: () => ({
      title: "Home page",
      subtitle: "Opening introduction, selected work, Malta, locations, services, and contact",
    }),
  },
});
