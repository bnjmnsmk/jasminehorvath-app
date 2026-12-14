import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import GlassFilter from "../../Components/GlassFilter";
import LiquidGlass from "../../Components/LiquidGlass";

describe("GlassFilter", () => {
    it("defines the #glass-distortion filter that LiquidGlass.css points to", () => {
        const { container } = render(<GlassFilter/>);

        const filter = container.querySelector("filter#glass-distortion");
        expect(filter).not.toBeNull();
        expect(filter!.querySelector("feDisplacementMap")).not.toBeNull();
    });
});

describe("LiquidGlass", () => {
    it("puts the glass layers behind its children", () => {
        const { container } = render(
            <LiquidGlass className="sidebarInner">
                <span className="content">Main</span>
            </LiquidGlass>
        );
        const glass = container.firstElementChild!;

        expect(glass).toHaveClass("liquidGlass", "sidebarInner");
        expect([...glass.children].map((el) => el.className)).toEqual([
            "glassLayer glassEffect",
            "glassLayer glassTint",
            "glassLayer glassShine",
            "content",
        ]);
    });
});
