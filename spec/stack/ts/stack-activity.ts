// Hand-written Zod mirror of ../schemas/stack-activity.schema.json.
import { z } from "zod";

const date = z.string().datetime({ offset: true });
export const StackActivityState = z.enum(["queued", "running", "waiting_for_you", "paused", "stalled", "done", "failed", "cancelled"]);
export const StackActivityItem = z.object({
  id: z.string().min(1),
  kind: z.string().min(1),
  label: z.string().min(1),
  detail: z.string().min(1).nullable().optional(),
  source: z.string().min(1).nullable().optional(),
  role: z.string().min(1).nullable(),
  model: z.string().min(1).nullable(),
  state: StackActivityState,
  percent: z.number().int().min(0).max(100).nullable(),
  started_at: date.nullable(),
  elapsed_s: z.number().int().nonnegative().nullable(),
  eta_s: z.number().int().nonnegative().nullable(),
  position: z.number().int().min(1).nullable(),
  waiting_reason: z.string().min(1).nullable(),
  can_pause: z.boolean(),
  can_cancel: z.boolean(),
  outcome: z.string().min(1).nullable(),
}).strict();
export type StackActivityItem = z.infer<typeof StackActivityItem>;

export const StackActivityEngine = z.object({
  id: z.string().min(1),
  role: z.string().min(1).nullable(),
  state: z.enum(["loaded", "loading", "idle", "stopped", "crashed"]),
  bytes: z.number().int().nonnegative(),
  job_id: z.string().nullable(),
}).strict();
export type StackActivityEngine = z.infer<typeof StackActivityEngine>;

export const StackActivity = z.object({
  sampled_at: date,
  health: z.enum(["ok", "degraded", "down", "updating"]),
  running: z.array(StackActivityItem),
  queued: z.array(StackActivityItem),
  recent: z.array(StackActivityItem).max(20),
  engines: z.array(StackActivityEngine),
  computer: z.object({
    memory: z.object({ total_bytes: z.number().int().nonnegative(), free_bytes: z.number().int().nonnegative(), budget_bytes: z.number().int().nonnegative(), pressure: z.enum(["normal", "warn", "critical"]) }).strict(),
    hottest_c: z.number().nullable(),
  }).strict(),
  needs_attention: z.number().int().nonnegative(),
}).strict();
export type StackActivity = z.infer<typeof StackActivity>;
