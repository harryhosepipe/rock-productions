import { expect, test } from "vite-plus/test";
import { imageProps, logoProps } from "./images";
import type { SanityImage } from "./homepage";

const image: SanityImage = {
  alt: "A Maltese landscape",
  asset: {
    _id: "image-0123456789abcdef0123456789abcdef01234567-2000x1000-jpg",
    url: "https://cdn.sanity.io/images/youin7wv/production/0123456789abcdef0123456789abcdef01234567-2000x1000.jpg",
    width: 2000,
    height: 1000,
  },
};

test("preserves the original proportions when resizing an uncropped photograph", () => {
  const props = imageProps(image, 800);
  expect([props.width, props.height]).toEqual([800, 400]);
  expect(new URL(props.src).searchParams.get("w")).toBe("800");
});

test("uses the editor's crop when calculating the displayed proportions", () => {
  const props = imageProps({ ...image, crop: { left: 0.25, right: 0.25, top: 0, bottom: 0 } }, 800);
  expect([props.width, props.height]).toEqual([800, 800]);
  expect(new URL(props.src).searchParams.get("rect")).toBe("500,0,1000,1000");
});

test("keeps the editor's focus point visible in a square project card", () => {
  const props = imageProps(
    { ...image, hotspot: { x: 0.8, y: 0.5, width: 0.1, height: 0.2 } },
    800,
    1,
  );
  expect([props.width, props.height]).toEqual([800, 800]);
  expect(new URL(props.src).searchParams.get("rect")).toBe("1000,0,1000,1000");
});

test("does not request a source image wider than the available photograph", () => {
  const props = imageProps(image, 3000);
  expect([props.width, props.height]).toEqual([2000, 1000]);
});

test("reports a missing image instead of generating a broken source URL", () => {
  expect(() => imageProps({ ...image, asset: { ...image.asset, width: 0 } }, 800)).toThrow(
    "missing its published Sanity image asset",
  );
});

test("logos keep their whole artwork and proportions at up to 400 pixels wide", () => {
  expect(logoProps(image)).toEqual({ src: image.asset.url, width: 400, height: 200 });
  expect(logoProps({ ...image, asset: { ...image.asset, width: 0 } })).toBeNull();
  expect(logoProps(null)).toBeNull();
});
