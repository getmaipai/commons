import { describe, expect, test } from "bun:test";
import robotNetwork from "../../vocab/robot-network.json";
import { ROBOT_CAPABILITIES, ROBOT_CAPABILITY_ROLES, ROBOT_PORT_MIN, ROBOT_PORT_MAX, ROBOT_ROUTES, robotSessionMayReach } from "../../records/robot";

const homeRoutes: Array<[string, string]> = [
  ["POST", "/api/turn"], ["POST", "/api/turn/stream"], ["POST", "/api/turn/turn_1/cancel"],
  ["POST", "/api/stt/transcribe"], ["GET", "/api/devices/me/media-words"], ["POST", "/api/devices/me/media-words"],
  ["POST", "/api/music/identify"], ["GET", "/api/stt/stream"], ["GET", "/api/voice/duplex"],
  ["GET", "/api/devices/me/events"], ["GET", "/api/devices/me/firmware-update/app.bin"], ["POST", "/api/tts"],
  ["PUT", "/api/devices/me/state"], ["PUT", "/api/devices/me/checkin"], ["PUT", "/api/devices/me/pulse"], ["POST", "/api/devices/me/handling"],
  ["GET", "/api/devices/me/assets"], ["GET", "/api/devices/me/assets/asset_1"], ["GET", "/api/devices/me/hub-endpoints"],
  ["GET", "/api/devices/me/people"], ["GET", "/api/biometric-prints/sync"], ["POST", "/api/devices/me/stream/stream_1"],
  ["POST", "/api/devices/me/vision"], ["POST", "/api/devices/me/hands"], ["POST", "/api/perception/recognize"], ["POST", "/api/devices/me/survey/survey_1/frame"],
  ["POST", "/api/devices/me/attention"], ["POST", "/api/devices/me/notices"],
  ["POST", "/api/devices/me/notices/resolve"],
  ["POST", "/api/urgent/cues"], ["POST", "/api/urgent/events/urgent-1/answer"], ["POST", "/api/urgent/events/urgent-1/adult-arrived"], ["POST", "/api/devices/me/self-test/request_1"],
];

describe("robot network contract", () => {
  test("TS exports are derived from the JSON source", () => {
    expect(ROBOT_CAPABILITIES).toEqual(robotNetwork.capabilities);
    expect(ROBOT_CAPABILITY_ROLES).toEqual(robotNetwork.capability_roles);
    expect(ROBOT_PORT_MIN).toBe(robotNetwork.port_range.min);
    expect(ROBOT_PORT_MAX).toBe(robotNetwork.port_range.max);
    expect(ROBOT_ROUTES).toEqual(robotNetwork.routes);
  });

  test("every Home session route is covered and unrelated paths are refused", () => {
    expect(homeRoutes).toHaveLength(33);
    for (const [method, path] of homeRoutes) expect(robotSessionMayReach(method, path, ["mic", "speaker", "screen", "camera"]), `${method} ${path}`).toBe(true);
    expect(robotSessionMayReach("GET", "/api/people")).toBe(false);
    expect(robotSessionMayReach("GET", "/")).toBe(false);
  });
});

import { matchRobotRoute } from "../../records/robot";
describe("pairing routes", () => {
  test("code, poll and redeem are gateway routes on the control grant but never reachable by a robot session", () => {
    for (const [method, path, group] of [["POST", "/api/auth/quick-connect/code", "pairing"], ["GET", "/api/auth/quick-connect/poll", "pairing"], ["POST", "/api/auth/devices/redeem", "enrollment"]]) {
      expect(matchRobotRoute(method, path)?.grant).toBe("control");
      expect(matchRobotRoute(method, path)?.pairingGroup).toBe(group);
      expect(robotSessionMayReach(method, path)).toBe(false);
    }
    expect(matchRobotRoute("GET", "/api/auth/quick-connect/code")).toBeUndefined();
  });
});
describe("matchRobotRoute", () => {
  test("returns the route and its grant, including the firmware download", () => {
    expect(matchRobotRoute("GET", "/api/devices/me/firmware-update/app.bin")?.grant).toBe("control");
    expect(matchRobotRoute("GET", "/api/voice/duplex")?.grant).toBe("mic");
    expect(matchRobotRoute("GET", "/api/people")).toBeUndefined();
  });
});
