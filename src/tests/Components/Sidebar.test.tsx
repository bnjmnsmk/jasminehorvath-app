import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setIntersecting } from "../intersectionObserver";
import Sidebar from "../../Components/Sidebar";

// The desktop sidebar's own links (the phone bar has the same ones).
const inSidebar = () => within(screen.getByRole("complementary"));

// A page like Home: a landing section without data-section, then two that opt in.
function renderPage({ star = true } = {}){
    render(
        <MemoryRouter>
            <Sidebar star={star}/>
            <section data-testid="landing"/>
            <section data-testid="main" data-section="Main"/>
            <section data-testid="contact" data-section="Contact"/>
        </MemoryRouter>
    );
    return {
        sidebar: screen.getByRole("complementary"),
        labels: () => [...screen.getByRole("complementary").querySelectorAll<HTMLElement>(".sidebarLabel")],
        main: screen.getByTestId("main"),
        contact: screen.getByTestId("contact"),
    };
}

describe("Sidebar", () => {
    it("is hidden while no section is on screen (the landing page)", () => {
        const { sidebar } = renderPage();

        expect(sidebar).not.toHaveClass("visible");
    });

    it("shows once a section is on screen", () => {
        const { sidebar, main, contact } = renderPage();

        setIntersecting(main, true);
        expect(sidebar).toHaveClass("visible");

        setIntersecting(contact, true);
        setIntersecting(main, false);
        expect(sidebar).toHaveClass("visible");
    });

    it("has one title per section, in page order", () => {
        const { labels } = renderPage();

        expect(labels().map((el) => el.textContent)).toEqual(["Main", "Contact"]);
    });

    it("lays each title's track alongside its own section", () => {
        const { sidebar, labels, main, contact } = renderPage();
        // jsdom has no layout: give the sections a place on the page.
        const place = (el: HTMLElement, top: number, height: number) => {
            Object.defineProperty(el, "offsetTop", { configurable: true, value: top });
            Object.defineProperty(el, "offsetHeight", { configurable: true, value: height });
        };
        place(main, 900, 900);
        place(contact, 1800, 2400);

        act(() => { window.dispatchEvent(new Event("resize")); });

        const tracks = [...sidebar.querySelectorAll<HTMLElement>(".sidebarLabelTrack")];
        expect(tracks.map((t) => [t.style.top, t.style.height])).toEqual([
            ["900px", "900px"],
            ["1800px", "2400px"],
        ]);
        expect(tracks[0]).toContainElement(labels()[0]);
        expect(tracks[1]).toContainElement(labels()[1]);
    });

    it("hides again when scrolling back to the landing page", () => {
        const { sidebar, main } = renderPage();

        setIntersecting(main, true);
        setIntersecting(main, false);

        expect(sidebar).not.toHaveClass("visible");
    });

    it("lists the navigation links in order", () => {
        renderPage();

        const names = [...inSidebar().getByRole("navigation").children].map((el) => el.textContent);

        expect(names).toEqual(["Main", "Portfolio", "Archive", "PRISMmodel", "About", "Contact"]);
    });

    it("links to the other pages", () => {
        renderPage();

        expect(inSidebar().getByRole("link", { name: "Archive" })).toHaveAttribute("href", "/archive");
        expect(inSidebar().getByRole("link", { name: "PRISMmodel" })).toHaveAttribute("href", "/prismModel");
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

        it("never plays on a page that doesn't ask for it (anywhere but home)", () => {
            const { main } = renderPage({ star: false });

            startStar(main);
            wait(60000);

            expect(star()).toBeNull();
        });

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

        await userEvent.click(inSidebar().getByRole("button", { name: "Contact" }));

        const scroll = vi.mocked(Element.prototype.scrollIntoView);
        expect(scroll).toHaveBeenCalledTimes(1);
        expect(scroll).toHaveBeenCalledWith({ behavior: "smooth" });
        expect(scroll.mock.contexts[0]).toBe(contact);
    });

    it("opens the home page at a section this page doesn't have", async () => {
        function Where(){
            const { pathname, hash } = useLocation();
            return <p data-testid="where">{pathname + hash}</p>;
        }
        render(
            <MemoryRouter initialEntries={["/archive"]}>
                <Sidebar/>
                <section data-section="Archive"/>
                <Routes><Route path="*" element={<Where/>}/></Routes>
            </MemoryRouter>
        );

        await userEvent.click(inSidebar().getByRole("button", { name: "Portfolio" }));

        expect(screen.getByTestId("where")).toHaveTextContent("/#Portfolio");
        expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled();
    });
});

describe("Phone navigation bar", () => {
    const bar = () => document.querySelector<HTMLElement>(".mobileNav")!;
    const toggle = () => within(bar()).getByRole("button", { name: /^Menu/ });
    const menu = () => within(bar()).getByRole("navigation", { name: "Menu" });

    it("is hidden and out of reach on the landing page", () => {
        renderPage();

        expect(bar()).not.toHaveClass("visible");
        expect(bar()).toHaveAttribute("inert");
    });

    it("shows the name of the section on screen", () => {
        const { main, contact } = renderPage();

        setIntersecting(main, true);
        expect(bar()).toHaveClass("visible");
        expect(bar()).not.toHaveAttribute("inert");
        expect(toggle()).toHaveAccessibleName("Menu, Main");

        setIntersecting(contact, true);
        setIntersecting(main, false);
        expect(toggle()).toHaveTextContent("Contact");
    });

    it("opens and closes the menu with a tap on the bar", async () => {
        const { main } = renderPage();
        setIntersecting(main, true);
        expect(toggle()).toHaveAttribute("aria-expanded", "false");
        expect(menu()).toHaveAttribute("inert");

        await userEvent.click(toggle());
        expect(toggle()).toHaveAttribute("aria-expanded", "true");
        expect(bar()).toHaveClass("open");
        expect(menu()).not.toHaveAttribute("inert");
        expect([...menu().children].map((el) => el.textContent))
            .toEqual(["Main", "Portfolio", "Archive", "PRISMmodel", "About", "Contact"]);

        await userEvent.click(toggle());
        expect(bar()).not.toHaveClass("open");
    });

    it("closes with a tap outside it, or Escape", async () => {
        const { main } = renderPage();
        setIntersecting(main, true);

        await userEvent.click(toggle());
        await userEvent.click(main);
        expect(bar()).not.toHaveClass("open");

        await userEvent.click(toggle());
        await userEvent.keyboard("{Escape}");
        expect(bar()).not.toHaveClass("open");
    });

    it("closes and goes to a section when one of its links is tapped", async () => {
        const { main, contact } = renderPage();
        setIntersecting(main, true);

        await userEvent.click(toggle());
        await userEvent.click(within(menu()).getByRole("button", { name: "Contact" }));

        expect(bar()).not.toHaveClass("open");
        expect(vi.mocked(Element.prototype.scrollIntoView).mock.contexts[0]).toBe(contact);
    });

    it("links to the other pages", () => {
        renderPage();

        expect(within(menu()).getByRole("link", { name: "Archive" })).toHaveAttribute("href", "/archive");
        expect(within(menu()).getByRole("link", { name: "PRISMmodel" })).toHaveAttribute("href", "/prismModel");
    });
});
