import { defineQuery } from "groq";
import { sanityClient } from "./sanity";
import { getHomepageData } from "./homepage";
import { projectFilter, projectOrder, projectSummaryFields, type ProjectSummary } from "./projects";

export interface WorkPageContent {
  title: string;
  eyebrow: string;
  heading: string;
  introduction: string;
  searchTitle: string | null;
  searchDescription: string | null;
}

export type PortfolioProject = ProjectSummary;

export type WorkCategory = "all" | "motion" | "photo";

export const WORK_QUERY = defineQuery(`{
  "content": *[_id == "workPage" && _type == "workPage"][0]{title, eyebrow, heading, introduction, searchTitle, searchDescription},
  "projects": *[${projectFilter}] | order(${projectOrder}) {${projectSummaryFields}}
}`);

export function filterProjects(projects: PortfolioProject[], category: WorkCategory) {
  return category === "all"
    ? projects
    : projects.filter((project) => project.categories?.includes(category));
}

export async function getWorkPageData() {
  const [site, portfolio] = await Promise.all([
    getHomepageData(),
    sanityClient.fetch<{ content: WorkPageContent | null; projects: PortfolioProject[] }>(
      WORK_QUERY,
    ),
  ]);
  if (!portfolio.content)
    throw new Error("Publish the Work page in Sanity before building the portfolio.");
  return { ...site, content: portfolio.content, projects: portfolio.projects };
}
