// GENERATED FILE. Do not edit by hand.
// Source: spec/schemas/computer-access.schema.json
// Regenerate with: cd spec && bun run gen:ts

import { z } from "zod";

/**An admin grants one person one computer at one level for coding agents. Default none. The computer's own helper enforces the smaller of this and the ceiling and offer list set on the computer. It is not a Grant: `use:code` stays the feature gate and deny wins. Home and the helper refuse `no_ask` with level `machine`, whoever sets it.*/
export const ComputerAccess = z
  .object({
    id: z.string().regex(new RegExp("^cacc-[a-z0-9]{6,}$")),
    person_id: z.string().regex(new RegExp("^person-[a-z0-9]{6,}$")),
    computer_id: z.string().regex(new RegExp("^pc[a-z0-9]{6,}$")),
    level: z.enum(["look", "folders", "machine"]),
    /**Folder names from the computer's offer list, never paths. Empty for `machine`.*/
    folders: z
      .array(z.string().regex(new RegExp("^[^/\\\\]{1,100}$")))
      .max(50)
      .refine(
        (arr) => arr.every((item, i) => arr.indexOf(item) == i),
        "All items must be unique!",
      )
      .describe(
        "Folder names from the computer's offer list, never paths. Empty for `machine`.",
      ),
    /**`ask_each` shows a card for every command and file change.*/
    approval: z
      .enum(["ask_each", "no_ask"])
      .describe("`ask_each` shows a card for every command and file change."),
    /**On the hub's own computer, whether its install and data folders may be reached.*/
    hub_data: z
      .boolean()
      .describe(
        "On the hub's own computer, whether its install and data folders may be reached.",
      ),
    granted_by_person_id: z.string().regex(new RegExp("^person-[a-z0-9]{6,}$")),
    valid_from: z.string().datetime({ offset: true }),
    valid_to: z
      .union([z.string().datetime({ offset: true }), z.null()])
      .optional(),
    revoked_at: z
      .union([z.string().datetime({ offset: true }), z.null()])
      .optional(),
    provenance: z.string().min(1),
    hlc: z.string().min(1),
  })
  .strict()
  .describe(
    "An admin grants one person one computer at one level for coding agents. Default none. The computer's own helper enforces the smaller of this and the ceiling and offer list set on the computer. It is not a Grant: `use:code` stays the feature gate and deny wins. Home and the helper refuse `no_ask` with level `machine`, whoever sets it.",
  );
export type ComputerAccess = z.infer<typeof ComputerAccess>;
