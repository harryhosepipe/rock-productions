export interface CoverVideoAsset {
  mimeType: string;
  size: number;
}

export function validateCoverVideoAsset(asset: CoverVideoAsset | null) {
  if (!asset) return "The video file is missing. Upload it again or remove this field.";
  if (!["video/mp4", "video/webm"].includes(asset.mimeType)) {
    return "Upload an MP4 (H.264) or WebM video.";
  }
  if (asset.size > 10 * 1024 * 1024) {
    return "Keep cover previews at 10 MB or less. Export a short, compressed clip.";
  }
  return true;
}
