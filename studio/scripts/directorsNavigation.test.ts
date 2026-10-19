import { expect, test } from "vite-plus/test";
import { addDirectorsNavigation } from "./directorsNavigation";

test("adds Directors after Incentives, preserves other entries, and is idempotent", () => {
  const links = [
    { _key: "incentives", label: "Incentives", destinationType: "page", page: "incentives" },
    { _key: "about", label: "About", destinationType: "page", page: "about" },
  ];
  const updated = addDirectorsNavigation(links, "new-key");
  expect(updated.map((link) => link.page)).toEqual(["incentives", "directors", "about"]);
  expect(updated[0]).toEqual(links[0]);
  expect(updated[2]).toEqual(links[1]);
  expect(addDirectorsNavigation(updated, "different-key")).toEqual(updated);
});

test("converts an original Directors menu link in place", () => {
  const link = {
    _key: "original",
    label: "Our directors",
    destinationType: "external",
    externalUrl: "https://rockproductionsmalta.com/directorsrock.html",
  };
  expect(addDirectorsNavigation([link], "new-key")).toEqual([
    { ...link, destinationType: "page", page: "directors" },
  ]);
});
