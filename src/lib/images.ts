import { createImageUrlBuilder } from "@sanity/image-url";
import { sanityClient } from "./sanity";

export interface SanityImage {
  alt: string | null;
  crop?: { top: number; right: number; bottom: number; left: number };
  hotspot?: { x: number; y: number; width: number; height: number };
  asset: { _id: string; url: string; width: number; height: number };
}

export const imageFields = /* groq */ `alt, crop, hotspot, asset->{
  _id, url, "width": metadata.dimensions.width, "height": metadata.dimensions.height
}`;

const builder = createImageUrlBuilder(sanityClient);

/** Logos keep their complete artwork and proportions, without photographic crops. */
export function logoProps(logo: SanityImage | null | undefined, maxWidth = 400) {
  const asset = logo?.asset;
  if (!asset?.url || !(asset.width > 0) || !(asset.height > 0)) return null;
  const width = Math.min(asset.width, maxWidth);
  return {
    src: asset.url,
    width,
    height: Math.max(1, Math.round((width * asset.height) / asset.width)),
  };
}

export function imageProps(image: SanityImage, maxWidth: number, aspectRatio?: number) {
  if (!image?.asset?.url || !image.asset.width || !image.asset.height) {
    throw new Error("A photograph is missing its published Sanity image asset or dimensions.");
  }
  const cropWidth = image.asset.width * (1 - (image.crop?.left ?? 0) - (image.crop?.right ?? 0));
  const cropHeight = image.asset.height * (1 - (image.crop?.top ?? 0) - (image.crop?.bottom ?? 0));
  const width = Math.max(1, Math.round(Math.min(maxWidth, cropWidth)));
  const height = Math.max(1, Math.round(width / (aspectRatio ?? cropWidth / cropHeight)));
  return {
    src: builder.image(image).width(width).height(height).fit("crop").url(),
    width,
    height,
  };
}
