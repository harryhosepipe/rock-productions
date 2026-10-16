export interface CoverSourceDirector {
  name: string;
  sourceUrl: string;
  reels: { title: string; url: string; coverUrl?: string }[];
}

export interface CoverDirector {
  _id: string;
  _rev: string;
  name?: string;
  sourceUrl?: string;
  reels?: {
    _key: string;
    title?: string;
    url?: string;
    coverImage?: { asset?: { _ref?: string }; [key: string]: unknown } | null;
  }[];
}

const normalizeName = (name: string) => name.normalize("NFKC").trim().toLowerCase();

export function planDirectorCovers(source: CoverSourceDirector[], documents: CoverDirector[]) {
  return source
    .flatMap((director) => {
      const sources = new Map(director.reels.map((reel) => [reel.url, reel]));
      if (sources.size !== director.reels.length) {
        throw new Error(`Duplicate source video URL for ${director.name}.`);
      }
      const matches = documents.filter(
        (document) =>
          document.sourceUrl === director.sourceUrl ||
          (document.name && normalizeName(document.name) === normalizeName(director.name)),
      );
      if (!matches.length) throw new Error(`Import the director profile first: ${director.name}`);
      if (new Set(matches.map((document) => document._id.replace(/^drafts\./, ""))).size > 1) {
        throw new Error(`Multiple director identities match ${director.name}.`);
      }

      return matches.map((document) => {
        const keys = new Set<string>();
        const videoUrls = new Set<string>();
        const covers = [];
        for (const reel of document.reels ?? []) {
          if (!reel._key || keys.has(reel._key)) {
            throw new Error(`Missing or duplicate reel key in ${document._id}.`);
          }
          keys.add(reel._key);
          const original = reel.url ? sources.get(reel.url) : undefined;
          if (!original) continue; // Leave added, removed, and retargeted films alone.
          if (videoUrls.has(original.url)) {
            throw new Error(`Duplicate video URL in ${document._id}: ${original.url}`);
          }
          videoUrls.add(original.url);
          // Preserve all editor-supplied images, crops, hotspots, and partial image edits.
          if (reel.coverImage != null || !original.coverUrl) continue;
          const url = new URL(original.coverUrl);
          if (
            url.protocol !== "https:" ||
            !(
              url.hostname === "i.vimeocdn.com" ||
              (url.hostname === "rockproductionsmalta.com" &&
                url.pathname.startsWith("/wp-content/uploads/")) ||
              (url.hostname === "www.productionparadise.com" &&
                url.pathname.startsWith("/newsletters/908/"))
            )
          ) {
            throw new Error(`Unexpected cover source: ${original.coverUrl}`);
          }
          covers.push({
            path: `reels[_key==${JSON.stringify(reel._key)}].coverImage`,
            videoUrl: original.url,
            coverUrl: original.coverUrl,
            alt: `Still from ${reel.title?.trim() || original.title}`,
          });
        }
        return { documentId: document._id, revision: document._rev, covers };
      });
    })
    .filter((plan) => plan.covers.length > 0);
}
