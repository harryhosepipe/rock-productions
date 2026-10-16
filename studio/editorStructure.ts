import type { StructureBuilder, StructureResolver, UserComponent } from "sanity/structure";
import { DocumentEditorRedirect } from "./components/DocumentEditorRedirect";
import { documentEditors } from "./documentEditors";
import {
  helpSection,
  pages,
  libraries,
  settings,
  startSection,
  type StudioSection,
} from "./navigation";
import { createElement } from "react";

const SectionRedirect: UserComponent = ({ options }) =>
  createElement(DocumentEditorRedirect, {
    sectionId: typeof options?.sectionId === "string" ? options.sectionId : "start",
  });

function navigationItem(S: StructureBuilder, section: StudioSection) {
  const editor = documentEditors.find((item) => item.name === section.id);
  if (editor?.singletonId)
    return S.listItem()
      .singleton(editor.singletonId)
      .id(section.id)
      .title(section.title)
      .icon(section.icon);
  if (editor?.schemaType)
    return S.listItem()
      .id(section.id)
      .title(section.title)
      .icon(section.icon)
      .child(
        S.documentTypeList(editor.schemaType)
          .id(section.id)
          .title(section.title)
          .defaultOrdering(editor.defaultOrdering ?? [{ field: "name", direction: "asc" }]),
      );
  return S.listItem()
    .id(section.id)
    .title(section.title)
    .icon(section.icon)
    .child(
      S.component()
        .id(section.id)
        .title(section.title)
        .component(SectionRedirect)
        .options({ sectionId: section.id }),
    );
}

export const editorStructure: StructureResolver = (S) =>
  S.list()
    .id("website")
    .title("Your website")
    .items([
      navigationItem(S, startSection),
      ...pages.map((section) => navigationItem(S, section)),
      S.divider(),
      ...libraries.map((section) => navigationItem(S, section)),
      S.divider(),
      ...settings.map((section) => navigationItem(S, section)),
      S.divider(),
      navigationItem(S, helpSection),
    ]);
