import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { RightPane } from "./right-pane";

afterEach(cleanup);
const pane = (onWidthChange?: (px: number | null) => void) => <RightPane open pinned onOpenChange={() => {}} onPinnedChange={() => {}} companionTab={{ id: "a", label: "A", content: "x" }} activeTab="a" onActiveTabChange={() => {}} avatar={null} pinLabel="Pin" closeLabel="Close" label="Folder" resizeLabel="Resize" {...(onWidthChange ? { onWidthChange } : {})} />;

describe("resizing the right pane", () => {
  test("no handle unless the host asks for it", () => {
    render(pane());
    expect(document.querySelector('[data-slot="right-pane-resize"]')).toBeNull();
  });
  test("dragging the edge left widens, arrows nudge, and a double-click asks for the default", () => {
    Object.defineProperty(window, "innerWidth", { value: 1600, configurable: true });
    const got: (number | null)[] = [];
    render(pane((px) => got.push(px)));
    const grip = document.querySelector('[data-slot="right-pane-resize"]')!;
    const aside = grip.parentElement!;
    aside.getBoundingClientRect = () => ({ width: 400 }) as DOMRect;
    fireEvent.pointerDown(grip, { clientX: 1000 });
    fireEvent.pointerMove(window, { clientX: 900 });
    fireEvent.pointerUp(window);
    fireEvent.pointerMove(window, { clientX: 100 });
    fireEvent.keyDown(grip, { key: "ArrowRight" });
    fireEvent.keyDown(grip, { key: "ArrowLeft" });
    fireEvent.doubleClick(grip);
    expect(got).toEqual([500, 368, 432, null]);
  });
});
