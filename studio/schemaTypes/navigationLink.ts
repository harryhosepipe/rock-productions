import { LinkIcon } from "@sanity/icons/Link";
import { defineField, defineType } from "sanity";

export const homePageDestinations = [
  { title: "Top of the page", value: "top" },
  { title: "Selected work", value: "work" },
  { title: "Why Malta", value: "why-malta" },
  { title: "Locations", value: "locations" },
  { title: "Production services", value: "services" },
  { title: "Contact", value: "contact" },
];

export const sitePages = [
  { title: "Home", value: "home" },
  { title: "Work", value: "work" },
  { title: "Locations", value: "locations" },
  { title: "Services", value: "services" },
  { title: "Incentives", value: "incentives" },
  { title: "Directors", value: "directors" },
  { title: "About", value: "about" },
];

export function validateSitePage(value: string | undefined) {
  return sitePages.some((page) => page.value === value) || "Choose a page on this website.";
}

export function validateHomePageDestination(value: string | undefined) {
  return (
    homePageDestinations.some((item) => item.value === value) ||
    "Choose a section of the home page."
  );
}

export function validateWebPageUrl(value: string | undefined) {
  const message = "Paste a full web page link starting with https:// or http://.";
  if (!value || !/^https?:\/\//i.test(value)) return message;
  try {
    const url = new URL(value);
    return ((url.protocol === "https:" || url.protocol === "http:") && !!url.hostname) || message;
  } catch {
    return message;
  }
}

export const navigationLink = defineType({
  name: "navigationLink",
  title: "Menu link",
  type: "object",
  icon: LinkIcon,
  initialValue: { destinationType: "section" },
  fields: [
    defineField({
      name: "label",
      title: "Link text",
      type: "string",
      description: "The words visitors will see, for example Work or About.",
      validation: (rule) => [
        rule.required().error("Add the text visitors should see."),
        rule.max(32).warning("Short labels are easier to scan. Aim for a few words."),
      ],
    }),
    defineField({
      name: "destinationType",
      title: "Where should this link go?",
      type: "string",
      options: {
        layout: "radio",
        list: [
          { title: "A page on this website", value: "page" },
          { title: "A section on the home page", value: "section" },
          { title: "Another web page", value: "external" },
        ],
      },
      validation: (rule) =>
        rule
          .required()
          .custom(
            (value) =>
              value === "section" ||
              value === "page" ||
              value === "external" ||
              "Choose where the link should go.",
          ),
    }),
    defineField({
      name: "page",
      title: "Website page",
      type: "string",
      options: { list: sitePages },
      hidden: ({ parent }) => parent?.destinationType !== "page",
      validation: (rule) =>
        rule.custom((value, context) =>
          (context.parent as { destinationType?: string } | undefined)?.destinationType === "page"
            ? validateSitePage(value)
            : true,
        ),
    }),
    defineField({
      name: "section",
      title: "Home page section",
      type: "string",
      options: { list: homePageDestinations },
      hidden: ({ parent }) => parent?.destinationType !== "section",
      validation: (rule) =>
        rule.custom((value, context) =>
          context.parent &&
          (context.parent as { destinationType?: string }).destinationType === "section"
            ? validateHomePageDestination(value)
            : true,
        ),
    }),
    defineField({
      name: "externalUrl",
      title: "Web page link",
      type: "url",
      description:
        "Copy the complete address from your browser, for example https://rockproductionsmalta.com/aboutus.html.",
      hidden: ({ parent }) => parent?.destinationType !== "external",
      validation: (rule) =>
        rule.custom((value, context) =>
          context.parent &&
          (context.parent as { destinationType?: string }).destinationType === "external"
            ? validateWebPageUrl(value)
            : true,
        ),
    }),
  ],
  preview: {
    select: {
      title: "label",
      destinationType: "destinationType",
      page: "page",
      section: "section",
      externalUrl: "externalUrl",
    },
    prepare: ({ title, destinationType, page, section, externalUrl }) => ({
      title: title || "New menu link",
      subtitle:
        destinationType === "page"
          ? sitePages.find((item) => item.value === page)?.title || "Choose a website page"
          : destinationType === "section"
            ? `Home page · ${homePageDestinations.find((item) => item.value === section)?.title ?? "Choose a section"}`
            : externalUrl || "Add a web page link",
    }),
  },
});
