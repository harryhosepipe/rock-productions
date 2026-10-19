import type { APIRoute } from "astro";

export const GET: APIRoute = () =>
  new Response(
    '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=/locations/"><link rel="canonical" href="/locations/"><title>Locations moved</title></head><body><p><a href="/locations/">Explore our filming locations.</a></p></body></html>',
    { headers: { "Content-Type": "text/html; charset=utf-8" } },
  );
