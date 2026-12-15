// GET /api/archive: the project list, read from MongoDB (Jasminhorvath.archive)
// by worker/db.ts. Replaces the separate jasminehorvath-backend Worker.
//
// The answer is kept in Cloudflare's edge cache for a few minutes, so MongoDB
// is asked at most once per cache period per data centre, not once per
// visitor. An edit in the database shows on the site within CACHE_TTL.

/** How long the edge and browsers keep the project list. */
export const CACHE_TTL = 60 * 5; // 5 minutes

/** The part of the Worker's ExecutionContext used here. */
type WaitUntil = { waitUntil(promise: Promise<unknown>): void };

/** Reads every project from the database. */
export type LoadProjects = () => Promise<unknown[]>;

export async function serveArchive(
  request: Request,
  url: URL,
  ctx: WaitUntil,
  cache: Cache,
  load: LoadProjects,
): Promise<Response> {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response("Method Not Allowed", { status: 405, headers: { Allow: "GET, HEAD" } });
  }

  // Keyed on the bare URL, so query strings can't get around the cache.
  const cacheUrl = `${url.origin}/api/archive`;
  const cached = await cache.match(cacheUrl);
  if (cached) return withBody(request, cached);

  let projects: unknown[];
  try {
    projects = await load();
  } catch (err) {
    console.error("Reading the archive from MongoDB failed", err);
    // Not cached, so the next visitor tries again.
    return Response.json({ error: "The archive is unavailable" }, { status: 502, headers: { "cache-control": "no-store" } });
  }

  const response = Response.json(projects, {
    headers: { "cache-control": `public, max-age=${CACHE_TTL}` },
  });
  ctx.waitUntil(cache.put(cacheUrl, response.clone()));
  return withBody(request, response);
}

/** HEAD gets the headers only. */
const withBody = (request: Request, response: Response) =>
  request.method === "HEAD" ? new Response(null, { status: response.status, headers: response.headers }) : response;
