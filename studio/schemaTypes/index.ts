import type { SchemaTypeDefinition } from "sanity";
import { aboutPage } from "./aboutPage";
import { client } from "./client";
import { contactDetails } from "./contactDetails";
import { director } from "./director";
import { incentivesPage } from "./incentivesPage";
import { location } from "./location";
import { homePage } from "./homePage";
import { navigationLink } from "./navigationLink";
import { project } from "./project";
import { servicesPage } from "./servicesPage";
import { websiteSettings } from "./websiteSettings";
import { workPage } from "./workPage";

export const schemaTypes: SchemaTypeDefinition[] = [
  aboutPage,
  client,
  contactDetails,
  director,
  incentivesPage,
  location,
  homePage,
  navigationLink,
  project,
  servicesPage,
  websiteSettings,
  workPage,
];
