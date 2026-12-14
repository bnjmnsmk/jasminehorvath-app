import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { setIntersecting } from "../intersectionObserver";
import Sidebar from "../../Components/Sidebar";

// A page like Home: a landing section without data-section, then two that opt in.
function renderPage(){
    render(
        <MemoryRouter>
            <Sidebar/>
            <section data-testid="landing"/>
            <section data-testid="main" data-section="Main"/>
            <section data-testid="contact" data-section="Contact"/>
        </MemoryRouter>
    );
    return {
        sidebar: screen.getByRole("complementary"),
        label: () => screen.getByRole("complementary").querySelector(".sidebarLabel")!,
        main: screen.getByTestId("main"),
        contact: screen.getByTestId("contact"),
    };
}

describe("Sidebar", () => {
    it("is hidden while no section is on screen (the landing page)", () => {
        const { sidebar, label } = renderPage();

        expect(sidebar).not.toHaveClass("visible");
        expect(label()).toBeEmptyDOMElement();
    });

    it("shows the name of the section the user is in", () => {
        const { sidebar, label, main, contact } = renderPage();

        setIntersecting(main, true);
        expect(sidebar).toHaveClass("visible");
        expect(label()).toHaveTextContent("Main");

        setIntersecting(main, false);
        setIntersecting(contact, true);
        expect(label()).toHaveTextContent("Contact");
    });

    it("hides again when scrolling back to the landing page", () => {
        const { sidebar, main } = renderPage();

        setIntersecting(main, true);
        setIntersecting(main, false);

        expect(sidebar).not.toHaveClass("visible");
    });

    it("lists the navigation links in order", () => {
        renderPage();

        const names = [...screen.getByRole("navigation").children].map((el) => el.textContent);

        expect(names).toEqual(["Main", "Portfolio", "Archive", "PRISM model", "About", "Contact"]);
    });

    it("links to the other pages", () => {
        renderPage();

        expect(screen.getByRole("link", { name: "Archive" })).toHaveAttribute("href", "/archive");
        expect(screen.getByRole("link", { name: "PRISM model" })).toHaveAttribute("href", "/prismModel");
    });

    it("scrolls smoothly to a section on this page", async () => {
        const { contact } = renderPage();

        await userEvent.click(screen.getByRole("button", { name: "Contact" }));

        const scroll = vi.mocked(Element.prototype.scrollIntoView);
        expect(scroll).toHaveBeenCalledTimes(1);
        expect(scroll).toHaveBeenCalledWith({ behavior: "smooth" });
        expect(scroll.mock.contexts[0]).toBe(contact);
    });
});
