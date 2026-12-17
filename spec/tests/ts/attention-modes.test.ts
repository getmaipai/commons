import { describe, expect, test } from "bun:test";
import vocab from "../../vocab/attention-modes.json";

const attentionModes = vocab.modes as Record<string, any>;
const ATTENTION_MODES = Object.keys(attentionModes);

describe("attention-modes", () => {
  test("the five modes are values defined once", () => {
    expect([...ATTENTION_MODES].sort()).toEqual(["company", "find", "quiet", "viewing", "watch"]);
    for (const m of ATTENTION_MODES) {
      const v = attentionModes[m];
      expect(Array.isArray(v.looks_for)).toBe(true);
      expect(["quickly", "not_for_people", "no", "not_used"]).toContain(v.fades);
      expect(["person", "home_view", "screen", "home", "center"]).toContain(v.rests_on);
    }
    expect(attentionModes.company.rests_on).toBe("person");
    expect(attentionModes.quiet.looks_for).toEqual(["sound_direction"]);
  });
});
