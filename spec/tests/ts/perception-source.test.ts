import { describe, expect, test } from "bun:test";
import { PerceptionSource } from "../../gen/ts/perception-source.js";
import { PerceptionInput } from "../../gen/ts/perception-input.js";
import robot from "../../fixtures/perception-source.robot.example.json";
import camera from "../../fixtures/perception-source.camera.example.json";
import still from "../../fixtures/perception-source.still.example.json";
import upload from "../../fixtures/perception-source.upload.example.json";
import input from "../../fixtures/perception-input.picture.example.json";

describe("perception-source", () => {
  test("robot, camera, still and chat upload fixtures validate", () => {
    for (const f of [robot, camera, still, upload]) expect(PerceptionSource.safeParse(f).success).toBe(true);
    expect([robot.kind, camera.kind, still.kind, upload.kind]).toEqual(["robot", "ptz_camera", "still", "chat_upload"]);
    expect(robot.can.aim).toBe("head_body");
    expect(robot.geometry).toEqual({ hfov_deg: 87.6, vfov_deg: 58, yaw_min_deg: -170, yaw_max_deg: 170, pitch_min_deg: -30, pitch_max_deg: 25 });
    expect(still.can.over_time).toBe(false);
  });
  test("an input carries source id, time, media kind and language", () => {
    expect(PerceptionInput.safeParse(input).success).toBe(true);
    expect(PerceptionInput.safeParse({ ...input, pose: { yaw_deg: 1 } }).success).toBe(false);
    expect(PerceptionInput.safeParse({ ...input, source_id: undefined }).success).toBe(false);
    expect(PerceptionSource.safeParse({ ...robot, extra: 1 }).success).toBe(false);
  });
});
