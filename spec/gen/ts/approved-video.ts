// GENERATED FILE. Do not edit by hand.
// Source: spec/schemas/approved-video.schema.json
// Regenerate with: cd spec && bun run gen:ts

import { z } from "zod";

export const ApprovedVideo = z
  .object({
    id: z.string().regex(new RegExp("^appv-[a-z0-9]{6,}$")),
    service: z.literal("youtube"),
    video_id: z.string().regex(new RegExp("^[A-Za-z0-9_-]{11}$")),
    title: z.string().min(1),
    channel_id: z.union([z.string(), z.null()]),
    person_id: z.string().regex(new RegExp("^person-[a-z0-9]{6,}$")),
    approved_by: z.string().regex(new RegExp("^person-[a-z0-9]{6,}$")),
    deleted_at: z.union([z.string().datetime({ offset: true }), z.null()]),
    created_at: z.string().datetime({ offset: true }),
    hlc: z.string().regex(new RegExp("^[0-9]+:[0-9]+:[a-z0-9]{6,}$")),
    provenance: z.string().min(1),
  })
  .strict();
export type ApprovedVideo = z.infer<typeof ApprovedVideo>;
