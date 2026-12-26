import { afterEach, expect, test } from "bun:test";
import { cleanup, render } from "@testing-library/react";
import { CodeDiff } from "./code-diff";

afterEach(cleanup);
const lines = [{ kind: "added" as const, text: "a very long line ".repeat(20), line: 1 }];

test("a diff keeps its lines on one row by default (the code scrolls sideways)", () => {
  const view = render(<CodeDiff filename="a.ts" additions={1} deletions={0} lines={lines} />);
  expect(view.container.querySelector('[data-slot="code-diff"] .whitespace-pre')).not.toBeNull();
  expect(view.container.querySelector('[data-wrap]')).toBeNull();
});

test("wrap folds long lines onto the next row instead of scrolling", () => {
  const view = render(<CodeDiff filename="a.ts" additions={1} deletions={0} lines={lines} wrap />);
  const row = view.container.querySelector('[data-slot="code-diff"] [data-wrap]');
  expect(row).not.toBeNull();
  expect(row?.className).toContain("whitespace-pre-wrap");
  expect(row?.className).toContain("break-words");
  expect(view.container.querySelector('[data-slot="code-diff"] .whitespace-pre')).toBeNull();
});
