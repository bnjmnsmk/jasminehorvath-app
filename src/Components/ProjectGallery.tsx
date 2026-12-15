import { useCallback, useEffect, useRef, useState, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent } from "react";
import { isVideo, type GalleryFile } from "../archive";
import "./CloseButton.css"

const label = (src: string, i: number, total: number) => `${isVideo(src) ? "video" : "picture"} ${i + 1} of ${total}`;

/** One file, as a slide in the large view or in the enlarged view. */
function Media({ file: { src, poster }, active, eager, onEnlarge, i, total }: {
    file: GalleryFile; active: boolean; eager: boolean; i: number; total: number; onEnlarge?: () => void;
}){
    if (isVideo(src)){
        // Only the shown video loads anything; the others wait.
        return <video src={src} poster={poster} controls controlsList="nodownload" playsInline preload={active ? "metadata" : "none"}/>;
    }
    const img = <img src={src} alt="" loading={eager ? "eager" : "lazy"} decoding="async" draggable={false}/>;
    return onEnlarge
        ? <button type="button" className="projectEnlarge" aria-label={`Enlarge ${label(src, i, total)}`} tabIndex={active ? 0 : -1} onClick={onEnlarge}>{img}</button>
        : img;
}

/**
 * A video's thumbnail: its small still (from the database's videoStills),
 * which loads only when the strip comes near it. Without a still, or if it
 * fails to load, the video's first frame instead.
 */
function VideoThumb({ file: { src, thumb } }: { file: GalleryFile }){
    const [noStill, setNoStill] = useState(!thumb);
    return noStill
        ? <video src={src} preload="metadata" muted playsInline tabIndex={-1}/>
        : <img src={thumb} alt="" loading="lazy" decoding="async" draggable={false} onError={() => setNoStill(true)}/>;
}

/** Swipe left or right (phones) in the enlarged view. */
function useSwipe(onSwipe: (direction: 1 | -1) => void){
    const start = useRef<number | null>(null);
    return {
        onPointerDown: (e: ReactPointerEvent) => { start.current = e.clientX; },
        onPointerUp: (e: ReactPointerEvent) => {
            if (start.current === null) return;
            const dx = e.clientX - start.current;
            start.current = null;
            if (Math.abs(dx) > 50) onSwipe(dx < 0 ? 1 : -1);
        },
    };
}

/** The enlarged view: one file over the page, browsable, closed with the X,
    Escape or a click beside it. */
function Lightbox({ files, index, goTo, onClose }: {
    files: GalleryFile[]; index: number; goTo: (i: number) => void; onClose: () => void;
}){
    const step = useCallback((d: 1 | -1) => goTo(index + d), [goTo, index]);
    const swipe = useSwipe(step);

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
            else if (e.key === "ArrowRight") step(1);
            else if (e.key === "ArrowLeft") step(-1);
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [onClose, step]);

    const file = files[index];
    return(
        <div className="projectPopup" role="dialog" aria-modal="true" aria-label="Enlarged gallery" onClick={onClose} {...swipe}>
            <div className="projectPopupFrame" onClick={(e) => e.stopPropagation()}>
                <Media key={file.src} file={file} active eager i={index} total={files.length}/>
                <button type="button" className="closeButton projectPopupX" aria-label="Close the enlarged view" onClick={onClose}/>
            </div>
            {files.length > 1 && <>
                <button type="button" className="projectArrow projectPopupArrow left" aria-label="Previous" disabled={index === 0} onClick={(e) => { e.stopPropagation(); step(-1); }}>
                    <span aria-hidden="true">&lt;</span>
                </button>
                <button type="button" className="projectArrow projectPopupArrow right" aria-label="Next" disabled={index === files.length - 1} onClick={(e) => { e.stopPropagation(); step(1); }}>
                    <span aria-hidden="true">&gt;</span>
                </button>
                <p className="projectCounter projectPopupCounter" aria-live="polite">{index + 1} / {files.length}</p>
            </>}
        </div>
    );
}

/**
 * A project's pictures and videos: a large view that can be swiped (phones),
 * stepped with its arrows or the arrow keys, and enlarged; and below it a
 * strip of thumbnails.
 */
function ProjectGallery({ files }: { files: GalleryFile[] }){
    const [index, setIndex] = useState(0);
    const [enlarged, setEnlarged] = useState(false);
    const track = useRef<HTMLDivElement>(null);
    const strip = useRef<HTMLDivElement>(null);
    const [canScroll, setCanScroll] = useState({ left: false, right: false });
    const total = files.length;

    const goTo = useCallback((i: number) => {
        if (i >= 0 && i < total) setIndex(i);
    }, [total]);

    // Swiping (touch or pen): the row follows the finger, and on release
    // moves on when it went a fifth of the way, or back. A swipe isn't a
    // tap, so it doesn't enlarge the picture.
    const [drag, setDrag] = useState(0);
    const swipe = useRef<{ x: number; y: number; moved: boolean } | null>(null);
    // When the last swipe ended: a click that follows at once belongs to it.
    const swipedAt = useRef(0);
    const onPointerDown = (e: ReactPointerEvent) => {
        if (e.pointerType === "mouse" || total < 2) return;
        swipe.current = { x: e.clientX, y: e.clientY, moved: false };
    };
    const onPointerMove = (e: ReactPointerEvent) => {
        const s = swipe.current;
        if (!s) return;
        const dx = e.clientX - s.x;
        if (!s.moved){
            if (Math.abs(dx) < 8) return;
            // Mostly downwards: the visitor is scrolling the page.
            if (Math.abs(e.clientY - s.y) > Math.abs(dx)){ swipe.current = null; return; }
            s.moved = true;
        }
        // Resist past the first and last file.
        const atEnd = (dx > 0 && index === 0) || (dx < 0 && index === total - 1);
        setDrag(atEnd ? dx / 3 : dx);
    };
    const onPointerEnd = (e: ReactPointerEvent) => {
        const s = swipe.current;
        swipe.current = null;
        if (!s?.moved) return;
        swipedAt.current = e.timeStamp;
        const width = track.current?.parentElement?.clientWidth ?? 1;
        if (Math.abs(drag) > width / 5) goTo(index + (drag < 0 ? 1 : -1));
        setDrag(0);
    };
    const onClickCapture = (e: ReactMouseEvent) => {
        if (e.timeStamp - swipedAt.current > 300) return;
        e.stopPropagation();
        e.preventDefault();
    };

    // Only the shown video keeps playing.
    useEffect(() => {
        [...(track.current?.children ?? [])].forEach((slide, i) => {
            if (i !== index) slide.querySelector("video")?.pause();
        });
    }, [index]);

    // Arrow keys step through the files (unless the enlarged view, or a video
    // seeking with them, has them).
    useEffect(() => {
        if (enlarged || total < 2) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.target instanceof Element && e.target.closest("video, input, textarea, select")) return;
            if (e.key === "ArrowRight") goTo(index + 1);
            else if (e.key === "ArrowLeft") goTo(index - 1);
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [enlarged, goTo, index, total]);

    // Keep the chosen thumbnail in view, centred in the strip (sideways only,
    // so the page itself never jumps).
    useEffect(() => {
        const el = strip.current;
        const thumb = el?.children[index] as HTMLElement | undefined;
        if (!el?.scrollTo || !thumb) return;
        el.scrollTo({ left: thumb.offsetLeft - (el.clientWidth - thumb.offsetWidth) / 2, behavior: "smooth" });
    }, [index]);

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
    }, [updateArrows, total]);
    // About two thumbnails at a time (400px at 1920 wide).
    const scrollStrip = (direction: 1 | -1) =>
        strip.current?.scrollBy?.({ left: direction * window.innerWidth * .2083, behavior: "smooth" });

    if (!total) return null;

    return(
        <div className="projectGallery">
            <div className="projectActiveMedia">
                <div
                    className="projectSlides"
                    aria-label="Gallery"
                    aria-roledescription="carousel"
                    onPointerDown={onPointerDown}
                    onPointerMove={onPointerMove}
                    onPointerUp={onPointerEnd}
                    onPointerCancel={onPointerEnd}
                    onClickCapture={onClickCapture}
                >
                    <div
                        className={`projectTrack${drag ? " dragging" : ""}`}
                        ref={track}
                        style={{ transform: `translateX(calc(${-index * 100}% + ${drag}px))` }}
                    >
                    {files.map((file, i) =>
                        <div
                            key={file.src}
                            className={`projectSlide${i === index ? " active" : ""}`}
                            aria-roledescription="slide"
                            aria-label={label(file.src, i, total)}
                            aria-hidden={i !== index}
                        >
                            {/* The shown file and its neighbours load right away. */}
                            <Media file={file} active={i === index} eager={Math.abs(i - index) <= 1} i={i} total={total} onEnlarge={() => setEnlarged(true)}/>
                        </div>
                    )}
                    </div>
                </div>
                {total > 1 && <>
                    <button type="button" className="projectArrow left" aria-label="Previous" disabled={index === 0} onClick={() => goTo(index - 1)}>
                        <span aria-hidden="true">&lt;</span>
                    </button>
                    <button type="button" className="projectArrow right" aria-label="Next" disabled={index === total - 1} onClick={() => goTo(index + 1)}>
                        <span aria-hidden="true">&gt;</span>
                    </button>
                    <p className="projectCounter" aria-live="polite">{index + 1} / {total}</p>
                </>}
            </div>

            {total > 1 &&
                <div className="projectThumbnailsWrapper">
                    <button type="button" className="projectStripArrow left" aria-label="Scroll the thumbnails left" disabled={!canScroll.left} onClick={() => scrollStrip(-1)}>
                        <span aria-hidden="true">&lt;</span>
                    </button>
                    <div className="projectThumbnails" ref={strip} onScroll={updateArrows}>
                        {files.map((file, i) =>
                            <button
                                key={file.src}
                                type="button"
                                className={`projectThumbnail${i === index ? " active" : ""}`}
                                aria-label={`Show ${label(file.src, i, total)}`}
                                aria-pressed={i === index}
                                onClick={() => goTo(i)}
                            >
                                {isVideo(file.src)
                                    ? <VideoThumb file={file}/>
                                    : <img src={file.src} alt="" loading="lazy" decoding="async" draggable={false}/>
                                }
                            </button>
                        )}
                    </div>
                    <button type="button" className="projectStripArrow right" aria-label="Scroll the thumbnails right" disabled={!canScroll.right} onClick={() => scrollStrip(1)}>
                        <span aria-hidden="true">&gt;</span>
                    </button>
                </div>
            }

            {enlarged && <Lightbox files={files} index={index} goTo={goTo} onClose={() => setEnlarged(false)}/>}
        </div>
    );
}

export default ProjectGallery
