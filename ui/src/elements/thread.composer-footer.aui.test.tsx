import { afterEach, expect, test } from "bun:test";
import { cleanup, render } from "@testing-library/react";
import { AssistantRuntimeProvider, useLocalRuntime, type ChatModelAdapter } from "@assistant-ui/react";
import { Thread } from "./thread.aui";
import type { ComposerModeData } from "./composer-parts";

afterEach(cleanup);
const adapter: ChatModelAdapter = { async *run() { yield { content: [] }; } };
const modes: ComposerModeData[] = [{ id: "ask", label: "Ask first", icon: "shield-check" }, { id: "plan", label: "Plan", icon: "square-pen" }];

function Harness({ placement }: { placement?: "footer" }) {
  const runtime = useLocalRuntime(adapter);
  const quality = { value: "standard", band: "adult" as const, onValueChange: () => {}, options: [{ value: "standard", label: "Standard" }, { value: "max", label: "Max" }], label: "Level" };
  return <AssistantRuntimeProvider runtime={runtime}><Thread components={{ composerDensity: "compact", ComposerNotice: () => <span>Ready</span>, ComposerFooterEnd: () => <span data-slot="ring">ring</span>, composerModes: { modes, mode: "ask", onModeChange: () => {}, quality, ...(placement ? { placement } : {}) } }} /></AssistantRuntimeProvider>;
}

test("placement footer moves the mode pill and level below the composer, quiet, with the notice and the footer end", () => {
  const view = render(<Harness placement="footer" />);
  const footer = view.container.querySelector('[data-slot="aui_composer-footer"]')!;
  expect(footer).not.toBeNull();
  expect(footer.querySelector('[data-slot="composer-mode-pill"]')).not.toBeNull();
  expect(footer.querySelector('[data-slot="composer-quality"]')?.textContent).toContain("Standard");
  expect(footer.querySelector('[data-slot="ring"]')).not.toBeNull();
  expect(footer.textContent).toContain("Ready");
  const shell = view.container.querySelector('[data-slot="aui_composer-shell"]')!;
  expect(shell.querySelector('[data-slot="composer-mode-pill"]')).toBeNull();
});

test("without placement the pill stays in the composer and there is no footer", () => {
  const view = render(<Harness />);
  expect(view.container.querySelector('[data-slot="aui_composer-footer"]')).toBeNull();
  expect(view.container.querySelector('[data-slot="aui_composer-shell"] [data-slot="composer-mode-pill"]')).not.toBeNull();
});

function CenteredHarness() {
  const runtime = useLocalRuntime(adapter);
  const quality = { value: "standard", band: "adult" as const, onValueChange: () => {}, options: [{ value: "standard", label: "Standard" }, { value: "max", label: "Max" }], label: "Level" };
  const long = "Code is not ready. The AI engine cannot open the work folder. An admin can fix it in Settings, Coding, then try again.";
  return <AssistantRuntimeProvider runtime={runtime}><Thread components={{ composerDensity: "compact", ComposerNotice: () => <span>{long}</span>, ComposerFooterStart: () => <button type="button" data-slot="folder-chip">garden</button>, ComposerFooterEnd: () => <span data-slot="ring">34% full</span>, composerModes: { modes, mode: "ask", onModeChange: () => {}, quality, placement: "footer", footerAlign: "center" } }} /></AssistantRuntimeProvider>;
}

test("footerAlign center draws one centred line: the start slot, the pill, the level and the end, joined by dots, with the notice whole on its own line", () => {
  const view = render(<CenteredHarness />);
  const footer = view.container.querySelector('[data-slot="aui_composer-footer"]')!;
  expect(footer.getAttribute("data-align")).toBe("center");
  const order = Array.from(footer.querySelectorAll('[data-slot="folder-chip"], [data-slot="composer-mode-pill"], [data-slot="composer-quality"], [data-slot="ring"]')).map((el) => el.getAttribute("data-slot"));
  expect(order).toEqual(["folder-chip", "composer-mode-pill", "composer-quality", "ring"]);
  expect(footer.querySelectorAll('[data-slot="aui_composer-footer-dot"]').length).toBe(3);
  const notice = view.container.querySelector('[data-slot="aui_composer-notice"]')!;
  expect(footer.contains(notice)).toBe(false);
  expect(notice.className).not.toContain("truncate");
  expect(notice.textContent).toContain("then try again.");
});

test("the end-aligned footer draws the start slot too", () => {
  function StartHarness() {
    const runtime = useLocalRuntime(adapter);
    return <AssistantRuntimeProvider runtime={runtime}><Thread components={{ composerDensity: "compact", ComposerFooterStart: () => <span data-slot="start">start</span>, composerModes: { modes, mode: "ask", onModeChange: () => {}, placement: "footer" } }} /></AssistantRuntimeProvider>;
  }
  const view = render(<StartHarness />);
  expect(view.container.querySelector('[data-slot="aui_composer-footer"] [data-slot="start"]')).not.toBeNull();
  expect(view.container.querySelector('[data-slot="aui_composer-footer"]')!.getAttribute("data-align")).toBeNull();
});

function SplitHarness({ levels, risky }: { levels: number; risky?: boolean }) {
  const runtime = useLocalRuntime(adapter);
  const options = [{ value: "standard", label: "Standard" }, { value: "max", label: "Max" }].slice(0, levels);
  const quality = { value: "standard", band: "adult" as const, onValueChange: () => {}, options, label: "Level" };
  const splitModes: ComposerModeData[] = [{ id: "ask", label: "Ask first", icon: "shield-check" }, { id: "auto", label: "Edits by itself", icon: "pencil", tone: "risky" }];
  return <AssistantRuntimeProvider runtime={runtime}><Thread components={{ composerDensity: "compact", ComposerNotice: () => <span>Code is not ready. Fix it in Repairs, then try again.</span>, ComposerFooterStart: () => <span data-slot="folder">folder</span>, ComposerFooterLead: () => <span data-slot="model">model</span>, ComposerFooterEnd: () => <span data-slot="ring">ring</span>, composerModes: { modes: splitModes, mode: risky ? "auto" : "ask", onModeChange: () => {}, placement: "footer", footerAlign: "split", quality } }} /></AssistantRuntimeProvider>;
}

test("footerAlign split spans the composer: start at the left; model, level, mode and end at the right; the notice above the box", () => {
  const view = render(<SplitHarness levels={2} />);
  const footer = view.container.querySelector('[data-slot="aui_composer-footer"]')!;
  expect(footer.getAttribute("data-align")).toBe("split");
  expect(footer.querySelector('[data-slot="aui_composer-footer-start"] [data-slot="folder"]')).not.toBeNull();
  const right = footer.querySelector('[data-slot="aui_composer-footer-end"]')!;
  const order = Array.from(right.querySelectorAll('[data-slot="model"], [data-slot="composer-quality"], [data-slot="composer-mode-pill"], [data-slot="ring"]')).map((el) => el.getAttribute("data-slot"));
  expect(order).toEqual(["model", "composer-quality", "composer-mode-pill", "ring"]);
  const notice = view.container.querySelector('[data-slot="aui_composer-notice"]')!;
  expect(notice.getAttribute("data-place")).toBe("above");
  expect(footer.contains(notice)).toBe(false);
  const shell = view.container.querySelector('[data-slot="aui_composer-shell"]')!;
  expect(notice.compareDocumentPosition(shell) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
});

test("split: one level on offer shows as plain words, and a risky mode is drawn in the attention colour", () => {
  const view = render(<SplitHarness levels={1} risky />);
  expect(view.container.querySelector('[data-slot="composer-quality-text"]')?.textContent).toBe("Standard");
  expect(view.container.querySelector('[data-slot="composer-quality"]')).toBeNull();
  const pill = view.container.querySelector('[data-slot="composer-mode-pill"] button')!;
  expect(pill.getAttribute("data-tone")).toBe("risky");
  expect(pill.className).toContain("status-attention-ink");
});

test("composerUnderRow: the notice sits above the box and every chooser sits in the row under it, with no modes at all", () => {
  function Under() {
    const runtime = useLocalRuntime(adapter);
    return <AssistantRuntimeProvider runtime={runtime}><Thread components={{ composerDensity: "compact", composerUnderRow: true, composerContext: { used: 1, window: 4 }, ComposerNotice: () => <span>waiting</span>, ComposerFooterStart: () => <span data-slot="folder">folder</span>, ComposerFooterLead: () => <span data-slot="model">model</span>, ComposerFooterEnd: () => <span data-slot="ring">ring</span> }} /></AssistantRuntimeProvider>;
  }
  const view = render(<Under />);
  const footer = view.container.querySelector('[data-slot="aui_composer-footer"]')!;
  expect(footer.getAttribute("data-row")).toBe("under");
  expect(Array.from(footer.querySelectorAll('[data-slot="folder"], [data-slot="model"], [data-slot="ring"]')).map((el) => el.getAttribute("data-slot"))).toEqual(["folder", "model", "ring"]);
  const shell = view.container.querySelector('[data-slot="aui_composer-shell"]')!;
  const notice = view.container.querySelector('[data-slot="aui_composer-notice"]')!;
  expect(notice.compareDocumentPosition(shell) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(shell.querySelector('[data-slot="model"]')).toBeNull();
  expect(footer.querySelector('[data-slot="context-bar"]')).not.toBeNull();
});
