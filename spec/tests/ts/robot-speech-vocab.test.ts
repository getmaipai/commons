import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

// Three vocab files only the robot host reads (by path). Their shape is checked
// here too, so a bad edit fails in spec before it reaches a robot.
const load = (name: string) => JSON.parse(readFileSync(new URL(`../../vocab/${name}`, import.meta.url), "utf8"));

describe("reply moods", () => {
  const { moods } = load("reply-moods.json") as { moods: string[] };
  test("is a list of unique lowercase names that includes neutral", () => {
    expect(moods.length).toBeGreaterThan(0);
    expect(new Set(moods).size).toBe(moods.length);
    for (const mood of moods) expect(mood).toMatch(/^[a-z]+$/);
    expect(moods).toContain("neutral");
  });
});

describe("wake methods", () => {
  const { methods } = load("wake-methods.json") as { methods: Record<string, string>[] };
  test("every method has a unique id, words for people, a capability and a setting", () => {
    expect(methods.length).toBeGreaterThan(0);
    for (const key of ["id", "capability", "setting"]) expect(new Set(methods.map((method) => method[key])).size).toBe(methods.length);
    for (const method of methods) {
      expect(method.id).toMatch(/^[a-z_]+$/);
      expect(method.label).toBeTruthy();
      expect(method.description).toBeTruthy();
      expect(method.capability).toMatch(/^wake_[a-z_]+$/);
      expect(method.setting).toBe(`robot.wake.${method.id}`);
    }
  });
});

describe("vocal effort thresholds", () => {
  const rule = load("vocal-effort-thresholds.json") as Record<string, number | number[] | string>;
  test("every number is finite and the ranges are in order", () => {
    for (const [key, value] of Object.entries(rule)) {
      if (key === "$comment") continue;
      for (const item of Array.isArray(value) ? value : [value]) expect(Number.isFinite(item)).toBe(true);
    }
    expect(rule.pitch_min_hz as number).toBeLessThan(rule.pitch_max_hz as number);
    expect(rule.tilt_low_max_hz as number).toBeLessThanOrEqual(rule.tilt_high_min_hz as number);
    expect(rule.hop_s as number).toBeLessThanOrEqual(rule.frame_s as number);
    const probes = rule.tilt_probe_hz as number[];
    expect([...probes].sort((a, b) => a - b)).toEqual(probes);
  });
});
