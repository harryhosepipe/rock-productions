import type { ReactNode } from "react";
import { useWorkspace } from "sanity";
import { useLink } from "sanity/router";
import { isDocumentEditor } from "../documentEditors";

export function useWebsiteLink(path: string) {
  const { basePath } = useWorkspace();
  const destination = isDocumentEditor(path) ? `/${path}/${path}` : `/website/${path}`;
  const href = `${basePath.replace(/\/$/, "")}${destination}`;
  return { href, ...useLink({ href }) };
}

export function WebsiteLink({ path, children }: { path: string; children: ReactNode }) {
  return <a {...useWebsiteLink(path)}>{children}</a>;
}
