import { afterEach, describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { cleanup, render } from "@testing-library/react";
import { StatusFooter } from "./elements/status-footer";
import { thoughtProcessLabel } from "./elements/reasoning";

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");
afterEach(cleanup);

describe("composer disc controls", () => {
  const css = read("./elements/thread-composer-disc.css");
  test("the composer shell carries the prop, and only then are the buttons discs", () => {
    expect(read("./elements/thread.aui.tsx")).toContain("data-controls={composerControls}");
    expect(css).toContain('[data-controls="disc"] :where(.aui-composer-add-attachment, [data-slot="composer-attach"], .aui-composer-dictate)');
    expect(css).toContain(':has(textarea:placeholder-shown) .aui-composer-dictate');
    expect(css).toContain(".aui-composer-send:disabled");
  });
  test("the unified panel's radius is a token the look can set", () => {
    expect(read("./elements/thread.aui.tsx")).toContain('"--composer-radius": "var(--composer-unified-radius, 30px)"');
    expect(read("./tokens.css")).toContain("--composer-unified-radius: 24px;");
    expect(read("./tokens.css")).toContain("--composer-compact-radius: 28px;");
  });
});

describe("status line", () => {
  test("variant line is a quiet dotted footnote that still announces the context", () => {
    const view = render(<StatusFooter variant="line" model="Local coder" contextPercent={32} />);
    const row = view.container.querySelector('[data-slot="status-footer"]')!;
    expect(row.getAttribute("data-variant")).toBe("line");
    expect(row.className).not.toContain("border-t");
    expect(row.textContent).toContain("32% context");
    expect(view.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("32");
  });
});

describe("thought line", () => {
  test("names the step count when there is more than one", () => {
    expect(thoughtProcessLabel(120, 12)).toBe("Thought process, 12 steps, 2 min");
    expect(thoughtProcessLabel(undefined, 3)).toBe("Thought process, 3 steps");
    expect(thoughtProcessLabel(4, 1)).toBe("Thought process, 4s");
  });
});
