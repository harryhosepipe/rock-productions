import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { getCliClient } from "sanity/cli";

interface SourceServices {
  sourceUrl: string;
  title: string;
  approachHeading: string;
  approachText: string;
  servicesHeading: string;
  servicesIntroduction: string;
  searchTitle?: string;
  services: string[];
}

interface ExistingServices {
  _id: string;
  _type: string;
}

async function main() {
  const apply = process.argv.includes("--apply");
  const client = getCliClient({ apiVersion: "2026-10-16" }).withConfig({
    useCdn: false,
    perspective: "raw",
  });
  if (client.config().projectId !== "youin7wv" || client.config().dataset !== "production") {
    throw new Error("Expected the Rock Productions production dataset.");
  }
  const source = JSON.parse(
    await readFile(new URL("../imports/services.json", import.meta.url), "utf8"),
  ) as SourceServices;
  if (
    source.sourceUrl !== "https://rockproductionsmalta.com/services.html" ||
    ![
      source.title,
      source.approachHeading,
      source.approachText,
      source.servicesHeading,
      source.servicesIntroduction,
    ].every((value) => value?.trim()) ||
    !source.services?.length ||
    !source.services.every((title) => title.trim()) ||
    new Set(source.services.map((title) => title.normalize("NFKC").trim().toLowerCase())).size !==
      source.services.length
  ) {
    throw new Error("The Services source content is incomplete or contains duplicate services.");
  }
  const existing = await client.fetch<ExistingServices[]>(
    `*[(_type == "servicesPage" || _id in ["servicesPage", "drafts.servicesPage"]) && !(_id in path("versions.**"))]{_id, _type}`,
  );
  if (
    existing.some(
      (document) =>
        !["servicesPage", "drafts.servicesPage"].includes(document._id) ||
        document._type !== "servicesPage",
    )
  ) {
    throw new Error(
      "Unexpected Services documents exist; review them before importing the singleton.",
    );
  }
  console.log(
    JSON.stringify({
      mode: apply ? "apply" : "dry-run",
      services: source.services.length,
      create: existing.length ? 0 : 1,
      existingVersions: existing.length,
    }),
  );
  if (existing.length) {
    console.log(
      "Services already exists. Preserved all published content and drafts without changes.",
    );
    return;
  }
  if (!apply) return;

  // This is a registered singleton. Never replace an existing record or editor's draft.
  await client.createIfNotExists(
    {
      _id: "servicesPage",
      _type: "servicesPage",
      ...source,
      services: source.services.map((title) => ({
        _key: randomUUID(),
        _type: "serviceItem",
        title,
      })),
    },
    { visibility: "sync" },
  );

  const imported = await client.fetch<
    Omit<SourceServices, "services"> & { _type: string; services: { title: string }[] }
  >(`*[_id == "servicesPage"][0]`);
  if (
    !imported ||
    imported._type !== "servicesPage" ||
    imported.approachText !== source.approachText ||
    imported.approachHeading !== source.approachHeading ||
    imported.servicesHeading !== source.servicesHeading ||
    imported.servicesIntroduction !== source.servicesIntroduction ||
    JSON.stringify(imported.services.map((service) => service.title)) !==
      JSON.stringify(source.services)
  ) {
    throw new Error(
      "Services content differs from the source after import; review the existing record.",
    );
  }
  console.log(
    JSON.stringify({
      status: "complete",
      documentId: "servicesPage",
      verifiedServices: source.services.length,
    }),
  );
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Services import failed.");
  process.exitCode = 1;
});
