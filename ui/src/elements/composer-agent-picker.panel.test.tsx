import { afterEach, describe, expect, mock, test } from "bun:test";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { ComposerAgentPicker, type ComposerPickerPanel } from "./composer-agent-picker";

afterEach(cleanup);

const onProvider = mock((_: string) => {});
const picked = mock((_: string) => {});
const panel = (current = "codex"): ComposerPickerPanel => ({
  current, onProvider,
  providers: [
    { id: "local", name: "Local", line: "Stays in your home", models: [{ id: "standard", label: "Standard", onSelect: () => picked("standard") }] },
    { id: "codex", name: "Codex", line: "Subscription", caption: "Leaves your home",
      models: [{ id: "luna", label: "GPT-6 Luna", selected: true, onSelect: () => picked("luna") }],
      more: [{ id: "old", label: "Old model", onSelect: () => picked("old") }],
      segments: [{ id: "effort", label: "Effort", value: "medium", options: [{ value: "low", label: "Low" }, { value: "medium", label: "Medium" }], onChange: (v) => picked(v) }],
      meters: [{ id: "5h", label: "5 hour limit", value: "38% used", percent: 38 }, { id: "w", label: "Weekly limit", value: "Not reported" }] },
  ],
});
const mount = (props: object = {}) => {
  const view = render(<ComposerAgentPicker label="Codex" ariaLabel="Who answers" menuLabel="Who answers" groups={[]} onSelect={() => {}} panel={panel()} {...props} />);
  fireEvent.click(view.getByRole("button", { name: "Who answers" }));
  return view;
};

describe("ComposerAgentPicker panel", () => {
  test("shows the current provider's caption, checked model, segments and one bar per reading", () => {
    const view = mount();
    expect(view.getByText("Leaves your home")).toBeTruthy();
    expect(view.getByRole("menuitemradio", { name: "GPT-6 Luna" }).getAttribute("aria-checked")).toBe("true");
    expect(view.getByRole("radio", { name: "Medium" }).getAttribute("aria-checked")).toBe("true");
    expect(view.getAllByRole("progressbar").length).toBe(1);
    fireEvent.click(view.getByRole("radio", { name: "Low" }));
    expect(picked).toHaveBeenLastCalledWith("low");
    expect(view.getByRole("menuitemradio", { name: "GPT-6 Luna" })).toBeTruthy();
  });

  test("Change swaps the same panel to the providers, with a way back, and picking one shows it", () => {
    const view = mount();
    fireEvent.click(view.getByRole("menuitem", { name: /Codex.*Change/ }));
    expect(view.queryByRole("menuitemradio", { name: "GPT-6 Luna" })).toBeNull();
    fireEvent.click(view.getByRole("menuitem", { name: "Choose a provider" }));
    expect(view.getByRole("menuitemradio", { name: "GPT-6 Luna" })).toBeTruthy();
    fireEvent.click(view.getByRole("menuitem", { name: /Codex.*Change/ }));
    fireEvent.click(view.getByRole("menuitemradio", { name: /Local.*Stays in your home/ }));
    expect(onProvider).toHaveBeenLastCalledWith("local");
    expect(view.getByRole("menuitemradio", { name: "Standard" })).toBeTruthy();
  });

  // The composer sizes every other button in it as a round 44px control on a phone; it leaves these alone by their slot.
  test("every button in the panel keeps the menu item slot", () => {
    const view = mount();
    const slots = () => [...view.container.querySelectorAll('[data-slot="composer-agent-panel"] button')].map((button) => button.getAttribute("data-slot"));
    expect(new Set(slots())).toEqual(new Set(["composer-menu-item"]));
    fireEvent.click(view.getByRole("menuitem", { name: /Codex.*Change/ }));
    expect(new Set(slots())).toEqual(new Set(["composer-menu-item"]));
  });

  test("More models stays in the panel; a model closes the menu", () => {
    const view = mount();
    fireEvent.click(view.getByRole("menuitem", { name: "More models" }));
    fireEvent.click(view.getByRole("menuitemradio", { name: "Old model" }));
    expect(picked).toHaveBeenLastCalledWith("old");
    expect(view.queryByRole("menuitemradio", { name: "Old model" })).toBeNull();
  });

  test("Escape steps back before it closes; a locked panel has no Change", () => {
    const view = mount();
    fireEvent.click(view.getByRole("menuitem", { name: "More models" }));
    fireEvent.keyDown(view.getByRole("menuitemradio", { name: "Old model" }), { key: "Escape" });
    expect(view.getByRole("menuitemradio", { name: "GPT-6 Luna" })).toBeTruthy();
    cleanup();
    const locked = mount({ locked: true, lockedHint: "This session stays with Codex" });
    expect(locked.queryByRole("menuitem", { name: /Change/ })).toBeNull();
    expect(locked.getByLabelText("This session stays with Codex")).toBeTruthy();
  });
});
