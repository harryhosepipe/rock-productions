export interface ServicesMenuLink {
  _key: string;
  _type?: string;
  label: string;
  destinationType: string;
  page?: string;
  section?: string;
  externalUrl?: string;
}

export function addServicesNavigation(links: ServicesMenuLink[], key: string) {
  let found = false;
  const updated = links.map((link) => {
    const original =
      link.destinationType === "external" &&
      /^https?:\/\/(www\.)?rockproductionsmalta\.com\/services(?:\.html|\/)?$/.test(
        link.externalUrl ?? "",
      );
    if (
      original ||
      (link.destinationType === "page" && link.page === "services") ||
      (link.destinationType === "section" && link.section === "services")
    ) {
      found = true;
      return { ...link, destinationType: "page", page: "services" };
    }
    return link;
  });
  if (!found) {
    const locationsIndex = updated.findIndex(
      (link) => link.destinationType === "page" && link.page === "locations",
    );
    updated.splice(locationsIndex < 0 ? updated.length : locationsIndex + 1, 0, {
      _key: key,
      _type: "navigationLink",
      label: "Services",
      destinationType: "page",
      page: "services",
    });
  }
  return updated;
}
