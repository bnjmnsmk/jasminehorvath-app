import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import App from "../../App";

function renderPrism(){
    render(<MemoryRouter initialEntries={["/prismModel"]}><App/></MemoryRouter>);
}

describe("PRISM model page", () => {
    it("is served at /prismModel, with its title", () => {
        renderPrism();

        expect(screen.getByRole("heading", { level: 1, name: "PRISM model" })).toBeInTheDocument();
        expect(screen.getByRole("heading", { level: 2, name: "(Perception Regulation & Implicit Sensory Manipulation)" })).toBeInTheDocument();
        expect(document.title).toBe("PRISM model - Jasmine Horváth");
    });

    it("is a sidebar section called PRISM model, followed by Contact", () => {
        renderPrism();

        const named = [...document.querySelectorAll("[data-section]")].map((s) => s.getAttribute("data-section"));
        expect(named).toEqual(["PRISM model", "Contact"]);
        expect(screen.getByRole("complementary")).toBeInTheDocument();
    });

    it("names the two studies it builds on, linking to them in a new tab", () => {
        renderPrism();

        expect(screen.getByRole("heading", { level: 3, name: "Different levels of information processing" })).toBeInTheDocument();
        expect(screen.getByRole("heading", { level: 3, name: "Global Neuronal Workspace Theory" })).toBeInTheDocument();
        for (const href of ["https://pmc.ncbi.nlm.nih.gov/articles/PMC2430002/", "https://doi.org/10.1016/j.neuron.2020.01.026"]){
            const link = screen.getByRole("link", { name: href });
            expect(link).toHaveAttribute("href", href);
            expect(link).toHaveAttribute("target", "_blank");
            expect(link).toHaveAttribute("rel", "noopener noreferrer");
        }
    });

    it("highlights the key phrases", () => {
        renderPrism();

        const marked = [...document.querySelectorAll("mark")].map((m) => m.textContent);
        expect(marked).toContain("art as a system");
        expect(marked).toContain("how a piece stays with someone");
        expect(marked).toHaveLength(18); // as on the Cloudflare site
    });
});
