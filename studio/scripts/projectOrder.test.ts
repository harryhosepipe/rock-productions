import { expect, test } from "vite-plus/test";
import { planProjectOrder, type OrderableProject } from "./projectOrder";

test("preserves imported order, assigns the same rank to a draft, and appends unnumbered campaigns", () => {
  const records: OrderableProject[] = [
    { _id: "second", _rev: "b", sortOrder: 2 },
    { _id: "drafts.first", _rev: "d", sortOrder: 99 },
    { _id: "new", _rev: "c" },
    { _id: "first", _rev: "a", sortOrder: 1 },
  ];
  const plan = planProjectOrder(records);
  const rank = (id: string) => plan.find((record) => record._id === id)!.orderRank!;
  expect(rank("first")).toBe(rank("drafts.first"));
  expect(rank("first") < rank("second")).toBe(true);
  expect(rank("second") < rank("new")).toBe(true);
  expect(planProjectOrder(plan)).toEqual([]);
});

test("preserves existing editorial ranks and fills a missing counterpart without overwriting either version", () => {
  const existingRank = "0|zzzz00:";
  const plan = planProjectOrder([
    { _id: "first", _rev: "a", orderRank: existingRank },
    { _id: "drafts.first", _rev: "b" },
    { _id: "new", _rev: "c", sortOrder: 1 },
  ]);
  expect(plan.map((record) => record._id).sort()).toEqual(["drafts.first", "new"]);
  expect(plan.find((record) => record._id === "drafts.first")?.orderRank).toBe(existingRank);
  expect(plan.find((record) => record._id === "new")!.orderRank! > existingRank).toBe(true);
});
