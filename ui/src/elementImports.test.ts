import { describe, expect, test } from "bun:test"
import { readdirSync, readFileSync, statSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { join, relative, sep } from "node:path"

const SRC = fileURLToPath(new URL(".", import.meta.url))

function walk(dir: string, out: Record<string, string> = {}): Record<string, string> {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name)
    if (statSync(full).isDirectory()) walk(full, out)
    else if (/\.(?:ts|tsx)$/.test(name) && !/\.test\.(?:ts|tsx)$/.test(name)) {
      out[relative(SRC, full).split(sep).join("/")] = readFileSync(full, "utf8")
    }
  }
  return out
}

export function elementImportFindings(files: Record<string, string>): string[] {
  const findings: string[] = []
  const importPattern = /\b(?:from\s*|import\s*\()(["'])(@\/[^"']+)\1/g
  for (const [file, source] of Object.entries(files)) {
    if (!file.startsWith("elements/")) continue
    for (const match of source.matchAll(importPattern)) {
      const specifier = match[2]
      if (specifier && !specifier.startsWith("@/kit/") && !specifier.startsWith("@/elements/")) {
        findings.push(`${file}: ${specifier}`)
      }
    }
  }
  return findings
}

describe("element import lint", () => {
  test("elements use only consumer-resolvable kit aliases", () => {
    const bad = elementImportFindings(walk(join(SRC, "elements")))
    expect(bad, `Use only @/kit/* or @/elements/* in elements; Home resolves those aliases for the kit:\n${bad.join("\n")}`).toEqual([])
  })

  test("the scanner rejects dashboard, hooks and other aliases", () => {
    expect(elementImportFindings({
      "elements/example.tsx": [
        'import x from "@/dashboard/components/ui/tabs"',
        'import y from "@/hooks/useBreakpoint"',
        'import z from "@/other/module"',
        'import good from "@/kit/ui/tabs"',
        'import alsoGood from "@/elements/ui/sheet"',
      ].join("\n"),
    })).toEqual([
      "elements/example.tsx: @/dashboard/components/ui/tabs",
      "elements/example.tsx: @/hooks/useBreakpoint",
      "elements/example.tsx: @/other/module",
    ])
  })
})
