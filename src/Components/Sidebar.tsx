import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import LiquidGlass from "./LiquidGlass";
import "./Sidebar.css"

// Links shown when the sidebar is hovered.
// `section` scrolls to the element with that data-section on this page,
// `to` goes to another route.
const LINKS: { label: string; section?: string; to?: string }[] = [
    { label: "Main", section: "Main" },
    { label: "Portfolio", section: "Portfolio" },
    { label: "Archive", to: "/archive" },
    { label: "PRISM model", to: "/prismModel" },
    { label: "About", section: "About" },
    { label: "Contact", section: "Contact" },
];

function scrollToSection(name: string){
    document.querySelector(`[data-section="${name}"]`)?.scrollIntoView({ behavior: "smooth" });
}

/**
 * Sidebar that runs alongside every section of the page.
 * Each section opts in with a `data-section="Name"` attribute; the sidebar
 * shows the name of the section crossing the middle of the screen, and hides
 * itself over anything without one (the landing page).
 */
function Sidebar(){
    const [current, setCurrent] = useState<string | null>(null);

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
            setCurrent(active?.dataset.section ?? null);
        }, { rootMargin: "-50% 0px -50% 0px" });

        sections.forEach((section) => observer.observe(section));
        return () => observer.disconnect();
    }, []);

    return(
        <aside className={`sidebar${current ? " visible" : ""}`}>
            <LiquidGlass className="sidebarInner">
                <span key={current} className="sidebarLabel">{current}</span>
                <nav className="sidebarLinks">
                    {LINKS.map(({ label, section, to }) =>
                        to
                            ? <Link key={label} to={to} className="sidebarLink">{label}</Link>
                            : <button key={label} type="button" className="sidebarLink" onClick={() => scrollToSection(section!)}>{label}</button>
                    )}
                </nav>
            </LiquidGlass>
        </aside>
    );
}

export default Sidebar
