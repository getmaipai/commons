import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const css = readFileSync(resolve(import.meta.dir, "tokens.css"), "utf8");

function block(source: string, start: string, end?: string): string {
  const from = source.indexOf(start);
  if (from < 0) throw new Error(`Missing ${start}`);
  const to = end ? source.indexOf(end, from) : source.length;
  return source.slice(from, to < 0 ? undefined : to);
}

function rootValue(token: string): string {
    const root = block(css, "@theme {", "/* LOOKS-GENERATED:BEGIN");
    const match = new RegExp(`${token}:\\s*([^;]+);`).exec(root);
  if (!match) throw new Error(`${token} missing from root token block`);
  return match[1]!.trim();
}

function hex(token: string, source: string): string {
  const match = new RegExp(`${token}:\\s*(#[0-9a-fA-F]{6});`).exec(source);
  if (!match) throw new Error(`${token} missing as a hex color`);
  return match[1]!;
}

function linearChannel(channel: number): number {
  const value = channel / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

function luminance(color: string): number {
  const r = linearChannel(parseInt(color.slice(1, 3), 16));
  const g = linearChannel(parseInt(color.slice(3, 5), 16));
  const b = linearChannel(parseInt(color.slice(5, 7), 16));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high! + 0.05) / (low! + 0.05);
}

function mixForeground(foreground: string, background: string, amount: number): string {
  const channel = (offset: number) => Math.round(
    parseInt(foreground.slice(offset, offset + 2), 16) * amount
      + parseInt(background.slice(offset, offset + 2), 16) * (1 - amount),
  ).toString(16).padStart(2, "0");
  return `#${channel(1)}${channel(3)}${channel(5)}`;
}

describe("UI-SCALE-01", () => {
  test("defines the shared scale in the hand-written root block", () => {
    const expected: Record<string, string> = {
      "--radius-xs": "4px", "--radius-sm": "8px", "--radius-ctl": "12px", "--radius-pop": "16px", "--radius-dock": "20px", "--radius-console": "24px",
      "--ctl-s": "28px", "--ctl": "32px", "--ctl-l": "40px", "--ctl-touch": "44px", "--header-h": "56px", "--aside-control-w": "300px", "--pop-w": "320px", "--dialog-w": "440px",
      "--chip-fill": "color-mix(in srgb, var(--foreground) 6%, transparent)", "--chip-hover": "color-mix(in srgb, var(--foreground) 11%, transparent)", "--chip-press": "color-mix(in srgb, var(--foreground) 16%, transparent)",
      "--surface-well": "color-mix(in srgb, var(--foreground) 4.5%, transparent)", "--accent-soft": "color-mix(in srgb, var(--primary) 16%, transparent)", "--accent-line": "color-mix(in srgb, var(--primary) 50%, transparent)", "--border-strong": "color-mix(in srgb, var(--foreground) 14%, transparent)",
      "--glass-saturate": "160%", "--press-scale-large": "0.985", "--hover-scale": "1.03", "--ring-width": "2px", "--ring-offset": "2px", "--disabled-chip": "0.45", "--disabled-primary": "0.5", "--on-media": "rgb(0 0 0 / 0.55)",
    };
    for (const [name, value] of Object.entries(expected)) expect(rootValue(name)).toBe(value);
    expect(rootValue("--foreground-3")).toMatch(/^color-mix\(in srgb, var\(--foreground\) (?:55|80)%, transparent\)$/);
    expect(rootValue("--elevation-picture")).toBe("0 2px 6px rgb(0 0 0 / 0.12), 0 24px 54px -18px rgb(0 0 0 / 0.24)");
    expect(rootValue("--radius-control")).toBe("var(--radius-ctl)");
    expect(rootValue("--media-card-radius")).toBe("var(--radius-ctl)");
    expect(rootValue("--press-duration")).toBe("100ms");
    expect(rootValue("--motion-reveal-in")).toBe("160ms");
    expect(rootValue("--motion-reveal-out")).toBe("120ms");
    expect(rootValue("--motion-reveal-distance")).toBe("4px");
    expect(rootValue("--motion-reveal-scale")).toBe("0.98");
    expect(rootValue("--font-size-title")).toBe("24px");
    expect(rootValue("--font-size-section")).toBe("16px");
    expect(rootValue("--font-size-body")).toBe("13px");
    expect(rootValue("--font-weight-body")).toBe("400");
    expect(css).toContain("--elevation-accent: 0 10px 28px -12px color-mix(in srgb, var(--primary) 55%, transparent)");
    expect(css).toContain("--surface-well: color-mix(in srgb, black 22%, transparent)");
    expect(css).toContain("--elevation-picture: 0 2px 6px rgb(0 0 0 / 0.35), 0 40px 90px -20px rgb(0 0 0 / 0.7)");
    expect(css).toContain("@media (pointer: coarse), (max-width: 719.98px)");
    expect(css).toContain("--ctl: 44px");
    expect(css).toContain("--ctl-l: 44px");
    expect(css).not.toContain("--press-scale: 0.96;\n  --press-scale:");
  });

  test("keeps the new radius scale from being redefined by dark or look rules", () => {
    const newRadii = ["--radius-xs", "--radius-ctl", "--radius-pop", "--radius-dock", "--radius-console"];
    const dark = block(css, ".dark {", ".brand-logo-light");
    const looks = block(css, "/* LOOKS-GENERATED:BEGIN", "/* LOOKS-GENERATED:END */");
    for (const name of newRadii) {
      expect(dark).not.toMatch(new RegExp(`${name}:\\s*(?!var\\(--radius-)[^;]+;`));
      expect(looks).not.toMatch(new RegExp(`${name}:\\s*(?!var\\(--radius-)[^;]+;`));
    }
    expect(looks).not.toMatch(/--radius-sm:\s*\d+px;/);
  });

  test("foreground-3 has AA contrast on light and dark backgrounds", () => {
    const light = block(css, ":root {", "@media (max-width: 639px)");
    const dark = block(css, ".dark {", ".brand-logo-light");
    const mix = Number(/--foreground-3:\s*color-mix\(in srgb, var\(--foreground\) (\d+)%/.exec(block(css, "@theme {", "/* LOOKS-GENERATED:BEGIN"))?.[1]) / 100;
    for (const theme of [light, dark]) {
      const background = hex("--background", theme);
      const foreground = hex("--foreground", theme);
      expect(contrast(mixForeground(foreground, background, mix), background)).toBeGreaterThanOrEqual(4.5);
    }
  });
});
