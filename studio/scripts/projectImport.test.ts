import { readFileSync } from "node:fs";
import { describe, expect, it } from "vite-plus/test";
import {
  buildProjectDocument,
  findProjectClient,
  planProjectImport,
  validateProjectSource,
  type ProjectSource,
} from "./projectImport";

const fixture = (): ProjectSource =>
  JSON.parse(
    readFileSync(new URL("../imports/projects.json", import.meta.url), "utf8"),
  ) as ProjectSource;

describe("Project import protection", () => {
  it("retains every source entry, including campaigns with identical titles", () => {
    const source = validateProjectSource(fixture());
    expect(source).toHaveLength(53);
    expect(source.reduce((count, entry) => count + entry.gallery.length, 0)).toBe(598);
    expect(source.reduce((count, entry) => count + entry.videos.length, 0)).toBe(33);
    const campaigns = source.filter((entry) => entry.title === "Coca-Cola");
    expect(campaigns).toHaveLength(2);
    expect(new Set(campaigns.map((entry) => entry.slug)).size).toBe(2);
    const first = campaigns[0]!;
    expect(
      planProjectImport(campaigns, [
        { _id: "existing-campaign", title: first.title, sourceUrl: first.sourceUrl },
      ]),
    ).toEqual([campaigns[1]]);
  });

  it("preserves renamed published records and incomplete editorial drafts", () => {
    const entry = fixture().projects[0]!;
    expect(
      planProjectImport(
        [entry],
        [{ _id: "drafts.edited", sourceUrl: entry.sourceUrl, title: "An editor's title" }],
      ),
    ).toEqual([]);
    expect(
      planProjectImport(
        [entry],
        [
          { _id: "edited", sourceUrl: entry.sourceUrl },
          { _id: "drafts.edited", sourceUrl: entry.sourceUrl },
        ],
      ),
    ).toEqual([]);
  });

  it("stops on duplicate identities and unrelated records with a conflicting slug", () => {
    const entry = fixture().projects[0]!;
    expect(() =>
      planProjectImport(
        [entry],
        [
          { _id: "one", sourceUrl: entry.sourceUrl },
          { _id: "two", sourceUrl: entry.sourceUrl },
        ],
      ),
    ).toThrow("Multiple");
    expect(() =>
      planProjectImport([entry], [{ _id: "other", slug: { current: entry.slug } }]),
    ).toThrow("needs review");
  });

  it("rejects duplicate sources, invalid videos, foreign images, and missing image descriptions", () => {
    const duplicate = fixture();
    duplicate.projects[1]!.sourceUrl = duplicate.projects[0]!.sourceUrl;
    expect(() => validateProjectSource(duplicate)).toThrow("Duplicate");
    const foreign = fixture();
    foreign.projects[0]!.coverImage.url = "https://example.com/photo.jpg";
    expect(() => validateProjectSource(foreign)).toThrow("image");
    const alt = fixture();
    alt.projects[0]!.coverImage.alt = " ";
    expect(() => validateProjectSource(alt)).toThrow("image description");
    const video = fixture();
    video.projects[0]!.videos = [{ title: "Video", url: "https://example.com/video" }];
    expect(() => validateProjectSource(video)).toThrow("video");
  });

  it("uses real client IDs, leaves unknown clients empty, and rejects ambiguous matches", () => {
    const entry = { ...fixture().projects[0]!, clientName: "Coca-Cola" };
    const clients = [{ _id: "actual-generated-client-id", name: "Coca-Cola" }];
    expect(findProjectClient(entry, clients)).toBe("actual-generated-client-id");
    expect(findProjectClient(entry, [])).toBeUndefined();
    expect(() =>
      findProjectClient(entry, [...clients, { _id: "other", name: "coca-cola" }]),
    ).toThrow("Multiple clients");
  });

  it("requires uploaded assets and generates array keys without assigning document IDs", () => {
    const entry = fixture().projects.find((item) => item.gallery.length)!;
    const assets = new Map(
      [entry.coverImage, ...entry.gallery].map((image) => [image.url, "image-real-800x600-jpg"]),
    );
    const document = buildProjectDocument(entry, assets, "actual-client-id");
    expect(document).not.toHaveProperty("_id");
    expect(document.client?._ref).toBe("actual-client-id");
    expect(
      document.gallery.every(
        (image) => image._key && image.asset._ref === "image-real-800x600-jpg",
      ),
    ).toBe(true);
    expect(new Set(document.gallery.map((image) => image._key)).size).toBe(entry.gallery.length);
    expect(() => buildProjectDocument(entry, new Map())).toThrow("Missing project image asset");
  });
});
