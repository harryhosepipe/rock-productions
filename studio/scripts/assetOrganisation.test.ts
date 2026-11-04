import { describe, expect, it } from "vite-plus/test";
import { documentLabels, folderKey, planAssets, publishedId } from "./assetOrganisation";

const document = (id: string, title: string, format: string | null = null, slug = id) => ({
  id,
  title,
  format,
  slug,
});

describe("publishedId", () => {
  it("folds drafts and release versions into the published ID", () => {
    expect(publishedId("abc")).toBe("abc");
    expect(publishedId("drafts.abc")).toBe("abc");
    expect(publishedId("versions.spring.abc")).toBe("abc");
  });
});

describe("documentLabels", () => {
  it("keeps unique titles and separates repeats by format, then URL name", () => {
    const labels = documentLabels([
      document("a", "Malta Tourism"),
      document("b", "Sports Illustrated Swimsuit 2016", "Outtakes"),
      document("c", "Sports Illustrated Swimsuit 2016", "Stills"),
      document("d", "Coca-Cola", "Stills", "coca-cola"),
      document("e", "Coca-Cola", "Stills", "coca-cola-2"),
    ]);
    expect([...labels.values()]).toEqual([
      "Malta Tourism",
      "Sports Illustrated Swimsuit 2016 — Outtakes",
      "Sports Illustrated Swimsuit 2016 — Stills",
      "Coca-Cola (coca-cola)",
      "Coca-Cola (coca-cola-2)",
    ]);
  });

  it("falls back to the document ID when a document has no title", () => {
    expect(documentLabels([{ id: "x", title: null, format: null, slug: null }]).get("x")).toBe("x");
  });
});

describe("planAssets", () => {
  const labels = new Map([
    ["p1", "Coca-Cola (coca-cola)"],
    ["p2", "Malta Tourism"],
  ]);
  const base = {
    tag: "Projects",
    folder: "Projects",
    each: true,
    tagIdByName: new Map([["projects", "tag-projects"]]),
    folderIdByKey: new Map([[folderKey("Projects", "Malta Tourism"), "folder-malta"]]),
  };

  it("adds missing tags and files unfiled images in the document's subfolder", () => {
    const { plans } = planAssets(
      [{ _id: "image-1", tagIds: ["tag-projects"], folderId: null, documentIds: ["p1"] }],
      labels,
      base,
    );
    expect(plans).toEqual([
      {
        assetId: "image-1",
        addTagNames: ["Coca-Cola (coca-cola)"],
        folder: { parent: "Projects", child: "Coca-Cola (coca-cola)" },
      },
    ]);
  });

  it("files in the top-level folder when not filing per document", () => {
    const { plans } = planAssets(
      [{ _id: "image-1", tagIds: [], folderId: null, documentIds: ["p1"] }],
      labels,
      { ...base, each: false },
    );
    expect(plans[0]).toEqual({
      assetId: "image-1",
      addTagNames: ["Projects"],
      folder: { parent: "Projects", child: null },
    });
  });

  it("skips images that are already done and never moves images between folders", () => {
    const result = planAssets(
      [
        {
          _id: "done",
          tagIds: ["tag-projects", "tag-malta"],
          folderId: "folder-malta",
          documentIds: ["p2"],
        },
        { _id: "elsewhere", tagIds: [], folderId: "folder-other", documentIds: ["p2"] },
      ],
      labels,
      { ...base, tagIdByName: new Map([...base.tagIdByName, ["malta tourism", "tag-malta"]]) },
    );
    expect(result.plans).toEqual([
      { assetId: "elsewhere", addTagNames: ["Projects", "Malta Tourism"], folder: null },
    ]);
    expect(result.inOtherFolder).toEqual(["elsewhere"]);
  });

  it("files per document without adding tags when no tag is requested", () => {
    const { plans } = planAssets(
      [{ _id: "image-1", tagIds: [], folderId: null, documentIds: ["p1"] }],
      labels,
      { ...base, tag: undefined },
    );
    expect(plans).toEqual([
      {
        assetId: "image-1",
        addTagNames: [],
        folder: { parent: "Projects", child: "Coca-Cola (coca-cola)" },
      },
    ]);
  });

  it("tags images shared by several documents with each name but does not file them", () => {
    const result = planAssets(
      [{ _id: "shared", tagIds: [], folderId: null, documentIds: ["p1", "p2"] }],
      labels,
      base,
    );
    expect(result.plans[0]).toMatchObject({
      addTagNames: ["Projects", "Coca-Cola (coca-cola)", "Malta Tourism"],
      folder: null,
    });
    expect(result.sharedByDocuments).toEqual(["shared"]);
  });
});
