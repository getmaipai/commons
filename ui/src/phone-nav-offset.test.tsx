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
  describe("offset equals the bar's occupied height", () => {
    test("matches the floating and docked nav height plus its bottom gap", () => {
      const css = readFileSync(new URL("./tokens.css", import.meta.url), "utf8");
      const { container: proContainer } = render(<MemoryRouter><PhoneNav variant="floating" inset="pro" entries={[]} /></MemoryRouter>);
      const proNav = proContainer.querySelector<HTMLElement>('nav[data-slot="phone-nav"]')!;
      expect(proNav.getAttribute("data-inset")).toBe("pro");

      const { container: defaultContainer } = render(<MemoryRouter><PhoneNav variant="floating" inset="default" entries={[]} /></MemoryRouter>);
      const defaultNav = defaultContainer.querySelector<HTMLElement>('nav[data-slot="phone-nav"]')!;

      const { container: dockedContainer } = render(<MemoryRouter><PhoneNav variant="docked" entries={[]} /></MemoryRouter>);
      const dockedNav = dockedContainer.querySelector<HTMLElement>('nav[data-slot="phone-nav"]')!;

      const rules = [...css.matchAll(/(html:has\(\[data-slot="phone-nav"\][^{}]*)\{\s*--phone-nav-offset:\s*([^;]+);\s*\}/g)]
        .map(([, selector, value]) => ({ selector: selector!.trim(), value: value!.trim() }));
      const matchingRule = (nav: HTMLElement) => rules.find(({ selector }) => {
        const floating = nav.hasAttribute("data-floating");
        const inset = nav.getAttribute("data-inset");
        if (selector.includes("data-inset")) return floating && (selector.includes(":not") ? inset !== "pro" : inset === "pro");
        return !floating;
      })!;
      const asPx = (value: string) => {
        const normalized = value.replace(/([\d.]+)rem/g, (_, n: string) => `${Number(n) * 16}px`);
        const terms = normalized.match(/[\d.]+px/g) ?? [];
        return terms.reduce((sum, term) => sum + Number.parseFloat(term), 0);
      };
      const navHeight = (nav: HTMLElement, fallback: number) => {
        const inlineHeight = (nav.style as CSSStyleDeclaration & { getPropertyValue(name: string): string }).getPropertyValue("--phone-nav-height");
        return inlineHeight ? asPx(inlineHeight) : fallback;
      };
      const navGap = (nav: HTMLElement) => {
        const match = nav.className.match(/bottom-\[calc\(([^+]+)\+env\(safe-area-inset-bottom\)\)\]/);
        return match ? asPx(match[1]!) : 0;
      };

      const proRule = matchingRule(proNav);
      const defaultRule = matchingRule(defaultNav);
      const dockedRule = matchingRule(dockedNav);
      expect(proRule.value).toBe("calc(68px + 1.5rem + env(safe-area-inset-bottom, 0px) + 8px)");
      expect(defaultRule.value).toBe("calc(5rem + 0.75rem + env(safe-area-inset-bottom, 0px) + 8px)");
      expect(dockedRule.value).toBe("calc(49px + env(safe-area-inset-bottom, 0px) + 8px)");
      expect(asPx(proRule.value)).toBe(navHeight(proNav, 68) + navGap(proNav) + 8);
      expect(asPx(defaultRule.value)).toBe(navHeight(defaultNav, 80) + navGap(defaultNav) + 8);
      expect(asPx(dockedRule.value)).toBe(49 + 0 + 8);
      expect(proRule.selector).not.toBe(dockedRule.selector);
      expect(defaultRule.selector).not.toBe(dockedRule.selector);
    });
  });

  test("floating nav defaults to an opaque surface", () => {
    const { getByRole } = render(<MemoryRouter><PhoneNav variant="floating" entries={[]} /></MemoryRouter>);
    const nav = getByRole("navigation");
    expect(nav.className).toContain("bg-[var(--surface-1)]");
    expect(nav.className).not.toContain("backdrop-blur");
  });

  test("publishes a height based offset only while a phone nav is mounted", () => {
    const css = readFileSync(new URL("./tokens.css", import.meta.url), "utf8");
    const block = css.slice(css.indexOf(":root { --phone-nav-offset"), css.indexOf("html[data-pro-look] [data-slot=\"global-mini-player\"]"));
    expect(block).toContain("--phone-nav-offset: calc(49px + env(safe-area-inset-bottom, 0px) + 8px)");
    expect(block).toContain("--phone-nav-offset: calc(68px + 1.5rem + env(safe-area-inset-bottom, 0px) + 8px)");
    expect(block).toContain("--phone-nav-offset: calc(5rem + 0.75rem + env(safe-area-inset-bottom, 0px) + 8px)");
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
