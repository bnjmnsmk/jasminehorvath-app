import { useLayoutEffect } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

/**
 * Starts every page the visitor opens at the top. The router keeps the
 * scroll position otherwise, so a project opened from far down the archive
 * would open far down too. Left alone: going back or forward (the browser
 * returns to where the visitor was), and links to a section (/#Portfolio),
 * which the page scrolls to itself.
 */
function ScrollToTop(){
    const { pathname, search, hash } = useLocation();
    const navigationType = useNavigationType();

    useLayoutEffect(() => {
        if (navigationType === "POP" || hash) return;
        window.scrollTo(0, 0);
    }, [pathname, search, hash, navigationType]);

    return null;
}

export default ScrollToTop
