import { createElement, type ReactNode } from "react";
import { useWorkspace } from "sanity";
import { useLink } from "sanity/router";
import { isDocumentEditor } from "../documentEditors";

export function useWebsiteLink(path: string) {
  const { basePath } = useWorkspace();
  const editorPath = path.startsWith("home-page/") ? "home-page" : path;
  const destination =
    path === "home-page/client-logos"
      ? "/clients/clients"
      : isDocumentEditor(editorPath)
        ? `/${editorPath}/${editorPath}`
        : `/website/${path}`;
  const href = `${basePath.replace(/\/$/, "")}${destination}`;
  return { href, ...useLink({ href }) };
}

export function WebsiteLink({ path, children }: { path: string; children: ReactNode }) {
  // createElement keeps this importable from schema files, which tests load without JSX support.
  return createElement("a", useWebsiteLink(path), children);
}
