// Regression for the shared hitArea helper (docs/UI.md's 48 px floor):
// one place for the pseudo-element hit-area extension that was previously
// hand-derived in button.tsx, toggle.tsx and checkbox.tsx.
import { describe, expect, test, afterEach } from "bun:test";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { hitArea } from "@/kit/utils";
import { Button } from "@/kit/ui/button";
import { Toggle } from "@/kit/ui/toggle";
import { Checkbox } from "@/kit/ui/checkbox";
import { TrackStudio } from "@/kit/elements/track-studio";

afterEach(cleanup);

describe("hitArea helper", () => {
  test("Studio coarse-pointer lane, trim and playhead controls expose 44px hit insets", () => {
    const previous = window.matchMedia;
    window.matchMedia = ((query: string) => ({ matches: query === "(pointer: coarse)", media: query, onchange: null, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent: () => false })) as typeof window.matchMedia;
    const lanes = [{ id: "video", pieces: [{ id: "cut", ref: "cut", src: "/cut.mp4", label: "Cut", in_s: 0, out_s: 4, source_s: 8 }] }, { id: "voice", pieces: [{ id: "voice", ref: "voice", src: "/voice.wav", label: "Voice", in_s: 0, out_s: 3, at_s: 0, source_s: 5 }] }, { id: "music", pieces: [] }];
    const { container, getByRole } = render(<TrackStudio lanes={lanes} />);
    const mute = getByRole("button", { name: "Mute Voice" });
    const solo = getByRole("button", { name: "Solo Voice" });
    expect(mute.className).toContain("before:inset-[min(0px,calc((100%-49px)/2))]");
    expect(solo.className).toContain("before:inset-[min(0px,calc((100%-49px)/2))]");
    fireEvent.click(container.querySelector("[data-piece='cut']")!);
    const handle = getByRole("slider", { name: "Trim start of Cut" });
    expect(handle.className).toContain("w-[var(--studio-handle-hit)]");
    expect(getByRole("slider", { name: "Playhead" }).className).toContain("before:inset-[min(0px,calc((100%-49px)/2))]");
    cleanup();
    window.matchMedia = previous;
  });
  test("returns the three full literal class strings", () => {
    expect(hitArea(1)).toBe("relative before:absolute before:inset-[min(0px,calc((100%-49px)/2))] before:content-['']");
    expect(hitArea(2)).toBe("relative before:absolute before:inset-[min(0px,calc((100%-49px)/2))] before:content-['']");
    expect(hitArea(3)).toBe("relative before:absolute before:inset-[min(0px,calc((100%-49px)/2))] before:content-['']");
  });

  test("Button's compact sizes keep the inset they had before the helper", () => {
    const xs = render(<Button size="xs">Save</Button>).getByRole("button");
    expect(xs.className).toContain("relative");
    expect(xs.className).toContain("before:inset-[min(0px,calc((100%-49px)/2))]");
    cleanup();

    const sm = render(<Button size="sm">Save</Button>).getByRole("button");
    expect(sm.className).toContain("relative");
    expect(sm.className).toContain("before:inset-[min(0px,calc((100%-49px)/2))]");
    cleanup();

    const iconXs = render(<Button size="icon-xs" aria-label="x" />).getByRole("button");
    expect(iconXs.className).toContain("relative");
    expect(iconXs.className).toContain("before:inset-[min(0px,calc((100%-49px)/2))]");
    cleanup();

    const iconSm = render(<Button size="icon-sm" aria-label="x" />).getByRole("button");
    expect(iconSm.className).toContain("relative");
    expect(iconSm.className).toContain("before:inset-[min(0px,calc((100%-49px)/2))]");
    cleanup();

    const iconLg = render(<Button size="icon-lg" aria-label="x" />).getByRole("button");
    expect(iconLg.className).toContain("relative");
    expect(iconLg.className).toContain("before:inset-[min(0px,calc((100%-49px)/2))]");
  });

  test("quiet inline links use foreground color, hover underline, focus ring and 48px target", () => {
    const link = render(<Button asChild variant="quiet-link" size="xs"><a href="/repairs">Open Repairs</a></Button>).getByRole("link");
    expect(link.className).toContain("text-foreground");
    expect(link.className).toContain("font-normal");
    expect(link.className).toContain("hover:underline");
    expect(link.className).toContain("focus-visible:ring-[3px]");
    expect(link.className).toContain("before:inset-[min(0px,calc((100%-49px)/2))]");
    expect(link.className.split(/\s+/)).not.toContain("underline");
  });

  test("Toggle's compact sizes keep the inset they had before the helper", () => {
    const sm = render(<Toggle size="sm" aria-label="bold" />).getByRole("button");
    expect(sm.className).toContain("relative");
    expect(sm.className).toContain("before:inset-[min(0px,calc((100%-49px)/2))]");
    cleanup();

    const lg = render(<Toggle size="lg" aria-label="bold" />).getByRole("button");
    expect(lg.className).toContain("relative");
    expect(lg.className).toContain("before:inset-[min(0px,calc((100%-49px)/2))]");
  });

  test("Checkbox's tap area keeps its stretched inset", () => {
    const el = render(<Checkbox />).getByRole("checkbox");
    expect(el.className).toContain("relative");
    expect(el.className).toContain("after:inset-[min(0px,calc((100%-49px)/2))]");
  });
});
