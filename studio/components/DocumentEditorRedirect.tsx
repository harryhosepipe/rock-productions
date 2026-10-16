import { Box, Text } from "@sanity/ui";
import { useEffect } from "react";
import { useRouter } from "sanity/router";
import { useWebsiteLink, WebsiteLink } from "./WebsiteLink";

export function DocumentEditorRedirect({ sectionId }: { sectionId: string }) {
  const { navigateUrl } = useRouter();
  const { href } = useWebsiteLink(sectionId);

  useEffect(() => {
    navigateUrl({ path: href, replace: true });
  }, [href, navigateUrl]);

  return (
    <Box padding={4}>
      <Text>
        Opening the editor… <WebsiteLink path={sectionId}>Open the editor</WebsiteLink>
      </Text>
    </Box>
  );
}
