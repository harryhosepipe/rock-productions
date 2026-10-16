import { randomUUID } from "node:crypto";

export interface SourceIncentives {
  sourceUrl: string;
  originalContactUrl: string;
  title: string;
  heading: string;
  searchTitle: string;
  paragraphs: { text: string; strong?: boolean; href?: string }[][];
}

export function buildIncentivesDocument(source: SourceIncentives) {
  if (
    source.sourceUrl !== "https://rockproductionsmalta.com/incentives.html" ||
    ![source.title, source.heading, source.searchTitle].every((value) => value?.trim()) ||
    !source.paragraphs?.length ||
    !source.paragraphs.every(
      (spans) =>
        Array.isArray(spans) &&
        spans.some((span) => span.text?.trim()) &&
        spans.every(
          (span) =>
            typeof span.text === "string" &&
            (span.strong === undefined || typeof span.strong === "boolean"),
        ),
    )
  ) {
    throw new Error("The Incentives source content is incomplete or invalid.");
  }
  return {
    _id: "incentivesPage",
    _type: "incentivesPage",
    title: source.title,
    heading: source.heading,
    sourceUrl: source.sourceUrl,
    searchTitle: source.searchTitle,
    body: source.paragraphs.map((spans) => {
      const markDefs: { _key: string; _type: "link"; href: string }[] = [];
      const children = spans.map((span) => {
        const marks: string[] = span.strong ? ["strong"] : [];
        if (span.href) {
          const url = new URL(span.href);
          if (!["https:", "http:"].includes(url.protocol)) {
            throw new Error("Incentives links must use HTTP or HTTPS.");
          }
          const key = randomUUID();
          markDefs.push({ _key: key, _type: "link", href: span.href });
          marks.push(key);
        }
        return { _key: randomUUID(), _type: "span", text: span.text, marks };
      });
      return { _key: randomUUID(), _type: "block", style: "normal", markDefs, children };
    }),
  };
}

export function shouldCreateIncentives(existing: { _id: string; _type: string }[]) {
  if (
    existing.some(
      (document) =>
        !["incentivesPage", "drafts.incentivesPage"].includes(document._id) ||
        document._type !== "incentivesPage",
    )
  ) {
    throw new Error(
      "Unexpected Incentives documents exist; review them before importing the singleton.",
    );
  }
  return existing.length === 0;
}
