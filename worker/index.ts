// Serves /api/archive (the project list from MongoDB, see archive.ts) and
// /media/<key> from the R2 bucket (with Range support so videos can
// seek), ported from the Cloudflare site's worker. Only /api/* and /media/*
// reach the Worker first (see run_worker_first in wrangler.jsonc); everything else is
// the built app.
//
// Guarded so bots and spam can't run up the R2 bill (each R2 read is billed):
// 1. Requests that can't be a real media file are refused before R2.
// 2. Other websites can't embed (hotlink) the files.
// 3. Each visitor (IP) gets a limited number of requests per minute.
// 4. Files are kept in Cloudflare's edge cache, so repeat requests don't
//    read R2 again; missing files are remembered too, so asking for the same
//    missing file over and over doesn't either.

import { serveArchive } from "./archive.ts";
import { loadProjects } from "./db.ts";
import { contentType, isHotlinked, mediaKey, parseRange } from "./media.ts";

// How long browsers keep a file, and how long Cloudflare's edge keeps it.
// After replacing a file in the bucket under the same name, purge the cache
// (Caching -> Configuration -> Purge) or it shows the old one for up to a week.
const BROWSER_TTL = 60 * 60 * 24; // 1 day
const EDGE_TTL = 60 * 60 * 24 * 7; // 7 days
// How long the edge remembers that a file doesn't exist.
const MISSING_TTL = 60 * 60; // 1 hour

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (url.pathname === "/api/archive") {
      return serveArchive(request, url, ctx, caches.default, () => loadProjects(env));
    }
    if (url.pathname.startsWith("/media/")) {
      return serveMedia(request, env, ctx, url);
    }
    return new Response(null, { status: 404 });
  },
} satisfies ExportedHandler<Env>;

async function serveMedia(request: Request, env: Env, ctx: ExecutionContext, url: URL): Promise<Response> {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response("Method Not Allowed", { status: 405, headers: { Allow: "GET, HEAD" } });
  }

  // 1. Junk paths never reach R2.
  const key = mediaKey(url.pathname);
  if (!key) {
    return new Response("Not Found", { status: 404 });
  }

  // 2. No embedding on other websites.
  if (isHotlinked(request.headers, url.host)) {
    return new Response("Forbidden", { status: 403 });
  }

  // 3. Per-visitor limit (see MEDIA_LIMITER in wrangler.jsonc). Generous for
  //    a real visitor (a page of covers plus a video's range requests), but a
  //    bot hammering the site gets cut off.
  const visitor = request.headers.get("cf-connecting-ip") ?? "unknown";
  const { success } = await env.MEDIA_LIMITER.limit({ key: visitor });
  if (!success) {
    return new Response("Too Many Requests", { status: 429, headers: { "Retry-After": "60" } });
  }

  // 4. Edge cache. The key is the bare file URL, so query strings can't be
  //    used to get around the cache. Passing the visitor's headers lets the
  //    cache answer Range (206) and If-None-Match (304) requests itself.
  const cache = caches.default;
  const cacheUrl = `${url.origin}/media/${encodeURI(key)}`;
  const cached = await cache.match(new Request(cacheUrl, { headers: request.headers }));
  if (cached) {
    const headers = new Headers(cached.headers);
    headers.set("x-media-cache", "hit");
    return new Response(request.method === "HEAD" ? null : cached.body, { status: cached.status, headers });
  }

  const response = await fromBucket(request, env, key);
  if (response.status === 404) {
    // Remember the miss, so repeating it doesn't read R2 again.
    const missing = new Response("Not Found", {
      status: 404,
      headers: { "cache-control": `public, max-age=${MISSING_TTL}` },
    });
    ctx.waitUntil(cache.put(cacheUrl, missing));
  } else if (request.method === "GET" && (response.status === 200 || response.status === 206)) {
    // Store the whole file once; later requests, ranges included, come from the cache.
    ctx.waitUntil(fillCache(env, cache, cacheUrl, key));
  }
  response.headers.set("x-media-cache", "miss");
  return response;
}

/** Puts the whole file in the edge cache. */
async function fillCache(env: Env, cache: Cache, cacheUrl: string, key: string){
  const object = await env.MEDIA.get(key);
  if (!object) return;
  await cache.put(cacheUrl, new Response(object.body, { headers: objectHeaders(object, key) }));
}

function objectHeaders(object: R2Object, key: string): Headers {
  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("etag", object.httpEtag);
  headers.set("accept-ranges", "bytes");
  headers.set("content-length", String(object.size));
  if (!headers.has("content-type")) headers.set("content-type", contentType(key)!);
  // Browsers keep it for a day, Cloudflare's edge for a week (s-maxage).
  headers.set("cache-control", `public, max-age=${BROWSER_TTL}, s-maxage=${EDGE_TTL}`);
  return headers;
}

/** Answers the request straight from R2 (a cache miss). */
async function fromBucket(request: Request, env: Env, key: string): Promise<Response> {
  const range = parseRange(request.headers.get("range"));
  let object: R2Object | R2ObjectBody | null;
  try {
    object = request.method === "HEAD"
      ? await env.MEDIA.head(key)
      : await env.MEDIA.get(key, { range: range ?? undefined, onlyIf: request.headers });
  } catch (err) {
    // R2 rejects ranges that start past the end of the object.
    if (range) return new Response(null, { status: 416 });
    throw err;
  }

  if (!object) {
    return new Response("Not Found", { status: 404 });
  }

  const headers = objectHeaders(object, key);

  if (request.method === "HEAD") {
    return new Response(null, { headers });
  }

  // onlyIf precondition failed (e.g. If-None-Match matched): no body.
  const body = "body" in object ? (object as R2ObjectBody).body : null;
  if (!body) {
    headers.delete("content-length");
    return new Response(null, { status: 304, headers });
  }

  if (range) {
    let start: number, length: number;
    if ("suffix" in range) {
      length = Math.min(range.suffix, object.size);
      start = object.size - length;
    } else {
      start = range.offset;
      length = Math.min(range.length ?? object.size - start, object.size - start);
    }
    if (start >= object.size || length <= 0) {
      return new Response(null, { status: 416, headers: { "content-range": `bytes */${object.size}` } });
    }
    headers.set("content-range", `bytes ${start}-${start + length - 1}/${object.size}`);
    headers.set("content-length", String(length));
    return new Response(body, { status: 206, headers });
  }

  return new Response(body, { headers });
}
