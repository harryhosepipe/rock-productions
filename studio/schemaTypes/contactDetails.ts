import { EnvelopeIcon } from "@sanity/icons/Envelope";
import { MarkerIcon } from "@sanity/icons/Marker";
import { ALL_FIELDS_GROUP, defineField, defineType } from "sanity";
import { SocialProfileInput } from "../components/SocialProfileInput";

export const contactDetailsInitialValue = {
  email: "info@rockproductionsmalta.com",
  primaryPhone: "+356 2735 9999",
  secondaryPhone: "+356 9961 3344",
  address: {
    streetAddress: "67 Marina Street",
    locality: "Pieta",
    postalCode: "PTA 9045",
    country: "Malta",
  },
  instagramUrl: "https://www.instagram.com/rockprodmalta/",
  facebookUrl: "https://www.facebook.com/RockProductionsMalta/",
  xUrl: "https://x.com/rockprodmalta",
  pinterestUrl: "https://www.pinterest.com/rockprodmalta/rock-productions-malta/",
};

export function validatePhoneNumber(value: string | undefined) {
  if (!value) return true;
  const digitCount = value.replace(/\D/g, "").length;
  return (
    (/^\+[1-9][\d ()-]+$/.test(value) && digitCount >= 7 && digitCount <= 15) ||
    "Enter a phone number with its country code, for example +356 2735 9999."
  );
}

export const contactDetails = defineType({
  name: "contactDetails",
  title: "Contact details",
  type: "document",
  icon: EnvelopeIcon,
  groups: [
    { ...ALL_FIELDS_GROUP, hidden: true },
    { name: "contact", title: "Email & phone", default: true },
    { name: "address", title: "Office address" },
    { name: "social", title: "Social media" },
  ],
  fields: [
    defineField({
      name: "email",
      title: "Enquiry email",
      type: "string",
      group: "contact",
      description:
        "The inbox clients should use to enquire about a production. Enter the email address only.",
      validation: (rule) =>
        rule
          .required()
          .email()
          .error("Enter a valid email address, for example info@rockproductionsmalta.com."),
    }),
    defineField({
      name: "primaryPhone",
      title: "Main phone number",
      type: "string",
      group: "contact",
      description: "Include the country code. Spaces are fine, for example +356 2735 9999.",
      validation: (rule) => rule.required().custom(validatePhoneNumber),
    }),
    defineField({
      name: "secondaryPhone",
      title: "Additional phone number",
      type: "string",
      group: "contact",
      description: "Optional. Add a second contact number, including its country code.",
      validation: (rule) => rule.custom(validatePhoneNumber),
    }),
    defineField({
      name: "address",
      title: "Office address",
      type: "object",
      icon: MarkerIcon,
      group: "address",
      description:
        "The public business address. Leave this section empty if you do not want to share an address.",
      options: { collapsible: false },
      fields: [
        defineField({ name: "streetAddress", title: "Street address", type: "text", rows: 2 }),
        defineField({ name: "locality", title: "Town or city", type: "string" }),
        defineField({ name: "postalCode", title: "Postal code", type: "string" }),
        defineField({ name: "country", title: "Country", type: "string" }),
      ],
    }),
    defineField({
      name: "instagramUrl",
      title: "Instagram profile",
      type: "url",
      group: "social",
      components: { input: SocialProfileInput },
      description:
        "Optional. Paste the full profile link, starting with https://. Leave empty to omit Instagram.",
      validation: (rule) =>
        rule
          .uri({ scheme: ["https"], allowRelative: false })
          .error("Enter a full profile link starting with https://."),
    }),
    defineField({
      name: "facebookUrl",
      title: "Facebook page",
      type: "url",
      group: "social",
      components: { input: SocialProfileInput },
      description:
        "Optional. Paste the full page link, starting with https://. Leave empty to omit Facebook.",
      validation: (rule) =>
        rule
          .uri({ scheme: ["https"], allowRelative: false })
          .error("Enter a full page link starting with https://."),
    }),
    defineField({
      name: "xUrl",
      title: "X (formerly Twitter) profile",
      type: "url",
      group: "social",
      components: { input: SocialProfileInput },
      description:
        "Optional. Paste the full profile link from x.com, starting with https://. Leave empty to omit X.",
      validation: (rule) =>
        rule
          .uri({ scheme: ["https"], allowRelative: false })
          .error("Enter a full profile link starting with https://."),
    }),
    defineField({
      name: "pinterestUrl",
      title: "Pinterest profile or board",
      type: "url",
      group: "social",
      components: { input: SocialProfileInput },
      description:
        "Optional. Paste the full Pinterest profile or board link, starting with https://. Leave empty to omit Pinterest.",
      validation: (rule) =>
        rule
          .uri({ scheme: ["https"], allowRelative: false })
          .error("Enter a full Pinterest link starting with https://."),
    }),
    defineField({
      name: "tiktokUrl",
      title: "TikTok profile",
      type: "url",
      group: "social",
      components: { input: SocialProfileInput },
      description:
        "Optional. Add your TikTok profile link, starting with https://, when you are ready to use TikTok. Leave empty for now.",
      validation: (rule) =>
        rule
          .uri({ scheme: ["https"], allowRelative: false })
          .error("Enter a full TikTok profile link starting with https://."),
    }),
  ],
  preview: {
    select: { email: "email" },
    prepare: ({ email }) => ({
      title: "Contact details",
      subtitle: email || "Email, phone, address, and social media",
    }),
  },
});
