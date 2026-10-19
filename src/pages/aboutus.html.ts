import type { APIRoute } from "astro";

export const GET: APIRoute = () =>
  new Response(
    '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=/about/"><link rel="canonical" href="/about/"><title>About moved</title></head><body><p><a href="/about/">About Rock Productions.</a></p></body></html>',
    { headers: { "Content-Type": "text/html; charset=utf-8" } },
  );
