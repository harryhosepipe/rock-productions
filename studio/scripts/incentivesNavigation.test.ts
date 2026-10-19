import { expect, test } from "vite-plus/test";
import { addIncentivesNavigation, type IncentivesMenuLink } from "./incentivesNavigation";

const work = { _key: "work", label: "Work", destinationType: "page", page: "work" };
const locations = {
  _key: "locations",
  label: "Locations",
  destinationType: "page",
  page: "locations",
};
const services = { _key: "services", label: "Services", destinationType: "page", page: "services" };
const about = { _key: "about", label: "About", destinationType: "page", page: "about" };

test.each<IncentivesMenuLink>([
  {
    _key: "incentives",
    label: "Our incentives",
    destinationType: "section",
    section: "incentives",
  },
  {
    _key: "incentives",
    label: "Our incentives",
    destinationType: "external",
    externalUrl: "https://rockproductionsmalta.com/incentives.html",
  },
  { _key: "incentives", label: "Our incentives", destinationType: "page", page: "incentives" },
])(
  "updates the existing Incentives destination without changing its label, key, or order",
  (link) => {
    const links = [work, locations, link, about];
    const updated = addIncentivesNavigation(links, "new-key");
    expect(updated).toEqual([
      work,
      locations,
      { ...link, destinationType: "page", page: "incentives" },
      about,
    ]);
    expect(links[2]).toEqual(link);
    expect(addIncentivesNavigation(updated, "another-key")).toEqual(updated);
  },
);

test("adds a missing Incentives entry after Services and remains idempotent", () => {
  const updated = addIncentivesNavigation([work, locations, services, about], "new-key");
  expect(updated.map((link) => link.page)).toEqual([
    "work",
    "locations",
    "services",
    "incentives",
    "about",
  ]);
  expect(addIncentivesNavigation(updated, "another-key")).toEqual(updated);
});
