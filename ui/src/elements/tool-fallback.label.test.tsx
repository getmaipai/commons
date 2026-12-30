import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, render } from "@testing-library/react";
import { ToolFallback } from "./tool-fallback.aui";

afterEach(cleanup);

describe("row variant with the host's own words", () => {
  test("the label is drawn as given, not title-cased from the tool name", () => {
    const { container } = render(<ToolFallback.Root><ToolFallback.Trigger variant="row" toolName="read" label="src/notes/sort_notes.test.ts" /></ToolFallback.Root>);
    expect(container.querySelector("[data-slot=tool-fallback-trigger-label]")?.textContent).toBe("src/notes/sort_notes.test.ts");
    expect(container.querySelector("[data-slot=tool-fallback-trigger]")?.getAttribute("data-kind")).toBe("read");
  });
  test("a row with nothing to open has no button and no chevron", () => {
    const { container } = render(<ToolFallback.Trigger variant="row" toolName="search" label="Searched sortNotes: 3 matches" expandable={false} />);
    expect(container.querySelector("button")).toBeNull();
    expect(container.querySelector("[data-slot=tool-fallback-trigger-chevron]")).toBeNull();
    expect(container.textContent).toBe("Searched sortNotes: 3 matches");
  });
});
