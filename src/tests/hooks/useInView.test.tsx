import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { observersOf, setIntersecting } from "../intersectionObserver";
import { useInView } from "../../hooks/useInView";

function Probe({ rootMargin }: { rootMargin?: string }){
    const [ref, inView] = useInView<HTMLDivElement>(rootMargin);
    return <div ref={ref} data-testid="probe">{inView ? "in" : "out"}</div>;
}

describe("useInView", () => {
    it("starts out of view and looks half a screen ahead by default", () => {
        render(<Probe/>);
        const probe = screen.getByTestId("probe");

        expect(probe).toHaveTextContent("out");
        expect(observersOf(probe)).toHaveLength(1);
        expect(observersOf(probe)[0].rootMargin).toBe("50% 0px");
    });

    it("accepts a custom look-ahead", () => {
        render(<Probe rootMargin="200px 0px"/>);
        expect(observersOf(screen.getByTestId("probe"))[0].rootMargin).toBe("200px 0px");
    });

    it("becomes true once the element is near the screen", () => {
        render(<Probe/>);
        const probe = screen.getByTestId("probe");

        setIntersecting(probe, true);

        expect(probe).toHaveTextContent("in");
    });

    it("ignores updates where the element is still off screen", () => {
        render(<Probe/>);
        const probe = screen.getByTestId("probe");

        setIntersecting(probe, false);

        expect(probe).toHaveTextContent("out");
    });

    it("stays true and stops observing after the first time", () => {
        render(<Probe/>);
        const probe = screen.getByTestId("probe");

        setIntersecting(probe, true);
        expect(observersOf(probe)).toHaveLength(0);

        // Scrolling away again must not unload anything.
        setIntersecting(probe, false);
        expect(probe).toHaveTextContent("in");
    });

    it("stops observing when unmounted", () => {
        const { unmount } = render(<Probe/>);
        const probe = screen.getByTestId("probe");

        unmount();

        expect(observersOf(probe)).toHaveLength(0);
    });
});
