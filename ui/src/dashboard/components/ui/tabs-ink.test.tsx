import { afterEach, describe, expect, test } from "bun:test"
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react"
import { Tabs, TabsList, TabsTrigger } from "./tabs"

afterEach(() => {
  cleanup()
  document.documentElement.removeAttribute("data-ease-motion")
})

describe("TabsList ink", () => {
  test("measures and follows the active tab while reserving bold label width", async () => {
    const { getByRole, getByText } = render(
      <Tabs defaultValue="browse">
        <TabsList variant="ink" aria-label="Mode">
          <TabsTrigger value="browse">Browse</TabsTrigger>
          <TabsTrigger value="create">Create</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
        </TabsList>
      </Tabs>,
    )
    const list = getByRole("tablist", { name: "Mode" })
    const tabEls = list.querySelectorAll<HTMLElement>("[role=tab]")
    Object.defineProperties(tabEls[0], { offsetLeft: { value: 12 }, offsetWidth: { value: 64 } })
    Object.defineProperties(tabEls[1], { offsetLeft: { value: 80 }, offsetWidth: { value: 72 } })
    Object.defineProperties(tabEls[2], { offsetLeft: { value: 156 }, offsetWidth: { value: 80 } })
    window.dispatchEvent(new Event("resize"))
    await waitFor(() => {
      expect(list.style.getPropertyValue("--ink-x")).toBe("12px")
      expect(list.style.getPropertyValue("--ink-w")).toBe("64px")
    })
    expect(list.className).toContain("h-[var(--ctl-l)]")
    const active = getByRole("tab", { name: "Browse" })
    expect(active.className).toContain("font-semibold")
    expect(active.querySelector("[aria-hidden='true']")).toBeTruthy()
    fireEvent.click(getByRole("tab", { name: "Create" }))
    const create = getByRole("tab", { name: "Create" })
    await waitFor(() => {
      expect(create.getAttribute("aria-selected")).toBe("true")
      expect(list.style.getPropertyValue("--ink-x")).toBe("80px")
      expect(list.style.getPropertyValue("--ink-w")).toBe("72px")
    })
    expect(getByText("Create", { selector: "[aria-hidden='true']" })).toBeTruthy()
  })

  test("ArrowRight selects the next tab with Base UI activateOnFocus", async () => {
    const { getByRole } = render(
      <Tabs defaultValue="browse">
        <TabsList variant="ink" aria-label="Mode" activateOnFocus>
          <TabsTrigger value="browse">Browse</TabsTrigger>
          <TabsTrigger value="create">Create</TabsTrigger>
        </TabsList>
      </Tabs>,
    )
    const list = getByRole("tablist", { name: "Mode" })
    list.focus()
    fireEvent.keyDown(list, { key: "ArrowRight" })
    await waitFor(() => expect(getByRole("tab", { name: "Create" }).getAttribute("aria-selected")).toBe("true"))
    await waitFor(() => expect(list.style.getPropertyValue("--ink-x")).toBe("0px"))
  })

  // A switch is one pill inside its track: no underline, and the trigger paints no second pill or ring outside it.
  test("draws one pill: no underline, and a trigger the height of the track", () => {
    const { getByRole } = render(
      <Tabs defaultValue="one"><TabsList variant="ink" aria-label="Mode"><TabsTrigger value="one">One</TabsTrigger><TabsTrigger value="two">Two</TabsTrigger></TabsList></Tabs>,
    )
    expect(getByRole("tablist").querySelector("[data-slot='tabs-ink']")?.children.length).toBe(0)
    const active = getByRole("tab", { name: "One" })
    expect(active.className).toContain("group-data-[variant=ink]/tabs-list:h-full")
    expect(active.className).not.toContain("group-data-[variant=ink]/tabs-list:data-active:bg-[var(--chip-press)]")
  })

  test("disables ink transition for reduced motion", () => {
    document.documentElement.setAttribute("data-ease-motion", "calm")
    const { getByRole } = render(
      <Tabs defaultValue="one"><TabsList variant="ink" aria-label="Mode">
        <TabsTrigger value="one">One</TabsTrigger>
        <TabsTrigger value="two">Two</TabsTrigger>
      </TabsList></Tabs>,
    )
    const ink = getByRole("tablist").querySelector("[data-slot='tabs-ink']")
    expect(ink?.className).toContain("motion-reduce:transition-none")
    expect(ink?.className).toContain("[[html[data-ease-motion=calm]_&]]:transition-none")
  })
})
