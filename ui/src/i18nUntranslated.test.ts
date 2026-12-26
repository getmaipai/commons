import { describe, expect, test } from "bun:test"
import { readFileSync } from "node:fs"
import { fileURLToPath } from "node:url"

// Guard for the Spanish catalog: the number of untranslated strings may not grow, and the ceiling must
// be lowered as translations land. Parses the source .po (multi-line msgid and msgstr included).

const FILE = "locales/es/messages.po"
const PATH = fileURLToPath(new URL("../" + FILE, import.meta.url))

// Today's exact count of Spanish entries with an empty msgstr. Lower it when you translate more.
const CEILING = 1052
const SLACK = 25

const unquote = (line: string): string => line.slice(line.indexOf('"') + 1, line.lastIndexOf('"'))

export const countSpanish = (text: string): { total: number; empty: number } => {
  let total = 0
  let empty = 0
  for (const block of text.split(/\n\s*\n/)) {
    let id = ""
    let str = ""
    let part: "id" | "str" | null = null
    for (const line of block.split("\n")) {
      if (line.startsWith("msgid ")) { part = "id"; id = unquote(line) }
      else if (line.startsWith("msgstr")) { part = "str"; str = unquote(line) }
      else if (line.startsWith('"')) { if (part === "id") id += unquote(line); else if (part === "str") str += unquote(line) }
      else if (!line.startsWith("#")) part = null
    }
    if (!id) continue // header block or no entry
    total++
    if (str === "") empty++
  }
  return { total, empty }
}

describe("Spanish catalog coverage", () => {
  const { total, empty } = countSpanish(readFileSync(PATH, "utf8"))

  test("the parser reads multi-line msgstr", () => {
    const sample = 'msgid ""\nmsgstr ""\n"Language: es\\n"\n\nmsgid "a"\nmsgstr ""\n"uno "\n"dos"\n\nmsgid "b"\nmsgstr ""\n'
    expect(countSpanish(sample)).toEqual({ total: 2, empty: 1 })
  })

  test("no new Spanish string is left without a translation", () => {
    expect(total).toBeGreaterThan(0)
    expect(empty, `${empty} Spanish strings have no translation, up from ${CEILING}. Translate the new strings in ui/${FILE}, or lower the ceiling when you translate more.`).toBeLessThanOrEqual(CEILING)
  })

  test("the ceiling follows the real count down", () => {
    expect(CEILING - empty, `Lower the ceiling to ${empty} in ui/src/i18nUntranslated.test.ts (${total} strings, ${empty} untranslated).`).toBeLessThanOrEqual(SLACK)
  })
})
