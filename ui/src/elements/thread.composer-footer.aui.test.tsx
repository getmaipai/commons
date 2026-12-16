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
