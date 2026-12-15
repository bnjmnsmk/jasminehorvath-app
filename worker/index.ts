// Serves /media/<key> from the R2 bucket (with Range support so videos can
// seek), ported from the Cloudflare site's worker. Only /media/* reaches the
// Worker first (see run_worker_first in wrangler.jsonc); everything else is
// the built app.

const CONTENT_TYPES: Record<string, string> = {
  mp4: "video/mp4",
  mov: "video/quicktime",
  webm: "video/webm",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
  svg: "image/svg+xml",
  pdf: "application/pdf",
};

type Range = { offset: number; length?: number } | { suffix: number };

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname.startsWith("/api/")) {
      return Response.json({
        name: "Cloudflare",
      });
    }
    if (url.pathname.startsWith("/media/")) {
      return serveMedia(request, env, url);
    }
    return new Response(null, { status: 404 });
  },
} satisfies ExportedHandler<Env>;

async function serveMedia(request: Request, env: Env, url: URL): Promise<Response> {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response("Method Not Allowed", { status: 405, headers: { Allow: "GET, HEAD" } });
  }

  const key = decodeURIComponent(url.pathname.slice("/media/".length));
  if (!key || key.includes("..")) {
    return new Response("Not Found", { status: 404 });
  }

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

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("etag", object.httpEtag);
  headers.set("accept-ranges", "bytes");
  if (!headers.has("content-type")) {
    const ext = key.split(".").pop()!.toLowerCase();
    if (CONTENT_TYPES[ext]) headers.set("content-type", CONTENT_TYPES[ext]);
  }
  if (!headers.has("cache-control")) {
    headers.set("cache-control", "public, max-age=86400");
  }

  if (request.method === "HEAD") {
    headers.set("content-length", String(object.size));
    return new Response(null, { headers });
  }

  // onlyIf precondition failed (e.g. If-None-Match matched): no body.
  const body = "body" in object ? (object as R2ObjectBody).body : null;
  if (!body) {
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

  headers.set("content-length", String(object.size));
  return new Response(body, { headers });
}

// "bytes=0-99" | "bytes=100-" | "bytes=-500" -> R2 range options.
// Multi-range and junk are ignored (full body).
function parseRange(header: string | null): Range | null {
  const m = /^bytes=(\d*)-(\d*)$/.exec(header?.trim() ?? "");
  if (!m || (m[1] === "" && m[2] === "")) return null;
  if (m[1] === "") return { suffix: Number(m[2]) };
  const offset = Number(m[1]);
  if (m[2] === "") return { offset };
  const end = Number(m[2]);
  return end < offset ? null : { offset, length: end - offset + 1 };
}
