import { fireEvent, render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { setIntersecting } from "../intersectionObserver";
import LazyVideo from "../../Components/LazyVideo";

function renderVideo(){
    const { container } = render(<LazyVideo src="/media/background.mp4" className="desktopVideo"/>);
    return container.querySelector("video")!;
}

describe("LazyVideo", () => {
    it("does not download anything before it is near the screen", () => {
        const video = renderVideo();

        expect(video).not.toHaveAttribute("src");
        expect(video).toHaveAttribute("preload", "none");
    });

    it("gets its source once it is near the screen", () => {
        const video = renderVideo();

        setIntersecting(video);

        expect(video).toHaveAttribute("src", "/media/background.mp4");
    });

    it("is a muted, looping, inline autoplay video (needed for background autoplay)", () => {
        const video = renderVideo();

        expect(video.muted).toBe(true);
        expect(video.loop).toBe(true);
        expect(video.autoplay).toBe(true);
        expect(video).toHaveAttribute("playsinline");
    });

    it("keeps its own class and fades in only after the first frame is ready", () => {
        const video = renderVideo();
        expect(video).toHaveClass("lazyVideo", "desktopVideo");
        expect(video).not.toHaveClass("loaded");

        setIntersecting(video);
        fireEvent.loadedData(video);

        expect(video).toHaveClass("loaded");
    });
});
