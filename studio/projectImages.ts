export interface ProjectPickerImage {
  _type?: string;
  asset?: { _ref?: string };
  alt?: string;
  caption?: string;
}

export interface ProjectImageDocument {
  _type?: string;
  coverImage?: ProjectPickerImage | null;
  gallery?: (ProjectPickerImage | null)[] | null;
}

export function projectImageChoices(document: ProjectImageDocument | undefined) {
  if (document?._type !== "project") return [];
  const candidates = [
    { image: document.coverImage, label: "Current cover" },
    ...(document.gallery ?? []).map((image, index) => ({
      image,
      label: image?.alt?.trim() || image?.caption?.trim() || `Project photo ${index + 1}`,
    })),
  ];
  const seen = new Set<string>();
  return candidates.flatMap(({ image, label }) => {
    const assetId = image?.asset?._ref;
    if (!image || !assetId || seen.has(assetId)) return [];
    seen.add(assetId);
    return [{ assetId, image, label }];
  });
}
