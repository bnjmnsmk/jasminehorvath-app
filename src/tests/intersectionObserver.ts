import { act } from "@testing-library/react";

/**
 * Stand-in for IntersectionObserver (jsdom has none). Tests decide when an
 * element is on screen by calling setIntersecting().
 */
export class MockIntersectionObserver implements IntersectionObserver {
    static instances = new Set<MockIntersectionObserver>();

    readonly root = null;
    readonly rootMargin: string;
    readonly thresholds: ReadonlyArray<number> = [0];
    readonly scrollMargin = "0px";
    readonly elements = new Set<Element>();
    private readonly callback: IntersectionObserverCallback;

    constructor(callback: IntersectionObserverCallback, options: IntersectionObserverInit = {}){
        this.callback = callback;
        this.rootMargin = options.rootMargin ?? "0px";
        MockIntersectionObserver.instances.add(this);
    }

    observe(el: Element){ this.elements.add(el); }
    unobserve(el: Element){ this.elements.delete(el); }
    disconnect(){
        this.elements.clear();
        MockIntersectionObserver.instances.delete(this);
    }
    takeRecords(){ return []; }

    trigger(el: Element, isIntersecting: boolean){
        const entry = { target: el, isIntersecting } as IntersectionObserverEntry;
        this.callback([entry], this);
    }
}

/** Tells every observer watching `el` that it entered or left the screen. */
export function setIntersecting(el: Element, isIntersecting = true){
    act(() => {
        for (const observer of [...MockIntersectionObserver.instances]){
            if (observer.elements.has(el)) observer.trigger(el, isIntersecting);
        }
    });
}

/** Observers currently watching `el`. */
export function observersOf(el: Element){
    return [...MockIntersectionObserver.instances].filter((o) => o.elements.has(el));
}
