import { afterEach, describe, expect, mock, test } from "bun:test";
import { cleanup, render } from "@testing-library/react";
import { TerminalView, type TerminalLink } from "./terminal-view";

afterEach(cleanup);

type FakeTerminal = {
  options: Record<string, unknown>;
  cols: number;
  rows: number;
  written: string[];
  opened: HTMLElement | null;
  addons: unknown[];
  listeners: Array<(data: string) => void>;
  disposed: boolean;
  onData(listener: (data: string) => void): { dispose(): void };
  write(data: string | Uint8Array): void;
  open(parent: HTMLElement): void;
  loadAddon(addon: unknown): void;
  dispose(): void;
};

const made: FakeTerminal[] = [];
const addons: FakeFitAddon[] = [];

class FakeFitAddon {
  fitCalls = 0;
  activated: FakeTerminal | null = null;
  disposed = false;
  activate(term: FakeTerminal) { this.activated = term; }
  fit() { this.fitCalls += 1; }
  dispose() { this.disposed = true; }
}

mock.module("@xterm/xterm", () => ({
  Terminal: class {
    options: Record<string, unknown>;
    cols = 96;
    rows = 24;
    written: string[] = [];
    opened: HTMLElement | null = null;
    listeners: Array<(data: string) => void> = [];
    addons: unknown[] = [];
    disposed = false;
    constructor(options: Record<string, unknown>) {
      this.options = options;
      made.push(this as unknown as FakeTerminal);
    }
    onData(listener: (data: string) => void) {
      this.listeners.push(listener);
      return { dispose: () => { this.listeners = this.listeners.filter((l) => l !== listener); } };
    }
    write(data: string | Uint8Array) { this.written.push(typeof data === "string" ? data : new TextDecoder().decode(data)); }
    open(parent: HTMLElement) { this.opened = parent; }
    loadAddon(addon: unknown) { this.addons.push(addon); }
    dispose() { this.disposed = true; }
  },
}));
mock.module("@xterm/addon-fit", () => ({
  FitAddon: class extends FakeFitAddon {
    constructor() {
      super();
      addons.push(this);
    }
  },
}));

function makeLink() {
  const resizes: Array<[number, number]> = [];
  const typed: string[] = [];
  let sink: ((chunk: string | Uint8Array) => void) | undefined;
  let unsubscribed = false;
  const link: TerminalLink = {
    write: (data) => typed.push(data),
    resize: (cols, rows) => resizes.push([cols, rows]),
    subscribe: (onData) => {
      sink = onData;
      return () => { unsubscribed = true; };
    },
  };
  return {
    link,
    resizes,
    typed,
    get unsubscribed() { return unsubscribed; },
    emit(chunk: string | Uint8Array) { sink?.(chunk); },
  };
}

describe("TerminalView", () => {
  test("names its group and shows the status when there is one", () => {
    const view = render(<TerminalView link={null} label="Session" status="Connecting" />);
    const group = view.getByRole("group", { name: "Session" });
    expect(group.getAttribute("data-slot")).toBe("terminal-view");
    expect(view.getByRole("status").textContent).toBe("Connecting");
    cleanup();
    const quiet = render(<TerminalView link={null} label="Session" />);
    expect(quiet.queryByRole("status")).toBeNull();
  });

  test("opens a terminal into the host, fits it, and reports the size on open", () => {
    const session = makeLink();
    const view = render(<TerminalView link={session.link} label="Session" />);
    const term = made[made.length - 1]!;
    const host = view.container.querySelector('[data-slot="terminal-view-host"]') as HTMLElement;
    expect(term.opened).toBe(host);
    expect(term.options.convertEol).toBe(true);
    expect(session.resizes).toEqual([[96, 24]]);
    const addon = addons[addons.length - 1]!;
    expect(term.addons).toContain(addon);
    expect(addon.fitCalls).toBeGreaterThanOrEqual(1);
  });

  test("writes the link's output into the terminal", () => {
    const session = makeLink();
    render(<TerminalView link={session.link} label="Session" />);
    const term = made[made.length - 1]!;
    session.emit("hello\r\n");
    session.emit(new Uint8Array([104, 105]));
    expect(term.written).toEqual(["hello\r\n", "hi"]);
  });

  test("sends what the person types to the link", () => {
    const session = makeLink();
    render(<TerminalView link={session.link} label="Session" />);
    const term = made[made.length - 1]!;
    term.listeners.forEach((listener) => listener("ls\r"));
    expect(session.typed).toEqual(["ls\r"]);
  });

  test("a resize of the container refits and re-reports the size", () => {
    let callback: ResizeObserverCallback | undefined;
    class Watcher {
      observed: Element[] = [];
      disconnected = false;
      constructor(cb: ResizeObserverCallback) { callback = cb; }
      observe(target: Element) { this.observed.push(target); }
      unobserve() {}
      disconnect() { this.disconnected = true; }
    }
    const previous = globalThis.ResizeObserver;
    globalThis.ResizeObserver = Watcher as unknown as typeof ResizeObserver;
    const session = makeLink();
    render(<TerminalView link={session.link} label="Session" />);
    const host = document.querySelector('[data-slot="terminal-view-host"]');
    expect(host).toBeTruthy();
    const before = session.resizes.length;
    callback?.([{ contentRect: { width: 640, height: 320 } as DOMRectReadOnly } as ResizeObserverEntry], {} as ResizeObserver);
    expect(session.resizes.length).toBe(before + 1);
    expect(addons[addons.length - 1]!.fitCalls).toBeGreaterThan(1);
    cleanup();
    globalThis.ResizeObserver = previous;
  });

  test("unmount unsubscribes and disposes the terminal", () => {
    const session = makeLink();
    const view = render(<TerminalView link={session.link} label="Session" />);
    const term = made[made.length - 1]!;
    view.unmount();
    expect(session.unsubscribed).toBe(true);
    expect(term.disposed).toBe(true);
    expect(addons[addons.length - 1]!.disposed).toBe(true);
  });

  test("no link makes no terminal", () => {
    const before = made.length;
    render(<TerminalView link={null} label="Session" />);
    expect(made.length).toBe(before);
  });
});