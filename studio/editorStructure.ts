import { orderableDocumentListDeskItem } from "@sanity/orderable-document-list";
import type { StructureBuilder, StructureResolver, UserComponent } from "sanity/structure";
import { DocumentEditorRedirect } from "./components/DocumentEditorRedirect";
import { documentEditors } from "./documentEditors";
import {
  helpSection,
  pages,
  libraries,
  settings,
  startSection,
  updatesSection,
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

export const editorStructure: StructureResolver = (S, context) => {
  const item = (section: StudioSection) => {
    if (section.id === "clients")
      return orderableDocumentListDeskItem({
        type: "client",
        id: "clients",
        title: "Clients · drag to reorder",
        icon: section.icon,
        S,
        context,
      });
    if (section.id !== "projects") return navigationItem(S, section);
    return S.listItem()
      .id("projects")
      .title("Projects")
      .icon(section.icon)
      .child(
        S.list()
          .title("Projects")
          .items([
            orderableDocumentListDeskItem({
              type: "project",
              id: "all-projects",
              title: "All projects · drag to reorder",
              S,
              context,
            }),
            ...["motion", "photo"].map((category) =>
              S.listItem()
                .id(category)
                .title(category === "motion" ? "Motion" : "Photo")
                .child(
                  S.documentTypeList("project")
                    .id(`${category}-projects`)
                    .title(category === "motion" ? "Motion projects" : "Photo projects")
                    .filter('_type == "project" && $category in categories')
                    .params({ category })
                    .defaultOrdering([
                      { field: "orderRank", direction: "asc" },
                      { field: "sortOrder", direction: "asc" },
                    ]),
                ),
            ),
          ]),
      );
  };
  return S.list()
    .id("website")
    .title("Your website")
    .items([
      navigationItem(S, startSection),
      navigationItem(S, updatesSection),
      S.divider(),
      ...pages.map((section) => navigationItem(S, section)),
      S.divider(),
      ...libraries.map(item),
      S.divider(),
      ...settings.map((section) => navigationItem(S, section)),
      S.divider(),
      navigationItem(S, helpSection),
    ]);
};
