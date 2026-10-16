import { readFileSync } from "node:fs";
import { describe, expect, it } from "vite-plus/test";
import {
  buildLocationDocument,
  planLocationImport,
  validateLocationSource,
  type ExistingLocation,
  type LocationSource,
} from "./locationImport";

const fixture = (): LocationSource =>
  JSON.parse(
    readFileSync(new URL("../imports/locations.json", import.meta.url), "utf8"),
  ) as LocationSource;
const existing = (id = "generated-location-id"): ExistingLocation => ({
  _id: id,
  name: "An editor's renamed location",
  sourceUrl: fixture().locations[0]!.sourceUrl,
  image: { alt: "An editor's description", asset: { _ref: "image-existing-800x600-jpg" } },
  asset: {
    _id: "image-existing-800x600-jpg",
    metadata: { dimensions: { width: 800, height: 600 } },
  },
});

describe("Location import source", () => {
  it("retains all 177 original gallery entries in source order", () => {
    const source = fixture();
    expect(validateLocationSource(source)).toHaveLength(177);
    expect(source.locations.map((entry) => entry.sortOrder)).toEqual(
      Array.from({ length: 177 }, (_, index) => index + 1),
    );
    expect(source.locations[0]!.sourceUrl).toContain("Comino-Beach.jpg");
    expect(source.locations[176]!.sourceUrl).toContain("Salt-Pans-all-over-Malta.jpg");
  });

  it("requires meaningful names, image descriptions, and valid categories", () => {
    const source = fixture();
    source.locations[0]!.alt = " ";
    expect(() => validateLocationSource(source)).toThrow("image description");
    source.locations[0]!.alt = "A beach";
    source.locations[0]!.categories = ["unknown-category"];
    expect(() => validateLocationSource(source)).toThrow("categories");
  });

  it("rejects duplicate images, duplicate order values, and foreign sources", () => {
    const duplicate = fixture();
    duplicate.locations[1]!.sourceUrl = duplicate.locations[0]!.sourceUrl;
    expect(() => validateLocationSource(duplicate)).toThrow("Duplicate");
    const order = fixture();
    order.locations[1]!.sortOrder = 1;
    expect(() => validateLocationSource(order)).toThrow("listing order");
    const foreign = fixture();
    foreign.locations[0]!.sourceUrl = "https://example.com/image.jpg";
    expect(() => validateLocationSource(foreign)).toThrow("Unexpected");
  });

  it("builds ordinary documents with original image references and no assigned document ID", () => {
    const entry = fixture().locations[30]!;
    const document = buildLocationDocument(entry, "image-example-800x600-jpg");
    expect(document).not.toHaveProperty("_id");
    expect(document).not.toHaveProperty("thumbnailUrl");
    expect(document.image).toEqual({
      _type: "image",
      alt: entry.alt,
      credit: "David Pisani",
      asset: { _type: "reference", _ref: "image-example-800x600-jpg" },
    });
    expect(document.categories).toEqual(entry.categories);
    expect(() => buildLocationDocument(entry, "file-not-an-image")).toThrow("image asset");
  });
});

describe("Location import planning", () => {
  it("preserves renamed records and their drafts, and imports only missing entries", () => {
    const source = fixture().locations;
    const pending = planLocationImport(source, [
      existing(),
      existing("drafts.generated-location-id"),
    ]);
    expect(pending).toHaveLength(176);
    expect(pending[0]!.sourceUrl).toBe(source[1]!.sourceUrl);
    expect(planLocationImport([source[0]!], [existing("drafts.generated-location-id")])).toEqual(
      [],
    );
  });

  it("does not confuse different photographs with the same editorial name", () => {
    const source = fixture().locations[0]!;
    const other = {
      ...existing(),
      name: source.name,
      sourceUrl: fixture().locations[1]!.sourceUrl,
    };
    expect(planLocationImport([source], [other])).toEqual([source]);
  });

  it("rejects ambiguous identities and incomplete existing records", () => {
    const source = [fixture().locations[0]!];
    expect(() => planLocationImport(source, [existing("one"), existing("two")])).toThrow(
      "Multiple",
    );
    expect(() => planLocationImport(source, [{ ...existing(), asset: undefined }])).toThrow(
      "needs review",
    );
  });

  it("matches Unicode source URLs against their percent-encoded equivalents", () => {
    const entry = fixture().locations[134]!;
    expect(new URL(entry.sourceUrl).href).toContain("%CC%81");
    expect(
      planLocationImport([entry], [{ ...existing(), sourceUrl: new URL(entry.sourceUrl).href }]),
    ).toEqual([]);
  });
});
