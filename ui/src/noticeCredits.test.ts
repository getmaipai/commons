import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const read = (rel: string) => readFileSync(new URL(rel, import.meta.url), "utf8");
const notice = read("../../NOTICE").toLowerCase();

// First-party packages need no third-party credit.
const FIRST_PARTY = new Set(["@maipai/spec"]);
// Packages whose licence could not be read from the local node_modules.
// Name each one here with the reason; it stays out of NOTICE until verified.
const UNVERIFIED: Record<string, string> = {
  "@earendil-works/pi-coding-agent": "not installed locally; licence and holder unread",
};

function missing(pkgPath: string): string[] {
  const deps = Object.keys(JSON.parse(read(pkgPath)).dependencies ?? {});
  return deps.filter(
    (d) => !FIRST_PARTY.has(d) && !(d in UNVERIFIED) && !notice.includes(d.toLowerCase()),
  );
}

describe("NOTICE credits every runtime dependency", () => {
  for (const [label, path] of [
    ["ui", "../package.json"],
    ["core", "../../core/package.json"],
    ["spec", "../../spec/package.json"],
    ["code-agent", "../../code-agent/package.json"],
    ["docs-kit", "../../docs-kit/package.json"],
  ] as const) {
    test(`${label} dependencies are all in NOTICE`, () => {
      const gone = missing(path);
      expect(
        gone,
        `NOTICE is missing ${gone.length} ${label} dependencies: ${gone.join(", ")}. Add each to NOTICE with its licence.`,
      ).toEqual([]);
    });
  }
});
