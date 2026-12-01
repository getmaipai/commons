// Hand-written Zod mirror of ../schemas/stack-fit-solver.schema.json (the fit solver's preview answer).
import { z } from "zod";

const State = z.enum(["resident", "onDemand"]);
const Device = z.object({
  id: z.string(), name: z.string(), kind: z.enum(["internal", "external", "cpu"]),
  usable_bytes: z.number().min(0), reserve_bytes: z.number().min(0), free_bytes: z.number(),
  segments: z.array(z.object({ feature: z.string(), label: z.string(), bytes: z.number().min(0), weights_bytes: z.number().min(0).nullable(), measured: z.boolean(), state: State }).strict()),
}).strict();
const Plan = z.object({
  ok: z.boolean(),
  placements: z.array(z.object({ feature: z.string(), role: z.string(), model: z.string(), label: z.string(), device_id: z.string(), bytes: z.number().min(0), state: State, run_on: z.string().optional() }).strict()),
  unavailable: z.array(z.object({ feature: z.string(), reason: z.string() }).strict()),
  shortfalls: z.array(z.object({ feature: z.string(), needed_bytes: z.number().min(0), best_free_bytes: z.number().min(0), reason: z.string() }).strict()),
  devices: z.array(Device),
  totals: z.object({ usable_bytes: z.number().min(0), used_bytes: z.number().min(0), reserved_bytes: z.number().min(0), free_bytes: z.number() }).strict(),
}).strict();
const RunOnChoice = z.string();
const RunOnView = z.object({
  feature: z.string(), role: z.string(), label: z.string(), value: RunOnChoice,
  options: z.array(z.object({ value: RunOnChoice, label: z.string() }).strict()),
  unmet: z.object({ got_device_id: z.string().nullable(), reason: z.string() }).strict().nullable(),
  acknowledged: z.boolean(), critical: z.boolean(),
}).strict();
export const StackFitSolver = z.object({
  run_on: z.array(RunOnView).optional(),
  features: z.array(z.string()), guaranteed: Plan, full: Plan, reasons: z.array(z.string()),
  devices_seen: z.array(z.object({ id: z.string(), name: z.string(), kind: z.string(), volatile: z.boolean() }).strict()),
}).strict();
export type StackFitSolver = z.infer<typeof StackFitSolver>;
