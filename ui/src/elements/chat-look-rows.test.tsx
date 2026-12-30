import { afterEach, describe, expect, test } from "bun:test"
import { cleanup, render } from "@testing-library/react"
import { InlineDiff } from "./inline-diff"
import { ReasoningRoot, ReasoningTrigger, thoughtProcessLabel } from "./reasoning"
import { RunningLine } from "./running-line"
import { ToolFallbackRoot, ToolFallbackTrigger } from "./tool-fallback.aui"

afterEach(cleanup)

describe("chat look rows", () => {
  const row = (name: string, status?: Parameters<typeof ToolFallbackTrigger>[0]["status"]) =>
    render(<ToolFallbackRoot><ToolFallbackTrigger variant="row" toolName={name} status={status} /></ToolFallbackRoot>).container

  test("a tool row is a closed, quiet line with the tool's own glyph and words", () => {
    const c = row("web_search")
    const trigger = c.querySelector('[data-slot="tool-fallback-trigger"]') as HTMLElement
    expect(trigger.getAttribute("aria-expanded")).toBe("false")
    expect(trigger.getAttribute("data-variant")).toBe("row")
    expect(trigger.getAttribute("data-kind")).toBe("web")
    expect(trigger.textContent).toBe("Web search")
  })

  test("a command row is monospace and a failed row says Failed", () => {
    const c = row("run_command", { type: "incomplete", reason: "error" })
    expect(c.querySelector('[data-slot="tool-fallback-trigger-label"]')?.className).toContain("font-mono")
    expect(c.querySelector('[data-slot="tool-fallback-failed"]')?.textContent).toBe("Failed")
  })

  test("the thought line has no brain mark and reads Thought process", () => {
    const { container } = render(<ReasoningRoot variant="line"><ReasoningTrigger label={thoughtProcessLabel()} /></ReasoningRoot>)
    expect(container.querySelector('[data-slot="reasoning-root"]')?.getAttribute("data-variant")).toBe("line")
    expect(container.querySelector('[data-slot="reasoning-trigger-icon"]')?.getAttribute("class")).toContain("group-data-[variant=line]/reasoning-root:hidden")
    expect(container.textContent).toBe("Thought process")
    expect(thoughtProcessLabel(125)).toBe("Thought process, 2 min")
    expect(thoughtProcessLabel(7)).toBe("Thought process, 7s")
  })

  test("the working line takes the accent, keeps quiet words out of the live region and separates its step", () => {
    const { container } = render(<RunningLine tone="accent" word="Pondering…" announce="Thinking" action="Reading files" elapsedSeconds={3} />)
    const word = container.querySelector('[data-slot="running-line-word"]') as HTMLElement
    expect(word.getAttribute("aria-hidden")).toBe("true")
    expect(word.className).toContain("text-primary")
    expect(word.className).toContain("motion-reduce:animate-none")
    expect(container.querySelector(".sr-only")?.textContent).toBe("Thinking")
    expect(container.querySelector('[data-slot="running-line-sep"]')?.textContent).toBe("·")
  })

  test("an inline diff can fold long lines", () => {
    const { container } = render(<InlineDiff wrap path="a.ts" patch={"+const a = 1"} />)
    const line = container.querySelector('[data-slot="inline-diff-line"]') as HTMLElement
    expect(line.className).toContain("whitespace-pre-wrap")
    expect(line.className).not.toMatch(/whitespace-pre(\s|$)/)
  })
})
