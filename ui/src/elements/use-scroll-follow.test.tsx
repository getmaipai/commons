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
  test("Jump to latest fades in and out, and not when motion is reduced", () => {
    render(<Harness />);
    const c = jumpButton().className;
    for (const part of ["transition-[opacity,display]", "transition-discrete", "starting:opacity-0", "[&[hidden]]:opacity-0", "motion-reduce:transition-none"]) expect(c).toContain(part);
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

  test("Jump to latest ends within 12 px of the bottom when the height grows between click and the frame", async () => {
    render(<Harness />);
    const el = document.querySelector('[data-slot="aui_thread-viewport"]') as HTMLElement;
    const g = geometry(el);
    el.scrollTo = ((o: ScrollToOptions) => { g.top = Math.min(o.top ?? 0, g.height - 600); }) as typeof el.scrollTo;
    act(() => scrollTo(el, g, 300));
    expect(jumpButton().hidden).toBe(false);
    expect(jumpButton().textContent).toContain("Jump to latest");
    act(() => { fireEvent.click(jumpButton()); });
    g.height += 250; // content grows after the click, before the frame
    await act(async () => { await new Promise((r) => setTimeout(r, 200)); });
    expect(g.height - 600 - g.top).toBeLessThanOrEqual(12);
  });
  test("Jump to latest never calls scrollIntoView", async () => {
    render(<Harness />);
    const el = document.querySelector('[data-slot="aui_thread-viewport"]') as HTMLElement;
    const g = geometry(el);
    let into = 0;
    const proto = Element.prototype as { scrollIntoView?: () => void };
    const original = proto.scrollIntoView;
    proto.scrollIntoView = () => { into++; };
    act(() => scrollTo(el, g, 300));
    act(() => { fireEvent.click(jumpButton()); });
    await act(async () => { await new Promise((r) => setTimeout(r, 150)); });
    proto.scrollIntoView = original;
    expect(into).toBe(0);
  });
  test("the Jump button is a solid pill with a border", () => {
    render(<Harness />);
    expect(jumpButton().className).toMatch(/rounded-full/);
    expect(jumpButton().className).toMatch(/bg-background/);
    expect(jumpButton().className).toMatch(/\bborder\b/);
  });
});

// A long reply: following stops with its first line at the top, while it streams and when it finishes.
describe("Thread followLimit reply-start", () => {
  const run: ChatModelAdapter = { async *run() { yield { content: [{ type: "text" as const, text: "A long reply" }] }; await new Promise(() => {}); } };
  function Held() {
    const runtime = useLocalRuntime(run);
    return <AssistantRuntimeProvider runtime={runtime}><Thread autoFocus={false} components={{ viewport: { turnAnchor: "bottom", followLimit: "reply-start" } }} /></AssistantRuntimeProvider>;
  }
  const REPLY_AT = 900; // where the reply's first line sits in the scrolled content
  async function setup() {
    render(<Held />);
    const el = document.querySelector('[data-slot="aui_thread-viewport"]') as HTMLElement;
    const g = geometry(el);
    g.height = 700; g.top = 100;
    const input = document.querySelector("textarea")!;
    await act(async () => { fireEvent.change(input, { target: { value: "Tell me a lot" } }); });
    await act(async () => { fireEvent.keyDown(input, { key: "Enter" }); await new Promise((r) => setTimeout(r, 20)); });
    const reply = document.querySelector('[data-slot="aui_assistant-message-root"]') as HTMLElement;
    el.getBoundingClientRect = () => ({ top: 0 }) as DOMRect;
    reply.getBoundingClientRect = () => ({ top: REPLY_AT - g.top }) as DOMRect;
    return { el, g };
  }
  test("follows while the reply fits, then holds its first line at the top", async () => {
    const { el, g } = await setup();
    await grow(el, g, 300);
    expect(g.top).toBe(400);
    await grow(el, g, 800);
    expect(g.top).toBe(REPLY_AT - 8);
    expect(jumpButton().hidden).toBe(false);
    await grow(el, g, 800);
    expect(g.top).toBe(REPLY_AT - 8);
  });
  test("a reader who goes to the end is not pulled back up", async () => {
    const { el, g } = await setup();
    await grow(el, g, 1300);
    g.top = g.height - 600;
    act(() => { fireEvent.scroll(el); });
    await grow(el, g, 100);
    expect(g.top).toBe(g.height - 600);
  });
});
