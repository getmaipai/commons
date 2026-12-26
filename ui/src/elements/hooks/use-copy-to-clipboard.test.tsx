import { afterEach, beforeEach, expect, mock, test } from "bun:test";
import { act, cleanup, renderHook } from "@testing-library/react";
import { useCopyToClipboard } from "./use-copy-to-clipboard";

const realSetTimeout = globalThis.setTimeout;
const realClearTimeout = globalThis.clearTimeout;
let pending: Map<number, () => void>;
let nextId: number;

beforeEach(() => {
  pending = new Map();
  nextId = 1;
  globalThis.setTimeout = ((fn: () => void) => {
    const id = nextId++;
    pending.set(id, fn);
    return id;
  }) as unknown as typeof setTimeout;
  globalThis.clearTimeout = ((id: number) => {
    pending.delete(id);
  }) as unknown as typeof clearTimeout;
  Object.defineProperty(globalThis.navigator, "clipboard", { value: { writeText: mock(() => Promise.resolve()) }, configurable: true });
});

afterEach(() => {
  cleanup();
  globalThis.setTimeout = realSetTimeout;
  globalThis.clearTimeout = realClearTimeout;
});

test("unmounting clears the pending reset timer", async () => {
  const view = renderHook(() => useCopyToClipboard());
  await act(async () => view.result.current.copyToClipboard("a"));
  expect(pending.size).toBe(1);
  view.unmount();
  expect(pending.size).toBe(0);
});

test("a second copy replaces the earlier timer instead of stacking one", async () => {
  const view = renderHook(() => useCopyToClipboard());
  await act(async () => view.result.current.copyToClipboard("a"));
  await act(async () => view.result.current.copyToClipboard("b"));
  expect(pending.size).toBe(1);
});
