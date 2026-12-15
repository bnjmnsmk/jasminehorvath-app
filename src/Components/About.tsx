import { useEffect, useState } from "react";
import profilePic from "../assets/pictures/about/about_image.webp";
import principlesSmall from "../assets/pictures/about/design_principles_small.webp";
import principlesBig from "../assets/pictures/about/design_principles_big.webp";
import "./CloseButton.css"
import "./About.css"

// The CV, served from public/ (not in the repo yet: drop the PDF in there).
const CV_URL = "/CV_JasmineHorvath.pdf";

/**
 * About: name, two paragraphs around a portrait, the design principles
 * (a small picture that opens a full-size one) and a link to the CV.
 */
function About(){
    const [principlesOpen, setPrinciplesOpen] = useState(false);

    // Escape closes the design principles.
    useEffect(() => {
        if (!principlesOpen) return;
        const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setPrinciplesOpen(false); };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [principlesOpen]);

    return(
        <section className="About" data-section="About">
            <header className="aboutHeader">
                <h1 className="aboutTitle">Jasmine Horváth</h1>
                <span className="aboutSubtitle">Creative Generalist</span>
            </header>

            <div className="aboutContent">
                <p className="aboutLeft">As a creative generalist, I develop an interdisciplinary practice in which different media and technological solutions intersect. My background in textile design makes the use of physical, material-based elements significant, while my digital toolkit opens up new spatial and conceptual possibilities. My work is driven by conceptual thinking, material experimentation, and a research-oriented approach, combining physical and digital processes to create immersive experiences across different media.</p>
                <img className="profilePic" src={profilePic} alt="Jasmine Horváth" loading="lazy"/>
                <p className="aboutRight">Born and based in Budapest, Hungary, I graduated as a textile designer from the András Jelky School of Applied Arts before earning a BA in Media Design at Budapest Metropolitan University. Alongside my studies, I worked for four years as a Visual Merchandiser at Nike, gaining experience in spatial design, branding, and visual communication. Since then, I have expanded my practice into concert visuals and live VJ performances, while also working as a freelance designer and artist, including ongoing collaborations with Indigo (Wavy Budapest Records).</p>
                <button
                    type="button"
                    className="designPrinciplesSmall"
                    aria-label="Open the design principles"
                    onClick={() => setPrinciplesOpen(true)}
                >
                    <img src={principlesSmall} alt="" loading="lazy"/>
                </button>
                <a className="CVBtn" href={CV_URL} target="_blank" rel="noopener">View my CV</a>
            </div>

            {/* Always rendered, so it can slide in and out; `inert` keeps it
                out of reach (clicks, Tab, screen readers) while closed.
                The popup itself blurs the page behind it; the sheet inside
                slides, so the blur doesn't slide with it. A click beside
                the picture closes it too. */}
            <div
                className={`principlesPopup${principlesOpen ? " active" : ""}`}
                role="dialog"
                aria-modal="true"
                aria-label="Design principles"
                aria-hidden={!principlesOpen}
                inert={!principlesOpen}
                onClick={() => setPrinciplesOpen(false)}
            >
                <div className="principlesSheet">
                    <div className="principlesFrame">
                        <img className="designPrinciplesBig" src={principlesBig} alt="Design principles" loading="lazy" onClick={(e) => e.stopPropagation()}/>
                        {/* Inside the picture's top-right corner (see About.css). */}
                        <button type="button" className="closeButton principlesX" aria-label="Close the design principles" onClick={() => setPrinciplesOpen(false)}/>
                    </div>
                </div>
            </div>
        </section>
    );
}

export default About
