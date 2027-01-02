import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ServiceWall } from "../../gen/ts/service-wall.js";

const SPEC = join(import.meta.dir, "..", "..");
const read = (path: string) => JSON.parse(readFileSync(join(SPEC, path), "utf8"));

test("YouTube exit sharing vocabulary is configured", () => {
  const youtube = read("vocab/service-wall.json").services.youtube;
  expect(youtube.exit_share).toBe(0.7);
  expect(youtube.health_window_hours).toBe(24);
  expect(youtube.jobs).toEqual({
    youtube: "person",
    "youtube.save": "background",
    "youtube.check": "background",
  });
});

test("service wall exit usage and health are bounded optional fields", () => {
  const example = read("fixtures/records/service-wall-exit.alfred.example.json");
  expect(ServiceWall.parse(example)).toMatchObject({ share_used: 0.5, health: 1 });
  expect(ServiceWall.safeParse({ ...example, health: 2 }).success).toBe(false);
  expect(ServiceWall.safeParse({ ...example, share_used: -1 }).success).toBe(false);
});
