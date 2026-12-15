import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { getProjects, isVideo, projectFile, type Project as ProjectData } from "../archive";
import Contact from "../Components/Contact";
import RichText from "../Components/RichText";
import Sidebar from "../Components/Sidebar";
import "../Components/CloseButton.css"
import "./Project.css"

type Status = "loading" | "ready" | "missing" | "failed";

/** "<< Back to Archive": back in history if the visitor came from there,
    otherwise (opened from a link elsewhere) to that page. */
function BackLink({ from, className }: { from: "Portfolio" | "Archive"; className: string }){
    const navigate = useNavigate();
    const to = from === "Archive" ? "/archive" : "/#Portfolio";
    const onClick = (e: MouseEvent) => {
        // React Router counts the entries it made; above 0 there's a page of
        // this site to go back to.
        if ((window.history.state as { idx?: number } | null)?.idx){
            e.preventDefault();
            navigate(-1);
        }
    };
    return <Link to={to} className={className} onClick={onClick}>{"<< Back to "}{from}</Link>;
}

/** The project's pictures and videos: a big one, with a strip of thumbnails. */
function Gallery({ files, onEnlarge }: { files: string[]; onEnlarge: (src: string) => void }){
    const [index, setIndex] = useState(0);
    const strip = useRef<HTMLDivElement>(null);
    const [canScroll, setCanScroll] = useState({ left: false, right: false });

    const updateArrows = useCallback(() => {
        const el = strip.current;
        if (!el) return;
        setCanScroll({
            left: el.scrollLeft > 0,
            right: el.scrollLeft + el.clientWidth < el.scrollWidth - 1,
        });
    }, []);

    useEffect(() => {
        const el = strip.current;
        if (!el) return;
        updateArrows();
        const observer = new ResizeObserver(updateArrows);
        observer.observe(el);
        return () => observer.disconnect();
    }, [updateArrows, files]);

    // About two thumbnails at a time (400px at 1920 wide).
    const scrollStrip = (direction: 1 | -1) =>
        strip.current?.scrollBy({ left: direction * window.innerWidth * .2083, behavior: "smooth" });

    const current = files[index];
    if (!current) return null;

    return(
        <div className="projectGallery">
            <div className="projectActiveMedia">
                {isVideo(current)
                    // key: a new video starts fresh instead of carrying on.
                    ? <video key={current} src={current} controls controlsList="nodownload" playsInline preload="metadata"/>
                    : <button type="button" className="projectEnlarge" aria-label="Enlarge the picture" onClick={() => onEnlarge(current)}>
                        <img src={current} alt=""/>
                    </button>
                }
            </div>

            {files.length > 1 &&
                <div className="projectThumbnailsWrapper">
                    <button type="button" className="projectStripArrow left" aria-label="Scroll the thumbnails left" disabled={!canScroll.left} onClick={() => scrollStrip(-1)}>
                        <span aria-hidden="true">&lt;</span>
                    </button>
                    <div className="projectThumbnails" ref={strip} onScroll={updateArrows}>
                        {files.map((src, i) =>
                            <button
                                key={src}
                                type="button"
                                className={`projectThumbnail${i === index ? " active" : ""}`}
                                aria-label={`Show ${isVideo(src) ? "video" : "picture"} ${i + 1} of ${files.length}`}
                                aria-pressed={i === index}
                                onClick={() => setIndex(i)}
                            >
                                {isVideo(src)
                                    ? <video src={src} preload="metadata" muted playsInline tabIndex={-1}/>
                                    : <img src={src} alt="" loading="lazy" decoding="async" draggable={false}/>
                                }
                            </button>
                        )}
                    </div>
                    <button type="button" className="projectStripArrow right" aria-label="Scroll the thumbnails right" disabled={!canScroll.right} onClick={() => scrollStrip(1)}>
                        <span aria-hidden="true">&gt;</span>
                    </button>
                </div>
            }
        </div>
    );
}

/** A picture shown large over the page. Escape or a click beside it closes it. */
function Enlarged({ src, onClose }: { src: string; onClose: () => void }){
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [onClose]);

    return(
        <div className="projectPopup" role="dialog" aria-modal="true" aria-label="Enlarged picture" onClick={onClose}>
            <div className="projectPopupFrame">
                <img src={src} alt="" onClick={(e) => e.stopPropagation()}/>
                <button type="button" className="closeButton projectPopupX" aria-label="Close the picture" onClick={onClose}/>
            </div>
        </div>
    );
}

function Project(){
    const [params] = useSearchParams();
    const wanted = params.get("title");
    const from = params.get("from") === "Archive" ? "Archive" : "Portfolio";

    const [project, setProject] = useState<ProjectData | null>(null);
    const [status, setStatus] = useState<Status>("loading");
    const [enlarged, setEnlarged] = useState<string | null>(null);
    const closeEnlarged = useCallback(() => setEnlarged(null), []);

    useEffect(() => {
        let current = true;
        getProjects()
            .then((projects) => {
                if (!current) return;
                const found = projects.find((p) => p.title === wanted) ?? null;
                setProject(found);
                setStatus(found ? "ready" : "missing");
            })
            .catch((err: unknown) => {
                console.error(err);
                if (current) setStatus("failed");
            });
        return () => { current = false; };
    }, [wanted]);

    useEffect(() => {
        document.title = project ? `${project.title} - Jasmine Horváth` : "Jasmine Horváth";
    }, [project]);

    const files = project ? project.fileNames.map((f) => projectFile(project, f)) : [];
    const contributors = project?.contributor?.length
        ? `Contributors: ${project.contributor.join(", ")}`
        : project?.contributorSpecial;
    const tools = project?.toolsAndTechniques ?? [];

    return(
        <div className="projectPage">
            <Sidebar/>
            {/* Titled after where the visitor came from, as on the old site. */}
            <section className="Project" data-section={from} data-section-title-only="">
                <div className="projectLeft">
                    <BackLink from={from} className="projectBack"/>
                    {project && <Gallery key={project.title} files={files} onEnlarge={setEnlarged}/>}
                    {project?.description && <p className="projectDescription phoneOnly"><RichText text={project.description}/></p>}
                    {tools.length > 0 &&
                        <p className="projectTools"><strong>Tools &amp; Techniques:</strong> {tools.join(", ")}</p>
                    }
                    {project?.pdfName &&
                        <div className="projectPdf">
                            <a href={projectFile(project, project.pdfName)} target="_blank" rel="noopener noreferrer">
                                {project.title} - PDF
                            </a>
                        </div>
                    }
                </div>

                <div className="projectRight">
                    <BackLink from={from} className="projectBack phoneOnly"/>
                    {status === "loading" && <p className="projectStatus">Loading the project<span className="projectDots"/></p>}
                    {status === "missing" && <h1>Project not found</h1>}
                    {status === "failed" && <p className="projectStatus" role="alert">Couldn't load this project. Please refresh.</p>}
                    {project &&
                        <>
                            <h1>{project.title}</h1>
                            <h2 className="projectYear">{project.yearString || project.year}</h2>
                            {project.subTitle && <h2 className="projectSubtitle"><RichText text={project.subTitle}/></h2>}
                            {contributors && <h2 className="projectContributors"><RichText text={contributors}/></h2>}
                            {project.tags.length > 0 &&
                                <ul className="projectTags" aria-label="Tags">
                                    {project.tags.map((tag) => <li key={tag}>{tag}</li>)}
                                </ul>
                            }
                            {project.description && <p className="projectDescription desktopOnly"><RichText text={project.description}/></p>}
                        </>
                    }
                </div>
            </section>
            <Contact/>
            {enlarged && <Enlarged src={enlarged} onClose={closeEnlarged}/>}
        </div>
    );
}

export default Project
