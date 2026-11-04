import { evaluate, parse } from "groq-js";
import { expect, test } from "vite-plus/test";
import { ABOUT_QUERY, type AboutPageContent } from "./about";

const sharingAsset = {
  _id: "sharing-photo",
  _type: "sanity.imageAsset",
  url: "https://cdn.sanity.io/images/youin7wv/production/sharing-photo.jpg",
  metadata: { dimensions: { width: 2400, height: 1600 } },
};

test("fetches the configured About sharing image independently of the gallery", async () => {
  const crop = { top: 0.1, right: 0, bottom: 0.1, left: 0 };
  const hotspot = { x: 0.4, y: 0.5, width: 0.6, height: 0.6 };
  const result = await evaluate(parse(ABOUT_QUERY), {
    dataset: [
      sharingAsset,
      { ...sharingAsset, _id: "gallery-photo", url: "https://example.com/gallery.jpg" },
      {
        _id: "aboutPage",
        _type: "aboutPage",
        sharingImage: { asset: { _ref: sharingAsset._id }, alt: "Our team on set", crop, hotspot },
        gallery: [{ _key: "opening", asset: { _ref: "gallery-photo" }, alt: "Gallery opening" }],
      },
    ],
  });
  const content = (await result.get()) as AboutPageContent;
  expect(content.sharingImage).toEqual({
    alt: "Our team on set",
    crop,
    hotspot,
    asset: { _id: sharingAsset._id, url: sharingAsset.url, width: 2400, height: 1600 },
  });
  expect(content.gallery[0].asset._id).toBe("gallery-photo");
});

test("returns no About sharing override when it is unconfigured", async () => {
  const result = await evaluate(parse(ABOUT_QUERY), {
    dataset: [{ _id: "aboutPage", _type: "aboutPage", gallery: [] }],
  });
  const content = (await result.get()) as AboutPageContent;
  expect(content.sharingImage).toBeNull();
});

test("fetches the About opening photograph independently of the gallery", async () => {
  const result = await evaluate(parse(ABOUT_QUERY), {
    dataset: [
      sharingAsset,
      { ...sharingAsset, _id: "gallery-photo", url: "https://example.com/gallery.jpg" },
      {
        _id: "aboutPage",
        _type: "aboutPage",
        openingImage: {
          asset: { _ref: sharingAsset._id },
          alt: "Crew on the beach",
          caption: "Għajn Tuffieħa",
        },
        gallery: [{ _key: "opening", asset: { _ref: "gallery-photo" }, alt: "Gallery opening" }],
      },
    ],
  });
  const content = (await result.get()) as AboutPageContent;
  expect(content.openingImage).toMatchObject({
    alt: "Crew on the beach",
    caption: "Għajn Tuffieħa",
    asset: { _id: sharingAsset._id, url: sharingAsset.url, width: 2400, height: 1600 },
  });
});

test("returns no About opening photograph when it is unset or has no asset", async () => {
  for (const openingImage of [undefined, { alt: "Missing upload" }]) {
    const result = await evaluate(parse(ABOUT_QUERY), {
      dataset: [{ _id: "aboutPage", _type: "aboutPage", openingImage, gallery: [] }],
    });
    const content = (await result.get()) as AboutPageContent;
    expect(content.openingImage).toBeNull();
  }
});
