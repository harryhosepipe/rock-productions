import type { SchemaTypeDefinition } from "sanity";
import { aboutPage } from "./aboutPage";
import { client } from "./client";
import { contactDetails } from "./contactDetails";
import { director } from "./director";
import { incentivesPage } from "./incentivesPage";
import { location } from "./location";
import { navigationLink } from "./navigationLink";
import { project } from "./project";
import { servicesPage } from "./servicesPage";
import { websiteSettings } from "./websiteSettings";

export const schemaTypes: SchemaTypeDefinition[] = [
  aboutPage,
  client,
  contactDetails,
  director,
  incentivesPage,
  location,
  navigationLink,
  project,
  servicesPage,
  websiteSettings,
];
