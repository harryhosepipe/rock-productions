import { HelpCircleIcon } from "@sanity/icons/HelpCircle";
import { defineConfig, defineSingleton } from "sanity";
import { route } from "sanity/router";
import { structureTool } from "sanity/structure";
import { media } from "sanity-plugin-media";
import { DocumentEditorLayout, StudioToolMenu } from "./components/DocumentEditorLayout";
import { documentEditors } from "./documentEditors";
import { editorStructure } from "./editorStructure";
import { StartHere } from "./components/StudioGuide";
import { WebsiteTool } from "./components/WebsiteTool";
import { websiteIcon } from "./navigation";
import { schemaTypes } from "./schemaTypes";
import { contactDetailsInitialValue } from "./schemaTypes/contactDetails";
import { websiteSettingsInitialValue } from "./schemaTypes/websiteSettings";
import { servicesPageInitialValue } from "./schemaTypes/servicesPage";
import { aboutPageInitialValue } from "./schemaTypes/aboutPage";
import { incentivesPageInitialValue } from "./schemaTypes/incentivesPage";
import { homePageInitialValue } from "./homePageDefaults";
import { workPageInitialValue } from "./workPageDefaults";

export default defineConfig({
  name: "default",
  title: "Rock Productions",

  projectId: "youin7wv",
  dataset: "production",

  plugins: [
    ...documentEditors.map((editor) =>
      structureTool({
        name: editor.name,
        title: editor.title,
        icon: editor.icon,
        structure: editorStructure,
      }),
    ),
    // Image library with tags, folders, and search. Also adds a "Media" option to image pickers.
    media(),
  ],

  studio: {
    components: { activeToolLayout: DocumentEditorLayout, toolMenu: StudioToolMenu },
  },

  document: {
    singletons: [
      defineSingleton({
        documentId: "workPage",
        schemaType: "workPage",
        title: "Work page",
        initialValue: workPageInitialValue,
      }),
      defineSingleton({
        documentId: "homePage",
        schemaType: "homePage",
        title: "Home page",
        initialValue: homePageInitialValue,
      }),
      defineSingleton({
        documentId: "aboutPage",
        schemaType: "aboutPage",
        title: "About",
        initialValue: aboutPageInitialValue,
      }),
      defineSingleton({
        documentId: "servicesPage",
        schemaType: "servicesPage",
        title: "Services",
        initialValue: servicesPageInitialValue,
      }),
      defineSingleton({
        documentId: "incentivesPage",
        schemaType: "incentivesPage",
        title: "Incentives",
        initialValue: incentivesPageInitialValue,
      }),
      defineSingleton({
        documentId: "locationsPage",
        schemaType: "locationsPage",
        title: "Locations page",
      }),
      defineSingleton({
        documentId: "directorsPage",
        schemaType: "directorsPage",
        title: "Directors page",
      }),
      defineSingleton({
        documentId: "contactDetails",
        schemaType: "contactDetails",
        title: "Contact details",
        initialValue: contactDetailsInitialValue,
      }),
      defineSingleton({
        documentId: "websiteSettings",
        schemaType: "websiteSettings",
        title: "Website settings",
        initialValue: websiteSettingsInitialValue,
      }),
    ],
    actions: (actions, context) =>
      documentEditors.some(
        (editor) => editor.singletonId && editor.singletonId === context.singleton,
      )
        ? // Every website build reads these pages, so they must stay published and unique.
          actions.filter(
            ({ action }) => !["delete", "unpublish", "duplicate"].includes(action ?? ""),
          )
        : actions,
  },

  tools: (tools) => [
    { name: "start", title: "Start here", icon: HelpCircleIcon, component: StartHere },
    {
      name: "website",
      title: "Website",
      icon: websiteIcon,
      component: WebsiteTool,
      router: route.create("/", [route.create("/:section", [route.create("/:subsection")])]),
    },
    ...tools,
  ],

  schema: {
    types: schemaTypes,
  },
});
