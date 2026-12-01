// Hand-written Zod mirror of ../schemas/stack-notifier.schema.json (NOTIFY-01).
import { z } from "zod";

export const StackNotifierKind = z.enum(["bell", "telegram", "ntfy", "webhook", "email"]);
export const StackNotifierState = z.enum(["active", "paused", "failing", "not_tested"]);

const url = z.string().url().regex(/^https?:\/\//);
const date = z.string().datetime({ offset: true });

// The config half of the record, strict per kind. A secret VALUE never lives
// here: only `secret_set` says whether one is stored in the secrets store.
export const StackNotifierConfigBell = z.object({}).strict();
export const StackNotifierConfigTelegram = z.object({ chat_id: z.string().min(1) }).strict();
export const StackNotifierConfigNtfy = z.object({ server: url, topic: z.string().min(1) }).strict();
export const StackNotifierConfigWebhook = z.object({ url: url }).strict();
export const StackNotifierConfigEmail = z.object({
  host: z.string().min(1),
  port: z.number().int().min(1).max(65535),
  from: z.string().min(1),
  to: z.string().min(1),
  user: z.string().min(1),
}).strict();

const CONFIG_BY_KIND = {
  bell: StackNotifierConfigBell,
  telegram: StackNotifierConfigTelegram,
  ntfy: StackNotifierConfigNtfy,
  webhook: StackNotifierConfigWebhook,
  email: StackNotifierConfigEmail,
};

export const StackNotifierConfig = z.union([
  StackNotifierConfigBell,
  StackNotifierConfigTelegram,
  StackNotifierConfigNtfy,
  StackNotifierConfigWebhook,
  StackNotifierConfigEmail,
]);
export type StackNotifierConfig = z.infer<typeof StackNotifierConfig>;

export const StackNotifier = z.object({
  id: z.string().regex(/^ntf_[a-z0-9]{6,}$/),
  kind: StackNotifierKind,
  name: z.string().min(1).max(60),
  enabled: z.boolean(),
  state: StackNotifierState,
  short_messages: z.boolean(),
  route: z.string().min(1).nullable(),
  events: z.array(z.string().regex(/^[a-z]+(\.[a-z_-]+)+$/)).nullable(),
  config: StackNotifierConfig,
  secret_set: z.boolean(),
  last_used_at: date.nullable(),
  last_error: z.string().nullable(),
  created_at: date,
}).strict().superRefine((value, ctx) => {
  const bad = (message: string) => ctx.addIssue({ code: "custom", message });
  if (!CONFIG_BY_KIND[value.kind].safeParse(value.config).success) bad(`a ${value.kind} notifier carries its own config keys, nothing else`);
  if (value.kind === "bell") {
    if (!value.enabled) bad("the bell is always enabled");
    if (value.state !== "active") bad("the bell is always active");
    if (value.route !== null) bad("the bell has no egress route");
  }
});
export type StackNotifier = z.infer<typeof StackNotifier>;
