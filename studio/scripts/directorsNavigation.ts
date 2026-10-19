export interface DirectorsMenuLink {
  _key: string;
  _type?: string;
  label: string;
  destinationType: string;
  page?: string;
  section?: string;
  externalUrl?: string;
}

export function addDirectorsNavigation(links: DirectorsMenuLink[], key: string) {
  let found = false;
  const updated = links.map((link) => {
    const original =
      link.destinationType === "external" &&
      /^https?:\/\/(www\.)?rockproductionsmalta\.com\/(?:directorsrock\.html|directors\/?)$/.test(
        link.externalUrl ?? "",
      );
    if (
      original ||
      (link.destinationType === "page" && link.page === "directors") ||
      (link.destinationType === "section" && link.section === "directors")
    ) {
      found = true;
      return { ...link, destinationType: "page", page: "directors" };
    }
    return link;
  });
  if (!found) {
    const incentivesIndex = updated.findIndex(
      (link) => link.destinationType === "page" && link.page === "incentives",
    );
    updated.splice(incentivesIndex < 0 ? updated.length : incentivesIndex + 1, 0, {
      _key: key,
      _type: "navigationLink",
      label: "Directors",
      destinationType: "page",
      page: "directors",
    });
  }
  return updated;
}
