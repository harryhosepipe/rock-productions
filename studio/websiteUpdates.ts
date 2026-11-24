/**
 * Website updates: the Studio panel records a snapshot of published content in the fixed
 * `websiteDeploymentState` document. A Sanity webhook on that document calls the website's
 * Vercel Deploy Hook, and `scripts/ignore-build.sh` reads `requestedAt` from it.
 */
export const STATE_ID = "websiteDeploymentState";
/** How long after a request the panel treats a rebuild as in progress. */
export const REBUILD_WINDOW_MS = 10 * 60 * 1000;
export const WEBSITE_TYPES = [
  "homePage",
  "workPage",
  "aboutPage",
  "servicesPage",
  "incentivesPage",
  "locationsPage",
  "directorsPage",
  "project",
  "client",
  "director",
  "location",
  "contactDetails",
  "websiteSettings",
];

export const DOCUMENTS_QUERY = `*[
  _type in $types && !(_id in path("drafts.**")) && !(_id in path("versions.**"))
] | order(_id) {
  "_key": _id, "id": _id, "revision": _rev, "type": _type,
  "title": coalesce(title, name, siteName, ""), "updatedAt": _updatedAt
}`;

export interface PublishedDocument {
  _key: string;
  id: string;
  revision: string;
  type: string;
  title: string;
  updatedAt: string;
}

export interface RebuildState {
  snapshot: PublishedDocument[];
  requestedAt?: string;
}

/** Reads the state, including the snapshot left by the retired publishing service. */
export const STATE_QUERY = `*[_id == $stateId][0]{
  "snapshot": coalesce(snapshot, completedSnapshot, []),
  "requestedAt": coalesce(requestedAt, lastSuccessfulAt)
}`;

export function rebuildRequest(snapshot: PublishedDocument[], now = new Date()) {
  return {
    _id: STATE_ID,
    _type: "websiteDeploymentState",
    snapshot,
    requestedAt: now.toISOString(),
  };
}

export function rebuildInProgress(requestedAt: string | undefined, now = Date.now()) {
  return Boolean(requestedAt && now - Date.parse(requestedAt) < REBUILD_WINDOW_MS);
}

export function pendingChanges(previous: PublishedDocument[], current: PublishedDocument[]) {
  const before = new Map(previous.map((doc) => [doc.id, doc]));
  const after = new Map(current.map((doc) => [doc.id, doc]));
  const changes: (PublishedDocument & { kind: "added" | "updated" | "removed" })[] = [];
  for (const doc of current) {
    const old = before.get(doc.id);
    if (!old) changes.push({ ...doc, kind: "added" });
    else if (old.revision !== doc.revision) changes.push({ ...doc, kind: "updated" });
  }
  for (const doc of previous) {
    if (!after.has(doc.id)) changes.push({ ...doc, kind: "removed" });
  }
  return changes.sort((a, b) => {
    // Removals only retain the previous publication time, not the time of removal.
    if (a.kind === "removed" || b.kind === "removed") {
      if (a.kind !== b.kind) return a.kind === "removed" ? 1 : -1;
    } else {
      const newestFirst = Date.parse(b.updatedAt) - Date.parse(a.updatedAt);
      if (newestFirst) return newestFirst;
    }
    return documentTitle(a).localeCompare(documentTitle(b));
  });
}

const labels: Record<string, string> = {
  homePage: "Home page",
  workPage: "Work page",
  aboutPage: "About page",
  servicesPage: "Services page",
  incentivesPage: "Incentives page",
  locationsPage: "Locations page",
  directorsPage: "Directors page",
  project: "Project",
  client: "Client",
  director: "Director",
  location: "Location",
  contactDetails: "Contact details",
  websiteSettings: "Website settings",
};

export function documentTitle(doc: PublishedDocument) {
  return doc.title.trim() || labels[doc.type] || "Website content";
}

export function documentType(doc: PublishedDocument) {
  return labels[doc.type] || "Website content";
}
