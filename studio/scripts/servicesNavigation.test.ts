import { expect, test } from "vite-plus/test";
import { addServicesNavigation, type ServicesMenuLink } from "./servicesNavigation";

const work = { _key: "work", label: "Work", destinationType: "page", page: "work" };
const locations = {
  _key: "locations",
  label: "Locations",
  destinationType: "page",
  page: "locations",
};
const about = { _key: "about", label: "About", destinationType: "page", page: "about" };

test.each<ServicesMenuLink>([
  { _key: "services", label: "Our services", destinationType: "section", section: "services" },
  {
    _key: "services",
    label: "Our services",
    destinationType: "external",
    externalUrl: "https://rockproductionsmalta.com/services.html",
  },
  { _key: "services", label: "Our services", destinationType: "page", page: "services" },
])(
  "updates the existing Services destination without changing its label, key, or order",
  (link) => {
    const links = [work, locations, link, about];
    const updated = addServicesNavigation(links, "new-key");
    expect(updated).toEqual([
      work,
      locations,
      { ...link, destinationType: "page", page: "services" },
      about,
    ]);
    expect(links[2]).toEqual(link);
    expect(addServicesNavigation(updated, "another-key")).toEqual(updated);
  },
);

test("adds a missing Services entry after Locations and remains idempotent", () => {
  const updated = addServicesNavigation([work, locations, about], "new-key");
  expect(updated.map((link) => link.page)).toEqual(["work", "locations", "services", "about"]);
  expect(addServicesNavigation(updated, "another-key")).toEqual(updated);
});
