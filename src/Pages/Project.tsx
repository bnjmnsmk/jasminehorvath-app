import { useEffect, useState, type MouseEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { getProjects, projectFile, type Project as ProjectData } from "../archive";
import Contact from "../Components/Contact";
import ProjectGallery from "../Components/ProjectGallery";
import RichText from "../Components/RichText";
import Sidebar from "../Components/Sidebar";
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

function Project(){
    const [params] = useSearchParams();
    const wanted = params.get("title");
    const from = params.get("from") === "Archive" ? "Archive" : "Portfolio";

    const [project, setProject] = useState<ProjectData | null>(null);
    const [status, setStatus] = useState<Status>("loading");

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
                    {project && <ProjectGallery key={project.title} files={files}/>}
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
        </div>
    );
}

export default Project
