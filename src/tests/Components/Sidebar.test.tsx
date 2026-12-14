import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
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

    describe("falling-star intro", () => {
        const star = () => screen.getByRole("complementary").querySelector(".sidebarStar");
        const wait = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });
        // Show the sidebar and wait out the 5s delay, so the star is falling.
        const startStar = (main: HTMLElement) => {
            setIntersecting(main, true);
            wait(5000);
        };

        beforeEach(() => { vi.useFakeTimers(); });
        afterEach(() => { vi.useRealTimers(); });

        it("starts once the sidebar has been visible for 5 seconds", () => {
            const { main } = renderPage();
            expect(star()).toBeNull();

            setIntersecting(main, true);
            wait(4999);
            expect(star()).toBeNull();

            wait(1);
            expect(star()).not.toBeNull();
        });

        it("never starts if the sidebar is hovered within those 5 seconds", () => {
            const { sidebar, main } = renderPage();
            setIntersecting(main, true);
            wait(2000);

            fireEvent.mouseEnter(sidebar);
            wait(10000);

            expect(star()).toBeNull();
        });

        it("restarts the wait if the sidebar is hidden again before then", () => {
            const { main } = renderPage();
            setIntersecting(main, true);
            wait(4000);
            setIntersecting(main, false); // back on the landing page
            wait(2000);
            expect(star()).toBeNull();

            setIntersecting(main, true);
            wait(4999);
            expect(star()).toBeNull();
            wait(1);
            expect(star()).not.toBeNull();
        });

        it("keeps counting when moving between sections", () => {
            const { main, contact } = renderPage();
            setIntersecting(main, true);
            wait(3000);
            // Scrolling on: Contact reaches the middle of the screen as Main leaves it.
            setIntersecting(contact, true);
            setIntersecting(main, false);
            wait(2000);

            expect(star()).not.toBeNull();
        });

        it("is removed once it has finished", () => {
            const { main } = renderPage();
            startStar(main);

            fireEvent.animationEnd(star()!);

            expect(star()).toBeNull();
        });

        it("runs again after the first fall while the sidebar hasn't been hovered", () => {
            const { main } = renderPage();
            startStar(main);

            fireEvent.animationIteration(star()!);

            expect(star()).not.toBeNull();
        });

        it("finishes the current fall but doesn't run again once the sidebar was hovered", () => {
            const { sidebar, main } = renderPage();
            startStar(main);

            fireEvent.mouseEnter(sidebar);
            // The fall in progress isn't cut short...
            expect(star()).not.toBeNull();

            // ...but when it's done, there's no second one.
            fireEvent.animationIteration(star()!);
            expect(star()).toBeNull();
        });

        it("does not restart when scrolling back and forth", () => {
            const { main } = renderPage();
            startStar(main);
            fireEvent.animationEnd(star()!);

            setIntersecting(main, false);
            setIntersecting(main, true);
            wait(10000);

            expect(star()).toBeNull();
        });

        it("plays again after a refresh", () => {
            const first = renderPage();
            startStar(first.main);
            fireEvent.animationEnd(star()!);
            cleanup();

            // A fresh page load mounts a new sidebar.
            const second = renderPage();
            startStar(second.main);

            expect(star()).not.toBeNull();
        });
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
