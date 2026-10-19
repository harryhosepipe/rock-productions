import { LexoRank } from "lexorank";

export interface OrderableProject {
  _id: string;
  _rev: string;
  title?: string;
  sortOrder?: number;
  orderRank?: string;
}

export function planProjectOrder(records: OrderableProject[]) {
  const groups = new Map<string, OrderableProject[]>();
  let lastRank = LexoRank.middle();
  for (const record of records) {
    const id = record._id.replace(/^drafts\./, "");
    groups.set(id, [...(groups.get(id) ?? []), record]);
    if (record.orderRank) {
      const rank = LexoRank.parse(record.orderRank);
      if (rank.compareTo(lastRank) > 0) lastRank = rank;
    }
  }
  const projects = [...groups.values()]
    .map((versions) => ({
      versions,
      published: versions.find((record) => !record._id.startsWith("drafts.")) ?? versions[0]!,
    }))
    .sort((a, b) => {
      const order =
        (a.published.sortOrder ?? Number.MAX_SAFE_INTEGER) -
        (b.published.sortOrder ?? Number.MAX_SAFE_INTEGER);
      if (order) return order;
      const titleA = a.published.title ?? "";
      const titleB = b.published.title ?? "";
      if (titleA !== titleB) return titleA < titleB ? -1 : 1;
      return a.published._id < b.published._id ? -1 : 1;
    });
  return projects.flatMap(({ versions, published }) => {
    let rank = published.orderRank || versions.find((record) => record.orderRank)?.orderRank;
    if (!rank) {
      lastRank = lastRank.genNext().genNext();
      rank = lastRank.toString();
    }
    return versions
      .filter((record) => !record.orderRank)
      .map((record) => ({ ...record, orderRank: rank }));
  });
}
