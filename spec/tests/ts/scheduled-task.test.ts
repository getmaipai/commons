// ST1: a scheduled turn always runs as someone. The record itself (kind `turn`, `deliver_on`) shipped with SCHED-02.
import { expect, test } from "bun:test";
import { ScheduledTask } from "../../gen/ts/scheduled-task.js";

const task = { id: "sched-abc12345", person: "person-sage000001", kind: "turn", executor: "hub", once_at: "2026-12-17T07:00:00Z", what: { text: "morning note", targets: [] }, enabled: true, state: "active", grant_snapshot: [], provenance: "hub", created_at: "2026-12-16T00:00:00Z", updated_at: "2026-12-16T00:00:00Z", hlc: "1:0:aaaaaa" };

test("a turn task without an owner person is rejected", () => {
  const { person, ...ownerless } = task;
  expect(person).toBeTruthy();
  expect(ScheduledTask.safeParse(ownerless).success).toBe(false);
  expect(ScheduledTask.shape.kind.options).toContain("turn");
  expect(ScheduledTask.safeParse({ ...ownerless, person }).error?.issues.map((i) => i.path.join(".")) ?? []).not.toContain("person");
});
