import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";
import { MockIntersectionObserver } from "./intersectionObserver";

vi.stubGlobal("IntersectionObserver", MockIntersectionObserver);

// jsdom can't play media; keep it quiet instead of logging "not implemented".
HTMLMediaElement.prototype.load = vi.fn();
HTMLMediaElement.prototype.play = vi.fn(() => Promise.resolve());
HTMLMediaElement.prototype.pause = vi.fn();

// jsdom has no scrolling either.
Element.prototype.scrollIntoView = vi.fn();

// Nor layout, so nothing ever resizes. Like the real one, this reports each
// element once when it starts being observed.
class MockResizeObserver {
    private callback: ResizeObserverCallback;
    constructor(callback: ResizeObserverCallback){ this.callback = callback; }
    observe(){ this.callback([], this as unknown as ResizeObserver); }
    unobserve(){}
    disconnect(){}
}
vi.stubGlobal("ResizeObserver", MockResizeObserver);

afterEach(() => {
    cleanup();
    MockIntersectionObserver.instances.clear();
    vi.clearAllMocks();
});
