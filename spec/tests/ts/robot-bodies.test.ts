import { describe, expect, test } from "bun:test";
import { matchRobotRoute, ROBOT_BODIES, ROBOT_ROUTES, robotBody, robotSessionMayReach } from "../../records/robot";

describe("robot body table", () => {
  test("(plan C5) each body names its discovery, SSH user, device name and clip lines", () => {
    for (const body of ROBOT_BODIES) {
      expect(body.discovery && body.ssh_user && body.device_name).toBeTruthy();
      expect(new Set(body.clip_lines.map((line) => line.id)).size).toBe(body.clip_lines.length);
      expect(body.clip_lines.map((line) => line.id)).toContain(body.bundle_marker);
    }
    expect(robotBody("reachy-mini")?.device_name).toBe("Reachy");
    expect(robotBody("unknown")).toBeUndefined();
  });
});

describe("robotSessionMayReach", () => {
  test("(plan C6) the urgent routes are in the table and reachable", () => {
    expect(robotSessionMayReach("POST", "/api/urgent/cues")).toBe(true);
    expect(robotSessionMayReach("POST", "/api/urgent/events/e1/answer")).toBe(true);
    expect(robotSessionMayReach("POST", "/api/urgent/events/e1/adult-arrived")).toBe(true);
  });
  test("(plan C6) a capability route needs the grant, and pairing routes are never a session's", () => {
    for (const route of ROBOT_ROUTES) {
      const path = route.path.replace(/\/\?$/, "").replace("(?:/app.bin)?", "").replace(/:[A-Za-z]+/g, "x").replace("[A-Za-z0-9_-]{1,64}", "x").replace("(frame|finish)", "frame");
      expect(matchRobotRoute(route.method, path)).toBeDefined();
      const pairing = route.pairingGroup === "pairing" || route.pairingGroup === "enrollment";
      expect(robotSessionMayReach(route.method, path)).toBe(!pairing && route.grant === "control");
    }
    expect(robotSessionMayReach("GET", "/api/people", ["mic", "camera"])).toBe(false);
  });
});
