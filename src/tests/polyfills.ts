// Runs before React loads (see vitest.config.ts).
//
// jsdom has no AnimationEvent, and React decides at load time which event
// name onAnimationEnd listens to: without AnimationEvent it falls back to the
// old "webkitAnimationEnd". Real browsers have it, so define it here to make
// React listen to "animationend" like it does in a browser.
if (!("AnimationEvent" in globalThis)){
    class AnimationEvent extends Event {
        readonly animationName: string;
        readonly elapsedTime: number;
        readonly pseudoElement: string;
        constructor(type: string, init: AnimationEventInit = {}){
            super(type, init);
            this.animationName = init.animationName ?? "";
            this.elapsedTime = init.elapsedTime ?? 0;
            this.pseudoElement = init.pseudoElement ?? "";
        }
    }
    Object.defineProperty(globalThis, "AnimationEvent", { value: AnimationEvent, configurable: true, writable: true });
}
