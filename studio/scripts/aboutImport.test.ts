import { readFileSync } from "node:fs";
import { describe, expect, it } from "vite-plus/test";
import { shouldCreateAbout, validateAboutSource, type SourceAbout } from "./aboutImport";

const fixture = (): SourceAbout =>
  JSON.parse(
    readFileSync(new URL("../imports/about.json", import.meta.url), "utf8"),
  ) as SourceAbout;

describe("About import source", () => {
  it("preserves seven sections, thirty gallery images, and their links", () => {
    const source = fixture();
    expect(source.sections.map((section) => section.heading)).toEqual([
      "The Company",
      "Our Scope",
      "Associations",
      "The Team",
      "Malta as a production destination",
      "Sustainability",
      "The Name",
    ]);
    expect(source.gallery).toHaveLength(30);
    expect(validateAboutSource(source)).toHaveLength(33);
    expect(source.sections[4]?.link?.url).toBe("https://rockproductionsmalta.com/contactrock.html");
    expect(source.sections[5]?.image?.linkUrl).toBe("https://greenthebid.earth");
  });

  it("rejects missing copy and blank image descriptions", () => {
    const source = fixture();
    source.sections[0]!.text = " ";
    expect(() => validateAboutSource(source)).toThrow("incomplete");
    const images = fixture();
    images.gallery[0]!.alt = " ";
    expect(() => validateAboutSource(images)).toThrow("Missing image description");
  });

  it("rejects duplicate photos and assets outside the source uploads", () => {
    const source = fixture();
    source.gallery.push(source.gallery[0]!);
    expect(() => validateAboutSource(source)).toThrow("Duplicate");
    const images = fixture();
    images.gallery[0]!.url = "https://example.com/photo.jpg";
    expect(() => validateAboutSource(images)).toThrow("unexpected image source");
  });

  it("rejects unsafe or incomplete section links", () => {
    const source = fixture();
    source.sections[4]!.link!.url = "javascript:alert(1)";
    expect(() => validateAboutSource(source)).toThrow("website URL");
    source.sections[4]!.link = { label: " ", url: "https://example.com" };
    expect(() => validateAboutSource(source)).toThrow("Missing section link text");
  });
});

describe("About singleton import protection", () => {
  it("creates only when no published page or draft exists", () => {
    expect(shouldCreateAbout([])).toBe(true);
    expect(shouldCreateAbout([{ _id: "aboutPage", _type: "aboutPage" }])).toBe(false);
    expect(shouldCreateAbout([{ _id: "drafts.aboutPage", _type: "aboutPage" }])).toBe(false);
  });

  it("rejects duplicate page identities or a conflicting document type", () => {
    expect(() => shouldCreateAbout([{ _id: "other-about", _type: "aboutPage" }])).toThrow(
      "Unexpected",
    );
    expect(() => shouldCreateAbout([{ _id: "aboutPage", _type: "servicesPage" }])).toThrow(
      "Unexpected",
    );
  });
});
