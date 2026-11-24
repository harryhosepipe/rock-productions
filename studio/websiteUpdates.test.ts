import { evaluate, parse } from "groq-js";
import { expect, test } from "vite-plus/test";
import {
  DOCUMENTS_QUERY,
  pendingChanges,
  rebuildInProgress,
  rebuildRequest,
  STATE_QUERY,
  WEBSITE_TYPES,
  type PublishedDocument,
} from "./websiteUpdates";

const start = new Date("2026-10-19T10:00:00Z");
const document = (id = "home", revision = "one"): PublishedDocument => ({
  _key: id,
  id,
  revision,
  type: "homePage",
  title: "Home page",
  updatedAt: start.toISOString(),
});

test("query excludes drafts, release versions, assets and operational records", async () => {
  const tree = parse(DOCUMENTS_QUERY);
  const result = await evaluate(tree, {
    params: { types: WEBSITE_TYPES },
    dataset: [
      { _id: "home", _rev: "a", _type: "homePage", title: "Published" },
      { _id: "drafts.home", _rev: "b", _type: "homePage", title: "Draft" },
      { _id: "versions.release.home", _rev: "c", _type: "homePage", title: "Version" },
      { _id: "image", _type: "sanity.imageAsset" },
      { _id: "websiteDeploymentState", _type: "websiteDeploymentState" },
    ],
  });
  expect((await result.get()).map((doc: PublishedDocument) => doc.id)).toEqual(["home"]);
});

test("collapses multiple revisions and includes additions and removals", () => {
  const changes = pendingChanges(
    [document("home"), document("removed")],
    [document("home", "third"), document("added")],
  );
  expect(changes.map(({ id, kind }) => ({ id, kind }))).toEqual([
    { id: "home", kind: "updated" },
    { id: "added", kind: "added" },
    { id: "removed", kind: "removed" },
  ]);
});

test("lists the newest publications first, with alphabetical ties", () => {
  const older = { ...document("client"), title: "A client" };
  const newest = {
    ...document("home", "new"),
    updatedAt: "2026-10-28T09:36:35Z",
  };
  const added = { ...document("added"), title: "Z project" };
  const unchanged = document("unchanged");

  const changes = pendingChanges(
    [document("home"), { ...older, revision: "old" }, unchanged],
    [older, added, newest, unchanged],
  );

  expect(changes.map(({ id, kind }) => ({ id, kind }))).toEqual([
    { id: "home", kind: "updated" },
    { id: "client", kind: "updated" },
    { id: "added", kind: "added" },
  ]);
});

test("keeps removals alphabetical after publications because removal times are unknown", () => {
  const removedA = {
    ...document("removed-a"),
    title: "A removed item",
    updatedAt: "2026-10-28T09:36:35Z",
  };
  const removedZ = {
    ...document("removed-z"),
    title: "Z removed item",
    updatedAt: "2026-10-29T09:36:35Z",
  };

  const changes = pendingChanges([removedZ, removedA], [document("added")]);

  expect(changes.map(({ id }) => id)).toEqual(["added", "removed-a", "removed-z"]);
});

test("reads the previous service's snapshot until the first new rebuild", async () => {
  const read = async (state: Record<string, unknown>) =>
    (
      await evaluate(parse(STATE_QUERY), {
        params: { stateId: "websiteDeploymentState" },
        dataset: [{ ...state, _id: "websiteDeploymentState" }],
      })
    ).get();
  const legacy = { completedSnapshot: [document()], lastSuccessfulAt: start.toISOString() };
  expect(await read(legacy)).toEqual({
    snapshot: [document()],
    requestedAt: start.toISOString(),
  });
  const current = rebuildRequest([document("home", "two")], start);
  expect(await read(current)).toEqual({
    snapshot: [document("home", "two")],
    requestedAt: start.toISOString(),
  });
});

test("treats a rebuild as in progress for ten minutes after the request", () => {
  const requested = start.toISOString();
  expect(rebuildInProgress(undefined, start.getTime())).toBe(false);
  expect(rebuildInProgress(requested, start.getTime() + 9 * 60_000)).toBe(true);
  expect(rebuildInProgress(requested, start.getTime() + 10 * 60_000)).toBe(false);
});
