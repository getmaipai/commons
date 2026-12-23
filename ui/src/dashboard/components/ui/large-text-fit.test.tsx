// Large-text fit (kit 0.5.1003): jsdom cannot measure layout, so these assert
// the classes that keep controls inside a 375 px card and a phone sheet.
import { afterEach, describe, expect, test } from "bun:test"
import { cleanup, fireEvent, render } from "@testing-library/react"
import { Item, ItemActions } from "./item"
import { Dialog, DialogContent, DialogFooter } from "./dialog"
import { SettingRow } from "@/kit/settings/SettingRow"
import type { MergedSetting } from "@/kit/settings/groupSettings"

afterEach(cleanup)

const classes = (el: Element | null) => (el?.className ?? "").split(/\s+/)

describe("ItemActions", () => {
  test("outside a setting row it is unchanged", () => {
    const view = render(<ItemActions>x</ItemActions>)
    const c = classes(view.container.querySelector("[data-slot=item-actions]"))
    expect(c).not.toContain("max-w-full")
  })

  test("in a setting row it still sits at the end and still shrinks", () => {
    const view = render(<Item size="setting"><ItemActions>x</ItemActions></Item>)
    const c = classes(view.container.querySelector("[data-slot=item-actions]"))
    expect(c).toContain("ml-auto")
    expect(c).toContain("min-w-0")
    expect(c).toContain("max-w-full")
    expect(c).toContain("shrink")
    expect(c).not.toContain("shrink-0")
  })
})

describe("setting select trigger", () => {
  const setting: MergedSetting = {
    def: { key: "x.mode", scope: "household", selector: "select", range: { options: ["a", "b"] }, default: "a", label: "Mode", help: "", level: "basic", secret: false, lives_in: "household.x", honoured_by: ["home"] },
    resolved: { key: "x.mode", value: "a", source: "default", label: "Mode", level: "basic", secret: false },
  }
  test("is capped at the row width and truncates its value", () => {
    const view = render(<SettingRow setting={setting} onChange={async () => true} onReset={() => {}} />)
    const trigger = view.container.querySelector("[data-slot=select-trigger]")
    expect(classes(trigger)).toContain("max-w-full")
    expect(classes(trigger)).toContain("min-w-0")
    expect(trigger?.className).toContain("*:data-[slot=select-value]:truncate")
  })
})

describe("phone sheet dialog", () => {
  test("the sheet scrolls within 90dvh and the footer sticks to its bottom", () => {
    render(<Dialog open><DialogContent><DialogFooter><button>Cancel</button></DialogFooter></DialogContent></Dialog>)
    const sheet = classes(document.body.querySelector("[data-slot=dialog-content]"))
    expect(sheet).toContain("max-sm:overflow-y-auto")
    expect(sheet).toContain("max-sm:max-h-[90dvh]")
    const footer = classes(document.body.querySelector("[data-slot=dialog-footer]"))
    expect(footer).toContain("max-sm:sticky")
    expect(footer).toContain("max-sm:bottom-0")
    expect(footer).toContain("max-sm:bg-popover")
    expect(footer).toContain("max-sm:pt-2")
  })

  test("the setting choice dialog's Cancel sits inside the sticky footer", () => {
    const key = "x.freq"
    const choice: MergedSetting = {
      def: { key, scope: "household", selector: "select", range: { options: ["a", "b", "c", "d", "e"] }, default: "a", label: "Freq", help: "", level: "basic", secret: false, lives_in: "household.x", honoured_by: ["home"] },
      resolved: { key, value: "a", source: "default", label: "Freq", level: "basic", secret: false },
    }
    const view = render(<SettingRow setting={choice} onChange={async () => true} onReset={() => {}} />)
    fireEvent.click(view.getByRole("button", { name: "Change Freq" }))
    const cancel = view.getByRole("button", { name: "Cancel" })
    expect(classes(cancel.closest("[data-slot=dialog-footer]"))).toContain("max-sm:sticky")
  })
})
