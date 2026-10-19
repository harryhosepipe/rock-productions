import type { APIRoute } from "astro";
import { getProjects } from "../../lib/projects";

export async function getStaticPaths() {
  const projects = await getProjects();
  return projects.flatMap((project) => {
    if (!project.sourceUrl || !URL.canParse(project.sourceUrl)) return [];
    const source = new URL(project.sourceUrl);
    const match = /^\/work\/([a-z0-9-]+)\.html$/.exec(source.pathname);
    if (
      !match ||
      !["rockproductionsmalta.com", "www.rockproductionsmalta.com"].includes(source.hostname)
    )
      return [];
    return [{ params: { legacy: match[1] }, props: { destination: project.url } }];
  });
}

// Static hosting cannot send a 301 response itself. Emit an exact .html file,
// with a refresh and a normal link, so legacy links also work on a basic host.
export const GET: APIRoute = ({ props }) => {
  const destination = props.destination as string;
  return new Response(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=${destination}"><link rel="canonical" href="${destination}"><title>Project moved</title></head><body><p>This project has moved. <a href="${destination}">View project</a>.</p></body></html>`,
    { headers: { "Content-Type": "text/html; charset=utf-8" } },
  );
};
