import { afterEach, describe, expect, mock, test } from "bun:test";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { ComposerAgentPicker, type ComposerPickerGroup } from "./composer-agent-picker";

const width = window.innerWidth;
const setWidth = (value: number) => Object.defineProperty(window, "innerWidth", { configurable: true, value });
afterEach(() => { cleanup(); setWidth(width); });

const picked = mock((_: string) => {});
const groups = (): ComposerPickerGroup[] => [
  { id: "home", items: [{ id: "local", name: "Local", submenu: { rows: [
    { id: "standard", label: "Standard", selected: true, onSelect: () => picked("standard") },
    { id: "max", label: "Max", selected: false, onSelect: () => picked("max") },
    { id: "thinking", label: "Thinking", value: "On", rows: [{ id: "off", label: "Off", selected: false, onSelect: () => picked("thinking-off") }] },
  ] } }] },
  { id: "out", label: "Leaves your home", items: [
    { id: "claude", name: "Claude", selected: true, submenu: { rows: [{ id: "sonnet", label: "Claude Sonnet", selected: true, onSelect: () => picked("sonnet") }] } },
    { id: "api", name: "Claude API", actionLabel: "Set up" },
  ] },
];
const mount = (extra: object = {}) => {
  const view = render(<ComposerAgentPicker label="Claude Sonnet · Medium" ariaLabel="Who answers" menuLabel="Who answers" groups={groups()} onSelect={() => {}} {...extra} />);
  fireEvent.click(view.getByRole("button", { name: "Who answers" }));
  return view;
};
const row = (view: ReturnType<typeof render>, name: RegExp) => view.getByRole("menuitem", { name });

describe("ComposerAgentPicker submenus", () => {
  test("a provider row opens its own side menu, with a checkmark on the current row and nothing shown before", () => {
    picked.mockClear();
    const view = mount();
    expect(view.getByText("Leaves your home")).toBeTruthy();
    expect(view.queryByRole("menuitemradio", { name: /Standard/ })).toBeNull();
    expect(row(view, /Local/).getAttribute("aria-haspopup")).toBe("menu");
    fireEvent.click(row(view, /Local/));
    expect(view.getByRole("menu", { name: "Local" })).toBeTruthy();
    expect(view.getByRole("menuitemradio", { name: /Standard/ }).getAttribute("aria-checked")).toBe("true");
    expect(view.getByRole("menuitemradio", { name: /Max/ }).getAttribute("aria-checked")).toBe("false");
  });

  test("a row with rows of its own shows its value and opens one level more", () => {
    const view = mount();
    fireEvent.click(row(view, /Local/));
    fireEvent.click(row(view, /Thinking.*On/));
    expect(view.getByRole("menu", { name: "Thinking" })).toBeTruthy();
    fireEvent.click(view.getByRole("menuitemradio", { name: /Off/ }));
    expect(picked).toHaveBeenLastCalledWith("thinking-off");
  });

  test("choosing a leaf reports it and closes the whole menu", () => {
    const view = mount();
    fireEvent.click(row(view, /Local/));
    fireEvent.click(view.getByRole("menuitemradio", { name: /Max/ }));
    expect(picked).toHaveBeenLastCalledWith("max");
    expect(view.queryByRole("menu", { name: "Local" })).toBeNull();
  });

  test("Set up stays an action row with no submenu", () => {
    const onAction = mock(() => {});
    const view = mount({ onAction });
    const api = row(view, /Claude API.*Set up/);
    expect(api.getAttribute("aria-haspopup")).toBeNull();
    fireEvent.click(api);
    expect(onAction).toHaveBeenCalledWith("api");
  });

  test("on a phone only one level shows at a time, with a way back", () => {
    setWidth(390);
    const view = mount();
    fireEvent.click(row(view, /Local/));
    expect(view.queryByRole("menuitem", { name: /Claude API/ })).toBeNull();
    fireEvent.click(view.getByRole("menuitem", { name: "Back" }));
    expect(row(view, /Claude API/)).toBeTruthy();
  });

  test("a menu with submenus is as wide as its rows: it is not a size container, which would make that width zero", () => {
    const view = mount();
    expect(view.getByRole("menu", { name: "Who answers" }).className.split(/\s+/)).not.toContain("@container");
  });
});

// PREP-49: submenus open to the right like any cascading menu; a row that cannot be chosen says nothing by itself; a side menu may carry read-only lines.
describe("ComposerAgentPicker side and limits", () => {
  const rect = (left: number, right: number) => ({ left, right, top: 700, bottom: 724, width: right - left, height: 24, x: left, y: 700, toJSON: () => ({}) }) as DOMRect;
  const measured = (viewport: number, run: (view: ReturnType<typeof mount>) => void) => {
    setWidth(viewport);
    const real = Element.prototype.getBoundingClientRect;
    Element.prototype.getBoundingClientRect = function (this: Element) {
      if (this.getAttribute("data-slot") === "model-selector-trigger") return rect(viewport - 300, viewport - 200);
      if (this.getAttribute("data-slot") === "composer-agent-workers") return rect(0, 240);
      return rect(0, viewport);
    };
    try { run(mount({ anchor: "composer" })); } finally { Element.prototype.getBoundingClientRect = real; }
  };
  const menu = (view: ReturnType<typeof mount>) => view.getByRole("menu", { name: "Who answers" });

  test("with room, the list is placed so a side menu fits to its right, and the menu grows rightward", () => {
    measured(1440, (view) => {
      fireEvent.click(row(view, /Local/));
      expect(menu(view).innerHTML).not.toContain("flex-row-reverse");
      const left = parseFloat(menu(view).style.left);
      expect(left).toBeGreaterThan(0);
      expect(left + 240 + 224 + 176).toBeLessThanOrEqual(1440);
      expect(menu(view).style.right).toBe("auto");
    });
  });

  test("with truly no room for list and side menus, the side menus open to the left", () => {
    measured(660, (view) => {
      fireEvent.click(row(view, /Local/));
      expect(menu(view).innerHTML).toContain("sm:flex-row-reverse");
      expect(menu(view).style.left).toBe("");
    });
  });

  test("a disabled row cannot be picked", () => {
    picked.mockClear();
    const out: ComposerPickerGroup[] = [{ id: "g", items: [{ id: "codex", name: "Codex", submenu: { rows: [{ id: "luna", label: "Luna", disabled: true, onSelect: () => picked("luna") }], notes: [{ id: "five", label: "5 hour limit", value: "100% used" }, { id: "week", label: "Weekly limit", value: "not reported" }] } }] }];
    const view = render(<ComposerAgentPicker label="x" ariaLabel="Who answers" menuLabel="Who answers" groups={out} onSelect={() => {}} />);
    fireEvent.click(view.getByRole("button", { name: "Who answers" }));
    fireEvent.click(row(view, /Codex/));
    const luna = view.getByRole("menuitemradio", { name: /Luna/ }) as HTMLButtonElement;
    expect(luna.disabled).toBe(true);
    fireEvent.click(luna);
    expect(picked).not.toHaveBeenCalled();
    const notes = view.container.querySelector('[data-slot="composer-agent-notes"]')!;
    expect(notes.textContent).toContain("5 hour limit");
    expect(notes.textContent).toContain("100% used");
    expect(notes.textContent).toContain("not reported");
  });
});
