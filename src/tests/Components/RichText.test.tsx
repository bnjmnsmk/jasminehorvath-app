import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import RichText from "../../Components/RichText";

const html = (text?: string | null) => render(<p><RichText text={text}/></p>).container.firstElementChild!.innerHTML;

describe("RichText", () => {
    it("turns <br> into line breaks", () => {
        expect(html("Concept: Jázmin<br>3D: Bálint")).toBe("Concept: Jázmin<br>3D: Bálint");
    });

    it("turns bold spans into strong text, line breaks included", () => {
        expect(html('Intro.<br><span class="bold">Visuals:<br></span>More')).toBe("Intro.<br><strong>Visuals:<br></strong>More");
    });

    it("never inserts any other markup, only its text", () => {
        const out = html('Hi <img src=x onerror="alert(1)"><script>bad()</script><a href="evil">link</a>');
        expect(out).toBe("Hi bad()link");
    });

    it("shows nothing for empty text", () => {
        expect(html("")).toBe("");
        expect(html(undefined)).toBe("");
    });
});
