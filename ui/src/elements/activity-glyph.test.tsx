import { afterEach, describe, expect, test } from "bun:test"
import { cleanup, render } from "@testing-library/react"
import { ActivityGlyph, activityGlyphVariants } from "./activity-glyph"

afterEach(cleanup)

describe("ActivityGlyph", () => {
  test("ships three variants through a registry that can grow to fourteen", () => {
    expect(Object.keys(activityGlyphVariants)).toEqual(["dots", "ring", "bars"])
  })
  test("each variant renders a 16px decorative glyph", () => {
    for (const variant of ["dots", "ring", "bars"] as const) {
      const { container, unmount } = render(<ActivityGlyph variant={variant} />)
      const el = container.querySelector('[data-slot="activity-glyph"]') as HTMLElement
      expect(el.getAttribute("data-variant")).toBe(variant)
      expect(el.getAttribute("aria-hidden")).toBe("true")
      unmount()
    }
  })
  test("a labelled glyph is exposed to assistive tech; idle stops motion", () => {
    const { container } = render(<ActivityGlyph label="Working" idle />)
    const el = container.querySelector('[data-slot="activity-glyph"]') as HTMLElement
    expect(el.getAttribute("role")).toBe("img")
    expect(el.getAttribute("aria-label")).toBe("Working")
    expect(el.getAttribute("data-idle")).toBe("true")
  })
})
