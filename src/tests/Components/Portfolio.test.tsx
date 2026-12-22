import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { setIntersecting } from "../intersectionObserver";
import Portfolio from "../../Components/Portfolio";

function renderPortfolio(){
    const { container } = render(<MemoryRouter><Portfolio/></MemoryRouter>);
    const section = container.querySelector<HTMLElement>("section.Portfolio")!;
    return {
        section,
        cards: () => [...section.querySelectorAll<HTMLElement>(".portfolioItem")],
        card: (title: string) => screen.getAllByText(title, { selector: ".portfolioItemTitle" })[0].closest<HTMLElement>(".portfolioItem")!,
    };
}

describe("Portfolio", () => {
    it("is a sidebar section called Portfolio", () => {
        expect(renderPortfolio().section).toHaveAttribute("data-section", "Portfolio");
    });

    it("only applies the background once the section is near the screen", () => {
        const { section } = renderPortfolio();
        expect(section).not.toHaveClass("bgLoaded");

        setIntersecting(section);

        expect(section).toHaveClass("bgLoaded");
    });

    it("shows the six projects and then the showreel, in order", () => {
        const { cards } = renderPortfolio();

        const titles = cards().map((c) => c.querySelector(".portfolioItemTitle")!.textContent);
        expect(titles).toEqual([
            "[Theta]", "Indigo", "Franken Force", "Félárnyékban Születő Test", "Top Boy", "Relatív Metszet", "SHOWREEL",
        ]);
    });

    it("links each cover to its project page, served from R2", () => {
        renderPortfolio();

        const cover = screen.getByRole("img", { name: "Franken Force" });
        expect(cover).toHaveAttribute("src", "/media/archive/franken_force/franken_force_7_cover.png");
        expect(cover).toHaveAttribute("loading", "lazy");

        const href = cover.closest("a")!.getAttribute("href")!;
        const params = new URLSearchParams(href.split("?")[1]);
        expect(href.startsWith("/project?")).toBe(true);
        expect(params.get("title")).toBe("Franken Force");
        expect(params.get("from")).toBe("Portfolio");
    });

    it("opens one card at a time on a tap, and closes it on a second tap", () => {
        const { card } = renderPortfolio();

        fireEvent.click(within(card("Indigo")).getByText("Indigo", { selector: ".portfolioItemTitle" }));
        expect(card("Indigo")).toHaveClass("open");

        fireEvent.click(within(card("Top Boy")).getByText("Top Boy", { selector: ".portfolioItemTitle" }));
        expect(card("Top Boy")).toHaveClass("open");
        expect(card("Indigo")).not.toHaveClass("open");

        fireEvent.click(within(card("Top Boy")).getByText("Top Boy", { selector: ".portfolioItemTitle" }));
        expect(card("Top Boy")).not.toHaveClass("open");
    });

    it("closes the open card on a tap anywhere outside the cards", () => {
        const { section, card } = renderPortfolio();
        fireEvent.click(within(card("Indigo")).getByText("Indigo", { selector: ".portfolioItemTitle" }));

        fireEvent.click(section);

        expect(card("Indigo")).not.toHaveClass("open");
    });

    it("stays open while the page is scrolled with a finger", () => {
        const { section, card } = renderPortfolio();
        fireEvent.click(within(card("Indigo")).getByText("Indigo", { selector: ".portfolioItemTitle" }));

        // A drag to scroll: the finger goes down and the browser takes it
        // over to scroll, so no click follows.
        fireEvent.pointerDown(section);
        fireEvent.pointerCancel(section);
        fireEvent.scroll(window);

        expect(card("Indigo")).toHaveClass("open");
    });

    it("plays the showreel in a popup that can be closed", () => {
        renderPortfolio();
        expect(screen.queryByRole("dialog")).toBeNull();

        fireEvent.click(screen.getByRole("button", { name: "Play the showreel" }));

        const popup = screen.getByRole("dialog", { name: "Showreel" });
        expect(popup.querySelector("video")).toHaveAttribute("src", "/media/archive/showreel/SHOWREEL_2026.mp4");

        fireEvent.click(screen.getByRole("button", { name: "Close the showreel" }));
        expect(screen.queryByRole("dialog")).toBeNull();
    });

    it("closes the showreel with Escape", () => {
        renderPortfolio();
        fireEvent.click(screen.getByRole("button", { name: "Play the showreel" }));

        fireEvent.keyDown(window, { key: "Escape" });

        expect(screen.queryByRole("dialog")).toBeNull();
    });
});
