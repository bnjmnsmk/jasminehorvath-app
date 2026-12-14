import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { setIntersecting } from "../intersectionObserver";
import Contact from "../../Components/Contact";

function renderContact(){
    const { container } = render(<MemoryRouter><Contact/></MemoryRouter>);
    return container.querySelector<HTMLElement>("section.Contact")!;
}

describe("Contact", () => {
    it("is a sidebar section called Contact", () => {
        expect(renderContact()).toHaveAttribute("data-section", "Contact");
    });

    it("only applies the background photo once the section is near the screen", () => {
        const section = renderContact();
        expect(section).not.toHaveClass("bgLoaded");

        setIntersecting(section);

        expect(section).toHaveClass("bgLoaded");
    });

    it("shows the contact details", () => {
        renderContact();

        expect(screen.getByText("contact@jasminehorvath.com")).toBeInTheDocument();
        expect(screen.getByText("Budapest, Hungary")).toBeInTheDocument();
    });

    it("links to the social profiles", () => {
        renderContact();

        expect(screen.getByRole("link", { name: "Instagram" })).toHaveAttribute("href", "https://www.instagram.com/jasmine.hrvth");
        expect(screen.getByRole("link", { name: "SoundCloud" })).toHaveAttribute("href", "https://soundcloud.com/user-573689066");
        expect(screen.getByRole("link", { name: "itchio" })).toHaveAttribute("href", "https://itch.io/profile/jasminehrvth");
    });
});
