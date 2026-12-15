import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { INTRO, resetProjects, TAGS, type Project } from "../../archive";
import Archive from "../../Pages/Archive";

const project = (p: Partial<Project> & Pick<Project, "title" | "year" | "importance" | "tags">): Project => ({
    folderName: p.title.toLowerCase(),
    fileNames: [`${p.title.toLowerCase()}_1_cover.png`, "other.png"],
    ...p,
});

const PROJECTS: Project[] = [
    project({ title: "Kyanite", year: 2023, importance: 25, tags: ["3D"] }),
    project({ title: "Indigo", year: 2026, importance: 2, tags: ["VJ", "3D"] }),
    project({ title: "Showreel", year: 2026, importance: 1001, tags: [], showreel: true }),
    project({ title: "Mandulás", year: 2026, importance: 6, tags: ["Web design"], coverPicture: "mandulas_main.jpg" }),
    project({ title: "Top Boy", year: 2025, importance: 8, tags: ["VFX"] }),
];

function stubFetch(response: Promise<Partial<Response>>){
    return vi.spyOn(globalThis, "fetch").mockImplementation(() => response as Promise<Response>);
}

async function renderArchive(){
    render(<MemoryRouter><Archive/></MemoryRouter>);
    // Let the fetch settle.
    await act(async () => {});
}

const yearHeadings = () => screen.queryAllByRole("heading", { level: 2 }).map((h) => h.textContent);
const cardTitles = () => [...document.querySelectorAll(".archiveCardTitle")].map((t) => t.textContent);
const tag = (name: string) => within(screen.getByRole("group", { name: "Filter by tag" })).getByRole("button", { name });

describe("Archive", () => {
    beforeEach(() => {
        resetProjects();
        stubFetch(Promise.resolve({ ok: true, json: () => Promise.resolve(PROJECTS) }));
    });
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it("is a sidebar section called Archive, followed by Contact", async () => {
        await renderArchive();

        const named = [...document.querySelectorAll("[data-section]")].map((s) => s.getAttribute("data-section"));
        expect(named).toEqual(["Archive", "Contact"]);
        expect(document.title).toBe("Archive - Jasmine Horváth");
    });

    it("types out the intro, which reads in full straight away", async () => {
        vi.useFakeTimers();
        try{
            render(<MemoryRouter><Archive/></MemoryRouter>);
            const intro = document.querySelector(".archiveIntro")!;
            expect(intro).toHaveAttribute("aria-label", INTRO);
            const typed = intro.querySelector(".archiveIntroTyped")!;
            expect(typed.textContent).toBe("");

            act(() => { vi.advanceTimersByTime(40 * 5); });
            expect(typed.textContent).toBe(INTRO.slice(0, 5));

            act(() => { vi.advanceTimersByTime(40 * INTRO.length); });
            expect(typed.textContent).toBe(INTRO);
        } finally {
            vi.useRealTimers();
        }
    });

    it("offers every tag as a filter", async () => {
        await renderArchive();

        const buttons = within(screen.getByRole("group", { name: "Filter by tag" })).getAllByRole("button");
        expect(buttons.map((b) => b.querySelector(".archiveTagName")!.textContent)).toEqual(TAGS);
        expect(buttons.map((b) => b.getAttribute("aria-label"))).toEqual(TAGS);
        buttons.forEach((b) => expect(b).toHaveAttribute("aria-pressed", "false"));
    });

    it("lists the projects by year, newest first, most important first, without the showreel", async () => {
        await renderArchive();

        expect(yearHeadings()).toEqual(["2026", "2025", "2023"]);
        expect(cardTitles()).toEqual(["Indigo", "Mandulás", "Top Boy", "Kyanite"]);
        expect(screen.getByText(/\/\/ 04 results/, { selector: ".archiveCount" })).toBeInTheDocument();
    });

    it("links each card to its project page, with its cover from R2", async () => {
        await renderArchive();

        const card = screen.getByText("Mandulás", { selector: ".archiveCardTitle" }).closest("a")!;
        expect(card).toHaveAttribute("href", "/project?title=Mandul%C3%A1s&from=Archive");
        expect(card.querySelector("img")).toHaveAttribute("src", "/media/archive/mandulás/mandulas_main.jpg");
        expect(card.querySelector("img")).toHaveAttribute("loading", "lazy");

        const indigo = screen.getByText("Indigo", { selector: ".archiveCardTitle" }).closest("a")!;
        expect(indigo.querySelector("img")).toHaveAttribute("src", "/media/archive/indigo/indigo_1_cover.png");
    });

    it("narrows the list with each chosen tag, and hides empty years", async () => {
        await renderArchive();

        await userEvent.click(tag("3D"));
        expect(tag("3D")).toHaveAttribute("aria-pressed", "true");
        expect(cardTitles()).toEqual(["Indigo", "Kyanite"]);
        expect(yearHeadings()).toEqual(["2026", "2023"]);
        expect(screen.getByText(/\/\/ 02 results/, { selector: ".archiveCount" })).toBeInTheDocument();

        await userEvent.click(tag("VJ"));
        expect(cardTitles()).toEqual(["Indigo"]);
        expect(yearHeadings()).toEqual(["2026"]);

        await userEvent.click(tag("VJ"));
        expect(cardTitles()).toEqual(["Indigo", "Kyanite"]);
    });

    it("greys out the tags that would leave nothing", async () => {
        await renderArchive();
        expect(tag("AI")).toBeDisabled();
        expect(tag("VFX")).toBeEnabled();

        await userEvent.click(tag("3D"));

        expect(tag("VFX")).toBeDisabled();
        expect(tag("VFX").closest(".archiveTag")).toHaveClass("empty");
        expect(tag("VJ")).toBeEnabled();
        expect(tag("3D")).toBeEnabled();
    });

    it("clears the filters", async () => {
        await renderArchive();
        await userEvent.click(tag("3D"));

        await userEvent.click(screen.getAllByRole("button", { name: "clear filters" })[0]);

        expect(tag("3D")).toHaveAttribute("aria-pressed", "false");
        expect(cardTitles()).toHaveLength(4);
    });

    it("opens and closes the tags on phones", async () => {
        await renderArchive();
        const toggle = screen.getByRole("button", { name: /Use tags to filter projects/ });
        const filters = toggle.closest(".archiveFilters")!;
        expect(toggle).toHaveAttribute("aria-expanded", "false");

        await userEvent.click(toggle);
        expect(toggle).toHaveAttribute("aria-expanded", "true");
        expect(filters).toHaveClass("open");

        await userEvent.click(toggle);
        expect(filters).not.toHaveClass("open");

        await userEvent.click(toggle);
        await userEvent.click(screen.getByRole("button", { name: "Close the tags" }));
        expect(filters).not.toHaveClass("open");
        expect(screen.queryByRole("button", { name: "Close the tags" })).toBeNull();
    });

    it("closes the tags on a tap anywhere outside them, but not inside", async () => {
        await renderArchive();
        const toggle = screen.getByRole("button", { name: /Use tags to filter projects/ });
        const filters = toggle.closest(".archiveFilters")!;
        await userEvent.click(toggle);

        await userEvent.click(tag("3D"));
        expect(filters).toHaveClass("open");

        await userEvent.click(document.querySelector(".archiveIntro")!);
        expect(filters).not.toHaveClass("open");
    });

    it("says it's loading until the projects arrive", () => {
        stubFetch(new Promise(() => {}));
        render(<MemoryRouter><Archive/></MemoryRouter>);

        expect(screen.getByText(/Loading the archive/)).toBeInTheDocument();
    });

    it("says so when the projects can't be loaded", async () => {
        stubFetch(Promise.resolve({ ok: false, status: 500 }));
        vi.spyOn(console, "error").mockImplementation(() => {});

        await renderArchive();

        expect(screen.getByRole("alert")).toHaveTextContent("Couldn't load the archive. Please refresh.");
        expect(yearHeadings()).toEqual([]);
    });
});
