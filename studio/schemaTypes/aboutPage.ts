import { DocumentTextIcon } from "@sanity/icons/DocumentText";
import { ImageIcon } from "@sanity/icons/Image";
import { LinkIcon } from "@sanity/icons/Link";
import { ALL_FIELDS_GROUP, defineArrayMember, defineField, defineType } from "sanity";
import { OpeningImageInput } from "../components/OpeningImageInput";
import { seoFields, seoGroup, text } from "./seo";

export const aboutPageInitialValue = {
  title: "About",
  galleryHeading: "Rock Productions in action",
  galleryIntroduction: "Check out some ‘behind the scenes’",
};

const imageDescription = () =>
  defineField({
    name: "alt",
    title: "Image description",
    type: "string",
    description: "Describe the image for people who cannot see it. Identify logos by name.",
    validation: (rule) =>
      rule.custom((value, context) =>
        (context.parent as { asset?: unknown } | undefined)?.asset && !value?.trim()
          ? "Add an image description."
          : true,
      ),
  });

export const aboutPage = defineType({
  name: "aboutPage",
  title: "About",
  type: "document",
  icon: DocumentTextIcon,
  groups: [
    { ...ALL_FIELDS_GROUP, hidden: true },
    { name: "story", title: "About Rock", default: true },
    { name: "gallery", title: "Behind the scenes" },
    seoGroup,
  ],
  fields: [
    defineField({
      name: "title",
      title: "Page title",
      type: "string",
      group: "story",
      validation: (rule) =>
        rule.required().custom((value) => Boolean(value?.trim()) || "Add the page title."),
    }),
    defineField({
      name: "openingImage",
      title: "Opening photograph",
      type: "image",
      group: "story",
      description:
        "The large photograph below the page title. Upload one, or choose from the behind-the-scenes photographs. When empty, the page uses the first behind-the-scenes photograph, shown here.",
      options: { accept: "image/jpeg,image/png,image/webp", hotspot: true },
      components: { input: OpeningImageInput },
      validation: (rule) => rule.assetRequired(),
      fields: [
        imageDescription(),
        defineField({ name: "caption", title: "Caption", type: "string" }),
      ],
    }),
    defineField({
      name: "sections",
      title: "About sections",
      type: "array",
      group: "story",
      description:
        "Your company, scope, associations, team, Malta, sustainability, and name. Open a section to edit its text, optional image, and link. Drag to reorder, or add and remove sections.",
      of: [
        defineArrayMember({
          name: "aboutSection",
          title: "About section",
          type: "object",
          icon: DocumentTextIcon,
          fields: [
            defineField({
              name: "heading",
              title: "Heading",
              type: "string",
              validation: (rule) =>
                rule.required().custom((value) => Boolean(value?.trim()) || "Add a heading."),
            }),
            defineField({
              name: "text",
              title: "Text",
              type: "text",
              rows: 6,
              description: "Separate paragraphs with a blank line.",
              validation: (rule) =>
                rule.required().custom((value) => Boolean(value?.trim()) || "Add section text."),
            }),
            defineField({
              name: "image",
              title: "Section image",
              type: "image",
              description:
                "Optional logo, chart, or photograph. Keep the complete artwork when uploading logos and charts.",
              options: { accept: "image/svg+xml,image/png,image/jpeg,image/webp", hotspot: true },
              validation: (rule) => rule.assetRequired(),
              fields: [
                imageDescription(),
                defineField({
                  name: "linkUrl",
                  title: "Image link",
                  type: "url",
                  description:
                    "Optional. A full website address to open when this image is selected.",
                  validation: (rule) => rule.uri({ scheme: ["http", "https"] }),
                }),
              ],
            }),
            defineField({
              name: "link",
              title: "Section link",
              type: "object",
              icon: LinkIcon,
              description: "Optional invitation after the section, such as a link to Contact.",
              fields: [
                defineField({
                  name: "label",
                  title: "Link text",
                  type: "string",
                  validation: (rule) =>
                    rule.required().custom((value) => Boolean(value?.trim()) || "Add link text."),
                }),
                defineField({
                  name: "url",
                  title: "Destination",
                  type: "url",
                  validation: (rule) => rule.required().uri({ scheme: ["http", "https"] }),
                }),
              ],
              preview: { select: { title: "label", subtitle: "url" } },
            }),
          ],
          preview: { select: { title: "heading", subtitle: "text", media: "image" } },
        }),
      ],
      validation: (rule) => rule.required().min(1).error("Add at least one About section."),
    }),
    defineField({
      name: "galleryHeading",
      title: "Gallery heading",
      type: "string",
      group: "gallery",
      validation: (rule) =>
        rule.required().custom((value) => Boolean(value?.trim()) || "Add the gallery heading."),
    }),
    defineField({
      name: "galleryIntroduction",
      title: "Gallery introduction",
      type: "text",
      rows: 3,
      group: "gallery",
    }),
    defineField({
      name: "gallery",
      title: "Behind-the-scenes photographs",
      type: "array",
      group: "gallery",
      description:
        "Add production photos, edit their descriptions, and drag to change their order.",
      of: [
        defineArrayMember({
          name: "behindScenesImage",
          title: "Production photograph",
          type: "image",
          icon: ImageIcon,
          options: { accept: "image/jpeg,image/png,image/webp", hotspot: true },
          validation: (rule) => rule.required().assetRequired(),
          fields: [
            imageDescription(),
            defineField({ name: "caption", title: "Caption", type: "string" }),
          ],
          preview: { select: { title: "alt", subtitle: "caption", media: "asset" } },
        }),
      ],
      validation: (rule) => rule.required().min(1).error("Add at least one production photograph."),
    }),
    ...seoFields({
      path: () => "/about/",
      name: (document) => text(document.title),
      description: (document) => (document.sections as { text?: unknown }[] | undefined)?.[0]?.text,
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
      title: title || "About",
      subtitle: "About Rock and behind the scenes",
    }),
  },
});
