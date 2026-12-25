import { afterEach, expect, test } from "bun:test"
import { cleanup, render } from "@testing-library/react"
import { ProKitShowcase } from "./ProKitShowcase"

afterEach(cleanup)

test("the Pro kit story renders all five Elements", () => {
  const { container } = render(<ProKitShowcase />)
  for (const slot of ["activity-glyph", "running-line", "tool-group-burst", "inline-diff", "status-footer"]) expect(container.querySelector(`[data-slot="${slot}"]`)).toBeTruthy()
})
