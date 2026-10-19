import { expect, test } from "vite-plus/test";
import { projectImageChoices } from "./projectImages";

test("only offers the current project's cover and gallery in editorial order", () => {
  const image = (id: string, alt?: string) => ({ asset: { _ref: id }, alt });
  const choices = projectImageChoices({
    _type: "project",
    coverImage: image("cover"),
    gallery: [image("second", "On location"), image("first")],
  });
  expect(choices.map((choice) => choice.assetId)).toEqual(["cover", "second", "first"]);
  expect(choices.map((choice) => choice.label)).toEqual([
    "Current cover",
    "On location",
    "Project photo 2",
  ]);
});

test("deduplicates shared assets and skips empty or pending uploads", () => {
  expect(
    projectImageChoices({
      _type: "project",
      coverImage: { asset: { _ref: "same" } },
      gallery: [
        null,
        {},
        { asset: {} },
        { asset: { _ref: "same" } },
        { asset: { _ref: "new-draft-photo" } },
      ],
    }).map((choice) => choice.assetId),
  ).toEqual(["same", "new-draft-photo"]);
});

test("never falls back to a global library for empty or other documents", () => {
  expect(projectImageChoices(undefined)).toEqual([]);
  expect(projectImageChoices({ _type: "project" })).toEqual([]);
  expect(
    projectImageChoices({ _type: "location", coverImage: { asset: { _ref: "unrelated" } } }),
  ).toEqual([]);
});
