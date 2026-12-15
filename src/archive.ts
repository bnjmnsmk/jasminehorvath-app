import { media } from "./media";

// The project list comes from the existing backend Worker, as on the old site.
export const ARCHIVE_API = "https://jasminehorvath-backend.bnjmnsmk.workers.dev/archive";

// The filters, in the order shown.
export const TAGS = [
    "VFX", "3D", "Concept design", "Game design",
    "Sound design", "Projection mapping", "Light art",
    "VJ", "Installation", "Experimental art", "Photography",
    "Videography", "Post production", "Web design", "Creative writing", "Editorial design",
    "Motion design", "Digital art", "Animation", "Character design", "Environment design",
    "Textile design", "Jewellery", "AI", "Mixed media", "Fashion", "Performance",
];

export const INTRO = "MY PROJECTS ARE A REFLECTION OF MYSELF, MY CURRENT INTERESTS, HYPERFIXATIONS ...\n"
    + "LOOKING BACK AT THEM I SEE CLEARLY MY PERSONALITY REFLECTED BACK FROM THEM.\n"
    + "IN THIS ARCHIVE I STORE EVERY PIECE THAT IS MEANINGFUL FOR ME AND IN MY CREATION.";

/** One project, as the backend returns it (only the fields the site uses). */
export type Project = {
    title: string;
    year: number;
    tags: string[];
    /** Lower comes first. */
    importance: number;
    folderName: string;
    fileNames: string[];
    coverPicture?: string;
    showreel?: boolean;
    /** Shown instead of the year when set (e.g. "2022–2026"). */
    yearString?: string;
    subTitle?: string;
    description?: string;
    contributor?: string[];
    /** Free-form credits, used when `contributor` is empty. */
    contributorSpecial?: string;
    toolsAndTechniques?: string[];
    pdfName?: string;
};

let projectsPromise: Promise<Project[]> | null = null;

/** Fetched once and shared; a failed fetch is retried on the next call. */
export function getProjects(): Promise<Project[]>{
    projectsPromise ??= fetch(ARCHIVE_API)
        .then((res) => {
            if (!res.ok) throw new Error(`Archive API returned ${res.status}`);
            return res.json() as Promise<Project[]>;
        })
        .catch((err: unknown) => {
            projectsPromise = null;
            throw err;
        });
    return projectsPromise;
}

/** For tests: forget the shared fetch. */
export function resetProjects(){
    projectsPromise = null;
}

/** The project's cover picture, from R2 (undefined if it has none). */
export function coverUrl(project: Project){
    const file = project.coverPicture ?? project.fileNames.find((f) => f.includes("cover"));
    return file ? media(`archive/${project.folderName}/${file}`) : undefined;
}

/** Link to a project's page, remembering where the visitor came from. */
export const projectLink = (title: string, from: string) =>
    `/project?${new URLSearchParams({ title, from })}`;

/** Where a project's own files are served from (R2). */
export const projectFile = (project: Project, file: string) =>
    media(`archive/${project.folderName}/${file}`);

export const isVideo = (file: string) => /\.(mp4|mov|webm)$/i.test(file);

/**
 * A still of a video, made by scripts/optimize-media.mjs next to it in R2:
 * "thumb" is 320px wide (thumbnail strip), "poster" fits 1280x1280 (shown while
 * the video loads). foo_1.mp4 -> foo_1_thumb.webp / foo_1_poster.webp.
 */
export const videoStill = (src: string, size: "thumb" | "poster") =>
    src.replace(/\.(mp4|mov|webm)$/i, `_${size}.webp`);
