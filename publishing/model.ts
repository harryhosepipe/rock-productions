export const STATE_ID = "websiteDeploymentState";
export const REQUEST_TYPE = "websiteBuildRequest";
export const BUILD_TIMEOUT_MS = 30 * 60 * 1000;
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

export interface Build {
  requestId: string;
  status: "starting" | "building" | "finishing" | "succeeded" | "failed";
  startedAt: string;
  finishedAt?: string;
  snapshot: PublishedDocument[];
  deploymentId?: string;
  jobId?: string;
  message?: string;
}

export interface DeploymentState {
  _id: string;
  _rev?: string;
  _type: "websiteDeploymentState";
  completedSnapshot: PublishedDocument[];
  lastSuccessfulAt?: string;
  active: Build | null;
  lastBuild: Build | null;
}

export function initialState(): DeploymentState {
  return {
    _id: STATE_ID,
    _type: "websiteDeploymentState",
    completedSnapshot: [],
    active: null,
    lastBuild: null,
  };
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

export function buildExpired(build: Build, now = Date.now()) {
  return now - Date.parse(build.startedAt) > BUILD_TIMEOUT_MS;
}
