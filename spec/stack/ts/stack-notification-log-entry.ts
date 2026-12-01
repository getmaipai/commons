// Hand-written Zod mirror of ../schemas/stack-notification-log-entry.schema.json (NOTIFY-01).
import { z } from "zod";
import { StackNotificationCatalogId } from "./stack-notification-catalog-entry";

const date = z.string().datetime({ offset: true });

export const StackNotificationLogResult = z.enum(["sent", "failed", "held", "skipped"]);

// One send attempt recorded by the Stack. Strict on purpose: no message body
// property, so the log never keeps what a notifier sent.
export const StackNotificationLogEntry = z.object({
  id: z.string().regex(/^nlg_[a-z0-9]{6,}$/),
  at: date,
  entry_id: StackNotificationCatalogId,
  key: z.string().min(1),
  notifier: z.string().min(1).max(60),
  result: StackNotificationLogResult,
  attempts: z.number().int().min(0).max(3),
  error_code: z.string().min(1).nullable(),
}).strict();
export type StackNotificationLogEntry = z.infer<typeof StackNotificationLogEntry>;
