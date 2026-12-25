import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { BOT_CAPABILITY_CLAUSES, bodyClauses } from "../../body/ts/clauses";
import { RobotState } from "../../gen/ts/robot-state";

describe("bot capability clauses (COMPANION-PROMPT-01)", () => {
  test("every name in order has a clause and every clause is in order", () => {
    const { order, clauses } = BOT_CAPABILITY_CLAUSES;
    expect([...order].sort()).toEqual(Object.keys(clauses).sort());
  });
  test("no em dash anywhere in the vocabulary", () => {
    expect(readFileSync(new URL("../../vocab/bot-capabilities.json", import.meta.url), "utf8")).not.toContain("\u2014");
  });
  test("a robot that never reported gets no clause", () => {
    expect(bodyClauses(null)).toEqual([]);
    expect(bodyClauses(undefined)).toEqual([]);
  });
  test("declared names give has sentences and the rest give lacks sentences", () => {
    const text = bodyClauses(["camera", "motion"]);
    const { clauses, preamble, closing } = BOT_CAPABILITY_CLAUSES;
    expect(text[0]).toBe(preamble);
    expect(text.at(-1)).toBe(closing);
    expect(text).toContain(clauses.camera!.has);
    expect(text).toContain(clauses.motion!.has);
    expect(text).toContain(clauses.face_display!.lacks);
    expect(text).not.toContain(clauses.camera!.lacks);
  });
  test("an empty declared set says every limit", () => {
    const text = bodyClauses([]);
    for (const name of BOT_CAPABILITY_CLAUSES.order) expect(text).toContain(BOT_CAPABILITY_CLAUSES.clauses[name]!.lacks);
    expect(text.length).toBe(BOT_CAPABILITY_CLAUSES.order.length + 2);
  });
  test("unknown declared names are ignored", () => {
    expect(bodyClauses(["warp_drive"])).toEqual(bodyClauses([]));
  });
  test("the state frame fixture carrying capabilities validates", () => {
    const fixture = JSON.parse(readFileSync(new URL("../../fixtures/records/robot-state.capabilities.example.json", import.meta.url), "utf8"));
    expect(RobotState.safeParse(fixture).success).toBe(true);
    expect(fixture.capabilities).toContain("camera");
  });
});
