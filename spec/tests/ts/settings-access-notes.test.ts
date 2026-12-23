import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const keys = JSON.parse(readFileSync(join(import.meta.dir, "../../settings/keys.json"), "utf8")) as Array<Record<string, unknown>>;

test("access.notes is a person allowance: adults on, teens and children off by default, honoured by home", () => {
  const entry = keys.find((k) => k.key === "access.notes");
  expect(entry).toBeDefined();
  expect(entry).toMatchObject({
    scope: "person", selector: "boolean", merge: "override", default: true,
    band_default: { child: false, teen: false, adult: true },
    level: "basic", secret: false, lives_in: "person.allowance", honoured_by: ["home"],
  });
  expect(keys.filter((k) => k.key === "access.notes")).toHaveLength(1);
});

test("spec version is at or past the release that added the key", () => {
  const pkg = JSON.parse(readFileSync(join(import.meta.dir, "../../package.json"), "utf8"));
  expect(Number(pkg.version.split(".")[2])).toBeGreaterThanOrEqual(596);
});
