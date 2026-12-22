// GENERATED FILE. Do not edit by hand.
// Source: spec/schemas/hosted-robot.schema.json
// Regenerate with: cd spec && bun run gen:ts

import { z } from "zod";

/**Home-owned hosted robot credentials and leased ports, keyed by role. Voice, avatar and vision roles are derived from capabilities; control is required only for gateway-served robots.*/
export const HostedRobot = z
  .object({
    deviceId: z.string().regex(new RegExp("^device-[a-z0-9]{6,}$")),
    label: z.string().min(1).max(60),
    personId: z.string().regex(new RegExp("^person-[a-z0-9]{6,}$")),
    secretHash: z.string().min(1),
    enrollCodeId: z.string().min(1),
    createdAt: z.string().datetime({ offset: true }),
    capabilities: z
      .array(z.enum(["mic", "speaker", "screen", "camera"]))
      .refine(
        (arr) => arr.every((item, i) => arr.indexOf(item) == i),
        "All items must be unique!",
      ),
    ports: z.record(z.string(), z.number().int().gte(62900).lte(62999)),
  })
  .strict()
  .superRefine((value, ctx) => {
    const allowedRoles = ["voice", "avatar", "vision", "control"];
    for (const role of Object.keys(value.ports)) {
      if (!allowedRoles.includes(role))
        ctx.addIssue({
          code: "custom",
          message: "unknown robot port role",
          path: ["ports", role],
        });
    }
    const needed = new Set<string>();
    if (
      value.capabilities.includes("mic") ||
      value.capabilities.includes("speaker")
    )
      needed.add("voice");
    if (value.capabilities.includes("screen")) needed.add("avatar");
    if (value.capabilities.includes("camera")) needed.add("vision");
    for (const role of needed)
      if (value.ports[role as keyof typeof value.ports] === undefined) {
        ctx.addIssue({
          code: "custom",
          message: `capabilities require the ${role} port`,
          path: ["ports", role],
        });
      }
  })
  .describe(
    "Home-owned hosted robot credentials and leased ports, keyed by role. Voice, avatar and vision roles are derived from capabilities; control is required only for gateway-served robots.",
  );
export type HostedRobot = z.infer<typeof HostedRobot>;
