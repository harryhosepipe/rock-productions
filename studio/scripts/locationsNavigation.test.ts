import { expect, test } from "vite-plus/test";
import { addLocationsNavigation, type LocationMenuLink } from "./locationsNavigation";

const work: LocationMenuLink = {
  _key: "work",
  label: "Work",
  destinationType: "page",
  page: "work",
};
const about: LocationMenuLink = {
  _key: "about",
  label: "About",
  destinationType: "external",
  externalUrl: "https://example.test/about",
};

test("adds one editable Locations destination after Work and preserves existing links", () => {
  const links = addLocationsNavigation([work, about], "new-location-key");
  expect(links.map((link) => link.label)).toEqual(["Work", "Locations", "About"]);
  expect(links[0]).toBe(work);
  expect(links[2]).toBe(about);
  expect(addLocationsNavigation(links, "ignored-key")).toEqual(links);
});

test("converts an existing legacy Locations link in place while retaining its label and key", () => {
  const links = addLocationsNavigation(
    [
      about,
      {
        _key: "scout",
        label: "Scout Malta",
        destinationType: "external",
        externalUrl: "https://rockproductionsmalta.com/locationsrock.html",
      },
    ],
    "unused",
  );
  expect(links).toHaveLength(2);
  expect(links[1]).toMatchObject({
    _key: "scout",
    label: "Scout Malta",
    destinationType: "page",
    page: "locations",
  });
});
