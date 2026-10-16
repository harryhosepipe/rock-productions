import { CogIcon } from "@sanity/icons/Cog";
import { CaseIcon } from "@sanity/icons/Case";
import { ComposeIcon } from "@sanity/icons/Compose";
import { CreditCardIcon } from "@sanity/icons/CreditCard";
import { DocumentTextIcon } from "@sanity/icons/DocumentText";
import { EnvelopeIcon } from "@sanity/icons/Envelope";
import { MarkerIcon } from "@sanity/icons/Marker";
import { UsersIcon } from "@sanity/icons/Users";
import { UserIcon } from "@sanity/icons/User";
import type { ComponentType } from "react";

type DocumentEditor = {
  name: string;
  title: string;
  icon: ComponentType;
  defaultOrdering?: { field: string; direction: "asc" | "desc" }[];
} & ({ singletonId: string; schemaType?: never } | { schemaType: string; singletonId?: never });

export const documentEditors: DocumentEditor[] = [
  {
    name: "projects",
    title: "Projects",
    schemaType: "project",
    icon: CaseIcon,
    defaultOrdering: [
      { field: "sortOrder", direction: "asc" },
      { field: "title", direction: "asc" },
    ],
  },
  {
    name: "about-page",
    title: "About",
    singletonId: "aboutPage",
    icon: DocumentTextIcon,
  },
  {
    name: "services-page",
    title: "Services",
    singletonId: "servicesPage",
    icon: ComposeIcon,
  },
  {
    name: "incentives-page",
    title: "Incentives",
    singletonId: "incentivesPage",
    icon: CreditCardIcon,
  },
  {
    name: "locations",
    title: "Locations",
    schemaType: "location",
    icon: MarkerIcon,
    defaultOrdering: [
      { field: "sortOrder", direction: "asc" },
      { field: "name", direction: "asc" },
    ],
  },
  {
    name: "directors",
    title: "Directors",
    schemaType: "director",
    icon: UserIcon,
    defaultOrdering: [
      { field: "sortOrder", direction: "asc" },
      { field: "name", direction: "asc" },
    ],
  },
  {
    name: "clients",
    title: "Clients",
    schemaType: "client",
    icon: UsersIcon,
  },
  {
    name: "contact-details",
    title: "Contact details",
    singletonId: "contactDetails",
    icon: EnvelopeIcon,
  },
  {
    name: "website-settings",
    title: "Website settings",
    singletonId: "websiteSettings",
    icon: CogIcon,
  },
];

export function isDocumentEditor(name: string) {
  return documentEditors.some((editor) => editor.name === name);
}
