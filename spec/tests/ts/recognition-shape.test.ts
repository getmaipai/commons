import { describe, expect, test } from "bun:test";
import { RecognitionRequest } from "../../gen/ts/recognition-request.js";
import { RecognitionResult } from "../../gen/ts/recognition-result.js";
import { CameraAlertRule } from "../../gen/ts/camera-alert-rule.js";
import frigateReq from "../../fixtures/recognition-request.frigate.example.json";
import chatReq from "../../fixtures/recognition-request.chat.example.json";
import robotReq from "../../fixtures/recognition-request.robot.example.json";
import result from "../../fixtures/recognition-result.delivery.example.json";
import rule from "../../fixtures/camera-alert-rule.delivery.example.json";

describe("recognition shapes", () => {
  test("a Frigate, a chat and a robot request validate", () => {
    for (const f of [frigateReq, chatReq, robotReq]) expect(RecognitionRequest.safeParse(f).success).toBe(true);
    expect(frigateReq.media.kind).toBe("frigate_event");
    expect(frigateReq.hints?.plate?.text).toBe("ABC1234");
    expect(chatReq.context.learn).toBe(false);
    expect(robotReq.find?.queries).toHaveLength(2);
    expect(RecognitionRequest.safeParse({ ...robotReq, find: { queries: [] } }).success).toBe(false);
  });
  test("a request needs a source and refuses unknown fields", () => {
    expect(RecognitionRequest.safeParse({ ...chatReq, source_id: undefined }).success).toBe(false);
    expect(RecognitionRequest.safeParse({ ...chatReq, pixels: "x" }).success).toBe(false);
  });
  test("a delivery result validates and keeps the narration and models", () => {
    expect(RecognitionResult.safeParse(result).success).toBe(true);
    expect(result.carriers[0].brand).toBe("amazon");
    expect(result.tiers.length).toBeGreaterThan(0);
    expect(RecognitionResult.safeParse({ ...result, confidence: 1.5 }).success).toBe(false);
  });
  test("an alert rule validates, and a rule with no recipient does not", () => {
    expect(CameraAlertRule.safeParse(rule).success).toBe(true);
    expect(CameraAlertRule.safeParse({ ...rule, recipients: [] }).success).toBe(false);
    expect(CameraAlertRule.safeParse({ ...rule, match: { kind: "carrier" } }).success).toBe(true);
  });
});
