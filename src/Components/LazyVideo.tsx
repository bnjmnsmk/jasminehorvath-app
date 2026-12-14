import { useState } from "react";
import { useInView } from "../hooks/useInView";
import "./LazyVideo.css"

/**
 * Muted, looping background video that only downloads once it is near the
 * screen, then fades in when its first frame is ready.
 * A copy hidden with display: none (e.g. the phone video on desktop) never loads.
 */
function LazyVideo({ src, className = "" }: { src: string; className?: string }){
    const [ref, inView] = useInView<HTMLVideoElement>();
    const [loaded, setLoaded] = useState(false);

    return(
        <video
            ref={ref}
            className={`lazyVideo ${className}${loaded ? " loaded" : ""}`}
            src={inView ? src : undefined}
            onLoadedData={() => setLoaded(true)}
            autoPlay muted loop playsInline
            preload="none"
        />
    );
}

export default LazyVideo
