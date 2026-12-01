// Hand-written Zod mirror of ../schemas/stack-notification-inbox-item.schema.json (NOTIFY-01).
import { z } from "zod";
import { StackNotificationCatalogId, StackNotificationAction, StackNotificationLevel } from "./stack-notification-catalog-entry";

const date = z.string().datetime({ offset: true });

export const StackNotificationInboxItem = z.object({
  id: z.string().regex(/^nin_[a-z0-9]{6,}$/),
  at: date,
  entry_id: StackNotificationCatalogId,
  key: z.string().min(1),
  level: StackNotificationLevel,
  title: z.string().min(1),
  text: z.string().min(1),
  fix: StackNotificationAction.nullable(),
  read: z.boolean(),
  resolved: z.boolean(),
}).strict();
export type StackNotificationInboxItem = z.infer<typeof StackNotificationInboxItem>;
