// Checks for the /media route that need no Cloudflare APIs, kept apart from
// worker/index.ts so they can be unit-tested (src/tests/worker).

export const CONTENT_TYPES: Record<string, string> = {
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

// The only folders the site serves from the bucket.
const ALLOWED_PREFIXES = ["archive/", "backgroundMedia/"];
const MAX_KEY_LENGTH = 300;

/**
 * Turns the path after /media/ into a bucket key, or null if it can't be a
 * file the site uses. Anything refused here never reaches R2, so made-up
 * URLs from bots cost nothing.
 */
export function mediaKey(pathname: string): string | null {
  let key: string;
  try {
    key = decodeURIComponent(pathname.slice("/media/".length));
  } catch {
    return null; // malformed %-escapes
  }
  if (key.length === 0 || key.length > MAX_KEY_LENGTH) return null;
  if (key.includes("..") || key.includes("\\") || key.includes("//")) return null;
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f]/.test(key)) return null;
  if (!ALLOWED_PREFIXES.some((prefix) => key.startsWith(prefix))) return null;
  if (!contentType(key)) return null;
  return key;
}

export function contentType(key: string): string | undefined {
  return CONTENT_TYPES[key.split(".").pop()!.toLowerCase()];
}

const withoutWww = (host: string) => host.replace(/^www\./, "");

/**
 * True if another website is embedding this file ("hotlinking"), which would
 * run up requests on this site's bill. Requests with no referrer at all
 * (opening the link directly, privacy settings) are allowed.
 */
export function isHotlinked(headers: Headers, siteHost: string): boolean {
  // Modern browsers say outright whether the request comes from another site.
  if (headers.get("sec-fetch-site") === "cross-site") return true;

  const referer = headers.get("referer");
  if (!referer) return false;
  try {
    return withoutWww(new URL(referer).host) !== withoutWww(siteHost);
  } catch {
    return true;
  }
}

export type Range = { offset: number; length?: number } | { suffix: number };

// "bytes=0-99" | "bytes=100-" | "bytes=-500" -> R2 range options.
// Multi-range and junk are ignored (full body).
export function parseRange(header: string | null): Range | null {
  const m = /^bytes=(\d*)-(\d*)$/.exec(header?.trim() ?? "");
  if (!m || (m[1] === "" && m[2] === "")) return null;
  if (m[1] === "") return { suffix: Number(m[2]) };
  const offset = Number(m[1]);
  if (m[2] === "") return { offset };
  const end = Number(m[2]);
  return end < offset ? null : { offset, length: end - offset + 1 };
}
