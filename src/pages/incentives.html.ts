import type { APIRoute } from "astro";

export const GET: APIRoute = () =>
  new Response(
    '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=/incentives/"><link rel="canonical" href="/incentives/"><title>Incentives moved</title></head><body><p><a href="/incentives/">Rock Productions incentives.</a></p></body></html>',
    { headers: { "Content-Type": "text/html; charset=utf-8" } },
  );
