import { afterEach, expect, test } from "bun:test";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { RightPane } from "./right-pane";

afterEach(cleanup);

test("overflow tabs move into More while the selected tab remains visible", () => {
  const view = render(<RightPane {...props({ tabs: [{ id: "tasks", label: "Tasks", content: "Tasks body" }, { id: "history", label: "History", content: "History body" }], activeTab: "history", overflowTabs: ["tasks", "history"] })} />);
  expect(view.getByRole("tab", { name: "Chat" })).toBeTruthy();
  expect(view.getByRole("tab", { name: "History" })).toBeTruthy();
  expect(view.getByRole("button", { name: "More" })).toBeTruthy();
});

test("tabs remain inline by default", () => {
  const view = render(<RightPane {...props({ tabs: [{ id: "tasks", label: "Tasks", content: "Tasks body" }] })} />);
  expect(view.getByRole("tab", { name: "Tasks" })).toBeTruthy();
  expect(view.queryByRole("button", { name: "More" })).toBeNull();
});

const props = (overrides: Partial<React.ComponentProps<typeof RightPane>> = {}) => ({
  open: true,
  onOpenChange: () => {},
  pinned: false,
  onPinnedChange: () => {},
  companionTab: { id: "companion", label: "Chat", content: <p>Chat body</p> },
  activeTab: "companion",
  onActiveTabChange: () => {},
  avatar: <span>Avatar slot</span>,
  pinLabel: "Pin pane",
  closeLabel: "Close pane",
  label: "Companion pane",
  ...overrides,
});

test("companion tab stays first and header actions precede the avatar", () => {
  const view = render(<RightPane {...props({ tabs: [{ id: "details", label: "Details", content: <p>Details body</p> }], headerActions: <span>Header action</span> })} />);
  const triggers = view.getAllByRole("tab");
  expect(triggers.map((tab) => tab.textContent)).toEqual(["Chat", "Details"]);
  const action = view.getByText("Header action");
  const avatar = view.getByText("Avatar slot");
  expect(action.compareDocumentPosition(avatar) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(view.getByRole("button", { name: "Pin pane" })).toBeTruthy();
  expect(view.getByRole("button", { name: "Close pane" })).toBeTruthy();
});

test("missing active tab falls back to companion; pin and close call handlers", async () => {
  const changes: unknown[] = [];
  const view = render(<RightPane {...props({ tabs: [], activeTab: "gone", onActiveTabChange: (id) => changes.push(id), onPinnedChange: (pinned) => changes.push(pinned), onOpenChange: (open) => changes.push(open) })} />);
  expect(view.getByRole("tab", { name: "Chat" }).getAttribute("data-state")).toBe("active");
  await waitFor(() => expect(changes).toContain("companion"));
  fireEvent.click(view.getByRole("button", { name: "Pin pane" }));
  fireEvent.click(view.getByRole("button", { name: "Close pane" }));
  expect(changes).toContain(true);
  expect(changes).toContain(false);
});

test("phone breakpoint renders the kit sheet variant", async () => {
  const oldWidth = window.innerWidth;
  const calls: boolean[] = [];
  Object.defineProperty(window, "innerWidth", { configurable: true, value: 600 });
  window.dispatchEvent(new Event("resize"));
  const view = render(<RightPane {...props({ onOpenChange: (open) => calls.push(open) })} />);
  await waitFor(() => expect(document.querySelector('[role="dialog"]')).toBeTruthy());
  const dialog = document.querySelector('[role="dialog"]');
  expect(dialog).toBeTruthy();
  fireEvent.keyDown(dialog!, { key: "Escape" });
  await waitFor(() => expect(calls).toContain(false));
  view.unmount();
  Object.defineProperty(window, "innerWidth", { configurable: true, value: oldWidth });
  window.dispatchEvent(new Event("resize"));
});

test("desktop: a pinned pane sits in flow, an unpinned one floats with a backdrop that closes it", () => {
  const calls: boolean[] = [];
  const pinned = render(<RightPane {...props({ pinned: true })} />);
  expect(document.querySelector('[data-slot="right-pane"][data-pinned]')).toBeTruthy();
  expect(document.querySelector('[data-slot="right-pane-backdrop"]')).toBeNull();
  pinned.unmount();
  const floating = render(<RightPane {...props({ onOpenChange: (open) => calls.push(open) })} />);
  const backdrop = document.querySelector('[data-slot="right-pane-backdrop"]') as HTMLElement;
  expect(backdrop).toBeTruthy();
  fireEvent.click(backdrop);
  fireEvent.keyDown(document, { key: "Escape" });
  expect(calls).toEqual([false, false]);
  floating.unmount();
});

test("a closed desktop pane draws nothing", () => {
  const view = render(<RightPane {...props({ open: false })} />);
  expect(view.container.querySelector('[data-slot="right-pane"]')).toBeNull();
});

test("the header row ends with pin, close, then the avatar, and shares the page bar's height", () => {
  const view = render(<RightPane {...props({ headerActions: <span>Header action</span> })} />);
  const header = view.container.querySelector("header")!;
  expect(header.className).toContain("h-14");
  const order = [...header.querySelectorAll("button, span")].map((node) => node.getAttribute("aria-label") ?? node.textContent);
  expect(order.indexOf("Header action")).toBeLessThan(order.indexOf("Pin pane"));
  expect(order.indexOf("Pin pane")).toBeLessThan(order.indexOf("Close pane"));
  expect(order.indexOf("Close pane")).toBeLessThan(order.indexOf("Avatar slot"));
});

test("the active tab is scrolled into view on first render and whenever it changes, so large text never hides it", () => {
  const spy: { el: Element | null }[] = [];
  const original = Element.prototype.scrollIntoView;
  Element.prototype.scrollIntoView = function scroll(this: Element) { spy.push({ el: this }); };
  try {
    const tabs = [{ id: "a", label: "Activity", content: <p>A</p> }, { id: "f", label: "Files", content: <p>F</p> }, { id: "c", label: "Customize", content: <p>C</p> }];
    const view = render(<RightPane {...props({ tabs, activeTab: "companion" })} />);
    expect(spy.length).toBeGreaterThan(0);
    expect(spy[spy.length - 1]!.el!.getAttribute("aria-selected")).toBe("true");
    expect(spy[spy.length - 1]!.el!.textContent).toBe("Chat");
    spy.length = 0;
    view.rerender(<RightPane {...props({ tabs, activeTab: "c" })} />);
    expect(spy.length).toBeGreaterThan(0);
    expect(spy[spy.length - 1]!.el!.textContent).toBe("Customize");
    expect(spy[spy.length - 1]!.el!.getAttribute("aria-selected")).toBe("true");
  } finally { Element.prototype.scrollIntoView = original; }
});

test("the pane is 22rem by default and a width prop widens it through one token", () => {
  const narrow = render(<RightPane {...props({ pinned: true })} />);
  const aside = narrow.container.querySelector("aside") as HTMLElement;
  expect(aside.className).toContain("w-[var(--right-pane-width,22rem)]");
  expect(aside.style.getPropertyValue("--right-pane-width")).toBe("");
  cleanup();
  const wide = render(<RightPane {...props({ pinned: true, width: "25rem" })} />);
  expect((wide.container.querySelector("aside") as HTMLElement).style.getPropertyValue("--right-pane-width")).toBe("25rem");
});

test("phoneFullScreen: on a phone the pane is a full-screen sheet with a labeled Close, safe-area padding and 44px targets", () => {
  const width = window.innerWidth;
  Object.defineProperty(window, "innerWidth", { value: 375, configurable: true, writable: true });
  try {
    const onOpenChange = (() => { calls.push("closed"); }) as (open: boolean) => void;
    const calls: string[] = [];
    const view = render(<RightPane {...props({ phoneFullScreen: true, onOpenChange, tabs: [{ id: "tasks", label: "Tasks", content: "Tasks body" }] })} />);
    const sheet = document.querySelector('[data-slot="sheet-content"]') as HTMLElement;
    expect(sheet.className).toContain("w-screen");
    expect(sheet.className).toContain("h-dvh");
    expect(sheet.innerHTML).toContain("env(safe-area-inset-top)");
    expect(sheet.innerHTML).toContain("env(safe-area-inset-bottom)");
    expect(view.getByRole("tab", { name: "Tasks" }).className).toContain("min-h-11");
    const close = view.getByRole("button", { name: "Close pane" });
    expect(close.textContent).toContain("Close");
    expect(close.className).toContain("min-h-11");
    fireEvent.click(close);
    expect(calls).toEqual(["closed"]);
  } finally { Object.defineProperty(window, "innerWidth", { value: width, configurable: true, writable: true }); }
});

test("without phoneFullScreen the phone sheet stays as it was", () => {
  const width = window.innerWidth;
  Object.defineProperty(window, "innerWidth", { value: 375, configurable: true, writable: true });
  try {
    render(<RightPane {...props()} />);
    const sheet = document.querySelector('[data-slot="sheet-content"]') as HTMLElement;
    expect(sheet.className).not.toContain("w-screen");
  } finally { Object.defineProperty(window, "innerWidth", { value: width, configurable: true, writable: true }); }
});
