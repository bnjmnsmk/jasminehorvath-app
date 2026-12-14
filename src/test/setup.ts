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

afterEach(() => {
    cleanup();
    MockIntersectionObserver.instances.clear();
    vi.clearAllMocks();
});
