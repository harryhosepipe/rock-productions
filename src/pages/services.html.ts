import type { APIRoute } from "astro";

export const GET: APIRoute = () =>
  new Response(
    '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=/services/"><link rel="canonical" href="/services/"><title>Services moved</title></head><body><p><a href="/services/">Rock Productions services.</a></p></body></html>',
    { headers: { "Content-Type": "text/html; charset=utf-8" } },
  );
