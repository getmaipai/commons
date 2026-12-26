import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, render } from "@testing-library/react";
import { CodeDiff, type DiffLine } from "./code-diff";

afterEach(cleanup);

const LINES: DiffLine[] = [
  { kind: "context", text: "one", line: 10 },
  { kind: "removed", text: "two", line: 11 },
  { kind: "added", text: "three", line: 11 },
];
const draw = (props: Record<string, unknown> = {}) =>
  render(<CodeDiff filename="a.ts" additions={1} deletions={1} lines={LINES} {...props} />);

describe("CodeDiff renderLineNote", () => {
  test("asks for each line with the path, line number and side", () => {
    const seen: unknown[] = [];
    draw({ renderLineNote: (l: unknown) => { seen.push(l); return null; } });
    expect(seen).toEqual([
      { path: "a.ts", line: 10, side: "new" },
      { path: "a.ts", line: 11, side: "old" },
      { path: "a.ts", line: 11, side: "new" },
    ]);
  });

  test("renders a full-width row right under the line that returned something", () => {
    const { container } = draw({
      renderLineNote: (l: { line: number; side: string }) => (l.side === "old" ? <span data-note>note {l.line}</span> : null),
    });
    const note = container.querySelector("[data-slot='code-diff-line-note']") as HTMLElement;
    expect(note.textContent).toBe("note 11");
    expect(note.previousElementSibling?.textContent).toContain("two");
    expect(note.nextElementSibling?.textContent).toContain("three");
    expect(container.querySelectorAll("[data-slot='code-diff-line-note']").length).toBe(1);
  });

  test("without the prop the markup is identical to a returns-nothing callback", () => {
    const a = draw();
    const without = a.container.innerHTML;
    cleanup();
    const b = draw({ renderLineNote: () => null });
    expect(b.container.innerHTML).toBe(without);
    expect(without).not.toContain("code-diff-line-note");
  });
});
