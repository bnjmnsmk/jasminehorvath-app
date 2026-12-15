import { describe, expect, it } from "vitest";
import { isHotlinked, mediaKey, parseRange } from "../../../worker/media";

describe("mediaKey", () => {
    it("accepts the site's media files", () => {
        expect(mediaKey("/media/archive/indigo/indigo_cover.png")).toBe("archive/indigo/indigo_cover.png");
        expect(mediaKey("/media/archive/showreel/SHOWREEL_2026.mp4")).toBe("archive/showreel/SHOWREEL_2026.mp4");
        expect(mediaKey("/media/backgroundMedia/prism.png")).toBe("backgroundMedia/prism.png");
    });

    it("decodes escaped names", () => {
        expect(mediaKey("/media/archive/x/F%C3%A9l%C3%A1rny%C3%A9k.png")).toBe("archive/x/Félárnyék.png");
    });

    it("refuses anything that can't be a media file, so it never reaches R2", () => {
        for (const path of [
            "/media/",
            "/media/secret.txt",                       // outside the allowed folders
            "/media/archive/indigo/notes.txt",         // not a media type
            "/media/archive/indigo/cover",             // no extension
            "/media/archive/../../etc/passwd.png",     // path traversal
            "/media/archive//double.png",
            "/media/archive/x%5C..%5Cy.png",           // backslashes
            "/media/archive/%E0%A4%A.png",             // malformed escape
            "/media/archive/a%00b.png",                // control character
            `/media/archive/${"a".repeat(400)}.png`,   // absurdly long
        ]) {
            expect(mediaKey(path), path).toBeNull();
        }
    });
});

describe("isHotlinked", () => {
    const headers = (init: Record<string, string>) => new Headers(init);

    it("allows the site itself, with or without www", () => {
        expect(isHotlinked(headers({ "sec-fetch-site": "same-origin" }), "jasminehorvath.com")).toBe(false);
        expect(isHotlinked(headers({ referer: "https://jasminehorvath.com/archive" }), "jasminehorvath.com")).toBe(false);
        expect(isHotlinked(headers({ referer: "https://www.jasminehorvath.com/" }), "jasminehorvath.com")).toBe(false);
    });

    it("allows requests with no referrer (a link opened directly)", () => {
        expect(isHotlinked(headers({}), "jasminehorvath.com")).toBe(false);
        expect(isHotlinked(headers({ "sec-fetch-site": "none" }), "jasminehorvath.com")).toBe(false);
    });

    it("blocks other websites embedding the files", () => {
        expect(isHotlinked(headers({ "sec-fetch-site": "cross-site" }), "jasminehorvath.com")).toBe(true);
        expect(isHotlinked(headers({ referer: "https://someone-else.com/page" }), "jasminehorvath.com")).toBe(true);
        expect(isHotlinked(headers({ referer: "not a url" }), "jasminehorvath.com")).toBe(true);
    });
});

describe("parseRange", () => {
    it("reads the three kinds of byte ranges", () => {
        expect(parseRange("bytes=0-99")).toEqual({ offset: 0, length: 100 });
        expect(parseRange("bytes=100-")).toEqual({ offset: 100 });
        expect(parseRange("bytes=-500")).toEqual({ suffix: 500 });
    });

    it("ignores missing, reversed and multi-part ranges", () => {
        expect(parseRange(null)).toBeNull();
        expect(parseRange("bytes=-")).toBeNull();
        expect(parseRange("bytes=99-0")).toBeNull();
        expect(parseRange("bytes=0-1,5-9")).toBeNull();
    });
});
