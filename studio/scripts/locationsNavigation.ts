export interface LocationMenuLink {
  _key: string;
  _type?: string;
  label: string;
  destinationType: string;
  page?: string;
  section?: string;
  externalUrl?: string;
}

export function addLocationsNavigation(links: LocationMenuLink[], key: string) {
  let found = false;
  const updated = links.map((link) => {
    const original =
      link.destinationType === "external" &&
      /^https?:\/\/(www\.)?rockproductionsmalta\.com\/locationsrock\.html\/?$/.test(
        link.externalUrl ?? "",
      );
    if (
      original ||
      (link.destinationType === "page" && link.page === "locations") ||
      (link.destinationType === "section" && link.section === "locations")
    ) {
      found = true;
      return { ...link, destinationType: "page", page: "locations" };
    }
    return link;
  });
  if (!found) {
    const workIndex = updated.findIndex(
      (link) => link.destinationType === "page" && link.page === "work",
    );
    updated.splice(workIndex + 1, 0, {
      _key: key,
      _type: "navigationLink",
      label: "Locations",
      destinationType: "page",
      page: "locations",
    });
  }
  return updated;
}
