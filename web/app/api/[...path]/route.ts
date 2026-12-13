// @ts-nocheck
// Same-origin demo API for the ServiceDesk showcase.
// Everything under /api/* is served here from in-memory seed data, so the
// deployed demo does not depend on any external API host.
import { handle } from '../../../lib/demo-api.mjs';

async function run(req, ctx) {
  const rawParams = ctx && ctx.params;
  const params = rawParams && typeof rawParams.then === 'function' ? await rawParams : rawParams;
  const segments = params && params.path ? (Array.isArray(params.path) ? params.path : [params.path]) : [];
  const url = new URL(req.url);

  let body = {};
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    const text = await req.text();
    if (text) {
      try { body = JSON.parse(text); } catch { body = {}; }
    }
  }

  let out;
  try {
    out = handle({
      method: req.method,
      path: '/api/' + segments.join('/'),
      query: Object.fromEntries(url.searchParams.entries()),
      body,
      auth: req.headers.get('authorization')
    });
  } catch (err) {
    out = { status: 500, body: { message: 'Demo API error: ' + (err && err.message) } };
  }

  return new Response(JSON.stringify(out.body), {
    status: out.status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
  });
}

export const dynamic = 'force-dynamic';
export const GET = run;
export const POST = run;
export const PUT = run;
export const PATCH = run;
export const DELETE = run;
