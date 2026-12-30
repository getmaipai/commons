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
