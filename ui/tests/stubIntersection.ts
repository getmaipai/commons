/** A hand-driven IntersectionObserver: nothing is on screen until the test says so. Returns `show`, which reports every watched
 * element that matches (all of them by default) as visible, and `restore`. With `auto`, each element is reported as soon as it is watched (a screen that shows everything). */
export function stubIntersection({ auto = false }: { auto?: boolean } = {}) {
  const previous = globalThis.IntersectionObserver;
  const watched = new Map<Element, IntersectionObserverCallback>();
  const report = (el: Element, callback: IntersectionObserverCallback) =>
    callback([{ target: el, isIntersecting: true, intersectionRatio: 1 } as unknown as IntersectionObserverEntry], {} as IntersectionObserver);
  globalThis.IntersectionObserver = class {
    constructor(private readonly callback: IntersectionObserverCallback) {}
    observe(el: Element) { watched.set(el, this.callback); if (auto) report(el, this.callback); }
    unobserve(el: Element) { watched.delete(el); }
    disconnect() { for (const [el, callback] of watched) if (callback === this.callback) watched.delete(el); }
    takeRecords() { return []; }
  } as unknown as typeof IntersectionObserver;
  return {
    show(match: (el: Element) => boolean = () => true) { for (const [el, callback] of [...watched]) if (el.isConnected && match(el)) report(el, callback); },
    watching: () => [...watched.keys()].filter((el) => el.isConnected),
    restore() { globalThis.IntersectionObserver = previous; },
  };
}
