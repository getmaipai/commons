import { afterAll, afterEach, describe, expect, mock, test } from "bun:test";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";

// bun keeps a mock.module for the rest of the run, so the real carousel is captured first and put back after this file (ClipFeed needs it).
const realEmbla = { ...(await import("embla-carousel-react")) };
const realAutoplay = { ...(await import("embla-carousel-autoplay")) };
afterAll(() => { mock.module("embla-carousel-react", () => realEmbla); mock.module("embla-carousel-autoplay", () => realAutoplay); });

// Embla measures layout, which happy-dom does not do; the same stand-in carousel.test.tsx uses.
let selected = 0;
let plugins: unknown[] = [];
const listeners = new Map<string, () => void>();
const api = {
  canScrollPrev: () => selected > 0,
  canScrollNext: () => true,
  scrollPrev: () => {},
  scrollNext: () => {},
  scrollTo: (i: number) => {
    selected = i;
    listeners.get("select")?.();
  },
  selectedScrollSnap: () => selected,
  on: (event: string, cb: () => void) => listeners.set(event, cb),
  off: (event: string) => listeners.delete(event),
};
mock.module("embla-carousel-react", () => ({
  default: (_options: unknown, p: unknown[] = []) => {
    plugins = p;
    return [() => {}, api];
  },
}));
mock.module("embla-carousel-autoplay", () => ({ default: (options: unknown) => ({ name: "autoplay", options }) }));

const { Billboard } = await import("@/kit/primitives/Billboard");

afterEach(() => {
  cleanup();
  selected = 0;
});

const play = mock(() => {});
const later = mock(() => {});
const SLIDES = [
  {
    id: "a",
    art: "/art/a.jpg",
    eyebrow: "New from Nova Skywatch",
    title: "The night sky this month",
    subtitle: "Two planets meet low in the west.",
    primary: { label: "Play", onSelect: play },
    secondary: [{ label: "Watch later", icon: "plus", onSelect: later }],
  },
  { id: "b", title: "The Quiet Harbor", primary: { label: "Resume S2 E4", onSelect: () => {} } },
];

function reducedMotion(on: boolean) {
  const original = window.matchMedia;
  window.matchMedia = ((query: string) => ({
    matches: on && query === "(prefers-reduced-motion: reduce)",
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  })) as typeof window.matchMedia;
  return () => {
    window.matchMedia = original;
  };
}

describe("Billboard ambient wash", () => {
  test("a slide with art gets a still wash behind its words; ambient={false} draws none; no art, none", () => {
    const on = render(<Billboard slides={SLIDES} label="Featured" />);
    const wash = on.container.querySelectorAll('[data-slot="ambient-glow"]');
    expect(wash.length).toBe(1);
    expect(wash[0]!.getAttribute("data-still")).toBe("true");
    expect(wash[0]!.getAttribute("aria-hidden")).toBe("true");
    expect(wash[0]!.className).not.toContain("transition-opacity");
    cleanup();
    const off = render(<Billboard slides={SLIDES} label="Featured" ambient={false} />);
    expect(off.container.querySelector('[data-slot="ambient-glow"]')).toBeNull();
  });
});

describe("Billboard", () => {
  test("shows the video placeholder when a slide has no artwork", () => {
    const restore = reducedMotion(false);
    try {
      const { container } = render(<Billboard label="Featured" slides={[{ ...SLIDES[0]!, art: undefined }]} />);
      expect(container.querySelector('[data-slot="safe-image-fallback"][data-kind="video"]')).not.toBeNull();
    } finally { restore(); }
  });
  test("draws each slide with its words and actions", () => {
    const restore = reducedMotion(false);
    try {
      const { getByRole, getByText, getAllByRole } = render(<Billboard label="Featured" slides={SLIDES} />);
      expect(getByRole("region", { name: "Featured" })).toBeTruthy();
      expect(getAllByRole("group")).toHaveLength(2);
      expect(getByText("New from Nova Skywatch")).toBeTruthy();
      expect(getByRole("heading", { name: "The night sky this month" })).toBeTruthy();
      fireEvent.click(getByRole("button", { name: "Play" }));
      fireEvent.click(getByRole("button", { name: "Watch later" }));
      expect(play).toHaveBeenCalled();
      expect(later).toHaveBeenCalled();
    } finally {
      restore();
    }
  });

  test("contains small art, leaves wide art as cover, and puts dots at the bottom", () => {
    const restore = reducedMotion(false);
    try {
      const { container } = render(<Billboard label="Featured" slides={SLIDES} />);
      const art = container.querySelector('img[src="/art/a.jpg"]') as HTMLImageElement;
      Object.defineProperty(art, "naturalWidth", { configurable: true, value: 64 });
      Object.defineProperty(art, "naturalHeight", { configurable: true, value: 64 });
      fireEvent.load(art);
      const card = container.querySelector('[data-art="contained"]')!;
      expect(card).toBeTruthy();
      const foreground = card.querySelector("img:last-child")!;
      // KIT-POLISH-2: contained art fills the hero width, top-aligned, behind the scrim.
      expect(foreground.className).toContain("size-full");
      expect(foreground.className).toContain("object-top");
      const dots = container.querySelector('[data-slot="billboard-dots"]')!;
      expect(dots.className).toContain("bottom-2");
      expect(dots.className).not.toContain("top-2");
      cleanup();
      const wide = render(<Billboard label="Featured" slides={[SLIDES[0]!]} />);
      const wideArt = wide.container.querySelector("img")!;
      Object.defineProperty(wideArt, "naturalWidth", { configurable: true, value: 1600 });
      Object.defineProperty(wideArt, "naturalHeight", { configurable: true, value: 900 });
      fireEvent.load(wideArt);
      expect(wide.container.querySelector("[data-art]")).toBeNull();
    } finally { restore(); }
  });

  test("autoplays with the Embla autoplay plugin, and not under reduced motion", async () => {
    let restore = reducedMotion(false);
    try {
      render(<Billboard label="Featured" slides={SLIDES} autoplayDelay={6000} />);
      expect((plugins[0] as { options: { delay: number } }).options.delay).toBe(6000);
    } finally {
      restore();
    }
    cleanup();
    restore = reducedMotion(true);
    try {
      render(<Billboard label="Featured" slides={SLIDES} />);
      await waitFor(() => expect(plugins).toHaveLength(0));
    } finally {
      restore();
    }
  });

  test("one slide does not autoplay or draw dots", () => {
    const restore = reducedMotion(false);
    try {
      const { container } = render(<Billboard label="Featured" slides={SLIDES.slice(0, 1)} />);
      expect(plugins).toHaveLength(0);
      expect(container.querySelector("[data-slot=billboard-dots]")).toBeNull();
    } finally {
      restore();
    }
  });

  test("fit, dots, and loading keep defaults and render their requested variants", () => {
    const restore = reducedMotion(false);
    try {
      const { container, rerender } = render(<Billboard label="Featured" slides={SLIDES} />);
      expect(container.querySelector('[data-slot="billboard-dots"]')?.getAttribute("data-position")).toBe("inside");
      const art = container.querySelector('img[src="/art/a.jpg"]') as HTMLImageElement;
      Object.defineProperty(art, "naturalWidth", { configurable: true, value: 64 });
      Object.defineProperty(art, "naturalHeight", { configurable: true, value: 96 });
      fireEvent.load(art);
      expect(container.querySelector('[data-art="contained"] img:last-child')?.className).toContain("object-cover");
      rerender(<Billboard label="Featured" slides={SLIDES} fit="poster" dots="below" />);
      expect(container.querySelector('[data-art="contained"] img:last-child')?.className).toContain("object-contain");
      expect(container.querySelector('[data-slot="billboard-dots"]')?.getAttribute("data-position")).toBe("below");
      rerender(<Billboard label="Featured" slides={SLIDES} loading />);
      expect(container.querySelector('[data-slot="billboard-skeleton"] [data-slot="skeleton"]')).not.toBeNull();
      expect(container.querySelector('[data-slot="billboard"]')).toBeNull();
    } finally { restore(); }
  });

  test("the dots move to a slide and report it", async () => {
    const restore = reducedMotion(false);
    const onSlideChange = mock((_: { id: string }) => {});
    try {
      const { getByRole } = render(<Billboard label="Featured" slides={SLIDES} onSlideChange={onSlideChange} />);
      const dot = getByRole("button", { name: "Show The Quiet Harbor" });
      expect(dot.className).toContain("size-12");
      fireEvent.click(dot);
      await waitFor(() => expect(dot.getAttribute("aria-current")).toBe("true"));
      expect(onSlideChange.mock.calls.at(-1)?.[0].id).toBe("b");
    } finally {
      restore();
    }
  });

  test("resting on a slide shows the dwell preview, leaving removes it", async () => {
    const restore = reducedMotion(false);
    try {
      const { getAllByRole, findByText, queryByText } = render(
        <Billboard label="Featured" slides={SLIDES} dwellMs={30} renderPreview={(s) => <span>Preview of {s.id}</span>} />,
      );
      fireEvent.mouseEnter(getAllByRole("group")[0]!);
      await findByText("Preview of a");
      fireEvent.mouseLeave(getAllByRole("group")[0]!);
      expect(queryByText("Preview of a")).toBeNull();
    } finally {
      restore();
    }
  });

  test("no dwell preview under reduced motion", async () => {
    const restore = reducedMotion(true);
    try {
      const { getAllByRole, queryByText } = render(
        <Billboard label="Featured" slides={SLIDES} dwellMs={10} renderPreview={(s) => <span>Preview of {s.id}</span>} />,
      );
      fireEvent.mouseEnter(getAllByRole("group")[0]!);
      await new Promise((r) => setTimeout(r, 60));
      expect(queryByText("Preview of a")).toBeNull();
    } finally {
      restore();
    }
  });

  test("MEDIA-POLISH-01: size banner is a short band from 640 px and grows on a phone; card keeps its shape; the eyebrow reads its own token", () => {
    const { container, rerender } = render(<Billboard label="Featured" slides={SLIDES} size="banner" />);
    const box = () => container.querySelector('[data-slot="billboard"] .isolate') as HTMLElement;
    expect(box().className).toContain("sm:h-[340px]");
    expect(box().className).toContain("pt-14");
    rerender(<Billboard label="Featured" slides={SLIDES} />);
    expect(box().className).toContain("sm:aspect-[21/8]");
    expect(box().className).not.toContain("sm:h-[340px]");
    expect(container.innerHTML).toContain("text-[var(--art-eyebrow)]");
  });
});

describe("Billboard placeholder kind (KIT-QA-01)", () => {
  const bare = [{ id: "m", title: "Good evening", primary: { label: "Play", onSelect: () => {} } }];
  const kindOf = (props: Record<string, unknown>) => render(<Billboard slides={bare} label="Featured" {...props} />).container.querySelector('[data-slot="safe-image-fallback"]')!.getAttribute("data-kind");
  test("defaults to the film icon, a billboard kind picks music or podcast, a slide kind wins", () => {
    expect(kindOf({})).toBe("video");
    cleanup();
    expect(kindOf({ kind: "music" })).toBe("music");
    cleanup();
    expect(kindOf({ kind: "podcast" })).toBe("podcast");
    cleanup();
    expect(kindOf({ kind: "music", slides: [{ ...bare[0], kind: "podcast" }] })).toBe("podcast");
  });
});
