import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { LOOKS_PATH, TOKENS_PATH, generateFrom as generateLooks, render } from "../scripts/gen-looks";
import { PRESETS_PATH, generateFrom as generateEase } from "../scripts/gen-ease-tokens";

const css = readFileSync(TOKENS_PATH, "utf8");
const spec = JSON.parse(readFileSync(LOOKS_PATH, "utf8")) as { bundles: Record<string, Record<string, unknown>>; looks: Record<string, string> };
const block = css.slice(css.indexOf("LOOKS-GENERATED:BEGIN"), css.indexOf("LOOKS-GENERATED:END"));
const rule = (look: string) => new RegExp(`:root body\\.style-${look} \\{([^}]*)\\}`).exec(block)?.[1] ?? "";

describe("Look bundles", () => {
  test("self-hosted fonts come from the installed variable packages, outside generated Looks", () => {
    expect(css).toContain('@import "@fontsource-variable/inter/wght.css";');
    expect(css).toContain('@import "@fontsource-variable/fraunces/wght.css";');
    expect(css).toContain('@import "@fontsource-variable/fraunces/wght-italic.css";');
    expect(css).not.toMatch(/@font-face/);
    expect(block).not.toMatch(/url\s*\(/i);
    expect(css).toContain('body { font-family: var(--font-sans); }');
    expect(css).toContain('font-family: var(--font-display)');
    expect(rule("stone")).not.toContain("Inter");
    expect(rule("stone")).not.toContain("Fraunces");
  });
  test("generated block matches its source", () => expect(css).toBe(render()));
  test("each Look maps to a declared bundle", () => {
    expect(Object.keys(spec.looks).sort()).toEqual(["console", "mauve", "mist", "navy", "neutral", "olive", "stone", "taupe", "zinc"]);
    for (const bundle of Object.values(spec.looks)) expect(spec.bundles[bundle]).toBeDefined();
  });
  test("generated block contains no color literals outside a bundle that declares colors", () => {
    const colored = Object.entries(spec.looks).filter(([, bundle]) => spec.bundles[bundle]?.colors);
    expect(colored.map(([look]) => look)).toEqual(["console"]);
    const literal = /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab)\s*\(/i;
    for (const match of block.matchAll(/([^{}]+)\{([^}]*)\}/g)) {
      const [, selector = "", body = ""] = match;
      if (!literal.test(body)) continue;
      expect(selector).toMatch(/style-console|data-slot="chat-pane"/);
      for (const line of body.split("\n").filter((entry) => literal.test(entry))) expect(line.trim()).toStartWith("--");
    }
  });
  test("standard emits only density and type scale, with all new typography keys deferred", () => {
    expect(Object.entries(spec.bundles.standard ?? {}).filter(([, value]) => value !== null && !String(value === null ? "" : "").length && true).map(([k]) => k).filter((k) => !k.startsWith("rail_"))).toEqual(["type_scale", "density_scale"]);
    expect(rule("stone").trim().split("\n").map((line) => line.trim().split(":")[0]).filter((name) => !name?.startsWith("--rail-"))).toEqual(["--type-scale", "--density-scale"]);
    expect(css).toContain("--spacing: calc(0.25rem * var(--density-scale, 1) * var(--ease-spacing-scale, 1))");
    const easeBlock = css.slice(css.indexOf("EASE-GENERATED:BEGIN"), css.indexOf("EASE-GENERATED:END"));
    expect(easeBlock.match(/--sidebar-row-height:/g)).toHaveLength(1);
    expect(easeBlock.match(/--aui-thread-list-item-min-height:/g)).toHaveLength(1);
  });
  test("card edge variables emit only for explicit bundle modes", () => {
    expect(rule("neutral")).toContain("--card-edge-border: transparent");
    expect(rule("neutral")).toContain("--card-edge-shadow: none");
    for (const look of ["stone", "zinc", "mauve", "olive", "mist", "taupe", "navy"]) {
      expect(rule(look)).not.toContain("--card-edge-");
    }
    const generated = generateLooks(css, { ...spec, bundles: { ...spec.bundles,
      hairline: { ...spec.bundles.studio, card_edge: "hairline" },
      shadow: { ...spec.bundles.studio, card_edge: "shadow" },
    }, looks: { hairline: "hairline", shadow: "shadow" } } as never);
    expect(generated).toContain("--card-edge-border: var(--hairline)");
    expect(generated).toContain("--card-edge-shadow: var(--elevation-2)");
  });
  test("header edge emits only for studio; rail sizing emits for every Look", () => {
    expect(rule("neutral")).toContain("--header-edge: none");
    expect(rule("neutral")).toContain("--header-edge-color: transparent");
    expect(rule("neutral")).toContain("--rail-width: 48px");
    expect(rule("neutral")).toContain("--rail-icon-size: 14px");
    expect(rule("neutral")).toContain("--rail-width-expanded: 200px");
    expect(rule("neutral")).toContain("--rail-row-height: 32px");
    expect(rule("neutral")).not.toMatch(/--rail-row-height:[^;]*var\(--density-scale/);
    expect(rule("neutral")).toContain("--rail-label-size: 12px");
    expect(rule("neutral")).toContain("--rail-group-heading-size: 10px");
    expect(rule("neutral")).toContain("--rail-padding: 8px");
    for (const look of ["stone", "zinc", "mauve", "olive", "mist", "taupe", "navy"]) {
      expect(rule(look)).not.toMatch(/--header-edge/);
      expect(rule(look)).toContain("--rail-icon-size: 14px");
      expect(rule(look)).toContain("--rail-width-expanded: 200px");
    }
    expect(css).toContain('[data-slot="rail-page-header"]');
    expect(css).toContain("border-bottom-color: var(--header-edge-color, var(--border))");
  });
  test("studio bundle matches the approved values", () => {
    expect(spec.bundles.studio).toMatchObject({ font_sans: "\"Inter Variable\", Inter, ui-sans-serif, system-ui, sans-serif", font_display: "\"Fraunces Variable\", Fraunces, ui-serif, Georgia, serif", font_weight_title: 400, font_weight_body: 400, letter_spacing_title: "-0.03em", title_weight: 400, title_tracking: "-0.03em", hero_weight: 400, hero_tracking: "-0.035em", section_weight: 500, section_tracking: "-0.01em", type_scale: 1, density_scale: 0.9, radius_card: 12, radius_thumb: 8, radius_pill: 999, tile_aspect: "auto", surface_step: { light: 3, dark: 5 }, hairline_alpha: 8, card_edge: "none", glass_blur: 14, nav_active: "edge", motion_pill_ms: 150, hover_lift: 0 });
    expect(rule("neutral")).toContain("--radius-card: 12px");
    expect(rule("neutral")).toContain("--density-scale: 0.9");
    expect(rule("neutral")).toContain("--radius-pill: 999px");
    for (const declaration of ["--look-weight-title: 400", "--look-tracking-title: -0.03em", "--look-weight-hero: 400", "--look-tracking-hero: -0.035em", "--look-weight-section: 500", "--look-tracking-section: -0.01em"]) expect(rule("neutral")).toContain(declaration);
    for (const variable of ["--look-weight-title", "--look-tracking-title", "--look-weight-hero", "--look-tracking-hero", "--look-weight-section", "--look-tracking-section"]) expect(rule("stone")).not.toContain(variable);
    expect(rule("neutral")).toContain("--density-scale: 0.9");
  });
  test("semantic text utilities defer weight and tracking to Look tokens", () => {
    for (const declaration of [
      "--text-title--font-weight: var(--look-weight-title, var(--font-weight-title))", "--text-title--letter-spacing: var(--look-tracking-title, inherit)",
      "--text-hero--font-weight: var(--look-weight-hero, var(--font-weight-title))", "--text-hero--letter-spacing: var(--look-tracking-hero, inherit)",
      "--text-section--font-weight: var(--look-weight-section, var(--font-weight-section))", "--text-section--letter-spacing: var(--look-tracking-section, inherit)",
    ]) expect(css).toContain(declaration);
  });
  test("all looks retain type and touch target floors at standard and large ease settings", () => {
    for (const look of Object.keys(spec.looks)) {
      const vars = rule(look);
      expect(Number(/--type-scale: ([\d.]+)/.exec(vars)?.[1])).toBeGreaterThanOrEqual(1);
      const density = Number(/--density-scale: ([\d.]+)/.exec(vars)?.[1]);
      expect(48 * density).toBeGreaterThanOrEqual(43.2);
      expect(Math.max(48, 64) * density).toBeGreaterThanOrEqual(48);
    }
    expect(css).toContain('html[data-ease-targets="large"] [data-slot="button"]');
  });
  test("each generator is idempotent on the committed text", () => {
    const presets = JSON.parse(readFileSync(PRESETS_PATH, "utf8"));
    const easeOnce = generateEase(css, presets);
    const easeTwice = generateEase(easeOnce, presets);
    expect(easeTwice).toBe(easeOnce);
    const looksOnce = generateLooks(css, spec as never);
    const looksTwice = generateLooks(looksOnce, spec as never);
    expect(looksTwice).toBe(looksOnce);
    expect(render()).toBe(css);
  });
  test("Look selector specificity beats both pro-look body rules", () => {
    const specificity = (selector: string) => {
      const ids = (selector.match(/#[\w-]+/g) ?? []).length;
      const classes = (selector.match(/\.[\w-]+|\[[^\]]+\]|:[\w-]+/g) ?? []).length;
      const elements = (selector.match(/(^|\s|>)([a-z][\w-]*)/gi) ?? []).length;
      return [ids, classes, elements];
    };
    const greater = (a: number[], b: number[]) => { for (let i = 0; i < a.length; i++) { if (a[i] !== b[i]) return a[i]! > b[i]!; } return false; };
    const look = specificity(":root body.style-neutral");
    expect(greater(look, specificity("html[data-pro-look] body"))).toBe(true);
    expect(greater(look, specificity("html[data-pro-look] body"))).toBe(true); // same selector in the 720px media rule
  });
});

describe("console Look", () => {
  const bundle = spec.bundles.console as unknown as { scope: string; colors: Record<"light" | "dark", Record<string, string>> };
  const bodyOf = (selector: string) => {
    const at = block.indexOf(`\n${selector} {\n`);
    if (at < 0) throw new Error(`Missing ${selector}`);
    return block.slice(at, block.indexOf("\n}", at));
  };
  const pane = ':is([data-slot="chat-pane"], body:has([data-slot="chat-shell"]))';
  const selectors = {
    light: [":root:not(.dark) body.style-console", `html:not([data-ease-contrast="more"]) ${pane}`],
    dark: [":root.dark body.style-console", `html.dark:not([data-ease-contrast="more"]) ${pane}`],
  };

  test("the chat pane takes type, radius and motion tokens at every contrast setting", () => {
    expect(bundle.scope).toBe(pane);
    for (const selector of [":root body.style-console", pane]) {
      const body = bodyOf(selector);
      for (const declaration of [
        '--font-sans: ui-rounded,', "--radius-card: 22px;", "--composer-radius: 24px;", "--composer-compact-radius: 24px;",
        "--aui-message-font-size: 1.0625rem;", "--aui-message-line-height: 1.6;",
        "--motion-duration-quick: 150ms;", "--motion-duration-base: 200ms;", "--motion-duration-move: 260ms;", "--motion-duration-slow: 300ms;",
        "--motion-ease-enter: cubic-bezier(0.215, 0.61, 0.355, 1);", "--motion-ease-leave: cubic-bezier(0.55, 0.055, 0.675, 0.19);", "--motion-ease-move: cubic-bezier(0.645, 0.045, 0.355, 1);",
      ]) expect(body).toContain(declaration);
      expect(body).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    }
    expect(bodyOf(pane)).toContain("font-family: var(--font-sans);");
    expect(bodyOf(pane)).not.toMatch(/--(rail|density|type-scale)/);
    expect(block).not.toContain("light-dark(#");
  });

  test("colors are explicit light and dark rules, and the chat scope yields to more contrast", () => {
    for (const scheme of ["light", "dark"] as const) for (const selector of selectors[scheme]) {
      const body = bodyOf(selector);
      for (const [name, value] of Object.entries(bundle.colors[scheme])) expect(body).toContain(`--${name}: ${value};`);
      if (selector.includes(pane)) for (const declaration of ["background: var(--background);", "color: var(--foreground);", "--surface-card: var(--card);"]) expect(body).toContain(declaration);
    }
    for (const match of block.matchAll(/([^{}\n]+) \{[^}]*--background:[^}]*\}/g)) {
      if (match[1]!.includes(pane)) expect(match[1]).toContain(':not([data-ease-contrast="more"])');
    }
  });

  test("text pairs pass WCAG AA in both themes", () => {
    const luminance = (hex: string) => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
      return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
    };
    for (const scheme of ["light", "dark"] as const) {
      const c = bundle.colors[scheme];
      for (const [text, surface] of [["foreground", "background"], ["muted-foreground", "background"], ["primary-foreground", "primary"], ["card-foreground", "card"]] as const) {
        const [hi, lo] = [luminance(c[text]!), luminance(c[surface]!)].sort((a, b) => b - a);
        expect((hi! + 0.05) / (lo! + 0.05), `${scheme} ${text}/${surface}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});
