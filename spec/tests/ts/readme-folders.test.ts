// Every top-level record folder under spec/ must be named in spec/README.md.
import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const SPEC = join(import.meta.dir, "..", "..");
// Not record folders: tests, generated output, tooling, installed packages.
const SKIP = new Set(["tests", "gen", "node_modules", "scripts"]);

const readme = readFileSync(join(SPEC, "README.md"), "utf-8");
const folders = readdirSync(SPEC, { withFileTypes: true })
  .filter((e) => e.isDirectory() && !e.name.startsWith(".") && !SKIP.has(e.name))
  .map((e) => e.name)
  .sort();

describe("spec/README.md folder coverage", () => {
  for (const name of folders) {
    test(`${name}/ is named in the README`, () => {
      expect(readme.includes(`\`${name}/`) || readme.includes(`\`${name}\``)).toBe(true);
    });
  }
});
