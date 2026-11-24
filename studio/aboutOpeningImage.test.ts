import { expect, test } from "vite-plus/test";
import {
  fallbackOpeningImage,
  galleryPhotoChoices,
  openingImageFrom,
  shownOpeningImage,
} from "./aboutOpeningImage";

const photo = (id: string, extra = {}) => ({
  _key: `key-${id}`,
  _type: "behindScenesImage",
  asset: { _type: "reference", _ref: id },
  ...extra,
});

test("the fallback is the first gallery photograph, as on the website", () => {
  expect(fallbackOpeningImage([photo("first"), photo("second")])?.assetId).toBe("first");
  expect(fallbackOpeningImage([])).toBeUndefined();
  expect(fallbackOpeningImage(undefined)).toBeUndefined();
});

test("skips gallery photographs without an uploaded file, as the website does", () => {
  expect(fallbackOpeningImage([{ _key: "pending" }, photo("second")])?.assetId).toBe("second");
});

test("offers uploaded gallery photographs in order with readable labels", () => {
  const choices = galleryPhotoChoices([
    photo("a", { alt: "Crew on set" }),
    null,
    { _key: "pending" },
    photo("b", { caption: "Gozo" }),
    photo("c"),
  ]);
  expect(choices.map(({ assetId }) => assetId)).toEqual(["a", "b", "c"]);
  expect(choices.map(({ label }) => label)).toEqual(["Crew on set", "Gozo", "Photograph 5"]);
});

test("copies the description, caption, and framing but not the gallery key or type", () => {
  const hotspot = { x: 0.3, y: 0.4, width: 0.5, height: 0.5 };
  expect(
    openingImageFrom(photo("a", { alt: "Crew on set", caption: "Valletta", hotspot })),
  ).toEqual({
    _type: "image",
    asset: { _type: "reference", _ref: "a" },
    alt: "Crew on set",
    caption: "Valletta",
    hotspot,
  });
  expect(openingImageFrom(photo("b"))).toEqual({
    _type: "image",
    asset: { _type: "reference", _ref: "b" },
  });
});

test("what the page shows: the opening photograph when set, otherwise the gallery fallback", () => {
  expect(
    shownOpeningImage({ openingImage: photo("chosen"), gallery: [photo("first")] }),
  ).toMatchObject({ assetId: "chosen", isFallback: false });
  expect(shownOpeningImage({ openingImage: null, gallery: [photo("first")] })).toMatchObject({
    assetId: "first",
    isFallback: true,
  });
  expect(shownOpeningImage({ openingImage: { _type: "image" }, gallery: [] })).toBeUndefined();
  expect(shownOpeningImage(null)).toBeUndefined();
});
