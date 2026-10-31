import { BlockContentIcon } from "@sanity/icons/BlockContent";
import { CaseIcon } from "@sanity/icons/Case";
import { CogIcon } from "@sanity/icons/Cog";
import { ComposeIcon } from "@sanity/icons/Compose";
import { CreditCardIcon } from "@sanity/icons/CreditCard";
import { DocumentTextIcon } from "@sanity/icons/DocumentText";
import { EarthGlobeIcon } from "@sanity/icons/EarthGlobe";
import { EnvelopeIcon } from "@sanity/icons/Envelope";
import { HelpCircleIcon } from "@sanity/icons/HelpCircle";
import { HomeIcon } from "@sanity/icons/Home";
import { MarkerIcon } from "@sanity/icons/Marker";
import { PlayIcon } from "@sanity/icons/Play";
import { SearchIcon } from "@sanity/icons/Search";
import { StarIcon } from "@sanity/icons/Star";
import { UsersIcon } from "@sanity/icons/Users";
import { UserIcon } from "@sanity/icons/User";
import type { ComponentType } from "react";

export interface StudioSection {
  id: string;
  title: string;
  description: string;
  icon: ComponentType;
  includes: string[];
  children?: StudioSection[];
}

export const startSection: StudioSection = {
  id: "start",
  title: "Start here",
  description: "An introduction to your website Studio.",
  icon: HomeIcon,
  includes: [],
};

export const updatesSection: StudioSection = {
  id: "updates",
  title: "Website updates",
  description: "Review published changes and rebuild the live website when you are ready.",
  icon: EarthGlobeIcon,
  includes: [],
};

// Stable IDs are also Studio URL segments. Keep them when adding editors later.
export const homePage: StudioSection = {
  id: "home-page",
  title: "Home page",
  description: "The main page of your website, organized from top to bottom.",
  icon: HomeIcon,
  includes: [],
  children: [
    {
      id: "introduction",
      title: "Opening introduction",
      description: "The first thing visitors see when they arrive.",
      icon: PlayIcon,
      includes: ["Main heading and introduction", "Opening image", "Showreel link"],
    },
    {
      id: "client-logos",
      title: "Client logos",
      description: "The clients featured in the moving logo strip.",
      icon: UsersIcon,
      includes: [
        "All published clients with logos",
        "Drag to reorder logos in your Clients library",
      ],
    },
    {
      id: "featured-work",
      title: "Selected work",
      description: "The projects you want visitors to discover first.",
      icon: StarIcon,
      includes: ["Section heading and introduction", "A selection from your Projects library"],
    },
    {
      id: "why-malta",
      title: "Why Malta",
      description: "What makes Malta a great place to produce a shoot.",
      icon: EarthGlobeIcon,
      includes: ["Heading and introduction", "Key benefits", "Island facts and figures"],
    },
    {
      id: "featured-locations",
      title: "Featured locations",
      description: "A taste of the landscapes and settings available in Malta.",
      icon: MarkerIcon,
      includes: [
        "Heading and introduction",
        "One chosen photograph for each location category",
        "Text highlights below the carousel",
      ],
    },
    {
      id: "services",
      title: "Production services",
      description: "How Rock Productions helps bring a production to life.",
      icon: ComposeIcon,
      includes: ["Heading and introduction", "Service names and descriptions", "About page link"],
    },
    {
      id: "contact-invitation",
      title: "Contact invitation",
      description: "The invitation to get in touch at the end of the page.",
      icon: EnvelopeIcon,
      includes: ["Contact heading", "Invitation text and enquiry button"],
    },
    {
      id: "search-sharing",
      title: "Search & sharing",
      description: "How the home page appears in Google and when it is shared.",
      icon: SearchIcon,
      includes: ["Search title and description", "Sharing image", "Search engine visibility"],
    },
  ],
};

export const pages: StudioSection[] = [
  homePage,
  {
    id: "work-page",
    title: "Work",
    description:
      "The portfolio introduction and search information. Projects are managed in the Projects library.",
    icon: CaseIcon,
    includes: [
      "Opening heading and introduction",
      "Page search and sharing information",
      "All published projects in listing order",
    ],
  },
  {
    id: "about-page",
    title: "About",
    description:
      "Your company story, working in Malta, sustainability, and behind-the-scenes photos.",
    icon: DocumentTextIcon,
    includes: [
      "Company, scope, associations, and team",
      "Malta as a production destination, sustainability, and the Rock name",
      "An ordered behind-the-scenes photo gallery",
      "Page search and sharing information",
    ],
  },
  {
    id: "services-page",
    title: "Services",
    description: "Your approach to production and the full list of services you offer.",
    icon: ComposeIcon,
    includes: [
      "Approach heading and introduction",
      "Services heading and introduction",
      "An ordered service list",
      "Page search and sharing information",
    ],
  },
  {
    id: "incentives-page",
    title: "Incentives",
    description: "Information about TV and film production incentives in Malta and how to enquire.",
    icon: CreditCardIcon,
    includes: [
      "Page heading",
      "Incentives copy with bold emphasis and links",
      "Page search and sharing information",
    ],
  },
  {
    id: "locations-page",
    title: "Locations page",
    description:
      "How the Locations page appears in search results and shared links. Locations themselves are managed in the Locations library.",
    icon: MarkerIcon,
    includes: ["Page search and sharing information"],
  },
  {
    id: "directors-page",
    title: "Directors page",
    description:
      "How the Directors page appears in search results and shared links. Director profiles are managed in the Directors library.",
    icon: UserIcon,
    includes: ["Page search and sharing information"],
  },
];

export const libraries: StudioSection[] = [
  {
    id: "projects",
    title: "Projects",
    description: "Your portfolio of film, photography, and production work.",
    icon: CaseIcon,
    includes: [
      "Project titles, production types, categories, and clients",
      "Cover images, photo galleries, descriptions, and credits",
      "Film links, Motion and Photo views, and drag-to-reorder portfolio ordering",
    ],
  },
  {
    id: "locations",
    title: "Locations",
    description: "The places and settings you can offer for a production.",
    icon: MarkerIcon,
    includes: ["Location names and descriptions", "Photos and captions", "Location categories"],
  },
  {
    id: "clients",
    title: "Clients",
    description: "Client names and logos, kept together in one place.",
    icon: UsersIcon,
    includes: ["Client names", "Client logos and image descriptions"],
  },
  {
    id: "directors",
    title: "Directors",
    description: "The directors you represent, with portraits, biographies, and selected work.",
    icon: UserIcon,
    includes: [
      "Names, nationalities, and roles",
      "Portraits and biographies",
      "Film and showreel links",
      "Listing order",
    ],
  },
];

export const settings: StudioSection[] = [
  {
    id: "contact-details",
    title: "Contact details",
    description: "The shared contact information used across your website.",
    icon: EnvelopeIcon,
    includes: ["Email and telephone numbers", "Office address", "Social media links"],
  },
  {
    id: "website-settings",
    title: "Website settings",
    description: "Your website logo, identity, menus, and sharing information.",
    icon: CogIcon,
    includes: [
      "Website name and logo",
      "Navigation and footer links",
      "Default search and sharing information",
    ],
  },
];

export const helpSection: StudioSection = {
  id: "help",
  title: "Help & guidance",
  description: "A quick guide to finding your way around the Studio.",
  icon: HelpCircleIcon,
  includes: [],
};

export const websiteSections = [...pages, ...libraries, ...settings];
export const websiteIcon = BlockContentIcon;
