import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { coverUrl, getProjects, INTRO, projectLink, TAGS, type Project } from "../archive";
import Contact from "../Components/Contact";
import LiquidGlass from "../Components/LiquidGlass";
import Sidebar from "../Components/Sidebar";
import "../Components/CloseButton.css"
import "./Archive.css"

const TYPE_MS = 40;

/** The intro, typed out a letter at a time (all at once if motion is reduced). */
function TypedIntro(){
    const [shown, setShown] = useState(() =>
        window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? INTRO.length : 0);

    useEffect(() => {
        if (shown >= INTRO.length) return;
        const timer = setInterval(() => {
            setShown((n) => {
                if (n + 1 >= INTRO.length) clearInterval(timer);
                return Math.min(n + 1, INTRO.length);
            });
        }, TYPE_MS);
        return () => clearInterval(timer);
        // Started once; the interval stops itself at the end.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return(
        <p className="archiveIntro" aria-label={INTRO}>
            {/* The whole text, invisible, holds the space, so nothing below
                moves while it's being typed. */}
            <span className="archiveIntroSpace" aria-hidden="true">{INTRO}</span>
            <span className="archiveIntroTyped" aria-hidden="true">{INTRO.slice(0, shown)}</span>
        </p>
    );
}

function ArchiveCard({ project }: { project: Project }){
    const cover = coverUrl(project);
    return(
        <Link className="archiveCard" to={projectLink(project.title, "Archive")}>
            <span className="archiveCardTitle">{project.title}</span>
            <span className="archiveCardCover">
                {cover && <img src={cover} alt="" loading="lazy" decoding="async"/>}
            </span>
        </Link>
    );
}

type Status = "loading" | "ready" | "failed";

function Archive(){
    const [projects, setProjects] = useState<Project[]>([]);
    const [status, setStatus] = useState<Status>("loading");
    const [active, setActive] = useState<Set<string>>(() => new Set());
    // Phones: the tags are folded away until opened.
    const [tagsOpen, setTagsOpen] = useState(false);
    const filtersRef = useRef<HTMLDivElement>(null);

    // A tap anywhere outside the open panel closes it.
    useEffect(() => {
        if (!tagsOpen) return;
        const onPointerDown = (e: PointerEvent) => {
            if (!filtersRef.current?.contains(e.target as Node)) setTagsOpen(false);
        };
        document.addEventListener("pointerdown", onPointerDown);
        return () => document.removeEventListener("pointerdown", onPointerDown);
    }, [tagsOpen]);

    useEffect(() => {
        document.title = "Archive - Jasmine Horváth";
        let current = true;
        getProjects()
            .then((data) => {
                if (!current) return;
                setProjects(data.filter((p) => !p.showreel).sort((a, b) => a.importance - b.importance));
                setStatus("ready");
            })
            .catch((err: unknown) => {
                console.error(err);
                if (current) setStatus("failed");
            });
        return () => { current = false; };
    }, []);

    // Each chosen tag narrows the list: a project shows only if it has all
    // of them (every project shows while none are chosen).
    const shown = useMemo(
        () => projects.filter((p) => [...active].every((t) => p.tags.includes(t))),
        [projects, active],
    );
    // How many projects each tag would leave if chosen next (a chosen tag
    // keeps what's shown now). 0 means a dead end, so that tag is greyed out.
    const tagCounts = useMemo(
        () => new Map(TAGS.map((tag) => [
            tag,
            active.has(tag) ? shown.length : shown.filter((p) => p.tags.includes(tag)).length,
        ])),
        [shown, active],
    );
    // Newest year first; a year with nothing to show is left out.
    const years = useMemo(
        () => [...new Set(shown.map((p) => p.year))].sort((a, b) => b - a),
        [shown],
    );

    const toggle = (tag: string) => setActive((prev) => {
        const next = new Set(prev);
        if (next.has(tag)) next.delete(tag); else next.add(tag);
        return next;
    });
    const clear = () => setActive(new Set());

    const count = String(shown.length).padStart(2, "0");

    return(
        <div className="archivePage">
            <Sidebar/>
            <section className="Archive" data-section="Archive">
                <TypedIntro/>

                <div className="archiveDivider">
                    <span className="archiveCount" aria-live="polite">Use tags to filter projects // {count} results</span>
                    <button type="button" className="archiveClear" onClick={clear}>clear filters</button>
                </div>

                <div ref={filtersRef} className={`archiveFilters${tagsOpen ? " open" : ""}`}>
                    {/* Phones only (see Archive.css): opens and closes the tags. */}
                    <button
                        type="button"
                        className="archiveFiltersToggle"
                        aria-expanded={tagsOpen}
                        aria-controls="archiveTags"
                        onClick={() => setTagsOpen((open) => !open)}
                    >
                        <span>Use tags to filter projects</span>
                        <span className="archiveFiltersCount">// {count} results</span>
                    </button>
                    {tagsOpen &&
                        <button
                            type="button"
                            className="closeButton archiveFiltersX"
                            aria-label="Close the tags"
                            onClick={() => setTagsOpen(false)}
                        />
                    }

                    <div className="archiveTags" id="archiveTags" role="group" aria-label="Filter by tag">
                        {TAGS.map((tag) => {
                            const chosen = active.has(tag);
                            // While loading every count is 0; don't grey everything out.
                            const deadEnd = status === "ready" && !chosen && tagCounts.get(tag) === 0;
                            return(
                                <LiquidGlass key={tag} className={`archiveTag${chosen ? " active" : ""}${deadEnd ? " empty" : ""}`}>
                                    <button
                                        type="button"
                                        aria-label={tag}
                                        aria-pressed={chosen}
                                        disabled={deadEnd}
                                        onClick={() => toggle(tag)}
                                    >
                                        <span className="archiveTagName">{tag}</span>
                                    </button>
                                </LiquidGlass>
                            );
                        })}
                    </div>

                    <button type="button" className="archiveClear archiveClearPhone" onClick={clear}>clear filters</button>
                </div>

                <div className="archiveYears">
                    {status === "loading" && <p className="archiveStatus">Loading the archive<span className="archiveDots"/></p>}
                    {status === "failed" && <p className="archiveStatus" role="alert">Couldn't load the archive. Please refresh.</p>}
                    {years.map((year) =>
                        <section key={year} className="archiveYear" aria-labelledby={`year${year}`}>
                            <div className="archiveYearHeading">
                                <h2 id={`year${year}`}>{year}</h2>
                                <hr/>
                            </div>
                            <div className="archiveGrid">
                                {shown.filter((p) => p.year === year).map((p) =>
                                    <ArchiveCard key={p.folderName} project={p}/>
                                )}
                            </div>
                        </section>
                    )}
                </div>
            </section>
            <Contact/>
        </div>
    );
}

export default Archive
