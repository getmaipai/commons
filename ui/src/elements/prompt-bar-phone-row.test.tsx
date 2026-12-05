import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { cleanup, render } from "@testing-library/react";
import { stubMatchMedia } from "../../tests/stubMatchMedia";
import { SplitViewLayoutContext } from "../primitives/SplitView";
import { PromptBar } from "./prompt-bar";

const realMatchMedia = window.matchMedia;
const chips = ["Length", "Shape", "Look", "Camera", "Sound", "More"].map((label, index) => ({
  id: `chip-${index}`,
  label,
  value: "default",
  onValueChange: () => {},
  options: [{ value: "default", label: "Default" }],
}));

beforeEach(() => stubMatchMedia({ "(max-width: 639.98px)": true }));
afterEach(() => { cleanup(); window.matchMedia = realMatchMedia; });

describe("PromptBar phone chip row", () => {
  test("dock places every chip in one snapped scroller below the text and submit outside", () => {
    const view = render(<SplitViewLayoutContext.Provider value="stacked"><PromptBar placement="panel" label="Describe" value="A fox" onValueChange={() => {}} onSubmit={() => {}} chips={chips} /></SplitViewLayoutContext.Provider>);
    const row = view.container.querySelector('[data-slot="composer-chips"]')!;
    expect(row.getAttribute("data-layout")).toBe("scroll-row");
    expect(row.className).toContain("overflow-x-auto");
    expect(row.className).toContain("snap-x");
    expect(row.querySelectorAll(".snap-start")).toHaveLength(chips.length);
    expect(row.querySelectorAll("button")).toHaveLength(chips.length);
    expect(view.getByRole("button", { name: "Make" }).closest('[data-slot="composer-chips"]')).toBeNull();
    expect(view.container.querySelector('[data-mode="dock"]')?.className).toContain("bottom-[calc(var(--phone-nav-offset,0px)+8px)]");
  });
});
