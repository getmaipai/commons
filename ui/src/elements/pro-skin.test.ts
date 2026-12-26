import { describe, expect, test } from "bun:test"
import { readFileSync } from "node:fs"

const css = readFileSync(new URL("../tokens.css", import.meta.url), "utf8")
const SKIN = 'html[data-skin="pro"], [data-skin="pro"]'
const SKIN_DARK = 'html[data-skin="pro"].dark, .dark [data-skin="pro"], [data-skin="pro"].dark'
const block = (sel: string) => {
  const esc = sel.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  return new RegExp(`(?:^|\\n)${esc}\\s*\\{([^}]*)\\}`).exec(css)?.[1] ?? ""
}
const val = (body: string, name: string) => new RegExp(`(?:^|\\n)\\s*${name}:\\s*([^;]+);`).exec(body)?.[1]?.trim()

describe("Pro skin (data-skin=pro)", () => {
  const light = block(SKIN)
  const dark = block(SKIN_DARK)
  test("spacing grid, three text sizes, two weights, radius, hairline", () => {
    expect(val(light, "--pro-space")).toBe("4px")
    expect(val(light, "--pro-text-sm")).toBe("11px")
    expect(val(light, "--pro-text-body")).toBe("13px")
    expect(val(light, "--pro-text-lg")).toBe("15px")
    expect(val(light, "--pro-weight-regular")).toBe("400")
    expect(val(light, "--pro-weight-medium")).toBe("500")
    expect(val(light, "--pro-radius")).toBe("8px")
    expect(val(light, "--pro-radius-lg")).toBe("12px")
    expect(val(light, "--pro-hairline-width")).toBe("1px")
    expect(val(light, "--pro-icon-size")).toBe("16px")
    expect(val(light, "--pro-icon-stroke")).toBe("1.5")
    expect(val(light, "--pro-font-mono")).toContain("ui-monospace")
  })
  test("one accent per theme, light and dark both define it", () => {
    expect(val(light, "--pro-accent")).toBeTruthy()
    expect(val(dark, "--pro-accent")).toBeTruthy()
    expect(val(dark, "--pro-hairline")).toBeTruthy()
    expect(val(dark, "--pro-surface")).toBeTruthy()
  })
  test("no gradients or shadows on pro controls", () => {
    const pro = css.slice(css.indexOf("PRO-SKIN-01"))
    expect(pro).toContain('[data-slot="pro-control"]')
    expect(/gradient|box-shadow:\s*[0-9]/.test(pro)).toBe(false)
  })
})
