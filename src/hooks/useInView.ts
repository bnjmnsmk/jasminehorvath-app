import { useEffect, useRef, useState } from "react";

/**
 * Becomes true once the element comes within `rootMargin` of the screen,
 * and stays true. By default that's half a screen ahead, so media can
 * start loading before the user scrolls to it. (A whole screen would reach
 * exactly to the top of the section after next, since every section is one
 * screen tall, and touching the edge counts as in view.)
 * Elements hidden with display: none never count as in view.
 */
export function useInView<T extends Element>(rootMargin = "50% 0px"){
    const ref = useRef<T>(null);
    const [inView, setInView] = useState(false);

    useEffect(() => {
        const el = ref.current;
        if (!el || inView) return;

        const observer = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting){
                setInView(true);
                observer.disconnect();
            }
        }, { rootMargin });

        observer.observe(el);
        return () => observer.disconnect();
    }, [inView, rootMargin]);

    return [ref, inView] as const;
}
