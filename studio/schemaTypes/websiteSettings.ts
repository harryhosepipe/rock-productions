import { CogIcon } from "@sanity/icons/Cog";
import { ALL_FIELDS_GROUP, defineArrayMember, defineField, defineType } from "sanity";
import { seoGroup } from "./seo";

export const websiteSettingsInitialValue = {
  siteName: "Rock Productions",
  tagline: "Film & still production",
  locationLabel: "Malta · Mediterranean",
  copyrightHolder: "Rock Productions Malta Ltd.",
  mainNavigation: [
    { _type: "navigationLink", label: "Work", destinationType: "page", page: "work" },
    { _type: "navigationLink", label: "Locations", destinationType: "page", page: "locations" },
    { _type: "navigationLink", label: "Services", destinationType: "page", page: "services" },
    { _type: "navigationLink", label: "Incentives", destinationType: "page", page: "incentives" },
    { _type: "navigationLink", label: "Directors", destinationType: "page", page: "directors" },
    {
      _type: "navigationLink",
      label: "About",
      destinationType: "external",
      externalUrl: "https://rockproductionsmalta.com/aboutus.html",
    },
  ],
  footerNavigation: [],
  defaultTitle: "Rock Productions — Your vision. Our island.",
  defaultDescription:
    "Your vision. Our island. Full-service film, photo and TV production on the islands of Malta.",
};

export const websiteSettings = defineType({
  name: "websiteSettings",
  title: "Website settings",
  type: "document",
  icon: CogIcon,
  groups: [
    { ...ALL_FIELDS_GROUP, hidden: true },
    { name: "identity", title: "Website identity", default: true },
    { name: "navigation", title: "Menus & footer" },
    seoGroup,
  ],
  fields: [
    defineField({
      name: "siteName",
      title: "Website name",
      type: "string",
      group: "identity",
      description: "The public name of your business, for example Rock Productions.",
      validation: (rule) => rule.required().error("Add the name of your website."),
    }),
    defineField({
      name: "logo",
      title: "Website logo",
      type: "image",
      group: "identity",
      description:
        "Used in the navigation bar and footer on every page. Upload the complete logo as an SVG or transparent PNG, with artwork that is visible on a dark background. JPEG and WebP are also supported. Leave empty to keep the original Rock Productions logo. Publish, then choose Rebuild website in Website updates to put it live.",
      options: { hotspot: false, accept: "image/svg+xml,image/png,image/jpeg,image/webp" },
    }),
    defineField({
      name: "tagline",
      title: "Short business description",
      type: "string",
      group: "identity",
      description: "The short line beside your logo, for example Film & still production.",
    }),
    defineField({
      name: "locationLabel",
      title: "Location line",
      type: "string",
      group: "identity",
      description:
        "A short description of where you work, for example Malta · Mediterranean. Your office address belongs in Contact details.",
    }),
    defineField({
      name: "copyrightHolder",
      title: "Copyright owner",
      type: "string",
      group: "navigation",
      description:
        "The business name in the footer copyright line. Enter the name only, without © or a year.",
      validation: (rule) => rule.required().error("Add the name of the copyright owner."),
    }),
    defineField({
      name: "mainNavigation",
      title: "Main menu",
      type: "array",
      group: "navigation",
      description:
        "Links at the top of the website. Drag to change their order. Open a link to edit its text and destination.",
      of: [defineArrayMember({ type: "navigationLink" })],
      validation: (rule) => [
        rule.required().min(1).error("Add at least one main menu link."),
        rule.max(6).warning("A short main menu is easier to use. Aim for six links or fewer."),
      ],
    }),
    defineField({
      name: "footerNavigation",
      title: "Footer links",
      type: "array",
      group: "navigation",
      description:
        "Optional extra links at the bottom of the website. Social media profiles are managed in Contact details.",
      of: [defineArrayMember({ type: "navigationLink" })],
      validation: (rule) =>
        rule.max(6).warning("Keep the footer focused. Aim for six links or fewer."),
    }),
    defineField({
      name: "defaultTitle",
      title: "Default search title",
      type: "string",
      group: "sharing",
      description:
        "The home page title in Google, browser tabs, and shared links. Other pages use their own name followed by the website name unless you change it in their Search & sharing tab.",
      validation: (rule) => [
        rule.required().error("Add a default search title."),
        rule
          .max(60)
          .warning(
            "Aim for around 60 characters or fewer so the title is easy to read in search results.",
          ),
      ],
    }),
    defineField({
      name: "defaultDescription",
      title: "Default search description",
      type: "text",
      rows: 3,
      group: "sharing",
      description:
        "A short summary of the business, used on the home page and when a page has no text of its own to summarize. Search engines may choose different text.",
      validation: (rule) => [
        rule.required().error("Add a short description of your business."),
        rule
          .max(160)
          .warning(
            "Aim for around 160 characters or fewer. Longer text may be shortened in search results.",
          ),
      ],
    }),
    defineField({
      name: "sharingImage",
      title: "Default sharing image",
      type: "image",
      group: "sharing",
      description:
        "Optional. Shown when someone shares a page without its own sharing image. Leave empty to use the opening photograph from the Home page. A landscape image around 1200 × 630 pixels works well. Publish, then choose Rebuild website in Website updates to put it live.",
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
      name: "hideWebsiteFromSearch",
      title: "Hide the whole website from search engines",
      type: "boolean",
      group: "sharing",
      initialValue: false,
      description:
        "Turn on only while the website should stay out of Google, for example before launch. Visitors can still open it. Turn off again, publish, and rebuild the website when it is ready to be found.",
    }),
  ],
  preview: {
    select: { siteName: "siteName" },
    prepare: ({ siteName }) => ({
      title: "Website settings",
      subtitle: siteName || "Website identity, menus, and sharing defaults",
    }),
  },
});
