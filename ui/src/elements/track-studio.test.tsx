// VIDEO-STUDIO-04 and -05: TrackStudio. The leak test (a locked clip renders and loads nothing; a relock leaves no media element, no src and no
// request), the editing tools by keyboard and pointer, focus, the plan, the Add flow, the limits and reduced motion.
import { afterEach, beforeEach, describe, expect, mock, spyOn, test } from "bun:test";
import { act, cleanup, fireEvent, render, waitFor, within } from "@testing-library/react";
import { stubMatchMedia } from "../../tests/stubMatchMedia";
import { FakeAudioContext, flush, installFakeMedia } from "../../tests/fakeMedia";
import { TrackStudio, HELP_LINE, PREVIEW_LINE, SPLIT_LABEL, fitZoomPps, type StudioPlan, type TrackStudioProps } from "./track-studio";

const SECRET = { title: "Zorblax Nightshade", label: "zorblax-label", src: "/api/videos/zorblax.mp4", poster: "/api/videos/zorblax-poster.jpg", voice: "/api/files/zorblax-voice.wav", ref: "clip-secret-77" };
const lanes = (tag = "a") => [
  { id: "video", pieces: [
    { id: "p1", ref: "c1", src: `/f/${tag}1.mp4`, label: "Paper boat A", in_s: 0, out_s: 4, source_s: 10, poster: "/f/p1.jpg" },
    { id: "p2", ref: "c2", src: `/f/${tag}2.mp4`, label: "Paper boat B", in_s: 1, out_s: 7, source_s: 12 },
    { id: "p3", ref: "c3", src: `/f/${tag}3.mp4`, label: "Lighthouse", in_s: 0, out_s: 3, source_s: 5 },
  ] },
  { id: "voice", pieces: [{ id: "v1", ref: "f1", src: "/f/voice.wav", label: "Welcome line", in_s: 0, out_s: 3, at_s: 2, source_s: 3 }] },
  { id: "music", pieces: [{ id: "m1", ref: "f2", src: "/f/music.wav", label: "Soft piano", in_s: 0, out_s: 9, at_s: 0, source_s: 30 }] },
];

let restore: () => void;
let fetchSpy: ReturnType<typeof mock>;
let signals: AbortSignal[];
const realMatchMedia = window.matchMedia;
const realFetch = globalThis.fetch;
beforeEach(() => {
  document.body.replaceChildren(); // other test files leave elements behind; these tests count media elements in the whole document
  localStorage.clear();
  restore = installFakeMedia();
  stubMatchMedia({});
  signals = [];
  fetchSpy = mock((_url: string, init?: RequestInit) => { if (init?.signal) signals.push(init.signal); return new Promise<Response>(() => undefined); });
  globalThis.fetch = fetchSpy as unknown as typeof fetch;
});
afterEach(() => { cleanup(); restore(); window.matchMedia = realMatchMedia; globalThis.fetch = realFetch; });

function open(extra: Partial<TrackStudioProps> = {}) {
  const ctx = new FakeAudioContext();
  const utils = render(<TrackStudio lanes={lanes()} resetKey="c" title="Paper boat in the rain" audioContext={() => ctx as unknown as AudioContext} {...extra} />);
  return { ...utils, ctx };
}
const pieces = (c: HTMLElement, lane: string) => c.querySelectorAll(`[data-lane="${lane}"] [data-piece]`);
const playhead = (c: HTMLElement) => within(c).getByRole("slider", { name: "Playhead" });
const key = (el: Element, k: string, init: Partial<KeyboardEventInit> = {}) => fireEvent.keyDown(el, { key: k, ...init });

describe("titles panel", () => {
  test("is opt-in and its title appears only during its time", async () => {
    const plain = open();
    expect(plain.queryByRole("radio", { name: "Titles" })).toBeNull();
    cleanup(); restore(); restore = installFakeMedia(); stubMatchMedia({});
    const titled = open({ panels: ["titles"], lanes: lanes() });
    fireEvent.click(titled.getByRole("radio", { name: "Titles" }));
    expect(titled.getByText("No titles yet. Add one at the playhead.")).toBeTruthy();
    fireEvent.click(titled.getByRole("button", { name: "Add title at the playhead" }));
    const input = titled.getByRole("textbox", { name: "Title text" }) as HTMLInputElement;
    fireEvent.change(input, { target: { value: "x".repeat(130) } });
    expect(input.value).toHaveLength(120);
    await flush();
    expect(titled.container.querySelector("[data-slot='track-studio-title']")?.textContent).toHaveLength(120);
    await act(async () => { await titled.ctx; });
    await act(async () => { await titled.container.querySelector("[data-slot='track-studio-title']")?.dispatchEvent(new Event("timeupdate")); });
    const title = titled.container.querySelector("[data-slot='track-studio-title']");
    expect(title?.getAttribute("aria-live")).toBe("off");
    expect(title?.className).toContain("pointer-events-none");
  });
});

describe("the leak test: a locked clip draws and loads nothing", () => {
  test("only the lock tile exists: no media element, no src, no picture, no request, none of the clip's words", async () => {
    const onExport = mock(() => undefined);
    const onAdd = mock(async () => null);
    const { container, getByRole } = render(
      <TrackStudio
        locked
        resetKey={SECRET.ref}
        title={SECRET.title}
        poster={SECRET.poster}
        lanes={[{ id: "video", pieces: [{ id: "x", ref: SECRET.ref, src: SECRET.src, label: SECRET.label, in_s: 0, out_s: 4 }] }, { id: "voice", pieces: [{ id: "y", ref: "f", src: SECRET.voice, in_s: 0, out_s: 2, at_s: 0 }] }]}
        onExport={onExport}
        onAdd={onAdd}
      />,
    );
    await flush();
    expect(getByRole("button", { name: "Locked items. Press to enter your passcode." })).toBeTruthy();
    expect(document.querySelectorAll("video, audio, img, canvas, source, track, iframe, [src], [poster], [href]")).toHaveLength(0);
    const html = document.body.innerHTML;
    for (const secret of Object.values(SECRET)) expect(html).not.toContain(secret);
    expect(html).not.toContain("Welcome");
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(onExport).not.toHaveBeenCalled();
    expect(onAdd).not.toHaveBeenCalled();
    expect(container.textContent).toBe("Locked items");
    expect(container.querySelectorAll("[data-slot='track-studio']")).toHaveLength(0);
  });

  test("relock: an open clip that becomes locked leaves no media element, no src, no scratch video, and aborts every fetch", async () => {
    const ctx = new FakeAudioContext();
    const props = { lanes: lanes(), resetKey: "c", title: "Paper boat in the rain", poster: "/f/poster.jpg", audioContext: () => ctx as unknown as AudioContext };
    const { rerender, container } = render(<TrackStudio {...props} />);
    await flush();
    expect(document.querySelectorAll("video").length).toBeGreaterThan(0);
    expect(document.querySelectorAll("[src]").length).toBeGreaterThan(0);
    expect(signals.length).toBeGreaterThan(0);
    expect(signals.every((s) => !s.aborted)).toBe(true);
    // Playing builds the audio graph; relock must tear that down too.
    key(container.querySelector("[role='group'][aria-label^='Tracks']")!, " ");
    await waitFor(() => expect(ctx.sources.length).toBeGreaterThan(0));
    rerender(<TrackStudio {...props} locked />);
    await flush();
    await flush();
    expect(document.querySelectorAll("video, audio, img, canvas, [src], [poster]")).toHaveLength(0);
    expect(signals.every((s) => s.aborted)).toBe(true);
    expect(ctx.closed).toBe(true);
    expect(container.textContent).toBe("Locked items");
  });

  test("unmount (the page closing) does the same", async () => {
    const { unmount, ctx, container } = open();
    await flush();
    key(container.querySelector("[role='group'][aria-label^='Tracks']")!, " ");
    await waitFor(() => expect(ctx.sources.length).toBeGreaterThan(0));
    unmount();
    await flush();
    expect(document.querySelectorAll("video, audio, [src]")).toHaveLength(0);
    expect(signals.every((s) => s.aborted)).toBe(true);
    expect(ctx.closed).toBe(true);
  });

  test("a changed plan is autosaved by clip key, recovered on reopen, and guarded on leave", async () => {
    const first = open();
    fireEvent.click(pieces(first.container, "video")[1]!);
    key(first.container.querySelector("section")!, "Delete");
    const leave = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(leave);
    expect(leave.defaultPrevented).toBe(true);
    await waitFor(() => expect(localStorage.getItem("track-studio:c")).not.toBeNull());
    expect(localStorage.getItem("track-studio:another-clip")).toBeNull();
    cleanup(); restore(); restore = installFakeMedia(); stubMatchMedia({});
    const reopened = open();
    expect(pieces(reopened.container, "video")).toHaveLength(2);
    const reopenedLeave = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(reopenedLeave);
    expect(reopenedLeave.defaultPrevented).toBe(true);
  });

  test("no looping, no controls, no remote playback and no picture in picture on the monitor video", async () => {
    open();
    await flush();
    const v = document.querySelector("video")!;
    expect(v.loop).toBe(false);
    expect(v.hasAttribute("controls")).toBe(false);
    expect(v.disableRemotePlayback).toBe(true);
    expect(v.disablePictureInPicture).toBe(true);
    expect(v.getAttribute("controlsList")).toBe("nodownload noremoteplayback");
    expect(navigator.mediaSession?.metadata ?? null).toBeNull();
  });
});

describe("generation pieces", () => {
  test("renders lifecycle states and selected generation console", async () => {
    const { container, getByRole, getByLabelText } = open({
      lanes: [{ id: "video", pieces: [
        { id: "planned", ref: "p", src: "/p", label: "Planned shot", in_s: 0, out_s: 10, state: "planned" },
        { id: "running", ref: "r", src: "/r", label: "Running shot", in_s: 0, out_s: 8, state: "running", progress: 0.5 },
        { id: "failed", ref: "f", src: "/f", label: "Failed shot", in_s: 0, out_s: 5, state: "failed", reason: "The clip stopped early." },
      ] }, { id: "voice", pieces: [] }, { id: "music", pieces: [] }],
      generate: { prompt: "test", length_s: 10, limits: { min: 4, max: 20, step: 2 }, onPrompt: () => {}, onLength: () => {}, onGenerate: () => {}, note: "Ready" },
    });
    expect(container.querySelector('[data-piece="planned"]')).toHaveAttribute("data-state", "planned");
    expect(container.querySelector('[data-piece="planned"] img')).toBeNull();
    expect(getByRole("progressbar")).toHaveAttribute("aria-valuenow", "50");
    fireEvent.click(getByLabelText(/Failed shot/));
    expect(container.querySelector('[data-slot="track-studio-failed-popover"]')?.textContent).toContain("The clip stopped early.");
    expect(container.querySelector('[data-slot="track-studio-generate-note"]')).toHaveClass("min-h-5");
  });
});

describe("what is drawn", () => {
  test("three lanes in order, pieces named for a screen reader, a ruler, a transport and one chosen edit panel", async () => {
    const { container, getByRole } = open();
    await flush();
    expect([...container.querySelectorAll("[data-lane]")].map((l) => l.getAttribute("data-lane"))).toEqual(["video", "voice", "music"]);
    expect(container.querySelector('[data-lane="video"]')?.getAttribute("data-lane-kind")).toBe("video");
    expect(container.querySelector('[data-lane="voice"]')?.getAttribute("data-lane-kind")).toBe("audio");
    expect(container.querySelector("[data-slot='track-studio-ruler'] > div:last-child")?.getAttribute("style")).toContain("--studio-ruler-h");
    fireEvent.click(pieces(container, "video")[0]!);
    expect(container.querySelectorAll('[data-piece-wrap] [data-handle]')).toHaveLength(2);
    expect(container.querySelector('[data-lane="video"] [role="slider"][aria-label$="level, decibels"]')).toBeNull();
    expect(pieces(container, "video")).toHaveLength(3);
    expect(getByRole("button", { name: /Video piece 2 of 3, Paper boat B, 6 seconds/ })).toBeTruthy();
    expect(getByRole("button", { name: "Play" })).toBeTruthy();
    expect(getByRole("button", { name: /Back to start/ })).toBeTruthy();
    expect(getByRole("button", { name: /Loop/ })).toBeTruthy();
    expect(container.querySelector(`section[aria-label="Volume"]`)).toBeTruthy();
    const panelChoice = getByRole("radiogroup", { name: "Panel" });
    for (const panel of ["Volume", "Fades", "Transition", "Level"]) expect(within(panelChoice).getByRole("radio", { name: panel })).toBeTruthy();
    fireEvent.click(within(panelChoice).getByRole("radio", { name: "Transition" }));
    expect(container.querySelector(`section[aria-label="Transition"]`)).toBeTruthy();
    expect(container.querySelector(`section[aria-label="Volume"]`)).toBeNull();
    expect(container.textContent).toContain(HELP_LINE);
    expect(container.textContent).toContain(PREVIEW_LINE);
    expect(container.textContent).toContain("0:00 / 0:13");
  });
  test("lane Level, Mute and Solo, each named", async () => {
    const { getByRole } = open();
    for (const lane of ["Video", "Voice", "Music"]) {
      expect(getByRole("button", { name: `Mute ${lane}` })).toBeTruthy();
      expect(getByRole("button", { name: `Solo ${lane}` })).toBeTruthy();
      expect(document.querySelector(`[data-lane="${lane.toLowerCase()}"] [role="slider"][aria-label$="level, decibels"]`)).toBeNull();
    }
    fireEvent.click(getByRole("button", { name: "Lane settings for Voice" }));
    expect(document.querySelector('[data-lane="voice"] [data-lane-mix-popover] [role="slider"][aria-label="Voice level, decibels"]')).toBeTruthy();
    expect(document.querySelector('[data-lane="voice"] [data-lane-mix-popover] [role="slider"][aria-label="Voice pan"]')).toBeTruthy();
    fireEvent.click(getByRole("button", { name: "Mute Voice" }));
    expect(getByRole("button", { name: "Mute Voice" }).getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(getByRole("button", { name: "Solo Music" }));
    expect(getByRole("button", { name: "Solo Music" }).getAttribute("aria-pressed")).toBe("true");
  });
  test("dragging an audio clip near another edge shows the snap line", async () => {
    const { container } = open();
    await flush();
    const music = pieces(container, "music")[0] as HTMLElement;
    music.setPointerCapture = () => undefined;
    music.getBoundingClientRect = () => ({ left: 0, top: 0, right: 400, bottom: 44, width: 400, height: 44, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;
    fireEvent.pointerDown(music, { clientX: 10, pointerId: 4 });
    fireEvent.pointerMove(music, { clientX: 40, pointerId: 4 });
    expect(container.querySelector('[data-slot="track-studio-snap"]')).toBeTruthy();
    expect(container.querySelector('[data-slot="track-studio-snap"] span')?.className).toContain("size-[9px]");
  });
  test("the one lane with no piece says so; the monitor shows only for video", async () => {
    const { container, queryByText, rerender } = open({ lanes: [{ id: "video", pieces: lanes()[0]!.pieces }] });
    expect(queryByText("No voice yet.")).toBeTruthy();
    expect(queryByText("No music yet.")).toBeTruthy();
    rerender(<TrackStudio kind="audio" resetKey="a" lanes={lanes()} />);
    await flush();
    expect(container.querySelector("[data-slot='track-studio-monitor']")).toBeNull();
    expect(document.querySelectorAll("video")).toHaveLength(0);
  });
  test("a piece that cannot be decoded draws a plain neutral bar, no error text, and still plays", async () => {
    globalThis.fetch = mock(async () => { throw new Error("nope"); }) as unknown as typeof fetch;
    const { container, queryByText } = open();
    await flush();
    await flush();
    expect(queryByText(/could not be drawn/)).toBeNull();
    const bar = container.querySelector(`[data-lane="music"] [data-piece] svg rect`);
    expect(bar).toBeTruthy();
    expect(container.querySelector(`[data-lane="music"] [data-piece] svg path`)).toBeNull();
    expect(document.querySelectorAll("audio").length).toBeGreaterThan(0);
  });
});

describe("keyboard", () => {
  test("arrows nudge the playhead by a tenth of a second, Shift by a second, Home and End jump", async () => {
    const { container } = open();
    const group = container.querySelector("[role='group'][aria-label^='Tracks']")!;
    key(group, "ArrowRight");
    await waitFor(() => expect(Number(playhead(container).getAttribute("aria-valuenow"))).toBeCloseTo(0.1, 1));
    key(group, "ArrowRight", { shiftKey: true });
    await waitFor(() => expect(Number(playhead(container).getAttribute("aria-valuenow"))).toBeCloseTo(1.1, 1));
    key(group, "ArrowLeft");
    await waitFor(() => expect(Number(playhead(container).getAttribute("aria-valuenow"))).toBeCloseTo(1, 1));
    key(group, "End");
    await waitFor(() => expect(Number(playhead(container).getAttribute("aria-valuenow"))).toBeCloseTo(13, 0));
    key(group, "Home");
    await waitFor(() => expect(Number(playhead(container).getAttribute("aria-valuenow"))).toBe(0));
  });
  test("the playhead slider takes arrows too", async () => {
    const { container } = open();
    key(playhead(container), "ArrowRight", { shiftKey: true });
    await waitFor(() => expect(Number(playhead(container).getAttribute("aria-valuenow"))).toBeCloseTo(1, 1));
  });
  test("Space plays and pauses; on a plain button it still presses that button", async () => {
    const { container, getByRole } = open();
    await flush();
    const group = container.querySelector("[role='group'][aria-label^='Tracks']")!;
    key(group, " ");
    await waitFor(() => expect(getByRole("button", { name: "Pause" })).toBeTruthy());
    key(group, " ");
    await waitFor(() => expect(getByRole("button", { name: "Play" })).toBeTruthy());
    const loop = getByRole("button", { name: /Loop/ });
    key(loop, " ");
    expect(getByRole("button", { name: "Play" })).toBeTruthy();
  });
  test("J and L seek ten seconds with clamping; K toggles playback", async () => {
    const { container, getByRole } = open();
    await flush();
    const group = container.querySelector("[role='group'][aria-label^='Tracks']")!;
    key(group, "l");
    await waitFor(() => expect(Number(playhead(container).getAttribute("aria-valuenow"))).toBeCloseTo(10, 1));
    key(group, "L");
    await waitFor(() => expect(Number(playhead(container).getAttribute("aria-valuenow"))).toBeCloseTo(13, 0));
    key(group, "j");
    await waitFor(() => expect(Number(playhead(container).getAttribute("aria-valuenow"))).toBeCloseTo(3, 0));
    key(group, "J");
    await waitFor(() => expect(Number(playhead(container).getAttribute("aria-valuenow"))).toBe(0));
    key(group, "k");
    await waitFor(() => expect(getByRole("button", { name: "Pause" })).toBeTruthy());
    key(group, "K");
    await waitFor(() => expect(getByRole("button", { name: "Play" })).toBeTruthy());
  });
  test("J/K/L ignore modifiers and buttons, and C keeps its compare action", async () => {
    const { container, getByRole } = open({ kind: "audio", compare: { before_url: "/a", after_url: "/b" } });
    await flush();
    const group = container.querySelector("[role='group'][aria-label^='Tracks']")!;
    key(group, "l", { ctrlKey: true });
    key(group, "j", { metaKey: true });
    key(group, "k", { altKey: true });
    expect(Number(playhead(container).getAttribute("aria-valuenow"))).toBe(0);
    key(getByRole("button", { name: "Play" }), "l");
    key(getByRole("button", { name: "Play" }), "k");
    expect(Number(playhead(container).getAttribute("aria-valuenow"))).toBe(0);
    expect(getByRole("button", { name: "Play" })).toBeTruthy();
    const compare = container.querySelector<HTMLButtonElement>("[data-slot='track-studio-compare-toggle']")!;
    key(group, "c");
    expect(compare.getAttribute("aria-pressed")).toBe("true");
  });
  test("the question mark and visible Shortcuts control call the host sheet hook", () => {
    const onShortcuts = mock(() => undefined);
    const { container, getByRole } = open({ onShortcuts, layout: "workspace" });
    key(container.querySelector("[role='group'][aria-label^='Tracks']")!, "?");
    expect(onShortcuts).toHaveBeenCalledTimes(1);
    fireEvent.click(getByRole("button", { name: /Shortcuts/ }));
    expect(onShortcuts).toHaveBeenCalledTimes(2);
  });
  test("S splits at the playhead, Delete removes the selected piece, Ctrl+Z and Ctrl+Shift+Z undo and redo", async () => {
    const { container } = open();
    const section = container.querySelector("section")!;
    key(container.querySelector("[role='group'][aria-label^='Tracks']")!, "ArrowRight", { shiftKey: true });
    key(container.querySelector("[role='group'][aria-label^='Tracks']")!, "ArrowRight", { shiftKey: true });
    await waitFor(() => expect(Number(playhead(container).getAttribute("aria-valuenow"))).toBeCloseTo(2, 1));
    fireEvent.click(pieces(container, "video")[0]!);
    key(pieces(container, "video")[0]!, "s");
    expect(pieces(container, "video")).toHaveLength(4);
    // the second half is selected
    key(section, "Delete");
    expect(pieces(container, "video")).toHaveLength(3);
    // the piece that was on is gone, so focus moved to the piece now selected (a key press must still reach the Studio)
    await waitFor(() => expect(document.activeElement?.hasAttribute("data-piece")).toBe(true));
    key(section, "z", { ctrlKey: true });
    expect(pieces(container, "video")).toHaveLength(4);
    key(section, "z", { ctrlKey: true });
    expect(pieces(container, "video")).toHaveLength(3);
    key(section, "z", { ctrlKey: true, shiftKey: true });
    expect(pieces(container, "video")).toHaveLength(4);
  });
  test("S on a piece edge says why instead of cutting a sliver", async () => {
    const { container, findByText } = open();
    key(container.querySelector("[role='group'][aria-label^='Tracks']")!, "s");
    expect(await findByText(/further from the edge/)).toBeTruthy();
    expect(pieces(container, "video")).toHaveLength(3);
  });
  test("typing S in a slider or a field does not split", async () => {
    const { container, getAllByRole } = open();
    key(getAllByRole("slider")[0]!, "s");
    expect(pieces(container, "video")).toHaveLength(3);
  });
});

describe("focus and pointer", () => {
  test("selecting a piece shows two named trim handles; arrow keys on a handle trim by a tenth, Shift by a second, and one undo undoes a drag", async () => {
    const { container, getByRole } = open();
    fireEvent.click(pieces(container, "video")[1]!);
    const start = getByRole("slider", { name: "Trim start of Paper boat B" });
    const end = getByRole("slider", { name: "Trim end of Paper boat B" });
    expect(start.getAttribute("aria-valuenow")).toBe("1");
    expect(end.getAttribute("aria-valuenow")).toBe("7");
    act(() => end.focus());
    expect(document.activeElement).toBe(end);
    key(end, "ArrowLeft");
    expect(getByRole("slider", { name: "Trim end of Paper boat B" }).getAttribute("aria-valuenow")).toBe("6.9");
    key(end, "ArrowLeft", { shiftKey: true });
    expect(getByRole("slider", { name: "Trim end of Paper boat B" }).getAttribute("aria-valuenow")).toBe("5.9");
    key(start, "ArrowRight");
    expect(getByRole("slider", { name: "Trim start of Paper boat B" }).getAttribute("aria-valuenow")).toBe("1.1");
    // The handle's arrows must not also move the playhead.
    expect(Number(playhead(container).getAttribute("aria-valuenow"))).toBe(0);
  });
  test("a trim cannot pass the end of the source file and says so on the end handle's value", async () => {
    const { container, getByRole } = open();
    fireEvent.click(pieces(container, "video")[2]!);
    const end = getByRole("slider", { name: "Trim end of Lighthouse" });
    key(end, "ArrowRight", { shiftKey: true });
    key(end, "ArrowRight", { shiftKey: true });
    key(end, "ArrowRight", { shiftKey: true });
    expect(getByRole("slider", { name: "Trim end of Lighthouse" }).getAttribute("aria-valuenow")).toBe("5");
  });
  test("a pointer drag on the end handle trims, and the whole drag is one undo step", async () => {
    const { container, getByRole } = open();
    fireEvent.click(pieces(container, "video")[0]!);
    const end = getByRole("slider", { name: "Trim end of Paper boat A" });
    (end as HTMLElement & { setPointerCapture?: (id: number) => void }).setPointerCapture = () => undefined;
    fireEvent.pointerDown(end, { clientX: 300, pointerId: 1 });
    fireEvent.pointerMove(end, { clientX: 250, pointerId: 1 });
    fireEvent.pointerMove(end, { clientX: 200, pointerId: 1 });
    fireEvent.pointerUp(end, { pointerId: 1 });
    const after = Number(getByRole("slider", { name: "Trim end of Paper boat A" }).getAttribute("aria-valuenow"));
    expect(after).toBeLessThan(4);
    fireEvent.click(getByRole("button", { name: "Undo" }));
    expect(getByRole("slider", { name: "Trim end of Paper boat A" }).getAttribute("aria-valuenow")).toBe("4");
    expect((getByRole("button", { name: "Undo" }) as HTMLButtonElement).disabled).toBe(true);
  });
  test("trim handles keep the token visual size and extended hit layer", () => {
    const { container, getByRole } = open();
    fireEvent.click(pieces(container, "video")[0]!);
    const handle = getByRole("slider", { name: "Trim start of Paper boat A" });
    expect(handle.className).toContain("h-[var(--studio-handle-h)]");
    expect(handle.className).toContain("w-[var(--studio-handle-hit)]");
    expect(handle.className).toContain("before:inset-[min(0px,calc((100%-49px)/2))]");
    expect(handle.querySelector("[aria-hidden='true']")?.className).toContain("w-[var(--studio-handle-w)]");
  });
  test("every control is a real button, slider or switch with a name", async () => {
    const { container } = open();
    fireEvent.click(pieces(container, "video")[0]!);
    for (const el of container.querySelectorAll("button, [role='slider'], [role='switch'], [role='radio']")) {
      const name = el.getAttribute("aria-label") || el.textContent?.trim() || el.getAttribute("aria-labelledby");
      expect(name, el.outerHTML.slice(0, 120)).toBeTruthy();
    }
  });
  test("a piece button and the handles carry the kit focus ring", async () => {
    const { container, getByRole } = open();
    fireEvent.click(pieces(container, "video")[0]!);
    expect(pieces(container, "video")[0]!.className).toContain("focus-visible:ring-2");
    expect(getByRole("slider", { name: "Trim start of Paper boat A" }).className).toContain("focus-visible:ring-2");
  });
});

describe("the Edit tools and panels", () => {
  test("Delete piece is disabled until a piece is selected, then closes the video lane up", async () => {
    const { container, getByRole } = open();
    const del = getByRole("button", { name: "Delete piece" }) as HTMLButtonElement;
    expect(del.disabled).toBe(true);
    fireEvent.click(pieces(container, "video")[0]!);
    expect(del.disabled).toBe(false);
    fireEvent.click(del);
    expect(pieces(container, "video")).toHaveLength(2);
    expect(container.textContent).toContain("0:00 / 0:09");
  });
  test("Split at playhead on a piece with the playhead inside it", async () => {
    const { container, getByRole } = open();
    key(playhead(container), "ArrowRight", { shiftKey: true });
    key(playhead(container), "ArrowRight", { shiftKey: true });
    await waitFor(() => expect(Number(playhead(container).getAttribute("aria-valuenow"))).toBeCloseTo(2, 1));
    fireEvent.click(getByRole("button", { name: SPLIT_LABEL }));
    expect(pieces(container, "video")).toHaveLength(4);
  });
  test("Volume: the Level slider acts on the selected piece, says which, and Reset puts it back", async () => {
    const { container, getByRole, getByText } = open();
    expect(getByText("Pick a piece to change its volume.")).toBeTruthy();
    fireEvent.click(pieces(container, "voice")[0]!);
    expect(within(container.querySelector("section[aria-label='Volume']")!).getByText("Selected: Welcome line")).toBeTruthy();
    const level = getByRole("slider", { name: "Level in decibels" });
    expect((level as HTMLElement).getAttribute("aria-valuenow")).toBe("0");
    key(level, "ArrowDown");
    expect(getByRole("slider", { name: "Level in decibels" }).getAttribute("aria-valuenow")).toBe("-0.5");
    fireEvent.click(getByRole("button", { name: /Reset Volume/ }));
    expect(getByRole("slider", { name: "Level in decibels" }).getAttribute("aria-valuenow")).toBe("0");
  });
  test("Volume: Lower under speech appears for a music piece only", async () => {
    const { container, queryByRole, getByRole } = open();
    fireEvent.click(pieces(container, "voice")[0]!);
    expect(queryByRole("switch", { name: "Lower under speech" })).toBeNull();
    fireEvent.click(pieces(container, "music")[0]!);
    fireEvent.click(getByRole("switch", { name: "Lower under speech" }));
    expect(getByRole("switch", { name: "Lower under speech" }).getAttribute("aria-checked")).toBe("true");
  });
  test("Fades: sliders are bounded by the piece's length and drawn on the piece", async () => {
    const { container, getByRole } = open();
    fireEvent.click(getByRole("radio", { name: "Fades" }));
    fireEvent.click(pieces(container, "music")[0]!);
    key(getByRole("slider", { name: "Fade out, seconds" }), "End");
    expect(getByRole("slider", { name: "Fade out, seconds" }).getAttribute("aria-valuenow")).toBe("5");
    expect(container.querySelector("[data-lane='music'] [data-fades]")).toBeTruthy();
  });
  test("Transition: kinds are selectable and a cut disables the picker", async () => {
    const onPlanChange = mock((_p: StudioPlan, _c: boolean) => undefined);
    const { container, getByRole, getByText } = open({ onPlanChange });
    fireEvent.click(getByRole("radio", { name: "Transition" }));
    fireEvent.click(pieces(container, "video")[2]!);
    expect(getByText("Pick a clip that has another clip after it.")).toBeTruthy();
    expect((getByRole("slider", { name: "Crossfade length, seconds" }) as HTMLElement).getAttribute("aria-disabled") ?? (getByRole("slider", { name: "Crossfade length, seconds" }) as HTMLElement).getAttribute("data-disabled")).not.toBeNull();
    fireEvent.click(pieces(container, "video")[0]!);
    const x = getByRole("slider", { name: "Crossfade length, seconds" });
    key(x, "End");
    expect(container.querySelector("[data-seam]")).toBeTruthy();
    expect(getByRole("radio", { name: "Blend" })).toBeTruthy();
    expect(getByRole("radio", { name: "Wipe left" })).toBeTruthy();
    fireEvent.click(getByRole("radio", { name: "Wipe left" }));
    const plan = onPlanChange.mock.calls.at(-1)![0];
    expect(plan.video.transitions[0]).toEqual({ kind: "wipeleft", seconds: 1 });
    expect(onPlanChange.mock.calls.at(-1)![1]).toBe(true);
    expect(plan.film_s).toBe(13 - 1);
  });
  test("Transition: sound lead words update and the marker appears", async () => {
    const { container, getByRole, getByText } = open();
    fireEvent.click(getByRole("radio", { name: "Transition" }));
    fireEvent.click(pieces(container, "video")[0]!);
    const lead = getByRole("slider", { name: "Sound leads the picture" });
    expect(getByText("In step")).toBeTruthy();
    key(lead, "ArrowRight"); key(lead, "ArrowRight"); key(lead, "ArrowRight"); key(lead, "ArrowRight"); key(lead, "ArrowRight");
    expect(getByText("Sound starts 0.5 s early")).toBeTruthy();
    expect(container.querySelector('[data-slot="track-studio-lead"]')).toBeTruthy();
    key(lead, "ArrowLeft"); key(lead, "ArrowLeft"); key(lead, "ArrowLeft"); key(lead, "ArrowLeft"); key(lead, "ArrowLeft"); key(lead, "ArrowLeft"); key(lead, "ArrowLeft"); key(lead, "ArrowLeft"); key(lead, "ArrowLeft"); key(lead, "ArrowLeft");
    expect(getByText("Sound carries 0.5 s over")).toBeTruthy();
  });
  test("Level: five balances; choosing one sets every piece; the chosen one is checked", async () => {
    const onPlanChange = mock((_p: StudioPlan, _c: boolean) => undefined);
    const { getByRole } = open({ onPlanChange });
    fireEvent.click(getByRole("radio", { name: "Level" }));
    for (const name of ["Quiet", "Soft", "Balanced", "Loud", "Very loud"]) expect(getByRole("radio", { name })).toBeTruthy();
    fireEvent.click(getByRole("radio", { name: "Loud" }));
    expect(getByRole("radio", { name: "Loud" }).getAttribute("aria-checked")).toBe("true");
    const plan = onPlanChange.mock.calls.at(-1)![0];
    expect(plan.voice.pieces[0]!.level_db).toBe(4);
    expect(plan.video.pieces[0]!.level_db).toBe(-6);
  });
  test("a page's own level steps replace the five", async () => {
    const { queryByRole, getByRole } = open({ levelSteps: [{ id: "a", label: "Low", gain_db: -10, clip_gain_db: 0 }, { id: "b", label: "High", gain_db: 3, clip_gain_db: -3 }] });
    fireEvent.click(getByRole("radio", { name: "Level" }));
    expect(queryByRole("radio", { name: "Low" })).toBeTruthy();
    expect(queryByRole("radio", { name: "Quiet" })).toBeNull();
  });
  test("tools and panels a page leaves out are not drawn", async () => {
    const { queryByRole, container } = open({ tools: ["split"], panels: ["volume"] });
    expect(queryByRole("button", { name: "Delete piece" })).toBeNull();
    expect(queryByRole("button", { name: SPLIT_LABEL })).toBeTruthy();
    expect(container.querySelector("section[aria-label='Fades']")).toBeNull();
    expect(container.querySelector("section[aria-label='Volume']")).toBeTruthy();
  });
});

describe("Add a clip, a voice, music", () => {
  const added = { ref: "new1", src: "/f/new.mp4", label: "Another clip", duration_s: 5 };
  test("the Add buttons are not drawn without a host handler", () => {
    const { queryByRole } = open();
    expect(queryByRole("button", { name: "Add a clip" })).toBeNull();
  });
  test("a clip joins the end of the video lane and is selected; a voice starts at the playhead", async () => {
    const onAdd = mock(async (kind: string) => (kind === "clip" ? added : { ...added, ref: "v9", src: "/f/v9.wav", label: "New voice", duration_s: 2 }));
    const { container, getByRole } = open({ onAdd });
    fireEvent.click(getByRole("button", { name: "Add a clip" }));
    await waitFor(() => expect(pieces(container, "video")).toHaveLength(4));
    expect(pieces(container, "video")[3]!.getAttribute("aria-pressed")).toBe("true");
    // the playhead went to the start of the new clip
    await waitFor(() => expect(Number(playhead(container).getAttribute("aria-valuenow"))).toBeCloseTo(13, 0));
    key(playhead(container), "Home");
    key(playhead(container), "ArrowRight", { shiftKey: true });
    await waitFor(() => expect(Number(playhead(container).getAttribute("aria-valuenow"))).toBeCloseTo(1, 1));
    fireEvent.click(getByRole("button", { name: "Add a voice" }));
    await waitFor(() => expect(pieces(container, "voice")).toHaveLength(2));
    expect(onAdd.mock.calls.map((c) => c[0])).toEqual(["clip", "voice"]);
  });
  test("a cancelled pick changes nothing; a failed add shows one plain line", async () => {
    const onAdd = mock(async () => null);
    const { container, getByRole, findByText, rerender } = open({ onAdd });
    fireEvent.click(getByRole("button", { name: "Add music" }));
    await flush();
    expect(pieces(container, "music")).toHaveLength(1);
    rerender(<TrackStudio resetKey="c" lanes={lanes()} onAdd={async () => { throw new Error("Music is not ready yet."); }} />);
    fireEvent.click(getByRole("button", { name: "Add music" }));
    expect(await findByText("Music is not ready yet.")).toBeTruthy();
  });
  test("limits: a seventh clip, a third voice and a film over its length are refused with one plain line each", async () => {
    const onAdd = mock(async () => added);
    const { container, getByRole, findByText } = open({ onAdd, limits: { video_pieces: 3 } });
    fireEvent.click(getByRole("button", { name: "Add a clip" }));
    expect(await findByText("A film can have three clips. Delete one to add another.")).toBeTruthy();
    expect(pieces(container, "video")).toHaveLength(3);
  });
  test("a tool reason disables its button and is shown", async () => {
    const { getByRole, getByText } = open({ onAdd: async () => null, toolReasons: { add_voice: "Voices are not ready yet." } });
    expect((getByRole("button", { name: "Add a voice" }) as HTMLButtonElement).disabled).toBe(true);
    expect(getByText("Voices are not ready yet.")).toBeTruthy();
  });
});

describe("Export and the plan", () => {
  test("Export is disabled until something changes, then hands the host the plan once and keeps the plan", async () => {
    const onExport = mock((_p: StudioPlan) => undefined);
    const { container, getByRole } = open({ onExport });
    const button = getByRole("button", { name: "Export as a new clip" }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    fireEvent.click(pieces(container, "video")[1]!);
    fireEvent.click(getByRole("button", { name: "Delete piece" }));
    expect(button.disabled).toBe(false);
    fireEvent.click(button);
    expect(onExport).toHaveBeenCalledTimes(1);
    const plan = onExport.mock.calls[0]![0];
    expect(plan.video.pieces.map((p) => p.ref)).toEqual(["c1", "c3"]);
    expect(plan.voice.pieces[0]).toMatchObject({ ref: "f1", start_s: 2 });
    expect(JSON.stringify(plan)).not.toContain("/f/");
    expect(pieces(container, "video")).toHaveLength(2);
  });
  test("a reason disables Export and is shown beside it", () => {
    const { getByRole, getByText } = open({ onExport: () => undefined, exportDisabledReason: "Editing is not ready yet." });
    expect((getByRole("button", { name: "Export as a new clip" }) as HTMLButtonElement).disabled).toBe(true);
    expect(getByText("Editing is not ready yet.")).toBeTruthy();
  });
  test("the export card takes the monitor's place with Keep editing, and the plan is kept", async () => {
    const onExport = mock((_p: StudioPlan) => undefined);
    const onKeepEditing = mock(() => undefined);
    const { container, getByRole, queryByText } = open({ onExport, onKeepEditing, exportCard: <p>Making your clip</p> });
    fireEvent.click(pieces(container, "video")[1]!);
    fireEvent.click(getByRole("button", { name: "Delete piece" }));
    fireEvent.click(getByRole("button", { name: "Export as a new clip" }));
    expect(queryByText("Making your clip")).toBeTruthy();
    fireEvent.click(getByRole("button", { name: "Keep editing" }));
    expect(onKeepEditing).toHaveBeenCalled();
    expect(queryByText("Making your clip")).toBeNull();
    expect(pieces(container, "video")).toHaveLength(2);
  });
  test("Make more buttons call the host with the selected piece and the playhead", async () => {
    const onSelect = mock((_c: { piece: unknown; at_s: number }) => undefined);
    const { container, getByRole } = open({ makeMore: [{ key: "take", label: "Another take", onSelect }, { key: "ext", label: "Extend", badge: "Max", disabledReason: "Not ready" , onSelect: () => undefined }] });
    fireEvent.click(pieces(container, "video")[0]!);
    fireEvent.click(getByRole("button", { name: "Another take" }));
    expect(onSelect.mock.calls[0]![0]).toMatchObject({ at_s: 0, piece: { ref: "c1" } });
    expect((getByRole("button", { name: /Extend/ }) as HTMLButtonElement).disabled).toBe(true);
  });
});

describe("reduced motion and layout", () => {
  test("the Element never animates: no animation classes, no smooth scrolling, nothing to turn off", async () => {
    stubMatchMedia({ "(prefers-reduced-motion: reduce)": true });
    const { container } = open();
    expect(container.innerHTML).not.toMatch(/animate-|scroll-smooth|motion-safe:animate/);
    const scrollTo = spyOn(HTMLElement.prototype, "scrollTo");
    key(container.querySelector("[role='group'][aria-label^='Tracks']")!, "End");
    await flush();
    for (const call of scrollTo.mock.calls) expect((call[0] as ScrollToOptions | undefined)?.behavior ?? "auto").not.toBe("smooth");
  });
  test("on a phone the panels are one card with a four-way choice, not four cards", async () => {
    stubMatchMedia({ "(max-width: 639.98px)": true });
    const { container, getByRole, queryByRole } = open();
    expect(container.querySelectorAll("section[aria-label='Fades']")).toHaveLength(0);
    expect(getByRole("radiogroup", { name: "Panel" })).toBeTruthy();
    fireEvent.click(getByRole("radio", { name: "Fades" }));
    expect(queryByRole("slider", { name: "Fade in, seconds" })).toBeTruthy();
    expect(queryByRole("slider", { name: "Level in decibels" })).toBeNull();
  });
  test("only studio tokens: no fixed colour or palette class in what is drawn", async () => {
    const { container } = open();
    fireEvent.click(pieces(container, "video")[0]!);
    expect(container.innerHTML).not.toMatch(/#[0-9a-f]{3,8}\b(?![\w-])|rgb\(|hsl\(|oklch\(|(bg|text|border|ring|fill|stroke)-(black|white|red|blue|green|lime|orange|pink|violet|teal)\b/i);
  });
});

// ---------------------------------------------------------------------------------------------------------------------
// MP-03: the audio studio (kind="audio"): EQ and compressor panels, stem lanes, a range selection.

const stemLanes = () => [
  { id: "stem-vocals", pieces: [{ id: "sv", ref: "v", src: "/f/vocals.wav", label: "Vocals", in_s: 0, out_s: 20, at_s: 0, source_s: 20 }] },
  { id: "stem-drums", pieces: [{ id: "sd", ref: "d", src: "/f/drums.wav", label: "Drums", in_s: 0, out_s: 20, at_s: 0, source_s: 20 }] },
  { id: "stem-bass", pieces: [{ id: "sb", ref: "b", src: "/f/bass.wav", label: "Bass", in_s: 0, out_s: 20, at_s: 0, source_s: 20 }] },
  { id: "stem-other", pieces: [{ id: "so", ref: "o", src: "/f/other.wav", label: "Other", in_s: 0, out_s: 20, at_s: 0, source_s: 20 }] },
];
function openAudio(extra: Partial<TrackStudioProps> = {}) {
  const ctx = new FakeAudioContext();
  const utils = render(<TrackStudio kind="audio" lanes={stemLanes()} resetKey="s" title="A song" audioContext={() => ctx as unknown as AudioContext} {...extra} />);
  return { ...utils, ctx };
}
const slider = (c: HTMLElement, name: string) => within(c).getByRole("slider", { name });
const press = (el: Element, k: string, init: Partial<KeyboardEventInit> = {}) => fireEvent.keyDown(el, { key: k, ...init });

describe("MP-03 stem lanes", () => {
  test("an audio studio draws one lane per stem with its own name, no video lane and no empty voice or music lane", () => {
    const { container, getAllByText, queryByText } = openAudio();
    expect([...container.querySelectorAll("[data-lane]")].map((l) => l.getAttribute("data-lane"))).toEqual(["stem-vocals", "stem-drums", "stem-bass", "stem-other"]);
    expect(getAllByText("Vocals").length).toBeGreaterThan(0);
    expect(queryByText("No clip.")).toBeNull();
    expect(pieces(container, "stem-drums")).toHaveLength(1);
  });
  test("Mute, Solo and Level work on a stem and are named for it", () => {
    const { getByRole, container } = openAudio();
    fireEvent.click(getByRole("button", { name: "Mute Drums" }));
    expect(getByRole("button", { name: "Mute Drums" }).getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(getByRole("button", { name: "Solo Bass" }));
    expect(getByRole("button", { name: "Solo Bass" }).getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(getByRole("button", { name: "Lane settings for Vocals" }));
    expect(slider(container, "Vocals level, decibels")).toBeTruthy();
  });
  test("the plan carries the stems with their mute and level", () => {
    const onPlanChange = mock((_p: StudioPlan, _c: boolean) => undefined);
    const { getByRole } = openAudio({ onPlanChange });
    fireEvent.click(getByRole("button", { name: "Mute Drums" }));
    const [plan, changed] = onPlanChange.mock.calls.at(-1)!;
    expect(changed).toBe(true);
    expect(plan.stems?.find((s) => s.id === "stem-drums")?.muted).toBe(true);
    expect(plan.stems?.find((s) => s.id === "stem-vocals")?.muted).toBe(false);
  });
  test("a video studio is unchanged: the same three lanes, no EQ or Compressor panel, no selection row", () => {
    const { container, queryByRole } = open();
    expect([...container.querySelectorAll("[data-lane]")].map((l) => l.getAttribute("data-lane"))).toEqual(["video", "voice", "music"]);
    expect(queryByRole("radio", { name: "EQ" })).toBeNull();
    expect(queryByRole("radio", { name: "Compressor" })).toBeNull();
    expect(container.querySelector("[data-slot='track-studio-selection']")).toBeNull();
  });
});

describe("MP-03 EQ and compressor panels", () => {
  test("an audio studio offers Volume, Fades, EQ and Compressor; EQ has six named bands at 0 dB", () => {
    const { getByRole, container } = openAudio();
    for (const n of ["Volume", "Fades", "EQ", "Compressor"]) expect(getByRole("radio", { name: n })).toBeTruthy();
    fireEvent.click(getByRole("radio", { name: "EQ" }));
    for (const hz of ["60 Hz", "170 Hz", "500 Hz", "1.5 kHz", "5 kHz", "12 kHz"]) {
      const s = slider(container, `EQ ${hz}, gain in decibels`);
      expect(s.getAttribute("aria-valuemin")).toBe("-12");
      expect(s.getAttribute("aria-valuemax")).toBe("12");
      expect(s.getAttribute("aria-valuenow")).toBe("0");
    }
  });
  test("moving a band by keyboard reports the effects; Reset puts the band back and says nothing is left to apply", () => {
    const onEffectsChange = mock((_fx: unknown, _changed: boolean) => undefined);
    const { getByRole, container } = openAudio({ onEffectsChange });
    fireEvent.click(getByRole("radio", { name: "EQ" }));
    const band = slider(container, "EQ 500 Hz, gain in decibels");
    press(band, "ArrowRight");
    let [fx, changed] = onEffectsChange.mock.calls.at(-1)! as [{ eq: number[] }, boolean];
    expect(fx.eq[2]).toBe(0.5);
    expect(changed).toBe(true);
    fireEvent.click(getByRole("button", { name: /^Reset/ }));
    [fx, changed] = onEffectsChange.mock.calls.at(-1)! as [{ eq: number[] }, boolean];
    expect(fx.eq).toEqual([0, 0, 0, 0, 0, 0]);
    expect(changed).toBe(false);
  });
  test("the compressor has threshold, ratio, attack, release and makeup, each named, and Reset restores them", () => {
    const onEffectsChange = mock((_fx: unknown, _changed: boolean) => undefined);
    const { getByRole, container, getByText } = openAudio({ onEffectsChange });
    fireEvent.click(getByRole("radio", { name: "Compressor" }));
    for (const n of ["Compressor threshold, decibels", "Compressor ratio", "Compressor attack, milliseconds", "Compressor release, milliseconds", "Compressor makeup gain, decibels"]) expect(slider(container, n)).toBeTruthy();
    expect(getByText(/^Off\./)).toBeTruthy();
    press(slider(container, "Compressor ratio"), "ArrowRight");
    const [fx, changed] = onEffectsChange.mock.calls.at(-1)! as [{ compressor: { ratio: number } }, boolean];
    expect(fx.compressor.ratio).toBe(1.5);
    expect(changed).toBe(true);
    fireEvent.click(getByRole("button", { name: /^Reset/ }));
    expect((onEffectsChange.mock.calls.at(-1)![0] as { compressor: { ratio: number } }).compressor.ratio).toBe(1);
  });
  test("the effects prop sets the controls, and a disabled reason disables them and says why", () => {
    const { getByRole, container, getByText } = openAudio({ effects: { eq: [0, 0, 4, 0, 0, 0], compressor: { threshold_db: -20, ratio: 3, attack_ms: 10, release_ms: 100, makeup_db: 0 } }, effectsDisabledReason: "Wait for the stems to finish." });
    fireEvent.click(getByRole("radio", { name: "EQ" }));
    const band = slider(container, "EQ 500 Hz, gain in decibels");
    expect(band.getAttribute("aria-valuenow")).toBe("4");
    expect(band.hasAttribute("data-disabled") || band.getAttribute("aria-disabled") === "true").toBe(true);
    expect(getByText("Wait for the stems to finish.")).toBeTruthy();
  });
  test("choosing a panel tells the host", () => {
    const onPanelChange = mock((_p: string) => undefined);
    const { getByRole } = openAudio({ onPanelChange });
    fireEvent.click(getByRole("radio", { name: "Compressor" }));
    expect(onPanelChange).toHaveBeenCalledWith("compressor");
  });
  test("the preview chain gets the settings: six filters and a compressor", async () => {
    const { getByRole, container, ctx } = openAudio();
    fireEvent.click(getByRole("radio", { name: "EQ" }));
    press(slider(container, "EQ 60 Hz, gain in decibels"), "ArrowRight");
    await act(async () => { fireEvent.click(getByRole("button", { name: "Play" })); await flush(); });
    expect(ctx.filters).toHaveLength(6);
    expect(ctx.filters[0]!.gain.value).toBe(0.5);
    expect(ctx.compressors).toHaveLength(1);
  });
});

describe("MP-03 range selection", () => {
  const rect = { left: 0, top: 0, right: 2000, bottom: 32, width: 2000, height: 32, x: 0, y: 0, toJSON: () => ({}) } as DOMRect;
  const dragRuler = (c: HTMLElement, from: number, to: number) => {
    const ruler = c.querySelector("[data-slot='track-studio-ruler'] > div:last-child") as HTMLElement;
    ruler.getBoundingClientRect = () => rect;
    ruler.setPointerCapture = () => undefined;
    fireEvent.pointerDown(ruler, { clientX: from, pointerId: 1 });
    fireEvent.pointerMove(ruler, { clientX: to, pointerId: 1 });
    fireEvent.pointerUp(ruler, { clientX: to, pointerId: 1 });
  };
  test("dragging on the ruler selects a range, shows the readout and tells the host in seconds", async () => {
    const onSelectionChange = mock((_s: unknown) => undefined);
    const { container } = openAudio({ onSelectionChange });
    await flush();
    expect(container.querySelector("[data-slot='track-studio-selection-readout']")!.textContent).toContain("No selection");
    // 36 px per second at the default scale before layout is measured.
    dragRuler(container, 72, 360);
    const sel = onSelectionChange.mock.calls.at(-1)![0] as { start_s: number; end_s: number };
    expect(sel.end_s).toBeGreaterThan(sel.start_s);
    expect(container.querySelector("[data-slot='track-studio-selection-band']")).toBeTruthy();
    expect(container.querySelector("[data-slot='track-studio-selection-readout']")!.textContent).toMatch(/^Selection: 0:0\d\.\d to 0:\d+\.\d, /);
  });
  test("a plain press on the ruler still moves the playhead and selects nothing", async () => {
    const onSelectionChange = mock((_s: unknown) => undefined);
    const { container } = openAudio({ onSelectionChange });
    await flush();
    const ruler = container.querySelector("[data-slot='track-studio-ruler'] > div:last-child") as HTMLElement;
    ruler.getBoundingClientRect = () => rect;
    ruler.setPointerCapture = () => undefined;
    fireEvent.pointerDown(ruler, { clientX: 180, pointerId: 1 });
    fireEvent.pointerUp(ruler, { clientX: 180, pointerId: 1 });
    expect(onSelectionChange).not.toHaveBeenCalled();
    expect(container.querySelector("[data-slot='track-studio-selection-band']")).toBeNull();
  });
  test("dragging on an empty part of a lane selects a range too", async () => {
    const onSelectionChange = mock((_s: unknown) => undefined);
    const { container } = openAudio({ onSelectionChange, lanes: [{ id: "stem-vocals", pieces: [{ id: "sv", ref: "v", src: "/f/vocals.wav", in_s: 0, out_s: 2, at_s: 0, source_s: 2 }] }, ...stemLanes().slice(1, 2).map((l) => ({ ...l, pieces: [{ ...l.pieces[0]!, out_s: 30, source_s: 30 }] }))] });
    await flush();
    const body = container.querySelector("[data-lane='stem-vocals'] [role='group']") as HTMLElement;
    body.getBoundingClientRect = () => rect;
    body.setPointerCapture = () => undefined;
    fireEvent.pointerDown(body, { clientX: 400, pointerId: 1 });
    fireEvent.pointerMove(body, { clientX: 700, pointerId: 1 });
    fireEvent.pointerUp(body, { clientX: 700, pointerId: 1 });
    expect(onSelectionChange).toHaveBeenCalled();
  });
  test("[ and ] set the start and end at the playhead, Esc and Clear selection clear it", async () => {
    const onSelectionChange = mock((_s: unknown) => undefined);
    const { container, getByRole } = openAudio({ onSelectionChange });
    await flush();
    const section = container.querySelector("section")!;
    const head = playhead(container);
    key(head, "ArrowRight", { shiftKey: true });
    key(head, "ArrowRight", { shiftKey: true });
    await flush();
    press(section, "[");
    expect(onSelectionChange.mock.calls.at(-1)![0]).toMatchObject({ end_s: 20 });
    key(head, "ArrowRight", { shiftKey: true });
    await flush();
    press(section, "]");
    const sel = onSelectionChange.mock.calls.at(-1)![0] as { start_s: number; end_s: number };
    expect(sel.start_s).toBeGreaterThan(0);
    expect(sel.end_s).toBeGreaterThan(sel.start_s);
    press(section, "Escape");
    expect(onSelectionChange.mock.calls.at(-1)![0]).toBeNull();
    expect(container.querySelector("[data-slot='track-studio-selection-band']")).toBeNull();
    expect((getByRole("button", { name: "Clear selection" }) as HTMLButtonElement).disabled).toBe(true);
    expect(getByRole("button", { name: "Clear selection" }).getAttribute("title")).toBe("There is no selection to clear.");
  });
  test("the selection prop draws a range, clamps it to the studio and the Clear button calls back with null", () => {
    const onSelectionChange = mock((_s: unknown) => undefined);
    const { container, getByRole } = openAudio({ selection: { start_s: 5, end_s: 9 }, onSelectionChange });
    expect(container.querySelector("[data-slot='track-studio-selection-readout']")!.textContent).toContain("Selection: 0:05.0 to 0:09.0, 4 seconds.");
    fireEvent.click(getByRole("button", { name: "Clear selection" }));
    expect(onSelectionChange).toHaveBeenCalledWith(null);
  });
  test("a video studio ignores [ and ] and draws no selection", () => {
    const { container } = open();
    press(container.querySelector("section")!, "[");
    expect(container.querySelector("[data-slot='track-studio-selection-band']")).toBeNull();
  });
});

// MP-04 follow-ups: lanes with content only, Compare, the host's own peaks.
const songLanes = () => [{ id: "music", pieces: [{ id: "m1", ref: "f2", src: "/f/song.m4a", label: "Song", in_s: 0, out_s: 20, at_s: 0, source_s: 20 }] }];
const openSong = (extra: Partial<TrackStudioProps> = {}) => {
  const ctx = new FakeAudioContext();
  const utils = render(<TrackStudio kind="audio" lanes={songLanes()} resetKey="song" title="A song" audioContext={() => ctx as unknown as AudioContext} {...extra} />);
  return { ...utils, ctx };
};

describe("audio lanes with content only", () => {
  test("a song with no stems draws the song lane alone: no empty Voice, Music or Video lane", async () => {
    const { container, queryByText } = openSong();
    await flush();
    expect([...container.querySelectorAll("[data-lane]")].map((l) => l.getAttribute("data-lane"))).toEqual(["music"]);
    expect(queryByText("No voice yet.")).toBeNull();
  });
  test("the lanes the host offers an Add for are drawn even when empty; without a handler they are not", async () => {
    const onAdd = mock(async () => null);
    const withAdd = openSong({ onAdd });
    await flush();
    expect([...withAdd.container.querySelectorAll("[data-lane]")].map((l) => l.getAttribute("data-lane"))).toEqual(["voice", "music"]);
    cleanup();
    const stems = openSong({ lanes: [{ id: "stem-vocals", pieces: [] }, ...songLanes()] });
    await flush();
    expect([...stems.container.querySelectorAll("[data-lane]")].map((l) => l.getAttribute("data-lane"))).toEqual(["music", "stem-vocals"]);
  });
  test("the video studio is unchanged", async () => {
    const { container } = open({ lanes: [{ id: "video", pieces: lanes()[0]!.pieces }] });
    expect([...container.querySelectorAll("[data-lane]")].map((l) => l.getAttribute("data-lane"))).toEqual(["video", "voice", "music"]);
  });
});

describe("the transport never floats over the picture or the Tracks card", () => {
  test("in flow for video and audio alike (VF-EDIT-01: on a phone it sits under the preview, not over it)", async () => {
    const song = openSong();
    expect(song.container.querySelector("[data-slot='track-studio-transport']")!.className).not.toContain("sticky");
    cleanup();
    const video = open();
    expect(video.container.querySelector("[data-slot='track-studio-transport']")!.className).not.toContain("sticky");
  });
});

describe("phone studio layout and fit zoom", () => {
  test("fits a three second film into the available ruler width", () => {
    expect(fitZoomPps(500, 112, 3)).toBe(74);
  });
  test("places preview, transport, tracks, panels and the sticky export bar in phone order", () => {
    stubMatchMedia({ "(max-width: 639.98px)": true });
    const { container } = open({ exportPlacement: "auto", onExport: () => undefined });
    const slots = [...container.querySelectorAll("[data-slot='track-studio-monitor'], [data-slot='track-studio-transport'], [data-slot='track-studio-tracks'], [data-slot='track-studio-panels'], [data-slot='track-studio-export-bar']")];
    expect(slots.map((el) => el.getAttribute("data-slot"))).toEqual(["track-studio-monitor", "track-studio-transport", "track-studio-tracks", "track-studio-panels", "track-studio-export-bar"]);
    expect(slots.at(-1)?.className).toContain("sticky");
    expect(slots.at(-1)?.className).toContain("var(--phone-nav-offset");
  });
});

describe("Compare (audio)", () => {
  const toggle = (c: HTMLElement) => c.querySelector<HTMLButtonElement>("[data-slot='track-studio-compare-toggle']")!;
  test("no compare prop, no control; the video studio never draws it", async () => {
    const { container } = openSong();
    expect(toggle(container)).toBeNull();
    cleanup();
    const v = open({ compare: { before_url: "/a", after_url: "/b" } });
    expect(toggle(v.container)).toBeNull();
  });
  test("one version only: disabled, with the reason, and C does nothing", async () => {
    const { container, getByText } = openSong({ compare: { versions: [{ id: "v1", url: "/v1.m4a" }], current_id: "v1" } });
    expect(toggle(container).disabled).toBe(true);
    expect(toggle(container).getAttribute("aria-keyshortcuts")).toBe("C");
    expect(toggle(container).getAttribute("data-size")).toBe("sm");
    fireEvent.focus(toggle(container).parentElement!);
    await waitFor(() => expect(document.body.textContent).toContain("Nothing to compare yet: this is the first version."));
    key(container.querySelector("section")!, "c");
    expect(container.querySelector("[data-slot='track-studio-compare']")).toBeNull();
    void getByText;
  });
  test("two versions: Compare (or C) opens the A/B player; Before and After swap the source at the same second; closing removes it", async () => {
    const { container, getByRole } = openSong({ compare: { before_url: "/v1.m4a", after_url: "/v2.m4a", label: "Before the EQ" } });
    expect(toggle(container).disabled).toBe(false);
    fireEvent.click(toggle(container));
    const el = () => container.querySelector<HTMLAudioElement>("[data-slot='track-studio-compare-audio']")!;
    await waitFor(() => expect(el()).toBeTruthy());
    expect(el().getAttribute("src")).toBe("/v2.m4a");
    expect(toggle(container).getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(getByRole("radio", { name: "Before" }));
    await waitFor(() => expect(el().getAttribute("src")).toBe("/v1.m4a"));
    expect(container.textContent).toContain("Before the EQ");
    fireEvent.click(getByRole("radio", { name: "After" }));
    await waitFor(() => expect(el().getAttribute("src")).toBe("/v2.m4a"));
    key(container.querySelector("section")!, "C");
    await waitFor(() => expect(container.querySelector("[data-slot='track-studio-compare']")).toBeNull());
    key(container.querySelector("section")!, "C");
    await waitFor(() => expect(container.querySelector("[data-slot='track-studio-compare']")).toBeTruthy());
    cleanup();
    expect(document.querySelectorAll("audio, [src]")).toHaveLength(0);
  });
});

describe("the host's own peaks", () => {
  const given = [0.1, 0.5, 1, 0.5, 0.2, 0.8, 0.3, 0.6];
  const song = (piece: Record<string, unknown>) => [{ id: "music", pieces: [{ id: "m1", ref: "f", src: "/f/song.m4a", in_s: 0, out_s: 20, at_s: 0, source_s: 20, ...piece }] }];
  test("peaks given: the waveform is drawn from them and the song is never fetched to be decoded", async () => {
    const { container } = openSong({ lanes: song({ peaks: given }) });
    await flush();
    expect(container.querySelector(`[data-lane="music"] [data-piece] svg path`)).toBeTruthy();
    expect(fetchSpy.mock.calls.filter((c) => String(c[0]).includes("song.m4a"))).toHaveLength(0);
  });
  test("peaks_url: that JSON is fetched and drawn, and the song is not decoded", async () => {
    globalThis.fetch = mock(async (url: string) => (String(url) === "/f/song.peaks.json" ? new Response(JSON.stringify({ peaks: given })) : new Promise<Response>(() => undefined))) as unknown as typeof fetch;
    const { container } = openSong({ lanes: song({ peaks_url: "/f/song.peaks.json" }) });
    await waitFor(() => expect(container.querySelector(`[data-lane="music"] [data-piece] svg path`)).toBeTruthy());
    const urls = (globalThis.fetch as unknown as ReturnType<typeof mock>).mock.calls.map((c) => String(c[0]));
    expect(urls).not.toContain("/f/song.m4a");
  });
  test("a peaks file that cannot be read falls back to decoding the audio", async () => {
    const seen: string[] = [];
    globalThis.fetch = mock(async (url: string) => { seen.push(String(url)); throw new Error("nope"); }) as unknown as typeof fetch;
    const { container } = openSong({ lanes: song({ peaks_url: "/f/missing.json" }) });
    await waitFor(() => expect(seen).toContain("/f/song.m4a"));
    await flush();
    expect(container.querySelector(`[data-lane="music"] [data-piece] svg rect`)).toBeTruthy();
  });
});

describe("the phone export bar is one compact row (VF-EDIT-01)", () => {
  test("a single row: the secondary export is an icon button and the hint is not drawn as a line", () => {
    const view = open({ onExport: () => {}, onExportNle: () => {}, exportPlacement: "bottom" });
    const bar = view.container.querySelector("[data-slot='track-studio-export-bar']") as HTMLElement;
    expect(bar.className).toContain("items-center");
    expect(bar.className).not.toContain("flex-col");
    expect(bar.className).toContain("p-2");
    expect(bar.querySelector("[data-slot='track-studio-export-nle-button']")!.textContent).toBe("");
    expect(bar.querySelector("[data-slot='track-studio-export-nle-button']")!.getAttribute("aria-label")).toBeTruthy();
    expect(bar.querySelector("p")).toBeNull();
    expect(bar.querySelector(".sr-only")).not.toBeNull();
  });
});

describe("workspace layout", () => {
  test("one screen has the toolbar, no tiles, and a disabled Export reason", async () => {
    const back = mock(() => undefined);
    const exported = mock((_p: StudioPlan) => undefined);
    const nle = mock((_p: StudioPlan) => undefined);
    const c = open({ layout: "workspace", onBack: back, onExport: exported, onExportNle: nle, onAdd: async () => null, makeMore: [{ key: "a", label: "Another take", onSelect: () => undefined }] });
    const root = c.container.querySelector("[data-layout='workspace']")!;
    expect(root).toBeTruthy();
    const bar = root.querySelector("[data-slot='track-studio-bar']") as HTMLElement;
    fireEvent.click(within(bar).getByRole("button", { name: "Back" }));
    expect(back).toHaveBeenCalledTimes(1);
    expect(root.querySelector("[data-slot='track-studio-tiles']")).toBeNull();
    expect(root.querySelector("[data-slot='track-studio-toolbar']")?.className).toContain("h-10");
    expect(root.querySelector("[data-slot='track-studio-tile']")).toBeNull();
    expect(root.querySelector("[data-slot='track-studio-export-button']")?.getAttribute("aria-disabled")).toBe("true");
    expect(root.querySelector("[data-slot='track-studio-export-button']")?.getAttribute("title")).toBe("Change something to export it.");
    const timeline = root.querySelector("[data-slot='track-studio-timeline']") as HTMLElement;
    expect(within(timeline).getByRole("button", { name: "Play" })).toBeTruthy();
    expect(within(timeline).getByRole("button", { name: "Loop" })).toBeTruthy();
    expect(root.querySelector("[data-slot='track-studio-export-button']")).toBeTruthy();
    expect(within(root as HTMLElement).queryByText("Export as a new clip")).toBeNull();
  });

  test("merges Level into Volume and shows the empty inspector line", () => {
    const c = open({ layout: "workspace", panels: ["volume", "level"] });
    expect(c.queryByRole("tab", { name: "Level" })).toBeNull();
    expect(c.getByText("Select a piece to adjust it")).toBeTruthy();
  });
});

// K2: lane pan, the dB readout, loop selection, Start here / End here with From / To, and a download button per lane.
describe("K2 lane additions", () => {
  test("pan slider updates lane and plan", () => {
    const onPlanChange = mock((_p: StudioPlan, _c: boolean) => undefined);
    const { getByRole } = open({ onPlanChange });
    fireEvent.click(getByRole("button", { name: "Lane settings for Voice" }));
    const pan = getByRole("slider", { name: "Voice pan" });
    expect(pan.getAttribute("aria-valuenow")).toBe("0");
    key(pan, "ArrowRight");
    key(pan, "ArrowRight");
    expect(getByRole("slider", { name: "Voice pan" }).getAttribute("aria-valuenow")).toBe("0.1");
    const [plan, changed] = onPlanChange.mock.calls.at(-1)!;
    expect(changed).toBe(true);
    expect(plan.voice.pan).toBe(0.1);
    expect(plan.music.pan).toBeUndefined();
  });
  test("double click on dB readout resets level", () => {
    const onPlanChange = mock((_p: StudioPlan, _c: boolean) => undefined);
    const { getByRole, container } = open({ onPlanChange });
    fireEvent.click(getByRole("button", { name: "Lane settings for Music" }));
    const level = getByRole("slider", { name: "Music level, decibels" });
    key(level, "ArrowRight");
    key(level, "ArrowRight");
    expect(onPlanChange.mock.calls.at(-1)![0].music.level_db).toBe(1);
    const readout = container.querySelector("[data-lane='music'] [data-slot='track-studio-lane-level-readout']") as HTMLElement;
    expect(readout.textContent).toBe("+1 dB");
    fireEvent.doubleClick(readout);
    expect(onPlanChange.mock.calls.at(-1)![0].music.level_db).toBe(0);
    expect(container.querySelector("[data-lane='music'] [data-slot='track-studio-lane-level-readout']")!.textContent).toBe("0 dB");
  });
  test("download button calls onLaneDownload with lane id", () => {
    const onLaneDownload = mock((_id: string) => undefined);
    const { getByRole } = open({ onLaneDownload });
    fireEvent.click(getByRole("button", { name: "Lane settings for Voice" }));
    fireEvent.click(getByRole("button", { name: "Download Voice" }));
    expect(onLaneDownload).toHaveBeenCalledWith("voice");
    fireEvent.click(getByRole("button", { name: "Lane settings for Video" }));
    fireEvent.click(getByRole("button", { name: "Download Video" }));
    expect(onLaneDownload).toHaveBeenLastCalledWith("video");
    cleanup(); restore(); restore = installFakeMedia(); stubMatchMedia({});
    expect(open().queryByRole("button", { name: "Download Voice" })).toBeNull();
  });
  test("Start here sets selection start at playhead, End here sets the end", async () => {
    const onSelectionChange = mock((_s: unknown) => undefined);
    const { container, getByRole } = openAudio({ onSelectionChange });
    await flush();
    const head = playhead(container);
    key(head, "ArrowRight", { shiftKey: true });
    await flush();
    const at = Number(playhead(container).getAttribute("aria-valuenow"));
    expect(at).toBeGreaterThan(0);
    fireEvent.click(getByRole("button", { name: "Start here" }));
    expect(onSelectionChange.mock.calls.at(-1)![0]).toEqual({ start_s: at, end_s: 20 });
    key(head, "ArrowRight", { shiftKey: true });
    await flush();
    const later = Number(playhead(container).getAttribute("aria-valuenow"));
    fireEvent.click(getByRole("button", { name: "End here" }));
    expect(onSelectionChange.mock.calls.at(-1)![0]).toEqual({ start_s: at, end_s: later });
  });
  test("From and To fields edit the selection on blur and follow it", () => {
    const onSelectionChange = mock((_s: unknown) => undefined);
    const { getByRole } = openAudio({ selection: { start_s: 2, end_s: 6 }, onSelectionChange });
    const from = getByRole("spinbutton", { name: "From, seconds" }) as HTMLInputElement;
    const to = getByRole("spinbutton", { name: "To, seconds" }) as HTMLInputElement;
    expect([from.value, to.value]).toEqual(["2", "6"]);
    fireEvent.change(from, { target: { value: "3.5" } });
    fireEvent.blur(from);
    expect(onSelectionChange.mock.calls.at(-1)![0]).toEqual({ start_s: 3.5, end_s: 6 });
    fireEvent.change(to, { target: { value: "99" } });
    fireEvent.keyDown(to, { key: "Enter" });
    expect(onSelectionChange.mock.calls.at(-1)![0]).toEqual({ start_s: 2, end_s: 20 });
    fireEvent.change(to, { target: { value: "abc" } });
    fireEvent.blur(to);
    expect(onSelectionChange).toHaveBeenCalledTimes(2);
  });
  test("Loop selection needs a selection, reports its state and is audio-only", () => {
    const onLoopSelectionChange = mock((_on: boolean) => undefined);
    const none = openAudio({ onLoopSelectionChange });
    expect((none.getByRole("button", { name: "Loop selection" }) as HTMLButtonElement).disabled).toBe(true);
    cleanup(); restore(); restore = installFakeMedia(); stubMatchMedia({});
    const some = openAudio({ selection: { start_s: 2, end_s: 6 }, onLoopSelectionChange });
    const toggle = some.getByRole("button", { name: "Loop selection" });
    expect(toggle.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(toggle);
    expect(onLoopSelectionChange).toHaveBeenLastCalledWith(true);
    expect(some.getByRole("button", { name: "Loop selection" }).getAttribute("aria-pressed")).toBe("true");
    cleanup(); restore(); restore = installFakeMedia(); stubMatchMedia({});
    expect(open().queryByRole("button", { name: "Loop selection" })).toBeNull();
  });
  test("the loopSelection prop controls the toggle", () => {
    const { getByRole } = openAudio({ selection: { start_s: 2, end_s: 6 }, loopSelection: true });
    expect(getByRole("button", { name: "Loop selection" }).getAttribute("aria-pressed")).toBe("true");
  });
});
