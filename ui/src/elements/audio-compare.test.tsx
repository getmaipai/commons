import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { AudioCompare } from "./audio-compare";
import { clockOf, flush, installFakeMedia, playLog, setClock } from "../../tests/fakeMedia";

let restore: () => void;
beforeEach(() => { restore = installFakeMedia(); });
afterEach(() => { cleanup(); restore(); });

const a = { url: "/take-a.mp3", label: "Take 1", peaks: [0.2, 0.8, 0.5, 1, 0.3, 0.6] };
const b = { url: "/take-b.mp3", label: "Take 2" };
const audioOf = (root: HTMLElement) => root.querySelector("audio") as HTMLAudioElement;

describe("AudioCompare", () => {
  test("switching sides keeps currentTime", async () => {
    const { getByRole, container } = render(<AudioCompare a={a} b={b} />);
    await flush();
    const el = audioOf(container);
    expect(el.getAttribute("src")).toBe("/take-a.mp3");
    setClock(el, 4.5);
    fireEvent.click(getByRole("radio", { name: "Take 2" }));
    await flush();
    expect(el.getAttribute("src")).toBe("/take-b.mp3");
    expect(clockOf(el)).toBe(4.5);
    expect(getByRole("radio", { name: "Take 2" }).getAttribute("aria-checked")).toBe("true");
  });

  test("plays while switching if playing", async () => {
    const { getByRole, container } = render(<AudioCompare a={a} b={b} />);
    await flush();
    const el = audioOf(container);
    fireEvent.click(getByRole("button", { name: "Play" }));
    expect(el.paused).toBe(false);
    setClock(el, 2);
    playLog.length = 0;
    fireEvent.click(getByRole("radio", { name: "Take 2" }));
    await flush();
    expect(playLog).toContain(el);
    expect(el.paused).toBe(false);
    expect(clockOf(el)).toBe(2);
  });

  test("stays paused while switching if paused", async () => {
    const { getByRole, container } = render(<AudioCompare a={a} b={b} />);
    await flush();
    const el = audioOf(container);
    fireEvent.click(getByRole("radio", { name: "Take 2" }));
    await flush();
    expect(el.paused).toBe(true);
  });

  test("radiogroup is keyboard operable", async () => {
    const seen: string[] = [];
    const { getByRole } = render(<AudioCompare a={a} b={b} onSideChange={(s) => seen.push(s)} />);
    await flush();
    const group = getByRole("radiogroup");
    const one = getByRole("radio", { name: "Take 1" });
    const two = getByRole("radio", { name: "Take 2" });
    expect(group.getAttribute("aria-label")).toBeTruthy();
    expect(one.getAttribute("tabindex")).toBe("0");
    expect(two.getAttribute("tabindex")).toBe("-1");
    fireEvent.keyDown(one, { key: "ArrowRight" });
    expect(seen).toEqual(["b"]);
    expect(two.getAttribute("aria-checked")).toBe("true");
    expect(document.activeElement).toBe(two);
    fireEvent.keyDown(two, { key: "ArrowLeft" });
    expect(seen).toEqual(["b", "a"]);
    expect(one.getAttribute("aria-checked")).toBe("true");
    // A radio is a native button, so Enter and Space click it.
    expect(one.tagName).toBe("BUTTON");
  });

  test("actions slot renders", () => {
    const { getByText, container } = render(<AudioCompare a={a} b={b} actions={<button type="button">Save as a new version</button>} />);
    const slot = container.querySelector('[data-slot="audio-compare-actions"]')!;
    expect(slot.contains(getByText("Save as a new version"))).toBe(true);
  });

  test("a controlled side follows the prop", async () => {
    const { getByRole, rerender, container } = render(<AudioCompare a={a} b={b} side="a" />);
    await flush();
    fireEvent.click(getByRole("radio", { name: "Take 2" }));
    expect(getByRole("radio", { name: "Take 1" }).getAttribute("aria-checked")).toBe("true");
    rerender(<AudioCompare a={a} b={b} side="b" />);
    await flush();
    expect(audioOf(container).getAttribute("src")).toBe("/take-b.mp3");
  });

  test("the prefer button shows only with onPrefer and marks the heard side", () => {
    const none = render(<AudioCompare a={a} b={b} />);
    expect(none.queryByRole("button", { name: "Mark as preferred" })).toBeNull();
    cleanup();
    const picked: string[] = [];
    const { getByRole } = render(<AudioCompare a={a} b={b} onPrefer={(s) => picked.push(s)} preferred="b" />);
    const btn = getByRole("button", { name: "Mark as preferred" });
    expect(btn.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(btn);
    expect(picked).toEqual(["a"]);
    // The preferred side's radio also says so in its name.
    fireEvent.click(getByRole("radio", { name: "Take 2 Preferred" }));
    expect(getByRole("button", { name: "Mark as preferred" }).getAttribute("aria-pressed")).toBe("true");
  });

  test("draws the waveform of the heard side with a playhead", async () => {
    const { container, getByRole } = render(<AudioCompare a={a} b={b} />);
    await flush();
    expect(container.querySelectorAll('[data-slot="audio-compare-bar"]').length).toBeGreaterThan(0);
    expect(getByRole("slider", { name: "Playhead" })).toBeTruthy();
    cleanup();
    const bare = render(<AudioCompare a={a} b={b} side="b" />);
    expect(bare.container.querySelectorAll('[data-slot="audio-compare-bar"]').length).toBe(0);
  });

  test("pauses and removes its source on unmount", async () => {
    const { getByRole, container, unmount } = render(<AudioCompare a={a} b={b} />);
    await flush();
    const el = audioOf(container);
    fireEvent.click(getByRole("button", { name: "Play" }));
    unmount();
    expect(el.paused).toBe(true);
    expect(el.hasAttribute("src")).toBe(false);
  });
});
