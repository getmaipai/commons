import { afterEach, describe, expect, test } from "bun:test"
import { cleanup, render } from "@testing-library/react"
import { InlineDiff, parseInlineDiff } from "./inline-diff"

afterEach(cleanup)

const patch = "@@ -1,2 +1,2 @@\n keep\n-old\n+new\n"

describe("InlineDiff", () => {
  test("parses added, removed and context lines with counts", () => {
    const p = parseInlineDiff(patch)
    expect(p.additions).toBe(1)
    expect(p.deletions).toBe(1)
    expect(p.lines.map((l) => l.kind)).toEqual(["hunk", "context", "del", "add"])
  })
  test("renders path, mono counts and colored line kinds", () => {
    const { container } = render(<InlineDiff path="src/a.ts" patch={patch} />)
    expect(container.textContent).toContain("src/a.ts")
    expect(container.querySelector('[data-slot="inline-diff-stat"]')!.textContent).toBe("+1 -1")
    expect(container.querySelectorAll('[data-kind="add"]').length).toBe(1)
    expect(container.querySelectorAll('[data-kind="del"]').length).toBe(1)
    expect(container.querySelector('[data-slot="inline-diff"]')!.className).toContain("font-mono")
  })
  test("maxLines truncates and says how many are hidden", () => {
    const { container } = render(<InlineDiff path="a" patch={patch} maxLines={2} />)
    expect(container.querySelectorAll('[data-slot="inline-diff-line"]').length).toBe(2)
    expect(container.querySelector('[data-slot="inline-diff-more"]')!.textContent).toContain("2")
  })
})

test("the diff sits on the card surface", () => {
  const { container } = render(<InlineDiff path="a.ts" patch={"@@ -1 +1 @@\n-a\n+b"} />);
  expect(container.querySelector("[data-slot=inline-diff]")?.className).toContain("bg-card");
});
