import type { APIRoute } from "astro";

export const GET: APIRoute = () =>
  new Response(
    '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=/directors/"><link rel="canonical" href="/directors/"><title>Directors moved</title></head><body><p><a href="/directors/">Rock Productions directors.</a></p></body></html>',
    { headers: { "Content-Type": "text/html; charset=utf-8" } },
  );
