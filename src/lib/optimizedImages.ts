import { getImage } from "astro:assets";
import { imageProps, type SanityImage } from "./images";

// The website serves every image from its own domain; these helpers cover images used outside <Image>.

/**
 * An optimized copy for "open full size" links, so visitors never download the raw upload.
 * Match the largest size the page already renders so the build reuses that file.
 */
export async function fullSizeHref(image: SanityImage, maxWidth: number) {
  return (await getImage(imageProps(image, maxWidth))).src;
}

/** An absolute address for images that other services fetch, such as link previews. */
export async function absoluteImageUrl(
  options: Parameters<typeof getImage>[0],
  site: URL,
): Promise<string> {
  return new URL((await getImage(options)).src, site).href;
}
