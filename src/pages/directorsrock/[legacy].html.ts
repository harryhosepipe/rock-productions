import type { APIRoute } from "astro";
import { getDirectors } from "../../lib/directors";
import { directorHref } from "../../lib/directorPaths";

export async function getStaticPaths() {
  const directors = await getDirectors();
  return directors.flatMap((director) => {
    if (!director.sourceUrl || !URL.canParse(director.sourceUrl)) return [];
    const source = new URL(director.sourceUrl);
    const match = /^\/directorsrock\/([a-z0-9-]+)\.html$/.exec(source.pathname);
    if (
      !match ||
      !["rockproductionsmalta.com", "www.rockproductionsmalta.com"].includes(source.hostname)
    )
      return [];
    return [{ params: { legacy: match[1] }, props: { destination: directorHref(director.slug) } }];
  });
}

export const GET: APIRoute = ({ props }) => {
  const destination = props.destination as string;
  return new Response(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=${destination}"><link rel="canonical" href="${destination}"><title>Director moved</title></head><body><p><a href="${destination}">View director</a>.</p></body></html>`,
    { headers: { "Content-Type": "text/html; charset=utf-8" } },
  );
};
