// Hand-written Zod mirror of ../schemas/stack-notification-catalog-entry.schema.json (NOTIFY-01).
import { z } from "zod";

export const StackNotificationLevel = z.enum(["immediate", "time_sensitive", "passive"]);
export const StackNotificationSourceKind = z.enum(["health", "event"]);
export const StackNotificationGroup = z.enum(["engines", "storage", "updates", "browser", "hardware", "network", "system"]);
export const StackNotificationRepeat = z.enum(["never", "daily", "6h"]);

const date = z.string().datetime({ offset: true });

// A catalog id: a lowercase group, then one or more dot-separated parts.
export const StackNotificationCatalogId = z.string().regex(/^[a-z]+(\.[a-z_-]+)+$/);

export const StackNotificationAction = z.object({
  label: z.string().min(1),
  kind: z.enum(["open_screen", "stack_action"]),
  screen: z.string().min(1).optional(),
  action: z.string().min(1).optional(),
}).strict().superRefine((value, ctx) => {
  if (value.kind === "open_screen" && value.screen === undefined) {
    ctx.addIssue({ code: "custom", message: "an open_screen action names the screen it opens" });
  }
});
export type StackNotificationAction = z.infer<typeof StackNotificationAction>;

export const StackNotificationCatalogEntry = z.object({
  id: StackNotificationCatalogId,
  source: z.object({ type: StackNotificationSourceKind, match: z.string().min(1) }).strict(),
  level: StackNotificationLevel,
  audience: z.literal("operator"),
  template: z.string().min(1).max(200).regex(/^[^\u2014]+$/, "a template never carries an em dash"),
  actions: z.array(StackNotificationAction),
  group: StackNotificationGroup,
  default_on: z.boolean(),
  repeat: StackNotificationRepeat,
  resolves: z.boolean(),
}).strict();
export type StackNotificationCatalogEntry = z.infer<typeof StackNotificationCatalogEntry>;
