import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { setIntersecting } from "../intersectionObserver";
import Home from "../../Pages/Home";

function renderHome(){
    const { container } = render(<MemoryRouter><Home/></MemoryRouter>);
    return container.querySelector<HTMLElement>(".homePage")!;
}

describe("Home", () => {
    it("shows the sections in order, landing page first", () => {
        const page = renderHome();

        const sections = [...page.querySelectorAll("section")].map((s) => s.className.split(" ")[0]);
        expect(sections).toEqual(["landingPage", "quote", "Portfolio", "About", "Contact"]);
    });

    it("names the sections the sidebar tracks, and not the landing page", () => {
        const page = renderHome();

        expect(page.querySelector(".landingPage")).not.toHaveAttribute("data-section");
        const named = [...page.querySelectorAll("[data-section]")].map((s) => s.getAttribute("data-section"));
        expect(named).toEqual(["Main", "Portfolio", "About", "Contact"]);
    });

    it("wires the sidebar to the real sections", () => {
        const page = renderHome();

        setIntersecting(page.querySelector("[data-section='Main']")!);

        expect(screen.getByRole("complementary")).toHaveClass("visible");
        expect(screen.getByRole("complementary")).toHaveTextContent("Main");
    });

    it("shows the name on the landing page", () => {
        renderHome();

        expect(screen.getByRole("heading", { name: "Jasmine" })).toBeInTheDocument();
        expect(screen.getByRole("heading", { name: "Horváth" })).toBeInTheDocument();
    });

    it("opens at the section named in the address (from another page's sidebar)", () => {
        render(<MemoryRouter initialEntries={["/#Portfolio"]}><Home/></MemoryRouter>);

        const scroll = vi.mocked(Element.prototype.scrollIntoView);
        expect(scroll).toHaveBeenCalledTimes(1);
        expect(scroll.mock.contexts[0]).toHaveAttribute("data-section", "Portfolio");
    });
});
