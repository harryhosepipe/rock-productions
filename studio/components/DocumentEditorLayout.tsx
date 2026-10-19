import { Card, Flex, Text } from "@sanity/ui";
import type { ActiveToolLayoutProps, ToolMenuProps } from "sanity";
import { useEffect } from "react";
import { useRouter, useRouterState } from "sanity/router";
import { documentEditors, isDocumentEditor } from "../documentEditors";
import { WebsiteLink } from "./WebsiteLink";

export function DocumentEditorLayout(props: ActiveToolLayoutProps) {
  const editor = documentEditors.find((item) => item.name === props.activeTool.name);
  if (!editor) return props.renderDefault(props);
  return <EditorContent {...props} defaultSection={editor.name} />;
}

function EditorContent({
  defaultSection,
  ...props
}: ActiveToolLayoutProps & { defaultSection: string }) {
  const { navigate } = useRouter();
  const state = useRouterState();
  const hasPanes = Array.isArray(state.panes) && state.panes.length > 0;

  useEffect(() => {
    if (!hasPanes) navigate({ panes: [[{ id: defaultSection }]] }, { replace: true });
  }, [defaultSection, hasPanes, navigate]);

  const selectedId =
    Array.isArray(state.panes) && Array.isArray(state.panes[0])
      ? state.panes[0][0]?.id
      : defaultSection;
  const editor = documentEditors.find((item) => item.name === selectedId);
  return (
    <Flex direction="column" height="fill">
      <Card padding={3} tone="primary" borderBottom flex="none">
        <Text size={1}>
          Changes save as drafts. Publish your edits, then open{" "}
          <WebsiteLink path="updates">Website updates</WebsiteLink> and choose Rebuild website when
          you are ready.
        </Text>
      </Card>
      <Flex as="main" aria-label={`${editor?.title ?? "Website"} editor`} flex={1} overflow="auto">
        {props.renderDefault(props)}
      </Flex>
    </Flex>
  );
}

export function StudioToolMenu(props: ToolMenuProps) {
  // The editor is reached from the sidebar; avoid a duplicate top-level tab.
  return props.renderDefault({
    ...props,
    tools: props.tools.filter((tool) => !isDocumentEditor(tool.name)),
  });
}
