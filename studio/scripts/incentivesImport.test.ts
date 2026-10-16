import { readFileSync } from "node:fs";
import { describe, expect, it } from "vite-plus/test";
import {
  buildIncentivesDocument,
  shouldCreateIncentives,
  type SourceIncentives,
} from "./incentivesImport";

const fixture = (): SourceIncentives =>
  JSON.parse(
    readFileSync(new URL("../imports/incentives.json", import.meta.url), "utf8"),
  ) as SourceIncentives;

describe("Incentives content import", () => {
  it("preserves all five paragraphs and their six bold spans", () => {
    const source = fixture();
    const document = buildIncentivesDocument(source);
    expect(document.body).toHaveLength(5);
    expect(document.body.map((block) => block.children.map((span) => span.text).join(""))).toEqual(
      source.paragraphs.map((spans) => spans.map((span) => span.text).join("")),
    );
    expect(
      document.body
        .flatMap((block) => block.children)
        .filter((span) => span.marks.includes("strong")),
    ).toHaveLength(6);
    const keys = document.body.flatMap((block) => [
      block._key,
      ...block.children.map((span) => span._key),
      ...block.markDefs.map((mark) => mark._key),
    ]);
    expect(keys.every(Boolean)).toBe(true);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("links the contact span to Malta and records the original Sicily link in the fixture", () => {
    const source = fixture();
    const document = buildIncentivesDocument(source);
    const last = document.body[4]!;
    expect(last.markDefs).toHaveLength(1);
    expect(last.markDefs[0]!.href).toBe("https://rockproductionsmalta.com/contactrock.html");
    expect(last.children.find((span) => span.text === "contact")?.marks).toContain(
      last.markDefs[0]!._key,
    );
    expect(source.originalContactUrl).toBe("https://rockproductionssicily.com/contactrock.html");
  });

  it("rejects empty copy, the wrong source page, and unsafe links", () => {
    const source = fixture();
    source.paragraphs = [[{ text: " " }]];
    expect(() => buildIncentivesDocument(source)).toThrow("incomplete");
    const wrongPage = fixture();
    wrongPage.sourceUrl = "https://example.com/";
    expect(() => buildIncentivesDocument(wrongPage)).toThrow("incomplete");
    const badLink = fixture();
    badLink.paragraphs[0]![0]!.href = "javascript:alert(1)";
    expect(() => buildIncentivesDocument(badLink)).toThrow("HTTP or HTTPS");
  });
});

describe("Incentives singleton protection", () => {
  it("preserves existing published content and drafts", () => {
    expect(shouldCreateIncentives([])).toBe(true);
    expect(shouldCreateIncentives([{ _id: "incentivesPage", _type: "incentivesPage" }])).toBe(
      false,
    );
    expect(
      shouldCreateIncentives([{ _id: "drafts.incentivesPage", _type: "incentivesPage" }]),
    ).toBe(false);
  });

  it("rejects additional page identities and conflicting document types", () => {
    expect(() => shouldCreateIncentives([{ _id: "other-page", _type: "incentivesPage" }])).toThrow(
      "Unexpected",
    );
    expect(() => shouldCreateIncentives([{ _id: "incentivesPage", _type: "aboutPage" }])).toThrow(
      "Unexpected",
    );
  });
});
