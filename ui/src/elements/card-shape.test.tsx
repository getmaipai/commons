// One shape for the cards of a run: the card radius token on each, and a fill width so a column of them lines up.
import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, render } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ChangedFiles } from "./changed-files";
import { EmptyState, EmptyStateGreeting } from "./empty-state";
import { TerminalBlock } from "./terminal-block";

afterEach(cleanup);
const slot = (root: HTMLElement, name: string) => root.querySelector(`[data-slot="${name}"]`)!.className;

describe("run cards", () => {
  test("every card of a run takes the card radius token", () => {
    for (const file of ["terminal-block", "changed-files", "approval-card", "code-diff", "question-flow", "task-card"]) {
      expect(readFileSync(join(import.meta.dir, `${file}.tsx`), "utf8")).toContain("rounded-[var(--radius-card)]");
    }
  });
  test("output and changed files fill the column when asked", () => {
    const a = render(<><TerminalBlock command="bun test" lines={["ok"]} done width="fill" /><ChangedFiles files={[{ path: "a.ts", additions: 1, deletions: 0 }]} width="fill" /></>);
    for (const name of ["terminal-block", "changed-files"]) expect(slot(a.container, name)).toContain("max-w-none");
  });
  test("a finished run holds no empty room under its output", () => {
    const done = render(<TerminalBlock command="bun test" lines={["ok"]} done />);
    expect(done.container.innerHTML).not.toContain("min-h-[8.5rem]");
  });
});

describe("new-chat greeting", () => {
  test("a page-sized greeting takes the composer's width and balances its lines", () => {
    const view = render(<EmptyState><EmptyStateGreeting size="lg">Hello again, Sage. What shall we explore?</EmptyStateGreeting></EmptyState>);
    expect(slot(view.container, "empty-state")).toContain("has-[[data-size=lg]]:max-w-[40rem]");
    expect(slot(view.container, "empty-state-greeting")).toContain("text-balance");
  });
});
