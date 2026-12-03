import { readFileSync } from "node:fs";
import { describe, expect, test } from "bun:test";

const tokens = readFileSync(new URL("./tokens.css", import.meta.url), "utf8");
const names = [
  "hairline-hi",
  "lane-row",
  "danger-soft",
  "danger-line",
  "studio-ruler-h",
  "studio-lane-video-h",
  "studio-lane-audio-h",
  "studio-lane-gap",
  "studio-clip-radius",
  "studio-head-w",
  "studio-head-w-phone",
  "studio-side-w",
  "studio-handle-w",
  "studio-handle-h",
  "studio-handle-hit",
  "studio-playhead-tab-w",
  "studio-playhead-tab-h",
  "studio-snap-px",
  "studio-caption-h",
  "studio-touch",
];

function blockAfter(source: string, marker: string, opening: string): string {
  const markerIndex = source.indexOf(marker);
  expect(markerIndex, `Could not find ${marker}; add the UI token block.`).toBeGreaterThanOrEqual(0);
  const start = source.indexOf(opening, markerIndex);
  expect(start, `Could not find ${opening} after ${marker}; check the token block syntax.`).toBeGreaterThanOrEqual(0);

  let depth = 0;
  for (let index = start; index < source.length; index += 1) {
    if (source[index] === "{") depth += 1;
    if (source[index] === "}") {
      depth -= 1;
      if (depth === 0) return source.slice(start, index + 1);
    }
  }
  throw new Error(`The block after ${marker} is not closed; close it before continuing.`);
}

describe("UI-STUDIO-01 tokens", () => {
  test("declares every token in the dark defaults and light theme", () => {
    const darkBlock = blockAfter(tokens, "@theme {", "{");
    const lightStart = tokens.indexOf(":root {\n  /* The light root:");
    expect(lightStart, "Could not find the light theme block; restore its identifying comment.").toBeGreaterThanOrEqual(0);
    const lightBlock = blockAfter(tokens.slice(lightStart), ":root {", ":root {");

    for (const name of names) {
      expect(darkBlock, `Missing --${name} in the dark UI-STUDIO-01 block; declare it there.`).toMatch(new RegExp(`--${name}\\s*:`));
      expect(lightBlock, `Missing --${name} in the light theme; declare it in the light root.`).toMatch(new RegExp(`--${name}\\s*:`));
    }
  });

  test("overrides touch targets in the coarse pointer block", () => {
    const coarseIndex = tokens.indexOf("/* UI-STUDIO-01 coarse */");
    expect(coarseIndex, "Could not find the coarse pointer media block; add one for touch sizes.").toBeGreaterThanOrEqual(0);
    const coarseBlock = blockAfter(tokens.slice(coarseIndex), "@media (pointer: coarse)", "{");
    expect(coarseBlock, "Missing the coarse audio lane override; set it to 48px.").toMatch(/--studio-lane-audio-h\s*:\s*48px\s*;/);
    expect(coarseBlock, "Missing the coarse handle hit override; set it to 44px.").toMatch(/--studio-handle-hit\s*:\s*44px\s*;/);
  });
});
