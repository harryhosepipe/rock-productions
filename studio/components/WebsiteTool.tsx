import { useRouterState } from "sanity/router";
import { helpSection, homePage, startSection, websiteSections } from "../navigation";
import { HelpGuide, MissingSectionGuide, SectionGuide, StartHereGuide } from "./StudioGuide";
import { StudioSidebar } from "./StudioSidebar";
import { DocumentEditorRedirect } from "./DocumentEditorRedirect";
import { isDocumentEditor } from "../documentEditors";
import { WebsiteUpdates } from "./WebsiteUpdates";

export function WebsiteTool() {
  const state = useRouterState();
  const sectionId = typeof state.section === "string" ? state.section : startSection.id;
  const section = websiteSections.find((item) => item.id === sectionId);
  const child = section?.children?.find((item) => item.id === state.subsection);

  let content;
  if (state.subsection) {
    content =
      child && sectionId === homePage.id ? (
        <DocumentEditorRedirect sectionId={child.id === "client-logos" ? "clients" : "home-page"} />
      ) : child ? (
        <SectionGuide section={child} />
      ) : (
        <MissingSectionGuide />
      );
  } else if (sectionId === startSection.id) {
    content = <StartHereGuide />;
  } else if (sectionId === helpSection.id) {
    content = <HelpGuide />;
  } else if (sectionId === "updates") {
    content = <WebsiteUpdates />;
  } else if (sectionId === homePage.id) {
    content = <DocumentEditorRedirect sectionId="home-page" />;
  } else if (isDocumentEditor(sectionId)) {
    content = <DocumentEditorRedirect sectionId={sectionId} />;
  } else {
    content = section ? <SectionGuide section={section} /> : <MissingSectionGuide />;
  }

  return <StudioSidebar activeSection={child?.id ?? sectionId}>{content}</StudioSidebar>;
}
