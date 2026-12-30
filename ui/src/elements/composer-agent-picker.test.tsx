import { afterEach, describe, expect, mock, test } from "bun:test";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { ComposerAgentPicker, type ComposerPickerGroup } from "./composer-agent-picker";

afterEach(cleanup);

const groups = (effort = "high"): ComposerPickerGroup[] => [
  { id: "auto", items: [{ id: "auto", name: "Auto", icon: "sparkles", description: "your companion decides" }] },
  { id: "home", label: "On this Home", items: [{ id: "instant", name: "Instant", icon: "zap", description: "fast" }] },
  { id: "out", label: "Outside agents", items: [
    { id: "cc", name: "Claude Code", icon: "terminal", description: "Slower answers, only for you.", meta: "41% used", metaHint: "41% of weekly limit used", selected: true, detail: { title: "Claude Code", note: "Your Claude subscription", sections: [
      { id: "model", label: "Model", value: "sonnet", options: [{ value: "opus", label: "Opus 5.5", detail: "hard problems" }, { value: "sonnet", label: "Sonnet 5.5" }], onChange: () => {} },
      { id: "effort", label: "Effort", style: "segmented", value: effort, options: [{ value: "low", label: "low" }, { value: "high", label: "high" }], onChange: () => {} },
    ], meters: [{ id: "5h", label: "5 hour limit", value: "41% used", percent: 41 }] } },
    { id: "codex", name: "Codex", icon: "code", meta: "18% used", metaHint: "18% of weekly limit used", detail: { title: "Codex", sections: [], meters: [{ id: "w", label: "Week", value: "18% used", percent: 18 }] } },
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
    expect(view.getAllByText("41% used").length).toBeGreaterThan(0);
    expect(view.getByRole("radio", { name: /Opus 5.5/ })).toBeTruthy();
    expect(view.getByRole("radio", { name: "high" }).getAttribute("aria-checked")).toBe("true");
    expect(view.getByRole("progressbar", { name: "5 hour limit" }).getAttribute("aria-valuenow")).toBe("41");
  });

  test("pointing at another worker shows its side; a plain row reports its id; Set up calls onAction", () => {
    const onSelect = mock(() => {});
    const onAction = mock(() => {});
    const view = mount({ onSelect, onAction });
    fireEvent.click(trigger(view));
    fireEvent.mouseEnter(view.getByText("Codex").closest("button")!);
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

  test("every worker row is one grid: icon, name, one-line description, right-aligned meta, with no monospace words and a meta that says what it measures", () => {
    const view = mount();
    fireEvent.click(trigger(view));
    const row = view.getByRole("menuitemradio", { name: /Claude Code/ });
    expect(row.querySelector('[data-slot="composer-agent-icon"] svg')).toBeTruthy();
    expect(row.querySelector('[data-slot="composer-agent-name"]')!.textContent).toBe("Claude Code");
    const description = row.querySelector('[data-slot="composer-agent-description"]')!;
    expect(description.textContent).toBe("Slower answers, only for you.");
    expect(description.className).toContain("whitespace-nowrap"); // one line per row: a long description is cut with an ellipsis, never a second line
    expect(description.className).not.toContain("font-mono");
    expect(row.querySelector('[data-slot="composer-agent-meta"]')!.getAttribute("title")).toBe("41% of weekly limit used");
    expect(row.className).toContain("grid-cols-subgrid");
    expect(view.getByRole("menuitemradio", { name: /Auto/ }).querySelector('[data-slot="composer-agent-icon"] svg')).toBeTruthy();
    expect(view.container.querySelector(".font-mono")).toBeNull();
  });

  test("the menu opens upward and anchors to the composer, not the small control: the picker root is not a positioned box, and the menu is as wide as its anchor up to a cap", () => {
    const view = mount();
    expect(view.container.querySelector('[data-slot="composer-agent-picker"]')!.className).not.toContain("relative");
    const menu = view.container.querySelector('[data-slot="composer-menu"]')!;
    expect(menu.className).toContain("bottom-full");
    expect(menu.className).toContain("end-0");
    expect(menu.className).toContain("w-full");
    expect(menu.className).not.toContain("w-[min(40rem");
  });

  test("the menu stays inside the viewport: it opens upward when there is room above the header, downward when there is not, and scrolls inside what is left", () => {
    const rectAt = (top: number) => () => ({ top, bottom: top + 28, left: 0, right: 100, width: 100, height: 28, x: 0, y: top, toJSON: () => ({}) }) as DOMRect;
    const proto = HTMLElement.prototype;
    const original = proto.getBoundingClientRect;
    try {
      proto.getBoundingClientRect = rectAt(700);
      const roomy = mount();
      fireEvent.click(trigger(roomy));
      const up = roomy.container.querySelector('[data-slot="composer-menu"]') as HTMLElement;
      expect(up.className).toContain("bottom-full");
      expect(up.className).not.toContain("top-full");
      expect(parseInt(up.style.maxHeight, 10)).toBeLessThanOrEqual(700 - 72);
      cleanup();
      proto.getBoundingClientRect = rectAt(120);
      const tight = mount();
      fireEvent.click(trigger(tight));
      const down = tight.container.querySelector('[data-slot="composer-menu"]') as HTMLElement;
      expect(down.className).toContain("top-full");
      expect(down.className).not.toContain("bottom-full");
      expect(parseInt(down.style.maxHeight, 10)).toBeGreaterThan(0);
    } finally {
      proto.getBoundingClientRect = original;
    }
  });

  test("the two sides stack until the menu is wide enough for both (container width, not screen width), so narrow rows keep their whole description", () => {
    const view = mount();
    fireEvent.click(trigger(view));
    const menu = view.container.querySelector('[data-slot="composer-menu"]')!;
    expect(menu.className).toContain("@container");
    const grid = menu.firstElementChild!;
    expect(grid.className).toContain("@xl:grid-cols-");
    expect(grid.className).not.toContain("sm:grid-cols-");
  });

  test("on a phone the menu is a full-width bottom sheet that clears the home indicator and never outgrows the dynamic viewport", () => {
    const view = mount();
    fireEvent.click(trigger(view));
    const cls = view.container.querySelector('[data-slot="composer-menu"]')!.className;
    for (const part of ["max-sm:fixed", "max-sm:inset-x-0", "max-sm:bottom-0", "max-sm:max-h-[80dvh]", "env(safe-area-inset-bottom)"]) expect(cls).toContain(part);
    expect(cls).not.toContain("100vh");
  });
});

describe("ComposerAgentPicker truncate", () => {
  const two = { label: "Local coder · Standard", ariaLabel: "Who answers: Local coder · Standard" };
  test("default draws the label as before, with no split parts", () => {
    const view = render(<ComposerAgentPicker {...two} menuLabel="Who answers" groups={groups()} onSelect={() => {}} />);
    expect(view.container.querySelector("[data-slot=composer-agent-secondary]")).toBeNull();
    expect(view.getByRole("button", { name: two.ariaLabel }).textContent).toContain("Local coder · Standard");
  });
  test("truncate keeps the worker name whole and gives the level an ellipsis, on one line", () => {
    const view = render(<ComposerAgentPicker {...two} truncate menuLabel="Who answers" groups={groups()} onSelect={() => {}} />);
    const btn = view.getByRole("button", { name: two.ariaLabel });
    const primary = btn.querySelector("[data-slot=composer-agent-primary]") as HTMLElement;
    const secondary = btn.querySelector("[data-slot=composer-agent-secondary]") as HTMLElement;
    expect(primary.textContent).toBe("Local coder");
    expect(primary.className).toContain("shrink-0");
    expect(secondary.textContent).toBe(" · Standard");
    expect(secondary.className).toContain("truncate");
    expect(secondary.className).toContain("min-w-0");
    expect(btn.className).toContain("whitespace-nowrap");
    expect(btn.className).toContain("min-w-0");
  });
  test("truncate with a single-part label keeps it whole", () => {
    const view = mount({ truncate: true });
    const primary = trigger(view).querySelector("[data-slot=composer-agent-primary]") as HTMLElement;
    expect(primary.textContent).toBe("Claude Code");
    expect(trigger(view).querySelector("[data-slot=composer-agent-secondary]")).toBeNull();
  });
});

describe("ComposerAgentPicker title and icon gap", () => {
  const open = (extra: object = {}) => { const view = mount(extra); fireEvent.click(trigger(view)); return view; };
  const title = (view: ReturnType<typeof render>) => view.container.querySelector("[data-slot=composer-agent-detail] > p.font-medium");
  test("the detail panel shows its title by default", () => {
    expect(title(open())).toBeTruthy();
  });
  test("hideTitle leaves no title row and no gap", () => {
    const view = open({ hideTitle: true });
    expect(view.container.querySelector("[data-slot=composer-agent-detail]")).toBeTruthy();
    expect(title(view)).toBeNull();
  });
  test("an empty title collapses its row too", () => {
    const g = groups();
    const first = g.flatMap((x) => [...x.items]).find((i) => i.selected && i.detail)!;
    (first as { detail: { title: string } }).detail.title = "";
    const view = mount({ groups: g });
    fireEvent.click(trigger(view));
    expect(title(view)).toBeNull();
  });
  test("the icon column has its own spacing token, so the icon never sits flush against the name", () => {
    const view = open();
    const grid = view.container.querySelector("[data-slot=composer-agent-workers]") as HTMLElement;
    expect(grid.className).toContain("var(--composer-agent-icon-col,1.5rem)");
  });
});

describe("ComposerAgentPicker wide menu and anchor", () => {
  const open = (extra: object = {}) => { const view = mount(extra); fireEvent.click(trigger(view)); return view; };
  const menu = (view: ReturnType<typeof render>) => view.container.querySelector("[data-slot=composer-menu]") as HTMLElement;
  test("every description cell is one line", () => {
    const cells = [...open().container.querySelectorAll("[data-slot=composer-agent-description]")];
    expect(cells.length).toBeGreaterThan(0);
    for (const cell of cells) { expect(cell.className).toContain("truncate"); expect(cell.className).toContain("whitespace-nowrap"); }
  });
  test("menuWidth wide sizes the menu to its rows, capped at the composer", () => {
    const view = open({ menuWidth: "wide", groups: groups().map((g) => ({ ...g, items: g.items.map((i) => ({ ...i, detail: undefined })) })) });
    expect(menu(view).className).toContain("sm:w-max");
    expect(menu(view).className).toContain("sm:max-w-full");
  });
  test("default width is unchanged", () => {
    expect(menu(open()).className).not.toContain("sm:w-max");
  });
  test("anchor composer lets the menu hang from the composer root", () => {
    const view = open({ anchor: "composer" });
    const root = view.container.querySelector("[data-slot=composer-agent-picker]") as HTMLElement;
    expect(root.getAttribute("data-anchor")).toBe("composer");
    expect(root.className).toContain("static");
    expect(menu(view).className).toContain("absolute");
  });
});

describe("ComposerAgentPicker effort strip fits its pane", () => {
  test("five options share the pane width and never push it sideways", () => {
    const g = groups();
    const first = g.flatMap((x) => [...x.items]).find((i) => i.selected && i.detail)!;
    const options = ["low", "medium", "high", "xhigh", "max"].map((v) => ({ value: v, label: v }));
    (first as { detail: { sections: unknown } }).detail.sections = [{ id: "effort", label: "Effort", style: "segmented", value: "high", options, onChange: () => {} }];
    const view = mount({ groups: g });
    fireEvent.click(trigger(view));
    const strip = view.container.querySelector('[data-section=effort] [role=radiogroup]') as HTMLElement;
    expect(strip.className).toContain("w-full");
    expect(strip.className).toContain("min-w-0");
    expect(strip.className).not.toContain("inline-flex");
    const buttons = [...strip.querySelectorAll("button")];
    expect(buttons.length).toBe(5);
    for (const b of buttons) { expect(b.className).toContain("min-w-0"); expect(b.className).toContain("flex-auto"); expect(b.className).toContain("truncate"); }
    expect(view.container.querySelector("[data-slot=composer-menu]")!.className).toContain("overflow-x-hidden");
  });

  test("side=below opens downward under the control even with room above, and falls back to upward when there is no room below", () => {
    const rectAt = (top: number) => () => ({ top, bottom: top + 28, left: 0, right: 100, width: 100, height: 28, x: 0, y: top, toJSON: () => ({}) }) as DOMRect;
    const proto = HTMLElement.prototype;
    const original = proto.getBoundingClientRect;
    try {
      proto.getBoundingClientRect = rectAt(window.innerHeight - 300);
      const middle = mount({ side: "below" });
      fireEvent.click(trigger(middle));
      const down = middle.container.querySelector('[data-slot="composer-menu"]') as HTMLElement;
      expect(down.className).toContain("top-full");
      expect(down.className).not.toContain("bottom-full");
      expect(parseInt(down.style.maxHeight, 10)).toBe(300 - 28 - 12);
      cleanup();
      proto.getBoundingClientRect = rectAt(window.innerHeight - 60);
      const bottom = mount({ side: "below" });
      fireEvent.click(trigger(bottom));
      const up = bottom.container.querySelector('[data-slot="composer-menu"]') as HTMLElement;
      expect(up.className).toContain("bottom-full");
      expect(up.className).not.toContain("top-full");
    } finally {
      proto.getBoundingClientRect = original;
    }
  });
});
