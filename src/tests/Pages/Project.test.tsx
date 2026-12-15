import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetProjects, type Project as ProjectData } from "../../archive";
import Project from "../../Pages/Project";

const BABEL: ProjectData = {
    title: "Bábél",
    year: 2025,
    importance: 12,
    tags: ["Installation", "Concept design"],
    folderName: "babel",
    fileNames: ["babel_1_cover.png", "babel_2.mp4", "babel_3.png"],
    subTitle: "Interactive installation concept",
    description: 'Bábél was developed.<br><span class="bold">Details:</span> more.',
    contributor: ["Adrienn Kovács", "Réka Anna Gergely"],
    contributorSpecial: "",
    toolsAndTechniques: ["Blender", "Resin"],
    pdfName: "babel_5.pdf",
    videoStills: [{ video: "babel_2.mp4", thumb: "babel_2_thumb.webp", poster: "babel_2_poster.webp" }],
};
const VM: ProjectData = {
    title: "Visual Merchandising - Nike",
    year: 2026,
    yearString: "2022–2026",
    importance: 5,
    tags: ["Fashion"],
    folderName: "vm",
    fileNames: ["vm_cover.jpeg"],
    contributor: [],
    contributorSpecial: "Lead: Jasmine<br>Team: Nike",
    toolsAndTechniques: [],
};

function stubProjects(response: Promise<Partial<Response>>){
    vi.spyOn(globalThis, "fetch").mockImplementation(() => response as Promise<Response>);
}

function Where(){
    const { pathname, hash } = useLocation();
    return <p data-testid="where">{pathname + hash}</p>;
}

async function renderProject(query: string, history: string[] = []){
    render(
        <MemoryRouter initialEntries={[...history, `/project?${query}`]} initialIndex={history.length}>
            <Routes>
                <Route path="/project" element={<Project/>}/>
                <Route path="*" element={<Where/>}/>
            </Routes>
        </MemoryRouter>
    );
    await act(async () => {});
}

const titleQuery = (title: string, from = "Archive") => new URLSearchParams({ title, from }).toString();

describe("Project page", () => {
    beforeEach(() => {
        resetProjects();
        stubProjects(Promise.resolve({ ok: true, json: () => Promise.resolve([BABEL, VM]) }));
    });
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it("shows the project named in the address", async () => {
        await renderProject(titleQuery("Bábél"));

        expect(screen.getByRole("heading", { level: 1, name: "Bábél" })).toBeInTheDocument();
        expect(screen.getByText("2025", { selector: ".projectYear" })).toBeInTheDocument();
        expect(screen.getByText("Interactive installation concept")).toBeInTheDocument();
        expect(screen.getByText("Contributors: Adrienn Kovács, Réka Anna Gergely")).toBeInTheDocument();
        expect(within(screen.getByRole("list", { name: "Tags" })).getAllByRole("listitem").map((li) => li.textContent))
            .toEqual(["Installation", "Concept design"]);
        expect(document.title).toBe("Bábél - Jasmine Horváth");
    });

    it("renders the description's line breaks and bold parts", async () => {
        await renderProject(titleQuery("Bábél"));

        const description = document.querySelector(".projectDescription.desktopOnly")!;
        expect(description.innerHTML).toBe("Bábél was developed.<br><strong>Details:</strong> more.");
    });

    it("lists the tools and links the PDF from R2 in a new tab", async () => {
        await renderProject(titleQuery("Bábél"));

        expect(screen.getByText(/Tools & Techniques:/).closest("p")).toHaveTextContent("Tools & Techniques: Blender, Resin");
        const pdf = screen.getByRole("link", { name: "Bábél - PDF" });
        expect(pdf).toHaveAttribute("href", "/media/archive/babel/babel_5.pdf");
        expect(pdf).toHaveAttribute("target", "_blank");
    });

    it("uses the year text and the free-form credits when set, and leaves out what's missing", async () => {
        await renderProject(titleQuery("Visual Merchandising - Nike"));

        expect(screen.getByText("2022–2026", { selector: ".projectYear" })).toBeInTheDocument();
        expect(document.querySelector(".projectContributors")!.innerHTML).toBe("Lead: Jasmine<br>Team: Nike");
        expect(screen.queryByText(/Tools & Techniques/)).toBeNull();
        expect(screen.queryByRole("link", { name: /PDF/ })).toBeNull();
        // A single file: no thumbnail strip, arrows or counter.
        expect(screen.queryByRole("button", { name: /Show picture/ })).toBeNull();
        expect(screen.queryByRole("button", { name: "Next" })).toBeNull();
        expect(document.querySelector(".projectCounter")).toBeNull();
    });

    // The slide in view (the others stay in the row, hidden from screen readers).
    const shown = () => document.querySelector(".projectSlide.active")!;
    const counter = () => document.querySelector(".projectActiveMedia .projectCounter")!.textContent;

    it("shows the first file large and switches with the thumbnails", async () => {
        await renderProject(titleQuery("Bábél"));

        expect(shown().querySelector("img")).toHaveAttribute("src", "/media/archive/babel/babel_1_cover.png");
        expect(counter()).toBe("1 / 3");
        expect(screen.getByRole("button", { name: "Show picture 1 of 3" })).toHaveAttribute("aria-pressed", "true");

        await userEvent.click(screen.getByRole("button", { name: "Show video 2 of 3" }));
        expect(shown().querySelector("video")).toHaveAttribute("src", "/media/archive/babel/babel_2.mp4");
        expect(shown().querySelector("video")).toHaveAttribute("controls");
        expect(counter()).toBe("2 / 3");
        expect(screen.getByRole("button", { name: "Show video 2 of 3" })).toHaveAttribute("aria-pressed", "true");
    });

    it("steps through the files with its arrows, hiding them at the ends", async () => {
        await renderProject(titleQuery("Bábél"));
        const previous = screen.getByRole("button", { name: "Previous" });
        const next = screen.getByRole("button", { name: "Next" });
        expect(previous).toBeDisabled();

        await userEvent.click(next);
        await userEvent.click(next);

        expect(counter()).toBe("3 / 3");
        expect(shown().querySelector("img")).toHaveAttribute("src", "/media/archive/babel/babel_3.png");
        expect(next).toBeDisabled();

        await userEvent.click(previous);
        expect(counter()).toBe("2 / 3");
    });

    it("steps with the arrow keys", async () => {
        await renderProject(titleQuery("Bábél"));

        fireEvent.keyDown(window, { key: "ArrowRight" });
        expect(counter()).toBe("2 / 3");
        fireEvent.keyDown(window, { key: "ArrowLeft" });
        fireEvent.keyDown(window, { key: "ArrowLeft" });
        expect(counter()).toBe("1 / 3");
    });

    it("shows a video's small still as its thumbnail, and its poster while it loads (from videoStills)", async () => {
        await renderProject(titleQuery("Bábél"));
        const thumb = screen.getByRole("button", { name: "Show video 2 of 3" });

        expect(thumb.querySelector("video")).toBeNull();
        expect(thumb.querySelector("img")).toHaveAttribute("src", "/media/archive/babel/babel_2_thumb.webp");
        expect(thumb.querySelector("img")).toHaveAttribute("loading", "lazy");
        expect(document.querySelectorAll(".projectSlide")[1].querySelector("video"))
            .toHaveAttribute("poster", "/media/archive/babel/babel_2_poster.webp");
    });

    it("falls back to the video itself when its still is missing", async () => {
        await renderProject(titleQuery("Bábél"));
        const thumb = screen.getByRole("button", { name: "Show video 2 of 3" });

        fireEvent.error(thumb.querySelector("img")!);

        expect(thumb.querySelector("img")).toBeNull();
        expect(thumb.querySelector("video")).toHaveAttribute("src", "/media/archive/babel/babel_2.mp4");
    });

    it("uses the video itself when the database lists no still for it", async () => {
        vi.restoreAllMocks();
        resetProjects();
        stubProjects(Promise.resolve({ ok: true, json: () => Promise.resolve([{ ...BABEL, videoStills: undefined }]) }));
        await renderProject(titleQuery("Bábél"));
        const thumb = screen.getByRole("button", { name: "Show video 2 of 3" });

        expect(thumb.querySelector("img")).toBeNull();
        expect(thumb.querySelector("video")).toHaveAttribute("src", "/media/archive/babel/babel_2.mp4");
        expect(document.querySelectorAll(".projectSlide")[1].querySelector("video")).not.toHaveAttribute("poster");
    });

    it("loads only the shown video, and only the shown file and its neighbours right away", async () => {
        await renderProject(titleQuery("Bábél"));
        const slides = [...document.querySelectorAll(".projectSlide")];

        expect(slides[1].querySelector("video")).toHaveAttribute("preload", "none");
        expect(slides[2].querySelector("img")).toHaveAttribute("loading", "lazy");

        await userEvent.click(screen.getByRole("button", { name: "Next" }));

        expect(slides[1].querySelector("video")).toHaveAttribute("preload", "metadata");
        expect(slides[2].querySelector("img")).toHaveAttribute("loading", "eager");
    });

    it("enlarges the picture, browses there, and closes with the X, Escape or a click beside it", async () => {
        await renderProject(titleQuery("Bábél"));
        const enlarge = () => userEvent.click(screen.getByRole("button", { name: "Enlarge picture 1 of 3" }));

        await enlarge();
        const dialog = screen.getByRole("dialog", { name: "Enlarged gallery" });
        expect(dialog.querySelector(".projectPopupFrame img")).toHaveAttribute("src", "/media/archive/babel/babel_1_cover.png");
        expect(within(dialog).getByText("1 / 3")).toBeInTheDocument();

        // Browsing there moves the gallery along too.
        fireEvent.keyDown(window, { key: "ArrowRight" });
        expect(dialog.querySelector(".projectPopupFrame video")).toHaveAttribute("src", "/media/archive/babel/babel_2.mp4");
        await userEvent.click(within(dialog).getByRole("button", { name: "Next" }));
        expect(dialog.querySelector(".projectPopupFrame img")).toHaveAttribute("src", "/media/archive/babel/babel_3.png");
        expect(screen.getByRole("dialog")).toBeInTheDocument();

        await userEvent.click(within(dialog).getByRole("button", { name: "Close the enlarged view" }));
        expect(screen.queryByRole("dialog")).toBeNull();
        expect(counter()).toBe("3 / 3");

        await userEvent.click(screen.getByRole("button", { name: "Previous" }));
        await userEvent.click(screen.getByRole("button", { name: "Previous" }));
        await enlarge();
        fireEvent.keyDown(window, { key: "Escape" });
        expect(screen.queryByRole("dialog")).toBeNull();

        await enlarge();
        await userEvent.click(screen.getByRole("dialog"));
        expect(screen.queryByRole("dialog")).toBeNull();
    });

    it("titles the sidebar after where the visitor came from, without hijacking that link", async () => {
        await renderProject(titleQuery("Bábél", "Portfolio"));

        const section = document.querySelector("section.Project")!;
        expect(section).toHaveAttribute("data-section", "Portfolio");
        expect(screen.getAllByRole("link", { name: "<< Back to Portfolio" })[0]).toHaveAttribute("href", "/#Portfolio");

        await userEvent.click(within(screen.getByRole("complementary")).getByRole("button", { name: "Portfolio" }));
        expect(screen.getByTestId("where")).toHaveTextContent("/#Portfolio");
    });

    it("goes back in history when the visitor came from this site", async () => {
        await renderProject(titleQuery("Bábél"), ["/archive"]);

        await userEvent.click(screen.getAllByRole("link", { name: "<< Back to Archive" })[0]);

        expect(screen.getByTestId("where")).toHaveTextContent("/archive");
    });

    it("says so when the project doesn't exist", async () => {
        await renderProject(titleQuery("Nope"));

        expect(screen.getByRole("heading", { level: 1, name: "Project not found" })).toBeInTheDocument();
    });

    it("says so when the projects can't be loaded", async () => {
        stubProjects(Promise.resolve({ ok: false, status: 500 }));
        vi.spyOn(console, "error").mockImplementation(() => {});

        await renderProject(titleQuery("Bábél"));

        expect(screen.getByRole("alert")).toHaveTextContent("Couldn't load this project. Please refresh.");
    });
});
