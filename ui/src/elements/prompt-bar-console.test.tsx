import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { cleanup, render, within } from "@testing-library/react";
import { stubMatchMedia } from "../../tests/stubMatchMedia";
import { SplitViewLayoutContext } from "@/kit/primitives/SplitView";
import { PromptBar } from "./prompt-bar";

const realMatchMedia = window.matchMedia;
beforeEach(() => stubMatchMedia({}));
afterEach(() => { cleanup(); window.matchMedia = realMatchMedia; });

const chip = { id: "shape", label: "Shape", value: "wide", onValueChange: () => {}, options: [{ value: "wide", label: "Wide" }, { value: "square", label: "Square" }] };

function renderConsole(layout: "side" | "stacked", props: Partial<React.ComponentProps<typeof PromptBar>> = {}) {
  return render(<SplitViewLayoutContext.Provider value={layout}><PromptBar label="Describe" placement="console" value="A fox" onValueChange={() => {}} onSubmit={() => {}} submitLabel="Generate" chips={[chip]} {...props} /></SplitViewLayoutContext.Provider>);
}

describe("PromptBar placement console", () => {
  test("inline console textarea wrapper fills its panel", () => {
    const view = render(<div className="w-[360px]"><PromptBar label="Describe" placeholder="A detailed prompt" placement="console" value="" onValueChange={() => {}} onSubmit={() => {}} submitLabel="Generate" /></div>);
    const wrapper = view.container.querySelector('[data-slot="prompt-bar-console-field"]')!;
    expect(wrapper.className).toContain("flex-1");
    expect(wrapper.className).toContain("min-w-0");
  });

  test("side layout draws the console with labeled chips and submit last in focus order", () => {
    const view = renderConsole("side", { chips: [{ ...chip, iconOnly: false }] });
    const form = view.container.querySelector('[data-slot="prompt-bar"]')!;
    expect(form.getAttribute("data-placement")).toBe("console");
    expect(form.querySelector('[data-slot="prompt-bar-console-box"]')!.className).toContain("rounded-[var(--radius-console)]");
    expect(form.textContent).toContain("Shape");
    const focusable = [...form.querySelectorAll<HTMLElement>('textarea, button, input, select, [tabindex]:not([tabindex="-1"])')];
    expect(focusable.at(-1)).toBe(view.getByRole("button", { name: "Generate" }));
  });

  test("wide console keeps chips inline with its field and button", () => {
    stubMatchMedia({ "(max-width: 639.98px)": false });
    const view = renderConsole("side", { chips: [chip, { ...chip, id: "length", label: "Length" }] });
    const row = view.container.querySelector('[data-slot="prompt-bar-console-chips"]')!;
    expect(row.className).toContain("lg:flex-wrap");
    expect(row.children).toHaveLength(2);
    expect(view.getByRole("button", { name: "Generate" })).not.toBe(row);
  });

  test("stacked layout retains the dock", () => {
    const view = renderConsole("stacked");
    expect(view.container.querySelector('[data-slot="prompt-bar-dock-spacer"]')).not.toBeNull();
  });

  test("phone console portals to the viewport with its fixed bottom offset", () => {
    stubMatchMedia({ "(max-width: 639.98px)": true });
    const container = document.createElement("div");
    container.dataset.pageContainer = "true";
    document.body.appendChild(container);
    const view = render(<SplitViewLayoutContext.Provider value="side"><PromptBar label="Describe" placement="console" value="A fox" onValueChange={() => {}} onSubmit={() => {}} submitLabel="Generate" /></SplitViewLayoutContext.Provider>, { container });
    const wrapper = document.body.querySelector('[data-slot="prompt-bar-console-wrap"]')!;
    expect(wrapper.parentElement).toBe(document.body);
    expect(wrapper.className).toContain("fixed");
    expect(wrapper.className).toContain("bottom-[var(--phone-nav-offset,0px)]");
    view.unmount();
    container.remove();
  });

  test("wide console stays in its rendered page container", () => {
    stubMatchMedia({ "(max-width: 639.98px)": false });
    const view = renderConsole("side");
    const wrapper = view.container.querySelector('[data-slot="prompt-bar-console-wrap"]')!;
    expect(wrapper.parentElement).not.toBe(document.body);
    expect(wrapper.className).toContain("lg:sticky");
  });

  test("folded chips are inside More and its badge counts changed values", () => {
    const view = renderConsole("side", { chips: [{ ...chip, fold: true }], changedCountChip: "shape" });
    const more = view.getByRole("button", { name: /More/ });
    expect(more.textContent).toContain("1");
    expect(view.container.querySelector('[data-slot="prompt-bar-console-more"]')).not.toBeNull();
  });

  test("blocked status is above the box and disables submit without changing its fill", () => {
    const view = renderConsole("side", { status: { state: "blocked", text: "Unavailable", remedyLabel: "Retry" } });
    const form = view.container.querySelector('[data-slot="prompt-bar"]')!;
    const status = within(form as HTMLElement).getByRole("status");
    const box = form.querySelector('[data-slot="prompt-bar-console-box"]')!;
    expect(form.compareDocumentPosition(status) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(status.compareDocumentPosition(box) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const submit = view.getByRole("button", { name: "Generate" });
    expect(submit.getAttribute("aria-disabled")).toBe("true");
    expect(submit.className).toContain("bg-primary");
    expect(submit.className).toContain("opacity-[var(--disabled-primary)]");
  });

  test("compact chips use the control height metric", () => {
    const view = renderConsole("side", { chips: [{ ...chip, size: "compact" }] });
    expect(view.container.querySelector('[data-slot="prompt-bar-console-chip"]')!.className).toContain("min-h-[var(--ctl)]");
  });
});
