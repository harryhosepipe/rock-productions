import { MenuIcon } from "@sanity/icons/Menu";
import { Box, Button, Card, Dialog, Flex, Stack, Text } from "@sanity/ui";
import { MenuDivider } from "@sanity/ui/menu";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import {
  helpSection,
  homePage,
  libraries,
  pages,
  settings,
  startSection,
  updatesSection,
  type StudioSection,
} from "../navigation";
import { useWebsiteLink } from "./WebsiteLink";

function SidebarLink({
  section,
  activeSection,
  onNavigate,
  parent = "",
}: {
  section: StudioSection;
  activeSection: string;
  onNavigate?: () => void;
  parent?: string;
}) {
  const link = useWebsiteLink(`${parent}${section.id}`);
  const selected = section.id === activeSection;

  return (
    <Button
      as="a"
      {...link}
      onClick={(event) => {
        link.onClick(event);
        onNavigate?.();
      }}
      icon={section.icon}
      text={section.title}
      selected={selected}
      mode="bleed"
      tone={selected ? "primary" : "default"}
      textAlign="left"
      justify="flex-start"
      width="fill"
      aria-current={selected ? "page" : undefined}
      padding={3}
      radius={2}
    />
  );
}

function SidebarNavigation({
  activeSection,
  onNavigate,
}: {
  activeSection: string;
  onNavigate?: () => void;
}) {
  const linkProps = { activeSection, onNavigate };
  return (
    <Stack gap={1}>
      <SidebarLink section={startSection} {...linkProps} />
      <SidebarLink section={updatesSection} {...linkProps} />
      <MenuDivider />
      <SidebarLink section={homePage} {...linkProps} />
      {(activeSection === homePage.id ||
        homePage.children?.some((child) => child.id === activeSection)) && (
        <Box paddingLeft={3}>
          <Stack gap={1}>
            {homePage.children?.map((section) => (
              <SidebarLink key={section.id} section={section} parent="home-page/" {...linkProps} />
            ))}
          </Stack>
        </Box>
      )}
      {pages
        .filter((section) => section.id !== homePage.id)
        .map((section) => (
          <SidebarLink key={section.id} section={section} {...linkProps} />
        ))}
      <MenuDivider />
      {libraries.map((section) => (
        <SidebarLink key={section.id} section={section} {...linkProps} />
      ))}
      <MenuDivider />
      {settings.map((section) => (
        <SidebarLink key={section.id} section={section} {...linkProps} />
      ))}
      <MenuDivider />
      <SidebarLink section={helpSection} {...linkProps} />
    </Stack>
  );
}

export function StudioSidebar({
  children,
  activeSection,
}: {
  children: ReactNode;
  activeSection: string;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const dialogId = useId();
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const button = menuButtonRef.current;
    return () => button?.focus();
  }, [menuOpen]);

  return (
    <Flex height="fill" direction={["column", "column", "row"]}>
      <Card
        as="nav"
        aria-label="Website navigation"
        display={["none", "none", "block"]}
        flex="none"
        borderRight
        overflow="auto"
        padding={3}
      >
        <Stack gap={3}>
          <Box padding={3}>
            <Text weight="semibold">Your website</Text>
          </Box>
          <SidebarNavigation activeSection={activeSection} />
        </Stack>
      </Card>
      <Card display={["block", "block", "none"]} flex="none" borderBottom padding={2}>
        <Button
          ref={menuButtonRef}
          icon={MenuIcon}
          text="Website menu"
          mode="bleed"
          aria-haspopup="dialog"
          aria-expanded={menuOpen}
          aria-controls={menuOpen ? dialogId : undefined}
          onClick={() => setMenuOpen(true)}
        />
      </Card>
      {menuOpen && (
        <Dialog id={dialogId} header="Your website" width={0} onClose={() => setMenuOpen(false)}>
          <Box as="nav" aria-label="Website navigation" padding={3}>
            <SidebarNavigation
              activeSection={activeSection}
              onNavigate={() => setMenuOpen(false)}
            />
          </Box>
        </Dialog>
      )}
      <Box key={activeSection} flex={1} overflow="hidden">
        {children}
      </Box>
    </Flex>
  );
}
