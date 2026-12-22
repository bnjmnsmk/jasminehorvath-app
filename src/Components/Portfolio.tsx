import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useInView } from "../hooks/useInView";
import { media } from "../media";
import LiquidGlass from "./LiquidGlass";
import "./CloseButton.css"
import "./Portfolio.css"

type Project = { title: string; slug: string; cover: string; tag: string; description: string };

// The highlighted projects. `slug` is the project's title in the archive,
// which the project page looks it up by.
const PROJECTS: Project[] = [
    {
        title: "[Theta]",
        slug: "[Theta]",
        cover: "archive/theta/theta_1_cover.png",
        tag: "gesamtkunstwerk",
        description: "A multi-layered experimental graphic novel combining narrative, visual, sound, and perception-based design that explores control, consciousness, and interpretation, presented through a live reading soirée with VJ performance as a Media Design BA diploma project.",
    },
    {
        title: "Indigo",
        slug: "Indigo",
        cover: "archive/indigo/indigo_cover.png",
        tag: "VJ",
        description: "Concert visual design and live VJ performance at Müpa for Indigo’s first live band show.",
    },
    {
        title: "Franken Force",
        slug: "Franken Force",
        cover: "archive/franken_force/franken_force_7_cover.png",
        tag: "VFX",
        description: "A concept-driven Nike sneaker design and campaign film merging brand logic with narrative, inspired by Mary Shelley’s novel Frankenstein.",
    },
    {
        title: "Félárnyékban Születő Test",
        slug: "Félárnyékban születő test",
        cover: "archive/felarnyekban_szuleto_test/felarnyekban_szuleto_test_2_cover.png",
        tag: "3D",
        description: "Abstract 3D animation using experimental PBR materials derived from organic surface textures.",
    },
    {
        title: "Top Boy",
        slug: "Top Boy",
        cover: "archive/top_boy/top_boy_13_cover.png",
        tag: "VFX",
        description: "A conceptual opening sequence for Top Boy that reinterprets grillz as expressive extensions of character identity through personalized 3D design.",
    },
    {
        title: "Relatív Metszet",
        slug: "Relatív Metszet",
        cover: "archive/relativ_metszet/relativ_metszet_cover.png",
        tag: "installation",
        description: "Site-specific installation for the Kőbánya Underground Festival translating the cellar system’s layered historical, geological, and cultural data into a dynamic spatial network of light and sound.",
    },
];

const SHOWREEL = {
    cover: "archive/showreel/showreel_cover2.png",
    video: "archive/showreel/SHOWREEL_2026.mp4",
    poster: "archive/showreel/SHOWREEL_2026_poster.webp",
};

const projectLink = (slug: string) =>
    `/project?${new URLSearchParams({ title: slug, from: "Portfolio" })}`;

/**
 * The portfolio: a row of glass cards, one per highlighted project, plus the
 * showreel. On desktop a card widens on hover to show the cover (linking to
 * the project) and a description; on phones a tap opens it instead, one at
 * a time.
 */
function Portfolio(){
    // The background is only applied (and downloaded) once the section is near the screen.
    const [ref, inView] = useInView<HTMLElement>();
    // Phones: the card opened by a tap (by title), if any.
    const [open, setOpen] = useState<string | null>(null);
    const [showreelOpen, setShowreelOpen] = useState(false);

    const toggle = (title: string) => setOpen((current) => current === title ? null : title);

    // While a card is open, a tap anywhere outside the cards closes it again.
    // Only a finished tap counts: this listens for click, which the browser
    // doesn't send when the finger drags to scroll instead, so scrolling
    // never closes a card. (Listening for the finger going down, as before,
    // also closed it at the start of every scroll.) Taps on a card are left
    // to the card itself: on the open one it toggles closed, on another
    // card it opens that one instead.
    useEffect(() => {
        if (open === null) return;
        const onClick = (e: MouseEvent) => {
            if (!(e.target as Element).closest?.(".portfolioItem")) setOpen(null);
        };
        document.addEventListener("click", onClick);
        return () => document.removeEventListener("click", onClick);
    }, [open]);

    return(
        <section ref={ref} className={`Portfolio${inView ? " bgLoaded" : ""}`} data-section="Portfolio">
            {PROJECTS.map(({ title, slug, cover, tag, description }) =>
                <LiquidGlass key={title} className={`portfolioItem${open === title ? " open" : ""}`}>
                    <div className="portfolioItemInitial" onClick={() => toggle(title)}>
                        <h4 className="portfolioItemTitle">{title}</h4>
                        <h6 className="portfolioItemTag">{tag}</h6>
                    </div>
                    <div className="portfolioItemHover" onClick={() => toggle(title)}>
                        <h4>{title}</h4>
                        <Link to={projectLink(slug)} onClick={(e) => e.stopPropagation()}>
                            <img className="hoverPic" src={media(cover)} alt={title} loading="lazy"/>
                        </Link>
                        <p>{description}</p>
                    </div>
                </LiquidGlass>
            )}

            <LiquidGlass className={`portfolioItem showreel${open === "SHOWREEL" ? " open" : ""}`}>
                <div className="portfolioItemInitial" onClick={() => toggle("SHOWREEL")}>
                    <h4 className="portfolioItemTitle">SHOWREEL</h4>
                </div>
                <div className="portfolioItemHover" onClick={() => toggle("SHOWREEL")}>
                    <h4>SHOWREEL</h4>
                    <button
                        type="button"
                        className="showreelButton"
                        aria-label="Play the showreel"
                        onClick={(e) => { e.stopPropagation(); setShowreelOpen(true); }}
                    >
                        <img className="hoverPic" src={media(SHOWREEL.cover)} alt="" loading="lazy"/>
                    </button>
                </div>
            </LiquidGlass>

            {showreelOpen && <ShowreelPopup src={media(SHOWREEL.video)} poster={media(SHOWREEL.poster)} onClose={() => setShowreelOpen(false)}/>}
        </section>
    );
}

/** Full-screen showreel player. Closing it unmounts the video, which stops it. */
function ShowreelPopup({ src, poster, onClose }: { src: string; poster: string; onClose: () => void }){
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [onClose]);

    return(
        <div className="showreelPopup" role="dialog" aria-modal="true" aria-label="Showreel">
            <div className="showreelFrame">
                <video src={src} poster={poster} controls preload="metadata" playsInline/>
                {/* Same close button as the design principles (CloseButton.css). */}
                <button type="button" className="closeButton showreelX" aria-label="Close the showreel" onClick={onClose}/>
            </div>
        </div>
    );
}

export default Portfolio
