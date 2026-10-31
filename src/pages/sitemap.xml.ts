import type { APIRoute } from "astro";
import { getSitemapEntries } from "../lib/sitemap";

const escapeXml = (value: string) =>
  value.replace(/[&<>"']/g, (character) => `&#${character.charCodeAt(0)};`);

export const GET: APIRoute = async ({ site }) => {
  if (!site) throw new Error("Set the website address in astro.config.mjs to build the sitemap.");
  const urls = (await getSitemapEntries()).map(({ path, updatedAt }) => {
    const lastModified = updatedAt ? `<lastmod>${escapeXml(updatedAt)}</lastmod>` : "";
    return `<url><loc>${escapeXml(new URL(path, site).href)}</loc>${lastModified}</url>`;
  });
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join("")}</urlset>\n`,
    { headers: { "Content-Type": "application/xml; charset=utf-8" } },
  );
};
