import { afterEach, describe, expect, mock, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { Player } from "@/kit/primitives/Player";

afterEach(cleanup);

function setup(props: Partial<Parameters<typeof Player>[0]> = {}) {
  const view = render(<Player src="/fixture-a" title="Fixture" {...props} />);
  const el = fakeMedia(view.container.querySelector("[data-slot=player-media]") as HTMLMediaElement);
  return { ...view, el };
}

function fakeMedia(el: HTMLMediaElement) {
  let paused = true;
  Object.defineProperty(el, "duration", { configurable: true, value: 120 });
  Object.defineProperty(el, "paused", { configurable: true, get: () => paused });
  el.play = mock(() => { paused = false; el.dispatchEvent(new Event("play")); return Promise.resolve(); });
  el.pause = mock(() => { paused = true; el.dispatchEvent(new Event("pause")); });
  return el;
}

describe("Player extras", () => {
  test("uses remembered channel rate, changes only channel memory, and applies it after source metadata", async () => {
    const onChannelRateChange = mock(() => {});
    const onRateChange = mock(() => {});
    const view = render(<Player src="/fixture-a" title="Fixture" channelId="one" rate={1.25} channelRates={{ one: 1.5 }} rateVariant="chips" onChannelRateChange={onChannelRateChange} onRateChange={onRateChange} />);
    const el = fakeMedia(view.container.querySelector("[data-slot=player-media]") as HTMLMediaElement);
    expect(el.playbackRate).toBe(1.5);
    fireEvent.loadedMetadata(el);
    expect(el.playbackRate).toBe(1.5);
    fireEvent.click(view.getByRole("button", { name: "Playback speed: 1.5x" }));
    fireEvent.click(await view.findByRole("button", { name: "1.25x" }));
    expect(onChannelRateChange).toHaveBeenCalledWith("one", 1.25);
    expect(onRateChange).not.toHaveBeenCalled();
    view.rerender(<Player src="/fixture-b" title="Fixture" channelId="two" rate={1.75} channelRates={{ one: 1.25 }} onChannelRateChange={onChannelRateChange} onRateChange={onRateChange} />);
    expect(el.playbackRate).toBe(1.75);
    fireEvent.loadedMetadata(el);
    expect(el.playbackRate).toBe(1.75);
  });

  test("video screen lock makes controls inert and requires the overlay unlock", () => {
    const view = setup({ screenLock: true });
    fireEvent.click(view.getByRole("button", { name: "Lock screen" }));
    const controls = view.container.querySelector("[data-slot=player-controls]")!;
    expect(controls.hasAttribute("inert")).toBe(true);
    const unlock = view.getByRole("button", { name: "Unlock" });
    expect(unlock).toBeTruthy();
    fireEvent.keyDown(view.container.querySelector("[data-slot=player]")!, { key: " " });
    expect(view.el.play).not.toHaveBeenCalled();
    fireEvent.click(unlock);
    expect(controls.hasAttribute("inert")).toBe(false);
  });

  test("background audio resumes only a browser pause shortly after hiding", () => {
    const { el } = setup({ backgroundAudio: true });
    act(() => { void el.play(); });
    Object.defineProperty(document, "visibilityState", { configurable: true, value: "hidden" });
    act(() => fireEvent(document, new Event("visibilitychange")));
    act(() => { el.pause(); });
    expect(el.play).toHaveBeenCalledTimes(2);
  });

  test("background audio does nothing when playback was already paused at hide", () => {
    const { el } = setup({ backgroundAudio: true });
    Object.defineProperty(document, "visibilityState", { configurable: true, value: "hidden" });
    act(() => fireEvent(document, new Event("visibilitychange")));
    act(() => { el.pause(); });
    expect(el.play).not.toHaveBeenCalled();
  });

  test("without a channel or rate, loading metadata leaves the speed alone", () => {
    const { el } = setup();
    el.playbackRate = 1.5;
    fireEvent.loadedMetadata(el);
    expect(el.playbackRate).toBe(1.5);
  });

  test("locked overlays are inert", () => {
    const view = setup({ screenLock: true, resumeFrom: 60 });
    fireEvent.click(view.getByRole("button", { name: "Lock screen" }));
    expect(view.container.querySelector("[data-slot=player-overlays]")!.hasAttribute("inert")).toBe(true);
  });

  test("background audio resumes once per hidden period and not after a second", () => {
    const { el } = setup({ backgroundAudio: true });
    const hide = () => {
      Object.defineProperty(document, "visibilityState", { configurable: true, value: "hidden" });
      act(() => { fireEvent(document, new Event("visibilitychange")); });
    };
    act(() => { void el.play(); });
    hide();
    act(() => { el.pause(); });
    act(() => { el.pause(); });
    expect(el.play).toHaveBeenCalledTimes(2);
    act(() => { void el.play(); });
    hide();
    const now = Date.now;
    Date.now = () => now() + 1500;
    try { act(() => { el.pause(); }); } finally { Date.now = now; }
    expect(el.play).toHaveBeenCalledTimes(3);
  });

  test("background audio leaves a Media Session pause paused", () => {
    const handlers: Record<string, () => void> = {};
    const original = Object.getOwnPropertyDescriptor(navigator, "mediaSession");
    Object.defineProperty(navigator, "mediaSession", { configurable: true, value: { setActionHandler: (a: string, h: () => void) => { handlers[a] = h; }, setPositionState: () => {}, metadata: null, playbackState: "none" } });
    try {
      const { el } = setup({ backgroundAudio: true });
      act(() => { void el.play(); });
      Object.defineProperty(document, "visibilityState", { configurable: true, value: "hidden" });
      act(() => { fireEvent(document, new Event("visibilitychange")); });
      act(() => { handlers.pause!(); });
      expect(el.play).toHaveBeenCalledTimes(1);
    } finally {
      if (original) Object.defineProperty(navigator, "mediaSession", original);
      else delete (navigator as unknown as Record<string, unknown>).mediaSession;
    }
  });
});
