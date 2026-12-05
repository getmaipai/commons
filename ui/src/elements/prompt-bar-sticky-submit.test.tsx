// stickySubmit: on a phone the bar adds a fixed Make button once the bar has scrolled out of view; everywhere else (and by default) nothing is added.
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { stubMatchMedia } from "../../tests/stubMatchMedia";
import { PromptBar } from "./prompt-bar";

const realMatchMedia = window.matchMedia;
const RealObserver = globalThis.IntersectionObserver;
let seen: Array<(entries: Array<{ isIntersecting: boolean }>) => void> = [];
let watched: Element[] = [];
beforeEach(() => {
  seen = []; watched = [];
  globalThis.IntersectionObserver = class { constructor(cb: (entries: Array<{ isIntersecting: boolean }>) => void) { seen.push(cb); } observe(element: Element) { watched.push(element); } disconnect() {} unobserve() {} takeRecords() { return []; } root = null; rootMargin = ""; thresholds = []; } as never;
});
afterEach(() => { cleanup(); window.matchMedia = realMatchMedia; globalThis.IntersectionObserver = RealObserver; });

const bar = (extra: Record<string, unknown> = {}) => <PromptBar label="Describe" value="a song" onValueChange={() => {}} onSubmit={() => {}} {...extra} />;
const scrollAway = (away: boolean) => act(() => { seen.forEach((cb) => cb([{ isIntersecting: !away }])); });

describe("PromptBar stickySubmit", () => {
  test("off by default: no extra button and no host wrapper", () => {
    stubMatchMedia({ "(max-width: 639.98px)": true });
    const view = render(bar());
    scrollAway(true);
    expect(view.container.querySelector('[data-slot="prompt-bar-sticky-submit"]')).toBeNull();
    expect(view.container.querySelector('[data-slot="prompt-bar-sticky-host"]')).toBeNull();
  });

  test("on a phone, a Make button appears above the nav once the bar is out of view and presses the bar's own submit", () => {
    stubMatchMedia({ "(max-width: 639.98px)": true });
    let made = 0;
    const view = render(bar({ stickySubmit: true, onSubmit: () => { made += 1; } }));
    expect(view.container.querySelector('[data-slot="prompt-bar-sticky-submit"]')).toBeNull();
    scrollAway(true);
    const sticky = view.container.querySelector('[data-slot="prompt-bar-sticky-submit"]')!;
    expect(sticky).not.toBeNull();
    expect(sticky.className).toContain("bottom-[calc(var(--phone-nav-offset,0px)+5rem)]");
    fireEvent.click(sticky.querySelector("button")!);
    expect(made).toBe(1);
    scrollAway(false);
    expect(view.container.querySelector('[data-slot="prompt-bar-sticky-submit"]')).toBeNull();
  });

  test("it watches the host wrapper, which exists from the first render, not the form inside it (the form can appear later)", () => {
    stubMatchMedia({ "(max-width: 639.98px)": true });
    const view = render(bar({ stickySubmit: true }));
    const host = view.container.querySelector('[data-slot="prompt-bar-sticky-host"]');
    expect(host).not.toBeNull();
    expect(watched).toContain(host as Element);
  });

  test("it is not drawn while the bar's own submit is disabled (an empty prompt has nothing to make)", () => {
    stubMatchMedia({ "(max-width: 639.98px)": true });
    const view = render(bar({ stickySubmit: true, value: "" }));
    scrollAway(true);
    expect(view.container.querySelector('[data-slot="prompt-bar-sticky-submit"]')).toBeNull();
  });

  test("not on a wide screen", () => {
    stubMatchMedia({ "(max-width: 639.98px)": false });
    const view = render(bar({ stickySubmit: true }));
    scrollAway(true);
    expect(view.container.querySelector('[data-slot="prompt-bar-sticky-submit"]')).toBeNull();
  });
});
