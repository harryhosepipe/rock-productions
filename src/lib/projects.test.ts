import { evaluate, parse } from "groq-js";
import { expect, test } from "vite-plus/test";
import {
  PROJECTS_QUERY,
  validateProjectRoutes,
  type Project,
  type ProjectSummary,
} from "./projects";
import { isProjectSlug, projectHref } from "./projectPaths";
import { videoEmbedUrl } from "./video";
import { WORK_QUERY } from "./work";

const photo = {
  _id: "photo",
  _type: "sanity.imageAsset",
  url: "https://cdn.sanity.io/photo.jpg",
  metadata: { dimensions: { width: 1600, height: 900 } },
};
const image = { asset: { _ref: "photo" }, alt: "Campaign photograph" };
const campaign = {
  _id: "campaign",
  _type: "project",
  title: "Campaign",
  slug: { current: "campaign" },
  coverImage: image,
};

test("resolves optional cover uploads in both project and Work queries, with null for absent or missing assets", async () => {
  const dataset = [
    photo,
    {
      _id: "clip",
      _type: "sanity.fileAsset",
      url: "https://cdn.sanity.io/clip.mp4",
      mimeType: "video/mp4",
    },
    { ...campaign, _id: "with-video", coverVideo: { asset: { _ref: "clip" } } },
    { ...campaign, _id: "still-only" },
    { ...campaign, _id: "missing-video", coverVideo: { asset: { _ref: "missing" } } },
  ];
  for (const query of [PROJECTS_QUERY, WORK_QUERY]) {
    const result = await evaluate(parse(query), { dataset });
    const data = await result.get();
    const projects = (Array.isArray(data) ? data : data.projects) as Project[];
    expect(projects.find((project) => project._id === "with-video")?.coverVideo).toEqual({
      url: "https://cdn.sanity.io/clip.mp4",
      mimeType: "video/mp4",
    });
    expect(projects.find((project) => project._id === "still-only")?.coverVideo).toBeNull();
    expect(projects.find((project) => project._id === "missing-video")?.coverVideo).toBeNull();
  }
});

test("builds only published routable projects, preserves media order and credits, and skips missing gallery assets", async () => {
  const result = await evaluate(parse(PROJECTS_QUERY), {
    dataset: [
      photo,
      {
        ...campaign,
        description: "Production\n\nCredits",
        gallery: [
          { ...image, _key: "second", caption: "At sea", credit: "Photographer" },
          { asset: { _ref: "missing" }, _key: "missing" },
          { ...image, _key: "first" },
        ],
        videos: [{ _key: "film", title: "The film", url: "https://vimeo.com/123456" }],
      },
      { ...campaign, _id: "drafts.other" },
      { ...campaign, _id: "versions.release.other" },
      { ...campaign, _id: "no-slug", slug: null },
      { ...campaign, _id: "no-cover", coverImage: null },
    ],
  });
  const projects = (await result.get()) as Project[];
  expect(projects).toHaveLength(1);
  expect(projects[0]).toMatchObject({
    url: "/work/campaign/",
    description: "Production\n\nCredits",
    coverImage: { asset: { width: 1600, height: 900 } },
  });
  expect(projects[0]!.gallery.map((item) => item._key)).toEqual(["second", "first"]);
  expect(projects[0]!.gallery[0]).toMatchObject({ caption: "At sea", credit: "Photographer" });
  expect(projects[0]!.videos[0]?.title).toBe("The film");
});

test("uses drag ordering before the imported numeric order and keeps new unranked records last", async () => {
  const result = await evaluate(parse(PROJECTS_QUERY), {
    dataset: [
      photo,
      { ...campaign, _id: "first", orderRank: "0|a:", sortOrder: 2 },
      { ...campaign, _id: "second", orderRank: "0|b:", sortOrder: 1 },
      { ...campaign, _id: "unranked", sortOrder: 0 },
    ],
  });
  expect(((await result.get()) as Project[]).map((project) => project._id)).toEqual([
    "first",
    "second",
    "unranked",
  ]);
});

test("rejects reserved, invalid, and duplicate project URLs before building", () => {
  for (const slug of ["motion", "photo", "index", "../escape", "Mixed-Case", "", "two--hyphens"]) {
    expect(isProjectSlug(slug)).toBe(false);
    expect(() => projectHref(slug)).toThrow();
  }
  expect(projectHref("coca-cola-2")).toBe("/work/coca-cola-2/");
  const duplicate = [{ slug: "campaign" }, { slug: "campaign" }] as ProjectSummary[];
  expect(() => validateProjectRoutes(duplicate)).toThrow("Duplicate project URL name");
});

test("creates allowlisted embeds for Vimeo, unlisted Vimeo, and both YouTube link forms", () => {
  expect(videoEmbedUrl("https://vimeo.com/123456")).toBe(
    "https://player.vimeo.com/video/123456?dnt=1",
  );
  expect(videoEmbedUrl("https://vimeo.com/123456/private123")).toBe(
    "https://player.vimeo.com/video/123456?h=private123&dnt=1",
  );
  expect(videoEmbedUrl("https://vimeo.com/123456?h=private123")).toContain("h=private123");
  expect(videoEmbedUrl("https://www.youtube.com/watch?v=aM04mtlONdY")).toBe(
    "https://www.youtube-nocookie.com/embed/aM04mtlONdY",
  );
  expect(videoEmbedUrl("https://youtu.be/aM04mtlONdY")).toBe(
    "https://www.youtube-nocookie.com/embed/aM04mtlONdY",
  );
  for (const url of [
    "javascript:alert(1)",
    "http://vimeo.com/123",
    "https://youtube.com.evil.test/watch?v=aM04mtlONdY",
    "https://youtube.com/watch?v=bad",
    "https://example.com/film",
  ]) {
    expect(videoEmbedUrl(url)).toBeNull();
  }
});
