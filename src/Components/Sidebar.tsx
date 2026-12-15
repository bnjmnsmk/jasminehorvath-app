import { useEffect, useId, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import LiquidGlass from "./LiquidGlass";
import "./Sidebar.css"

// Links shown when the sidebar is hovered.
// `section` scrolls to the element with that data-section on this page,
// `to` goes to another route.
const LINKS: { label: string; section?: string; to?: string }[] = [
    { label: "Main", section: "Main" },
    { label: "Portfolio", section: "Portfolio" },
    { label: "Archive", to: "/archive" },
    { label: "PRISMmodel", to: "/prismModel" },
    { label: "About", section: "About" },
    { label: "Contact", section: "Contact" },
];

/**
 * The phone version of the sidebar (shown below 768px wide, where the sidebar
 * is hidden): a glass bar along the top with the name of the section on
 * screen; tapping it drops down the same links. Invisible on the landing
 * page, like the sidebar. Closes on a link, a tap outside, or Escape.
 */
function MobileNav({ current, goToSection }: { current: string | null; goToSection: (name: string) => void }){
    const [open, setOpen] = useState(false);
    const nav = useRef<HTMLDivElement>(null);
    const menuId = useId();
    const shown = current !== null;

    useEffect(() => {
        if (!open) return;
        const onPointerDown = (e: PointerEvent) => {
            if (!nav.current?.contains(e.target as Node)) setOpen(false);
        };
        const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
        document.addEventListener("pointerdown", onPointerDown);
        document.addEventListener("keydown", onKey);
        return () => {
            document.removeEventListener("pointerdown", onPointerDown);
            document.removeEventListener("keydown", onKey);
        };
    }, [open]);

    return(
        <div
            ref={nav}
            className={`mobileNav${shown ? " visible" : ""}${open ? " open" : ""}`}
            // Out of reach (and out of the tab order) while invisible.
            inert={!shown}
        >
            <LiquidGlass className="mobileNavGlass">
                <button
                    type="button"
                    className="mobileNavBar"
                    aria-expanded={open}
                    aria-controls={menuId}
                    aria-label={`Menu, ${current ?? ""}`}
                    onClick={() => setOpen((o) => !o)}
                >
                    <span className="mobileNavIcon" aria-hidden="true">☰</span>
                    <span className="mobileNavTitle">{current}</span>
                </button>
                <div className="mobileNavMenuWrapper">
                    <nav id={menuId} className="mobileNavMenu" aria-label="Menu" inert={!open}>
                        {LINKS.map(({ label, section, to }) =>
                            to
                                ? <Link key={label} to={to} className="mobileNavLink" onClick={() => setOpen(false)}>{label}</Link>
                                : <button key={label} type="button" className="mobileNavLink" onClick={() => { setOpen(false); goToSection(section!); }}>{label}</button>
                        )}
                    </nav>
                </div>
            </LiquidGlass>
        </div>
    );
}

// How long the sidebar has to be on screen, without being hovered, before
// the falling star points it out.
const STAR_DELAY_MS = 5000;


// Where a section sits on the page, so its title can sit alongside it.
type SectionSpan = { name: string; top: number; height: number };

/**
 * Sidebar that runs alongside every section of the page (on phones, the
 * MobileNav bar along the top instead).
 * Each section opts in with a `data-section="Name"` attribute and gets its
 * own title in the sidebar, laid alongside that section. The sidebar hides
 * itself while no such section is on screen (the landing page).
 *
 * `star`: play the falling-star intro that points the sidebar out. Only the
 * home page asks for it; on other pages the visitor already knows it.
 */
function Sidebar({ star = false }: { star?: boolean }){
    const [current, setCurrent] = useState<string | null>(null);
    const [spans, setSpans] = useState<SectionSpan[]>([]);
    const [starFalling, setStarFalling] = useState(false);
    // The falling-star intro plays at most once per page load. Nothing is
    // stored, so every refresh can play it again.
    const starStarted = useRef(false);
    // The star is there to show that the sidebar can be hovered. If it has
    // been hovered before the star starts, it never starts; if it's hovered
    // during the star, the run in progress finishes but no further run starts.
    const sidebarHovered = useRef(false);
    const sidebarVisible = current !== null;
    const navigate = useNavigate();

    // Scrolls to the section on this page, or, when this page doesn't have
    // it (the archive has no Portfolio), opens the home page at it. A section
    // marked data-section-title-only only borrows the name for its title (a
    // project page reads "Portfolio"), so the link still goes home.
    const goToSection = (name: string) => {
        const section = document.querySelector(`[data-section="${name}"]:not([data-section-title-only])`);
        if (section) section.scrollIntoView({ behavior: "smooth" });
        else navigate(`/#${name}`);
    };

    useEffect(() => {
        const sections = document.querySelectorAll<HTMLElement>("[data-section]");
        const visible = new Set<HTMLElement>();

        // A zero-height line across the middle of the viewport.
        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                const el = entry.target as HTMLElement;
                if (entry.isIntersecting) visible.add(el);
                else visible.delete(el);
            });
            const [active] = visible;
            const section = active?.dataset.section ?? null;
            setCurrent(section);
        }, { rootMargin: "-50% 0px -50% 0px" });

        sections.forEach((section) => observer.observe(section));
        return () => observer.disconnect();
    }, []);

    // Measure where each section is on the page (relative to the page wrapper
    // the sidebar is laid against), and again whenever anything changes size.
    useEffect(() => {
        const sections = [...document.querySelectorAll<HTMLElement>("[data-section]")];
        const measure = () => setSpans(sections.map((section) => ({
            name: section.dataset.section!,
            top: section.offsetTop,
            height: section.offsetHeight,
        })));

        // Fires once straight away, then on every size change of a section.
        const resizeObserver = new ResizeObserver(measure);
        sections.forEach((section) => resizeObserver.observe(section));
        // Sections above may change height (e.g. the 100vh landing page) without
        // these sections changing size, which moves them down the page.
        window.addEventListener("resize", measure);
        return () => {
            resizeObserver.disconnect();
            window.removeEventListener("resize", measure);
        };
    }, []);

    // Once the sidebar has been on screen for STAR_DELAY_MS without being
    // hovered, let the star fall. Hiding it again (scrolling back to the
    // landing page) restarts the wait.
    useEffect(() => {
        if (!star || !sidebarVisible || starStarted.current || sidebarHovered.current) return;

        const timer = setTimeout(() => {
            if (sidebarHovered.current) return;
            starStarted.current = true;
            setStarFalling(true);
        }, STAR_DELAY_MS);
        return () => clearTimeout(timer);
    }, [star, sidebarVisible]);

    return(
        <>
        <MobileNav current={current} goToSection={goToSection}/>
        <aside
            className={`sidebar${current ? " visible" : ""}`}
            onMouseEnter={() => { sidebarHovered.current = true; }}
        >
            <LiquidGlass className="sidebarInner">
                <nav className="sidebarLinks">
                    {LINKS.map(({ label, section, to }) =>
                        to
                            ? <Link key={label} to={to} className="sidebarLink">{label}</Link>
                            : <button key={label} type="button" className="sidebarLink" onClick={() => goToSection(section!)}>{label}</button>
                    )}
                </nav>
            </LiquidGlass>
            {/* One title per section, in a track exactly as tall as that
                section. The title sticks to the middle of the screen, but only
                within its own track, so it scrolls away with its section
                (see Sidebar.css). */}
            {spans.map(({ name, top, height }) =>
                <div key={name} className="sidebarLabelTrack" style={{ top, height }}>
                    <div className="sidebarLabelAnchor">
                        <span className="sidebarLabel">{name}</span>
                    </div>
                </div>
            )}
            {/* Outside the glass box, which clips its contents, so the star
                can run along the outer side of the sidebar's border. */}
            {starFalling &&
                <div className="sidebarStarTrack" aria-hidden="true">
                    <span
                        className="sidebarStar"
                        // A run ends after its fall and the pause that follows,
                        // with the star already off screen: a clean place to stop.
                        onAnimationIteration={() => { if (sidebarHovered.current) setStarFalling(false); }}
                        onAnimationEnd={() => setStarFalling(false)}
                    />
                </div>
            }
        </aside>
        </>
    );
}

export default Sidebar
