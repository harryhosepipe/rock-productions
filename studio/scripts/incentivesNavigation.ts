export interface IncentivesMenuLink {
  _key: string;
  _type?: string;
  label: string;
  destinationType: string;
  page?: string;
  section?: string;
  externalUrl?: string;
}

export function addIncentivesNavigation(links: IncentivesMenuLink[], key: string) {
  let found = false;
  const updated = links.map((link) => {
    const original =
      link.destinationType === "external" &&
      /^https?:\/\/(www\.)?rockproductionsmalta\.com\/incentives(?:\.html|\/)?$/.test(
        link.externalUrl ?? "",
      );
    if (
      original ||
      (link.destinationType === "page" && link.page === "incentives") ||
      (link.destinationType === "section" && link.section === "incentives")
    ) {
      found = true;
      return { ...link, destinationType: "page", page: "incentives" };
    }
    return link;
  });
  if (!found) {
    const servicesIndex = updated.findIndex(
      (link) => link.destinationType === "page" && link.page === "services",
    );
    updated.splice(servicesIndex < 0 ? updated.length : servicesIndex + 1, 0, {
      _key: key,
      _type: "navigationLink",
      label: "Incentives",
      destinationType: "page",
      page: "incentives",
    });
  }
  return updated;
}
