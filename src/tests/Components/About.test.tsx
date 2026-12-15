import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import About from "../../Components/About";

function renderAbout(){
    const { container } = render(<About/>);
    return {
        section: container.querySelector<HTMLElement>("section.About")!,
        popup: () => container.querySelector<HTMLElement>(".principlesPopup")!,
    };
}

describe("About", () => {
    it("is a sidebar section called About", () => {
        expect(renderAbout().section).toHaveAttribute("data-section", "About");
    });

    it("shows the name, the subtitle and both paragraphs", () => {
        renderAbout();

        expect(screen.getByRole("heading", { name: "Jasmine Horváth" })).toBeInTheDocument();
        expect(screen.getByText("Creative Generalist")).toBeInTheDocument();
        expect(screen.getByText(/As a creative generalist/)).toBeInTheDocument();
        expect(screen.getByText(/Born and based in Budapest/)).toBeInTheDocument();
    });

    it("loads the pictures lazily", () => {
        renderAbout();

        expect(screen.getByRole("img", { name: "Jasmine Horváth" })).toHaveAttribute("loading", "lazy");
    });

    it("opens the CV in a new tab", () => {
        renderAbout();

        const cv = screen.getByRole("link", { name: "View my CV" });
        expect(cv).toHaveAttribute("href", "/CV_JasmineHorvath.pdf");
        expect(cv).toHaveAttribute("target", "_blank");
    });

    it("keeps the design principles closed and out of reach at first", () => {
        const { popup } = renderAbout();

        expect(popup()).not.toHaveClass("active");
        expect(popup()).toHaveAttribute("inert");
        expect(screen.queryByRole("dialog")).toBeNull(); // hidden from screen readers
    });

    it("opens the design principles and closes them with the close button", () => {
        const { popup } = renderAbout();

        fireEvent.click(screen.getByRole("button", { name: "Open the design principles" }));
        expect(popup()).toHaveClass("active");
        expect(popup()).not.toHaveAttribute("inert");
        expect(screen.getByRole("dialog", { name: "Design principles" })).toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", { name: "Close the design principles" }));
        expect(popup()).not.toHaveClass("active");
    });

    it("closes them with Escape or a click beside the picture, but not on it", () => {
        const { popup } = renderAbout();
        const open = () => fireEvent.click(screen.getByRole("button", { name: "Open the design principles" }));

        open();
        fireEvent.click(screen.getByRole("img", { name: "Design principles" }));
        expect(popup()).toHaveClass("active");

        fireEvent.click(popup());
        expect(popup()).not.toHaveClass("active");

        open();
        fireEvent.keyDown(window, { key: "Escape" });
        expect(popup()).not.toHaveClass("active");
    });
});
