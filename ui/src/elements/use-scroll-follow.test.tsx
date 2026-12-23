import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { AssistantRuntimeProvider, useLocalRuntime, type ChatModelAdapter } from "@assistant-ui/react";
import { Thread } from "./thread.aui";

afterEach(cleanup);

const adapter: ChatModelAdapter = { async run() { return { content: [{ type: "text", text: "ok" }] }; } };
function Harness() {
  const runtime = useLocalRuntime(adapter, { initialMessages: [{ role: "user", content: [{ type: "text", text: "Hi" }] }, { role: "assistant", content: [{ type: "text", text: "Hello" }] }] });
  return <AssistantRuntimeProvider runtime={runtime}><Thread autoFocus={false} /></AssistantRuntimeProvider>;
}

// happy-dom has no layout: give the viewport a fixed geometry.
function geometry(el: HTMLElement) {
  const g = { height: 2000, top: 1400 };
  Object.defineProperty(el, "clientHeight", { configurable: true, get: () => 600 });
  Object.defineProperty(el, "scrollHeight", { configurable: true, get: () => g.height });
  Object.defineProperty(el, "scrollTop", { configurable: true, get: () => g.top, set: (v: number) => { g.top = Math.min(v, g.height - 600); } });
  return g;
}
const scrollTo = (el: HTMLElement, g: { top: number }, distance: number) => { g.top = 2000 - 600 - distance; fireEvent.scroll(el); };
const grow = async (el: HTMLElement, g: { height: number }, by: number) => {
  g.height += by;
  const p = document.createElement("p");
  p.textContent = "more";
  await act(async () => { el.appendChild(p); await Promise.resolve(); });
};
const jumpButton = () => document.querySelector('[data-slot="aui_jump-to-latest"]') as HTMLElement;

describe("Thread follow rules", () => {
  test("starts at the bottom with the jump button hidden", () => {
    render(<Harness />);
    expect(jumpButton().hidden).toBe(true);
  });
  test("scrolling up more than 48 px shows Jump to latest, within 12 px hides it", () => {
    render(<Harness />);
    const el = document.querySelector('[data-slot="aui_thread-viewport"]') as HTMLElement;
    const g = geometry(el);
    act(() => scrollTo(el, g, 30));
    expect(jumpButton().hidden).toBe(true);
    act(() => scrollTo(el, g, 60));
    expect(jumpButton().hidden).toBe(false);
    act(() => scrollTo(el, g, 30));
    expect(jumpButton().hidden).toBe(false);
    act(() => scrollTo(el, g, 10));
    expect(jumpButton().hidden).toBe(true);
  });
  test("growth keeps the view at the end while following and leaves it when scrolled up", async () => {
    render(<Harness />);
    const el = document.querySelector('[data-slot="aui_thread-viewport"]') as HTMLElement;
    const g = geometry(el);
    act(() => scrollTo(el, g, 0));
    await grow(el, g, 100);
    expect(g.top).toBe(g.height - 600);
    act(() => scrollTo(el, g, 200));
    const before = g.top;
    await grow(el, g, 100);
    expect(g.top).toBe(before);
    expect(jumpButton().hidden).toBe(false);
  });
  test("prepending older messages keeps the scroll anchor", async () => {
    render(<Harness />);
    const el = document.querySelector('[data-slot="aui_thread-viewport"]') as HTMLElement;
    const g = geometry(el);
    await grow(el, g, 0);
    act(() => scrollTo(el, g, 200));
    const before = g.top;
    g.height += 300;
    const older = document.createElement("div");
    older.setAttribute("data-message-id", "older");
    const first = el.querySelector("[data-message-id]") as HTMLElement;
    await act(async () => { first.parentElement!.insertBefore(older, first); await Promise.resolve(); });
    expect(g.top).toBe(before + 300);
  });
});
