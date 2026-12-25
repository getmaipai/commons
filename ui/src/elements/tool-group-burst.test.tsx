import { afterEach, describe, expect, test } from "bun:test"
import { cleanup, fireEvent, render } from "@testing-library/react"
import { ToolGroup, summarizeTools, type ToolGroupItem } from "./tool-group"

afterEach(cleanup)

const items: ToolGroupItem[] = [
  { id: "1", kind: "read", label: "src/a.ts" },
  { id: "2", kind: "read", label: "src/b.ts" },
  { id: "3", kind: "command", label: "bun test" },
  { id: "4", kind: "command", label: "git status" },
]

describe("ToolGroup", () => {
  test("summarizes a burst by kind", () => {
    expect(summarizeTools(items)).toBe("Read 2 files, ran 2 commands")
    expect(summarizeTools([{ id: "x", kind: "read", label: "a" }])).toBe("Read 1 file")
    expect(summarizeTools([{ id: "x", kind: "edit", label: "a" }, { id: "y", kind: "search", label: "q" }])).toBe("Edited 1 file, searched 1 time")
  })
  test("is collapsed by default and expands on click", () => {
    const { container, getByRole } = render(<ToolGroup variant="burst" items={items} />)
    const btn = getByRole("button", { name: /Read 2 files, ran 2 commands/ })
    expect(btn.getAttribute("aria-expanded")).toBe("false")
    expect(container.querySelectorAll('[data-slot="tool-group-item"]').length).toBe(0)
    fireEvent.click(btn)
    expect(btn.getAttribute("aria-expanded")).toBe("true")
    expect(container.querySelectorAll('[data-slot="tool-group-item"]').length).toBe(4)
  })
  test("defaultOpen and a failed item are marked", () => {
    const { container } = render(<ToolGroup variant="burst" defaultOpen items={[{ id: "1", kind: "command", label: "bun test", state: "failed" }]} />)
    expect(container.querySelector('[data-slot="tool-group-item"]')!.getAttribute("data-state")).toBe("failed")
  })
})
