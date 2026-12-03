import { describe, expect, test } from "bun:test"
import { readdirSync, readFileSync, statSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { join, relative, sep } from "node:path"

// SCROLL-AXIS-K1. CSS computes `overflow-y` to `auto` whenever `overflow-x` is `auto` or `scroll`, so a sideways-scrolling
// row that is a pixel taller than its box (focus ring, shadow, rounded chip) scrolls up and down. Every line that sets
// `overflow-x-auto` or `overflow-x-scroll` must also set an `overflow-y-` utility on the same line. Mirrors Home's
// frontend/src/dev/scrollAxisLints.test.ts. Comment lines are skipped.

const SRC = fileURLToPath(new URL(".", import.meta.url))

// `file` is a path under ui/src, or a directory prefix ending in "/". Every entry must still be needed.
const ALLOW: { file: string; reason: string }[] = [
  { file: "ui/table.tsx", reason: "Table wrapper with natural height: a fixed y-hidden would clip row focus rings and cell content." },
  { file: "dashboard/components/ui/table.tsx", reason: "Table wrapper with natural height: a fixed y-hidden would clip row focus rings and cell content." },
  { file: "dashboard/components/tables/", reason: "Dashboard demo tables with natural height, no fixed box." },
  { file: "dashboard/components/dashboards/modern/", reason: "Dashboard demo table wrappers with natural height, no fixed box." },
  { file: "primitives/ArticleView.tsx", reason: "Article table wrapper with natural height, no fixed box." },
  { file: "elements/markdown-text.tsx", reason: "Markdown pre blocks and tables with natural height, no fixed box." },
  { file: "elements/shiki-highlighter.tsx", reason: "Shiki pre block with natural height, no fixed box." },
  { file: "elements/code-view.tsx", reason: "Code body with natural height, no fixed box." },
  { file: "elements/code-runner.tsx", reason: "Output pre block with natural height, no fixed box." },
  { file: "elements/math-block.tsx", reason: "Inline math expression with natural height, no fixed box." },
  { file: "elements/mermaid-diagram.tsx", reason: "Mermaid source and rendered svg with natural height, no fixed box." },
  { file: "elements/flow-graph.tsx", reason: "Flow graph card with natural height; the svg sizes it." },
  { file: "elements/equalizer.tsx", reason: "Vertical-mode band grid with natural height; clipping would shave slider focus rings." },
]

const isComment = (line: string) => /^\s*(\/\/|\/\*|\*)/.test(line)
const needsAxis = (line: string) => /overflow-x-(auto|scroll)/.test(line) && !/overflow-y-/.test(line) && !isComment(line)
const matches = (entry: string, file: string) => (entry.endsWith("/") ? file.startsWith(entry) : file === entry)

export function scrollAxisFindings(files: Record<string, string>): { file: string; line: number; text: string }[] {
  const out: { file: string; line: number; text: string }[] = []
  for (const [file, src] of Object.entries(files)) {
    src.split("\n").forEach((text, i) => {
      if (needsAxis(text)) out.push({ file, line: i + 1, text: text.trim().slice(0, 120) })
    })
  }
  return out
}

function walk(dir: string, out: Record<string, string> = {}): Record<string, string> {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name)
    if (statSync(full).isDirectory()) walk(full, out)
    else if (name.endsWith(".tsx") && !name.endsWith(".test.tsx")) out[relative(SRC, full).split(sep).join("/")] = readFileSync(full, "utf8")
  }
  return out
}

describe("scroll axis lint", () => {
  const all = scrollAxisFindings(walk(SRC))

  test("every sideways-scrolling line also sets an overflow-y utility", () => {
    const bad = all.filter((f) => !ALLOW.some((a) => matches(a.file, f.file))).map((f) => `${f.file}:${f.line}: ${f.text}`)
    expect(bad, `Add overflow-y-hidden (or lg:overflow-y-visible) beside overflow-x-auto, or list the file in ALLOW with a reason:\n${bad.join("\n")}`).toEqual([])
  })

  test("every ALLOW entry is still needed and says why", () => {
    for (const entry of ALLOW) {
      expect(entry.reason.length, entry.file).toBeGreaterThanOrEqual(20)
      expect(all.some((f) => matches(entry.file, f.file)), `stale ALLOW entry: ${entry.file}`).toBe(true)
    }
  })

  test("the scanner flags a bare row, passes a paired one, and skips comments", () => {
    expect(scrollAxisFindings({ "a.tsx": '<div className="flex overflow-x-auto" />' })).toHaveLength(1)
    expect(scrollAxisFindings({ "a.tsx": '<div className="flex overflow-x-scroll" />' })).toHaveLength(1)
    expect(scrollAxisFindings({ "a.tsx": '<div className="overflow-x-auto overflow-y-hidden lg:overflow-visible" />' })).toEqual([])
    expect(scrollAxisFindings({ "a.tsx": "// overflow-x-auto computes overflow-y to auto" })).toEqual([])
    expect(scrollAxisFindings({ "a.tsx": '\n<i className="overflow-x-auto" />' })[0]).toMatchObject({ file: "a.tsx", line: 2 })
  })
})
