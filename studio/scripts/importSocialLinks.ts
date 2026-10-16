import { getCliClient } from "sanity/cli";
import { contactDetailsInitialValue } from "../schemaTypes/contactDetails";

interface ContactDocument {
  _id: string;
  _type: string;
  _rev: string;
  xUrl?: string;
  pinterestUrl?: string;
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
  const query = `*[_id in ["contactDetails", "drafts.contactDetails"]]{_id, _type, _rev, xUrl, pinterestUrl}`;
  const existing = await client.fetch<ContactDocument[]>(query);
  if (existing.some((document) => document._type !== "contactDetails")) {
    throw new Error("A contact singleton ID has an unexpected document type.");
  }
  const socialLinks = {
    xUrl: contactDetailsInitialValue.xUrl,
    pinterestUrl: contactDetailsInitialValue.pinterestUrl,
  };
  const pending = existing.filter(
    (document) =>
      document.xUrl !== socialLinks.xUrl || document.pinterestUrl !== socialLinks.pinterestUrl,
  );
  console.log(
    JSON.stringify({
      mode: apply ? "apply" : "dry-run",
      create: existing.length === 0,
      update: pending.map(({ _id }) => _id),
      socialLinks,
    }),
  );
  if (!apply) return;

  if (!existing.length) {
    // The registered singleton has a fixed ID; preserve any record created concurrently.
    await client.createIfNotExists(
      {
        _id: "contactDetails",
        _type: "contactDetails",
        ...contactDetailsInitialValue,
      },
      { visibility: "sync" },
    );
  } else if (pending.length) {
    const transaction = client.transaction();
    for (const document of pending) {
      transaction.patch(document._id, (patch) =>
        patch.ifRevisionId(document._rev).set(socialLinks),
      );
    }
    await transaction.commit({ visibility: "sync" });
  }

  const records = await client.fetch<ContactDocument[]>(query);
  if (
    !records.length ||
    records.some(
      (document) =>
        document.xUrl !== socialLinks.xUrl || document.pinterestUrl !== socialLinks.pinterestUrl,
    )
  ) {
    throw new Error("Social link verification failed; review the contact singleton.");
  }
  console.log(JSON.stringify({ status: "complete", verified: records.map(({ _id }) => _id) }));
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Social link import failed.");
  process.exitCode = 1;
});
