import { describe, expect, it, vi } from "vitest";
import { CACHE_TTL, serveArchive } from "../../../worker/archive";

const URL_ = new URL("https://jasminehorvath.com/api/archive");
const PROJECTS = [{ title: "Indigo", importance: 2 }];

/** A stand-in for Cloudflare's edge cache. */
function memoryCache(){
    const stored = new Map<string, Response>();
    return {
        stored,
        cache: {
            match: vi.fn(async (key: string) => stored.get(key)?.clone()),
            put: vi.fn(async (key: string, res: Response) => { stored.set(key, res); }),
        } as unknown as Cache,
    };
}

function context(){
    const pending: Promise<unknown>[] = [];
    return { pending, ctx: { waitUntil: (p: Promise<unknown>) => pending.push(p) } };
}

const get = (method = "GET") => new Request(URL_, { method });

describe("serveArchive", () => {
    it("returns the projects from the database as JSON, cacheable for a few minutes", async () => {
        const { cache } = memoryCache();
        const { ctx } = context();
        const res = await serveArchive(get(), URL_, ctx, cache, async () => PROJECTS);

        expect(res.status).toBe(200);
        expect(res.headers.get("content-type")).toContain("application/json");
        expect(res.headers.get("cache-control")).toBe(`public, max-age=${CACHE_TTL}`);
        expect(await res.json()).toEqual(PROJECTS);
    });

    it("asks the database only once while the answer is cached", async () => {
        const { cache } = memoryCache();
        const { ctx, pending } = context();
        const load = vi.fn(async () => PROJECTS);

        await serveArchive(get(), URL_, ctx, cache, load);
        await Promise.all(pending);
        const again = await serveArchive(get(), new URL("https://jasminehorvath.com/api/archive?x=1"), ctx, cache, load);

        expect(load).toHaveBeenCalledTimes(1);
        expect(await again.json()).toEqual(PROJECTS);
    });

    it("answers 502 without caching it when the database fails, so the next visitor retries", async () => {
        const { cache, stored } = memoryCache();
        const { ctx, pending } = context();
        vi.spyOn(console, "error").mockImplementation(() => {});

        const res = await serveArchive(get(), URL_, ctx, cache, async () => { throw new Error("down"); });
        await Promise.all(pending);

        expect(res.status).toBe(502);
        expect(res.headers.get("cache-control")).toBe("no-store");
        expect(stored.size).toBe(0);
        vi.restoreAllMocks();
    });

    it("refuses anything but GET and HEAD, and answers HEAD without a body", async () => {
        const { cache } = memoryCache();
        const { ctx } = context();
        const load = async () => PROJECTS;

        expect((await serveArchive(get("POST"), URL_, ctx, cache, load)).status).toBe(405);
        const head = await serveArchive(get("HEAD"), URL_, ctx, cache, load);
        expect(head.status).toBe(200);
        expect(head.body).toBeNull();
    });
});
