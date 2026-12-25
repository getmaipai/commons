import { afterEach, describe, expect, test } from "bun:test"
import { cleanup, render } from "@testing-library/react"
import { StatusFooter } from "./status-footer"

afterEach(cleanup)

describe("StatusFooter", () => {
  const props = { permissionMode: "Ask first", filesChanged: 3, model: "coder-max", contextPercent: 42, repo: "home", branch: "main" }
  test("shows every fact in order", () => {
    const { container } = render(<StatusFooter {...props} />)
    const slots = [...container.querySelectorAll("[data-fact]")].map((e) => e.getAttribute("data-fact"))
    expect(slots).toEqual(["permission", "files", "model", "context", "repo", "branch"])
    expect(container.textContent).toContain("Ask first")
    expect(container.textContent).toContain("coder-max")
    expect(container.textContent).toContain("42%")
  })
  test("context bar exposes a clamped progressbar value and warns near full", () => {
    const { getByRole, rerender } = render(<StatusFooter {...props} contextPercent={140} />)
    const bar = getByRole("progressbar")
    expect(bar.getAttribute("aria-valuenow")).toBe("100")
    expect(bar.getAttribute("data-level")).toBe("high")
    rerender(<StatusFooter {...props} contextPercent={10} />)
    expect(getByRole("progressbar").getAttribute("data-level")).toBe("ok")
  })
  test("omitted facts are left out, no placeholders", () => {
    const { container } = render(<StatusFooter model="m" />)
    expect([...container.querySelectorAll("[data-fact]")].map((e) => e.getAttribute("data-fact"))).toEqual(["model"])
  })
})
