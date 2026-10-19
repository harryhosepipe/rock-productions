export async function decodeImage(image: HTMLImageElement) {
  try {
    await image.decode();
  } catch (error) {
    // Responsive source selection can interrupt decode() without failing the image.
    // Fall back to the actual load result, including images already in the cache.
    await new Promise<void>((resolve, reject) => {
      const cleanup = () => {
        image.removeEventListener("load", loaded);
        image.removeEventListener("error", failed);
      };
      const loaded = () => {
        cleanup();
        resolve();
      };
      const failed = () => {
        cleanup();
        reject(error);
      };
      image.addEventListener("load", loaded);
      image.addEventListener("error", failed);
      if (image.complete) {
        if (image.naturalWidth > 0) loaded();
        else failed();
      }
    });
  }
}
