import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { readFileSync } from "node:fs";
import { PhoneNav } from "./PhoneNav";
import { ActionBar } from "./elements/action-bar";
import { PromptBar } from "./elements/prompt-bar";
import { SplitViewLayoutContext } from "./primitives/SplitView";

afterEach(cleanup);

describe("phone nav offset", () => {
  test("floating nav defaults to an opaque surface", () => {
    const { getByRole } = render(<MemoryRouter><PhoneNav variant="floating" entries={[]} /></MemoryRouter>);
    const nav = getByRole("navigation");
    expect(nav.className).toContain("bg-[var(--surface-1)]");
    expect(nav.className).not.toContain("backdrop-blur");
  });

  test("publishes a height based offset only while a phone nav is mounted", () => {
    const css = readFileSync(new URL("./tokens.css", import.meta.url), "utf8");
    const block = css.slice(css.indexOf(":root { --phone-nav-offset"), css.indexOf("html[data-pro-look] [data-slot=\"global-mini-player\"]"));
    expect(block).toMatch(/html:has\(\[data-slot="phone-nav"\]\).*--phone-nav-offset:\s*calc\(var\(--phone-nav-height/);
    expect(block).toContain("--phone-nav-offset: 0px");
  });

  test("sticky action bar and dock use the shared offset", () => {
    const { getByRole } = render(<ActionBar primary={{ label: "Go", onSelect: () => {} }} />);
    expect(getByRole("region").className).toContain("bottom-[var(--phone-nav-offset,0px)]");
    cleanup();
    const { container } = render(<SplitViewLayoutContext.Provider value="stacked"><PromptBar placement="panel" label="Describe" value="x" onValueChange={() => {}} onSubmit={() => {}} /></SplitViewLayoutContext.Provider>);
    expect(container.querySelector('[data-slot="prompt-bar-dock-spacer"]')?.className).toContain("h-[calc(7rem+var(--phone-nav-offset,0px))]");
    expect(container.querySelector('[data-mode="dock"]')?.className).toContain("bottom-[var(--phone-nav-offset,0px)]");
  });
});
