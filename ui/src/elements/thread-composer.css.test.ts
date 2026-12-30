import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";

test("the compact composer textarea is a block, so no descender gap lifts the text off the controls' centre line", () => {
  const css = readFileSync(new URL("./thread-composer.css", import.meta.url), "utf8");
  const rule = css.match(/\[data-density="compact"\] textarea \{[^}]*\}/);
  expect(rule?.[0]).toContain("display: block");
});

test("the compact composer lead and trail wrappers grow with large text: min-height 48px, no fixed height", () => {
  const css = readFileSync(new URL("./thread-composer.css", import.meta.url), "utf8");
  for (const child of ["first-child", "last-child"]) {
    const rule = css.match(new RegExp(`\\.aui-composer-action-wrapper > :${child} \\{[^}]*\\}`));
    expect(rule?.[0]).toContain("min-height: var(--composer-compact-group-height, 48px)");
    expect(rule?.[0]).not.toMatch(/(^|[^-])height: (48px|var)/);
  }
});

test("the compact text field is at least the 48px hit target and overhangs a shorter row instead of growing the box", () => {
  const css = readFileSync(new URL("./thread-composer.css", import.meta.url), "utf8");
  expect(css).toContain("--_field: max(var(--_field-min), var(--_hit));");
  expect(css).toContain("min-height: var(--_field);");
  expect(css).toContain("margin-block: calc((var(--_field-min) - var(--_field)) / 2);");
  expect(css).toContain("max-height: var(--_field) !important;");
});
