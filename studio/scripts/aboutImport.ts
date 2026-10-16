export interface SourceAboutImage {
  url: string;
  alt: string;
  linkUrl?: string;
}

export interface SourceAbout {
  sourceUrl: string;
  title: string;
  sections: {
    heading: string;
    text: string;
    image?: SourceAboutImage;
    link?: { label: string; url: string };
  }[];
  galleryHeading: string;
  galleryIntroduction: string;
  gallery: SourceAboutImage[];
  searchTitle?: string;
}

export function validateAboutSource(source: SourceAbout) {
  const nonblank = (value: unknown) => typeof value === "string" && Boolean(value.trim());
  const webUrl = (value: string) => {
    const url = new URL(value);
    if (!["http:", "https:"].includes(url.protocol)) throw new Error("Expected a website URL.");
  };
  if (
    source.sourceUrl !== "https://rockproductionsmalta.com/aboutus.html" ||
    ![source.title, source.galleryHeading, source.galleryIntroduction].every(nonblank) ||
    !source.sections?.length ||
    !source.gallery?.length ||
    !source.sections.every((section) => nonblank(section.heading) && nonblank(section.text))
  ) {
    throw new Error("The About source content is incomplete.");
  }
  for (const section of source.sections) {
    if (section.link) {
      if (!nonblank(section.link.label)) throw new Error("Missing section link text.");
      webUrl(section.link.url);
    }
  }
  const images = [
    ...source.sections.flatMap((section) => (section.image ? [section.image] : [])),
    ...source.gallery,
  ];
  const galleryUrls = source.gallery.map((image) => image.url);
  if (new Set(galleryUrls).size !== galleryUrls.length) {
    throw new Error("Duplicate About gallery images.");
  }
  for (const image of images) {
    const url = new URL(image.url);
    if (
      !nonblank(image.alt) ||
      url.origin !== "https://rockproductionsmalta.com" ||
      !url.pathname.startsWith("/wp-content/uploads/")
    ) {
      throw new Error(`Missing image description or unexpected image source: ${image.url}`);
    }
    if (image.linkUrl) webUrl(image.linkUrl);
  }
  return images;
}

export function shouldCreateAbout(existing: { _id: string; _type: string }[]) {
  if (
    existing.some(
      (document) =>
        !["aboutPage", "drafts.aboutPage"].includes(document._id) || document._type !== "aboutPage",
    )
  ) {
    throw new Error(
      "Unexpected About documents exist; review them before importing the singleton.",
    );
  }
  return existing.length === 0;
}
