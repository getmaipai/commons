import { afterEach, describe, expect, mock, test } from "bun:test";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { ComposerAgentPicker, type ComposerPickerGroup } from "./composer-agent-picker";

afterEach(cleanup);

const groups = (effort = "high"): ComposerPickerGroup[] => [
  { id: "auto", items: [{ id: "auto", name: "Auto", meta: "your companion decides" }] },
  { id: "home", label: "On this Home", items: [{ id: "instant", name: "Instant", meta: "fast" }] },
  { id: "out", label: "Outside agents", items: [
    { id: "cc", name: "Claude Code", meta: "41%", selected: true, detail: { title: "Claude Code", note: "Your Claude subscription", sections: [
      { id: "model", label: "Model", value: "sonnet", options: [{ value: "opus", label: "Opus 5.5", detail: "hard problems" }, { value: "sonnet", label: "Sonnet 5.5" }], onChange: () => {} },
      { id: "effort", label: "Effort", style: "segmented", value: effort, options: [{ value: "low", label: "low" }, { value: "high", label: "high" }], onChange: () => {} },
    ], meters: [{ id: "5h", label: "5 hour limit", value: "41% used", percent: 41 }] } },
    { id: "codex", name: "Codex", meta: "18%", detail: { title: "Codex", sections: [], meters: [{ id: "w", label: "Week", value: "18% used", percent: 18 }] } },
    { id: "api", name: "Claude API", actionLabel: "Set up" },
  ] },
];
const trigger = (view: ReturnType<typeof render>) => view.getByRole("button", { name: "Who answers: Claude Code" });
const mount = (extra: object = {}) => render(<ComposerAgentPicker label="Claude Code" ariaLabel="Who answers: Claude Code" menuLabel="Who answers" groups={groups()} onSelect={() => {}} {...extra} />);

describe("ComposerAgentPicker", () => {
  test("opens with the workers on the left and the chosen worker's model, effort and usage on the right", () => {
    const view = mount();
    fireEvent.click(trigger(view));
    expect(view.getByText("Outside agents")).toBeTruthy();
    expect(view.getByText("41%")).toBeTruthy();
    expect(view.getByRole("radio", { name: /Opus 5.5/ })).toBeTruthy();
    expect(view.getByRole("radio", { name: "high" }).getAttribute("aria-checked")).toBe("true");
    expect(view.getByRole("progressbar", { name: "5 hour limit" }).getAttribute("aria-valuenow")).toBe("41");
  });

  test("pointing at another worker shows its side; a plain row reports its id; Set up calls onAction", () => {
    const onSelect = mock(() => {});
    const onAction = mock(() => {});
    const view = mount({ onSelect, onAction });
    fireEvent.click(trigger(view));
    fireEvent.mouseEnter(view.getByText("Codex").closest("div")!);
    expect(view.getByRole("progressbar", { name: "Week" })).toBeTruthy();
    fireEvent.click(view.getByText("Instant"));
    expect(onSelect).toHaveBeenCalledWith("instant");
    fireEvent.click(view.getByRole("menuitem", { name: /Claude API.*Set up/ }));
    expect(onAction).toHaveBeenCalledWith("api");
  });

  test("locked: the chosen worker shows a lock, others cannot be chosen, model and effort still change", () => {
    const onSelect = mock(() => {});
    const view = mount({ locked: true, lockedHint: "This session stays with Claude Code", onSelect });
    fireEvent.click(trigger(view));
    expect(view.getByLabelText("This session stays with Claude Code")).toBeTruthy();
    fireEvent.click(view.getByText("Codex"));
    expect(onSelect).not.toHaveBeenCalled();
    expect(view.getByRole("radio", { name: /Opus 5.5/ }).hasAttribute("disabled")).toBe(false);
  });

  test("the closed control is a quiet label (not a round icon) inside the compact composer, and the option rows are menu rows", () => {
    const view = mount();
    expect(trigger(view).getAttribute("data-slot")).toBe("model-selector-trigger");
    fireEvent.click(trigger(view));
    expect(view.getByRole("radio", { name: /Opus 5.5/ }).getAttribute("data-slot")).toBe("composer-menu-item");
  });

  test("controlled open and Escape", () => {
    const onOpenChange = mock(() => {});
    const view = mount({ open: true, onOpenChange });
    expect(trigger(view).getAttribute("aria-expanded")).toBe("true");
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
