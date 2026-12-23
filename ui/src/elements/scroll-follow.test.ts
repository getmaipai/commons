import { describe, expect, test } from "bun:test";
import { INITIAL_FOLLOW, nextFollow, type FollowState } from "./scroll-follow";

const off: FollowState = { following: false, showJump: true };

describe("nextFollow thresholds 80, 48, 12", () => {
  test("starts following with no button", () => {
    expect(INITIAL_FOLLOW).toEqual({ following: true, showJump: false });
  });
  test("a scroll up of 48 px or less keeps following", () => {
    expect(nextFollow(INITIAL_FOLLOW, { type: "scroll", distance: 48 })).toEqual(INITIAL_FOLLOW);
  });
  test("a scroll up past 48 px stops following and shows the button", () => {
    expect(nextFollow(INITIAL_FOLLOW, { type: "scroll", distance: 49 })).toEqual(off);
  });
  test("hysteresis: between 12 and 48 px while stopped stays stopped", () => {
    expect(nextFollow(off, { type: "scroll", distance: 30 })).toEqual(off);
    expect(nextFollow(off, { type: "scroll", distance: 13 })).toEqual(off);
  });
  test("within 12 px resumes following and hides the button", () => {
    expect(nextFollow(off, { type: "scroll", distance: 12 })).toEqual(INITIAL_FOLLOW);
    expect(nextFollow(off, { type: "scroll", distance: 0 })).toEqual(INITIAL_FOLLOW);
  });
  test("growth with the person within 80 px keeps following", () => {
    expect(nextFollow(INITIAL_FOLLOW, { type: "grew", distance: 80 })).toEqual(INITIAL_FOLLOW);
  });
  test("growth with the person beyond 80 px stops following", () => {
    expect(nextFollow(INITIAL_FOLLOW, { type: "grew", distance: 81 })).toEqual(off);
  });
  test("growth never resumes following", () => {
    expect(nextFollow(off, { type: "grew", distance: 0 })).toEqual(off);
  });
  test("send, jump and open always follow", () => {
    for (const type of ["send", "jump", "open"] as const) expect(nextFollow(off, { type })).toEqual(INITIAL_FOLLOW);
  });
  test("prepending older messages changes nothing", () => {
    expect(nextFollow(off, { type: "prepend" })).toEqual(off);
    expect(nextFollow(INITIAL_FOLLOW, { type: "prepend" })).toEqual(INITIAL_FOLLOW);
  });
});
