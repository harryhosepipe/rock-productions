import { getCliClient } from "sanity/cli";
import { planProjectOrder, type OrderableProject } from "./projectOrder";

const client = getCliClient({ apiVersion: "2026-10-16" }).withConfig({
  perspective: "raw",
  useCdn: false,
});
if (client.config().projectId !== "youin7wv" || client.config().dataset !== "production") {
  throw new Error("Expected the Rock Productions production dataset.");
}
const apply = process.argv.includes("--apply");
const records = await client.fetch<OrderableProject[]>(
  `*[_type == "project" && !(_id in path("versions.**"))]{_id, _rev, title, sortOrder, orderRank}`,
);
const pending = planProjectOrder(records);
console.log(
  JSON.stringify({
    mode: apply ? "apply" : "dry-run",
    records: records.length,
    initialize: pending.length,
  }),
);
if (apply && pending.length) {
  let transaction = client.transaction();
  for (const record of pending) {
    transaction = transaction.patch(record._id, (patch) =>
      patch.ifRevisionId(record._rev).setIfMissing({ orderRank: record.orderRank }),
    );
  }
  await transaction.commit();
  const saved = await client.fetch<OrderableProject[]>(`*[_id in $ids]{_id, orderRank}`, {
    ids: pending.map((record) => record._id),
  });
  if (
    saved.length !== pending.length ||
    pending.some(
      (record) => saved.find((item) => item._id === record._id)?.orderRank !== record.orderRank,
    )
  ) {
    throw new Error("Project order verification failed.");
  }
  console.log(
    "Initialized project ranks without changing campaign content or the existing portfolio order.",
  );
}
