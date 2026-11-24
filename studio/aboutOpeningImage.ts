/**
 * The About page's opening photograph falls back to the first behind-the-scenes photograph
 * (see `src/pages/about/index.astro`). These helpers let the Studio show that fallback and copy
 * a gallery photograph into the opening photograph field.
 */
export interface AboutImage {
  _key?: string;
  _type?: string;
  asset?: { _ref?: string; _type?: string };
  alt?: string;
  caption?: string;
  hotspot?: object;
  crop?: object;
}

export interface GalleryChoice {
  key: string;
  assetId: string;
  image: AboutImage;
  label: string;
}

/** Gallery photographs with an uploaded asset, in gallery order. */
export function galleryPhotoChoices(gallery: (AboutImage | null)[] | null | undefined) {
  return (gallery ?? []).flatMap((image, index): GalleryChoice[] => {
    const assetId = image?.asset?._ref;
    if (!image || !assetId) return [];
    return [
      {
        key: image._key || assetId,
        assetId,
        image,
        label: image.alt?.trim() || image.caption?.trim() || `Photograph ${index + 1}`,
      },
    ];
  });
}

/**
 * The photograph the website shows when no opening photograph is set: the first gallery
 * photograph with an uploaded file, matching the gallery filter in `src/lib/about.ts`.
 */
export function fallbackOpeningImage(gallery: (AboutImage | null)[] | null | undefined) {
  return galleryPhotoChoices(gallery)[0];
}

export interface OpeningImageDocument {
  openingImage?: AboutImage | null;
  gallery?: (AboutImage | null)[] | null;
}

/**
 * The opening photograph of a document version as the website would render it: the opening
 * photograph when set, otherwise the gallery fallback. Pass the published document for what is
 * live; the Studio form holds the draft, which may differ.
 */
export function shownOpeningImage(document: OpeningImageDocument | null | undefined) {
  const opening = document?.openingImage;
  const assetId = opening?.asset?._ref;
  if (opening && assetId) {
    return {
      key: "opening",
      assetId,
      image: opening,
      label: opening.alt?.trim() || opening.caption?.trim() || "Opening photograph",
      isFallback: false,
    };
  }
  const fallback = fallbackOpeningImage(document?.gallery);
  return fallback && { ...fallback, isFallback: true };
}

/** Copies a gallery photograph, with its description, caption, and framing, as the opening image. */
export function openingImageFrom(image: AboutImage) {
  const { alt, caption, hotspot, crop } = image;
  return {
    _type: "image",
    asset: { _type: "reference", _ref: image.asset?._ref },
    ...(alt ? { alt } : {}),
    ...(caption ? { caption } : {}),
    ...(hotspot ? { hotspot } : {}),
    ...(crop ? { crop } : {}),
  };
}
