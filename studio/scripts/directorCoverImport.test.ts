import { expect, test } from "vite-plus/test";
import {
  planDirectorCovers,
  type CoverDirector,
  type CoverSourceDirector,
} from "./directorCoverImport";

const source: CoverSourceDirector[] = [
  {
    name: "Greg Bray",
    sourceUrl: "https://rockproductionsmalta.com/directorsrock/greg-bray.html",
    reels: [
      {
        title: "Original title",
        url: "https://vimeo.com/385647696",
        coverUrl: "https://i.vimeocdn.com/video/847856825_640.jpg",
      },
    ],
  },
];
const document: CoverDirector = {
  _id: "generated-id",
  _rev: "original-revision",
  name: "Greg Bray",
  sourceUrl: source[0].sourceUrl,
  reels: [{ _key: "stable-key", title: "Editor's updated title", url: source[0].reels[0].url }],
};

test("targets an existing reel by key and keeps the editor's title after reordering", () => {
  const reordered = {
    ...document,
    reels: [
      { _key: "new-film", url: "https://vimeo.com/999999999", title: "New film" },
      ...document.reels!,
    ],
  };
  expect(planDirectorCovers(source, [reordered])).toEqual([
    {
      documentId: document._id,
      revision: document._rev,
      covers: [
        {
          path: 'reels[_key=="stable-key"].coverImage',
          videoUrl: source[0].reels[0].url,
          coverUrl: source[0].reels[0].coverUrl,
          alt: "Still from Editor's updated title",
        },
      ],
    },
  ]);
});

test("preserves existing image assets, crops, hotspots, and incomplete editor edits", () => {
  for (const coverImage of [
    { asset: { _ref: "editor-image" }, crop: { top: 0.1 }, hotspot: { x: 0.6 } },
    { alt: "An image being edited" },
  ]) {
    expect(
      planDirectorCovers(source, [{ ...document, reels: [{ ...document.reels![0], coverImage }] }]),
    ).toEqual([]);
  }
});

test("does not restore deleted films or assign old thumbnails to changed video URLs", () => {
  expect(planDirectorCovers(source, [{ ...document, reels: [] }])).toEqual([]);
  expect(
    planDirectorCovers(source, [
      { ...document, reels: [{ ...document.reels![0], url: "https://vimeo.com/123456789" }] },
    ]),
  ).toEqual([]);
});

test("fills drafts and published versions independently with their own revision guards", () => {
  const plans = planDirectorCovers(source, [
    document,
    { ...document, _id: `drafts.${document._id}`, _rev: "draft-revision" },
  ]);
  expect(plans.map(({ documentId, revision }) => ({ documentId, revision }))).toEqual([
    { documentId: document._id, revision: document._rev },
    { documentId: `drafts.${document._id}`, revision: "draft-revision" },
  ]);
});

test("stops on ambiguous director identities", () => {
  expect(() =>
    planDirectorCovers(source, [document, { ...document, _id: "another-director" }]),
  ).toThrow("Multiple director identities");
});

test("leaves an unavailable source thumbnail empty", () => {
  const noImage = [
    { ...source[0], reels: [{ title: "Unavailable film", url: source[0].reels[0].url }] },
  ];
  expect(planDirectorCovers(noImage, [document])).toEqual([]);
});

test("rejects thumbnail URLs outside the known source hosts", () => {
  const unexpected = [
    {
      ...source[0],
      reels: [{ ...source[0].reels[0], coverUrl: "https://i.vimeocdn.com.evil.example/image.jpg" }],
    },
  ];
  expect(() => planDirectorCovers(unexpected, [document])).toThrow("Unexpected cover source");
});

test("stops when an array item cannot be addressed unambiguously", () => {
  expect(() =>
    planDirectorCovers(source, [{ ...document, reels: [document.reels![0], document.reels![0]] }]),
  ).toThrow("duplicate reel key");
});

test.each([
  "https://www.productionparadise.com/newsletters/908/videos/58134/sin-titulo-8.jpg",
  "https://www.productionparadise.com/newsletters/908/photos/58134/web_original/shadeena-012.jpg",
])("accepts a recovered cover from the original producer's portfolio: %s", (coverUrl) => {
  const recovered = [{ ...source[0], reels: [{ ...source[0].reels[0], coverUrl }] }];
  expect(planDirectorCovers(recovered, [document])[0].covers[0].coverUrl).toBe(coverUrl);
});

test.each([
  "https://www.productionparadise.com.evil.example/newsletters/908/cover.jpg",
  "https://www.productionparadise.com/newsletters/another-portfolio/cover.jpg",
])("rejects unrelated portfolio URLs: %s", (coverUrl) => {
  const unrelated = [{ ...source[0], reels: [{ ...source[0].reels[0], coverUrl }] }];
  expect(() => planDirectorCovers(unrelated, [document])).toThrow("Unexpected cover source");
});
