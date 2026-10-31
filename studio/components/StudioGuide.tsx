import { Box, Card, Container, Grid, Heading, Stack, Text } from "@sanity/ui";
import type { ReactNode } from "react";
import { helpSection, homePage, websiteSections, type StudioSection } from "../navigation";
import { StudioSidebar } from "./StudioSidebar";
import { WebsiteLink } from "./WebsiteLink";

function GuidePage({ children }: { children: ReactNode }) {
  // Use the Studio's own responsive spacing, color, and typography foundations.
  return (
    <Card height="fill" overflow="auto">
      <Container width={2} padding={[3, 4, 5]}>
        <Stack gap={5}>{children}</Stack>
      </Container>
    </Card>
  );
}

function SetupNotice() {
  return (
    <Card padding={4} radius={2} tone="caution" border>
      <Stack gap={3}>
        <Text weight="semibold">Navigation preview</Text>
        <Text size={1}>
          You can explore the Studio now. Content editing is coming next; nothing here changes your
          website yet.
        </Text>
      </Stack>
    </Card>
  );
}

function StudioProgressNotice() {
  return (
    <Card padding={4} radius={2} tone="primary" border>
      <Stack gap={3}>
        <Text weight="semibold">
          Home page, Work, Projects, About, Services, Incentives, Locations, Clients, Directors,
          Contact details, Website settings, and the search settings for every page are ready to
          edit
        </Text>
        <Text size={1}>
          Publish your edits, then open Website updates to review them. Choose Rebuild website when
          you are ready to put all your published changes on the live website.
        </Text>
        <WebsiteLink path="home-page">Open home page</WebsiteLink>
        <WebsiteLink path="projects">Open projects</WebsiteLink>
        <WebsiteLink path="about-page">Open about</WebsiteLink>
        <WebsiteLink path="services-page">Open services</WebsiteLink>
        <WebsiteLink path="incentives-page">Open incentives</WebsiteLink>
        <WebsiteLink path="locations">Open locations</WebsiteLink>
        <WebsiteLink path="clients">Open clients</WebsiteLink>
        <WebsiteLink path="directors">Open directors</WebsiteLink>
        <WebsiteLink path="contact-details">Open contact details</WebsiteLink>
        <WebsiteLink path="website-settings">Open website settings</WebsiteLink>
        <WebsiteLink path="updates">Open website updates</WebsiteLink>
      </Stack>
    </Card>
  );
}

function SectionCards({ sections, parent = "" }: { sections: StudioSection[]; parent?: string }) {
  return (
    <Grid gridTemplateColumns={[1, 1, 2]} gap={3}>
      {sections.map((section) => (
        <Card key={section.id} padding={4} radius={2} border>
          <Stack gap={3}>
            <Heading as="h3" size={1}>
              <WebsiteLink path={`${parent}${section.id}`}>{section.title}</WebsiteLink>
            </Heading>
            <Text as="p" size={1} muted>
              {section.description}
            </Text>
          </Stack>
        </Card>
      ))}
    </Grid>
  );
}

function EditingGuide() {
  return (
    <Stack gap={4}>
      <Heading as="h2" size={1}>
        Where to find things
      </Heading>
      <Text as="p" size={2}>
        <strong>Projects</strong> holds each campaign's details, credits, photographs, and films.
        Open All projects to drag campaigns into portfolio order, or use Motion and Photo to find a
        campaign. Add an optional short cover video under Images &amp; films to animate its Work
        page card. Choose homepage highlights separately in Home page → Selected work.
      </Text>
      <Text as="p" size={2}>
        <strong>Home page</strong> follows your website from top to bottom. Choose the section you
        want to update in its editing tabs. Client logos come from all published Clients. Open
        Clients and drag the logos into the order you want them to appear.
      </Text>
      <Text as="p" size={2}>
        <strong>About</strong> holds your company story, information about Malta and sustainability,
        and the behind-the-scenes photo gallery.
      </Text>
      <Text as="p" size={2}>
        <strong>Services</strong> holds the full Services page, including your approach and detailed
        service list. The four service summaries on the home page belong in Home page → Production
        services.
      </Text>
      <Text as="p" size={2}>
        <strong>Incentives</strong> holds your TV and film production incentive information and
        enquiry link.
      </Text>
      <Text as="p" size={2}>
        <strong>Projects, Locations, Clients, and Directors</strong> are your content libraries.
        Each item is maintained in one place and reused where needed. Clients is ready for names and
        logos; Directors is ready for profiles and showreels; Locations is ready for photographs,
        descriptions, and categories. Projects holds campaign details, photographs, and film links.
      </Text>
      <Text as="p" size={2}>
        <strong>Search & sharing</strong> is a tab on every page, project, and director. It shows a
        preview of how the page appears in Google and lets you change its search title, description,
        and sharing image. Empty fields use the suggestion shown in the preview. The Locations page
        and Directors page editors hold the search settings for those two pages.
      </Text>
      <Text as="p" size={2}>
        <strong>Contact details and Website settings</strong> hold information shared across the
        website. Change the logo used in the navigation bar and footer in Website settings → Website
        identity → Website logo.
      </Text>
      <Card padding={4} radius={2} tone="primary" border>
        <Stack gap={3}>
          <Text weight="semibold">Drafts and publishing</Text>
          <Text as="p" size={1}>
            Changes save as drafts while you work. Publish the edits you want to include, then open
            Website updates and choose Rebuild website. Publishing does not start a rebuild.
            Portfolio ordering saves immediately and joins the list for your next rebuild, without
            publishing your other draft changes.
          </Text>
        </Stack>
      </Card>
    </Stack>
  );
}

export function StartHere() {
  return (
    <StudioSidebar activeSection="start">
      <StartHereGuide />
    </StudioSidebar>
  );
}

export function StartHereGuide() {
  return (
    <GuidePage>
      <Stack gap={3}>
        <Text size={1} muted>
          ROCK PRODUCTIONS
        </Text>
        <Heading as="h1" size={3}>
          Your website, all in one place.
        </Heading>
        <Text as="p" size={2}>
          Welcome. Choose an area in the sidebar or use a shortcut below. On a smaller screen, open
          the Website menu.
        </Text>
      </Stack>
      <StudioProgressNotice />
      <Stack gap={4}>
        <Heading as="h2" size={1}>
          What would you like to work on?
        </Heading>
        <SectionCards sections={websiteSections} />
      </Stack>
      <EditingGuide />
      <Box>
        <WebsiteLink path={helpSection.id}>Open help & guidance</WebsiteLink>
      </Box>
    </GuidePage>
  );
}

export function SectionGuide({ section }: { section: StudioSection }) {
  return (
    <GuidePage>
      <Stack gap={3}>
        <Heading as="h1" size={2}>
          {section.title}
        </Heading>
        <Text as="p" size={2}>
          {section.description}
        </Text>
      </Stack>
      <SetupNotice />
      <Stack gap={4}>
        <Heading as="h2" size={1}>
          This area will include
        </Heading>
        <Stack as="ul" gap={4}>
          {section.includes.map((item) => (
            <Text as="li" key={item} size={2}>
              {item}
            </Text>
          ))}
        </Stack>
      </Stack>
      <Text as="p" size={1} muted>
        The editing fields for this area have not been added yet.
      </Text>
      <Box>
        <WebsiteLink path={helpSection.id}>Help finding the right area</WebsiteLink>
      </Box>
    </GuidePage>
  );
}

export function HomePageGuide() {
  return (
    <GuidePage>
      <Stack gap={3}>
        <Heading as="h1" size={2}>
          {homePage.title}
        </Heading>
        <Text as="p" size={2}>
          {homePage.description} Choose a section below.
        </Text>
      </Stack>
      <SetupNotice />
      <SectionCards sections={homePage.children ?? []} parent="home-page/" />
    </GuidePage>
  );
}

export function MissingSectionGuide() {
  return (
    <GuidePage>
      <Heading as="h1" size={2}>
        This area could not be found
      </Heading>
      <Text as="p">
        Choose an area in the sidebar, or{" "}
        <WebsiteLink path="start">return to Start here</WebsiteLink>.
      </Text>
    </GuidePage>
  );
}

export function HelpGuide() {
  return (
    <GuidePage>
      <Stack gap={3}>
        <Heading as="h1" size={2}>
          Help & guidance
        </Heading>
        <Text as="p" size={2}>
          You do not need any technical knowledge to find your way around.
        </Text>
      </Stack>
      <StudioProgressNotice />
      <EditingGuide />
      <Stack gap={3}>
        <Heading as="h2" size={1}>
          Not sure where to start?
        </Heading>
        <Text as="p" size={2}>
          Choose Home page for a section on the main page, or Contact details for an email address,
          phone number, or social link.
        </Text>
        <Text as="p" size={2}>
          On a smaller screen, open Website menu to switch areas. You can also use your browser’s
          back button to return to the previous screen.
        </Text>
      </Stack>
      <SectionCards sections={websiteSections} />
    </GuidePage>
  );
}
