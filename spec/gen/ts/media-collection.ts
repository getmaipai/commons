// GENERATED FILE. Do not edit by hand.
// Source: spec/schemas/media-collection.schema.json
// Regenerate with: cd spec && bun run gen:ts

import { z } from "zod";

/**MEDIA-SPEC-01 (media design section 7). A person's ordered references to media items: liked, watch later, the queue, a playlist, the watchlist, pins. One liked, one watch_later and one queue per person exist by construction. The list record stays for text lists (its items are text with a checked state; these are references with order, status and a pointer). PODCAST-PORT-03: a filter is a saved episode filter; its items stay empty and its rules say which episodes match. VIDEO-LD-04: family_picks is one shared household collection where anyone adds and everyone votes; the top pick plays next.*/
export const MediaCollection = z
  .object({
    id: z.string().regex(new RegExp("^mcol-[a-z0-9]{6,}$")),
    person_id: z.string().regex(new RegExp("^person-[a-z0-9]{6,}$")),
    kind: z.enum([
      "liked",
      "watch_later",
      "queue",
      "playlist",
      "watchlist",
      "pins",
      "filter",
      "family_picks",
    ]),
    title: z.string().min(1),
    /**The owner's own words about the list, mostly a playlist. Absent: none.*/
    description: z
      .string()
      .max(500)
      .describe(
        "The owner's own words about the list, mostly a playlist. Absent: none.",
      )
      .optional(),
    items: z.array(
      z
        .object({
          media_id: z
            .string()
            .regex(new RegExp("^media-[a-z0-9]{6,}$"))
            .optional(),
          /**IMAGE-COLLECTIONS-01. A household file (a Library picture) the entry points to instead of a media item. Image collections use it; every entry has a media_id or a file_id.*/
          file_id: z
            .string()
            .regex(new RegExp("^file-[a-z0-9]{6,}$"))
            .describe(
              "IMAGE-COLLECTIONS-01. A household file (a Library picture) the entry points to instead of a media item. Image collections use it; every entry has a media_id or a file_id.",
            )
            .optional(),
          /**MUSIC-LISTEN-06. What a pin points at when it is not a media item or a file: an album, an artist or a saved search is text, so the entry carries its kind (album, artist, playlist, track, search) and key as-is. Optional; an entry has a media_id, a file_id or a ref.*/
          ref: z
            .object({
              kind: z.string().regex(new RegExp("^[a-z][a-z_]{0,31}$")),
              key: z.string().min(1).max(300),
            })
            .strict()
            .describe(
              "MUSIC-LISTEN-06. What a pin points at when it is not a media item or a file: an album, an artist or a saved search is text, so the entry carries its kind (album, artist, playlist, track, search) and key as-is. Optional; an entry has a media_id, a file_id or a ref.",
            )
            .optional(),
          added_at: z.string().datetime({ offset: true }),
          position: z.number().int().gte(0),
          votes: z
            .array(z.string().regex(new RegExp("^person-[a-z0-9]{6,}$")))
            .refine(
              (arr) => arr.every((item, i) => arr.indexOf(item) == i),
              "All items must be unique!",
            )
            .default([]),
          added_by: z
            .string()
            .regex(new RegExp("^person-[a-z0-9]{6,}$"))
            .optional(),
          /**Watchlist only.*/
          status: z
            .union([
              z.literal("want"),
              z.literal("watching"),
              z.literal("completed"),
              z.literal(null),
            ])
            .describe("Watchlist only.")
            .default(null),
        })
        .strict()
        .and(z.union([z.any(), z.any(), z.any()])),
    ),
    /**MEDIA-PARITY-02. What a playlist holds. A record without it is a music playlist. IMAGE-COLLECTIONS-01: image is a named collection of Library pictures, its entries carrying file_id.*/
    media_kind: z
      .enum(["music", "video", "image"])
      .describe(
        "MEDIA-PARITY-02. What a playlist holds. A record without it is a music playlist. IMAGE-COLLECTIONS-01: image is a named collection of Library pictures, its entries carrying file_id.",
      )
      .default("music"),
    /**MEDIA-PARITY-02. People other than the owner who may add items to a shared playlist. The owner always may. Empty by default; it grants adding only, and who can see the playlist stays with shared_to.*/
    members: z
      .array(z.string().regex(new RegExp("^person-[a-z0-9]{6,}$")))
      .refine(
        (arr) => arr.every((item, i) => arr.indexOf(item) == i),
        "All items must be unique!",
      )
      .describe(
        "MEDIA-PARITY-02. People other than the owner who may add items to a shared playlist. The owner always may. Empty by default; it grants adding only, and who can see the playlist stays with shared_to.",
      )
      .default([]),
    /**MEDIA-PARITY-02. A household file used as the playlist's cover picture. Null draws the cover from the first items.*/
    cover_file_id: z
      .union([
        z
          .string()
          .regex(new RegExp("^file-[a-z0-9]{6,}$"))
          .describe(
            "MEDIA-PARITY-02. A household file used as the playlist's cover picture. Null draws the cover from the first items.",
          ),
        z
          .null()
          .describe(
            "MEDIA-PARITY-02. A household file used as the playlist's cover picture. Null draws the cover from the first items.",
          ),
      ])
      .describe(
        "MEDIA-PARITY-02. A household file used as the playlist's cover picture. Null draws the cover from the first items.",
      )
      .default(null),
    /**The queue's current entry (an index into items).*/
    pointer: z
      .union([
        z
          .number()
          .int()
          .gte(0)
          .describe("The queue's current entry (an index into items)."),
        z.null().describe("The queue's current entry (an index into items)."),
      ])
      .describe("The queue's current entry (an index into items).")
      .default(null),
    /**Null is private. A child's collections are never shared outside the household.*/
    shared_to: z
      .any()
      .superRefine((x, ctx) => {
        const schemas = [
          z.null(),
          z.literal("household"),
          z
            .array(z.string().regex(new RegExp("^person-[a-z0-9]{6,}$")))
            .refine(
              (arr) => arr.every((item, i) => arr.indexOf(item) == i),
              "All items must be unique!",
            ),
        ];
        const { errors, failed } = schemas.reduce<{
          errors: z.core.$ZodIssue[];
          failed: number;
        }>(
          ({ errors, failed }, schema) =>
            ((result) =>
              result.error
                ? {
                    errors: [...errors, ...result.error.issues],
                    failed: failed + 1,
                  }
                : { errors, failed })(schema.safeParse(x)),
          { errors: [], failed: 0 },
        );
        const passed = schemas.length - failed;
        if (passed !== 1) {
          ctx.addIssue(
            errors.length
              ? {
                  path: [],
                  code: "invalid_union",
                  errors: [errors],
                  message:
                    "Invalid input: Should pass single schema. Passed " +
                    passed,
                }
              : {
                  path: [],
                  code: "custom",
                  errors: [errors],
                  message:
                    "Invalid input: Should pass single schema. Passed " +
                    passed,
                },
          );
        }
      })
      .describe(
        "Null is private. A child's collections are never shared outside the household.",
      )
      .default(null),
    /**Null for every kind but filter. For kind filter, the saved episode filter: every rule given must match (AND). Omitted rules do not restrict. Evaluated by the hub against the person's own progress and the shows they can see.*/
    rules: z
      .any()
      .superRefine((x, ctx) => {
        const schemas = [
          z.null(),
          z
            .object({
              /**True keeps episodes not started.*/
              unplayed: z
                .boolean()
                .describe("True keeps episodes not started.")
                .optional(),
              /**True keeps episodes started but not finished.*/
              in_progress: z
                .boolean()
                .describe("True keeps episodes started but not finished.")
                .optional(),
              /**True keeps episodes saved to the household file store.*/
              saved: z
                .boolean()
                .describe(
                  "True keeps episodes saved to the household file store.",
                )
                .optional(),
              /**Shortest length in minutes.*/
              min_minutes: z
                .number()
                .int()
                .gte(0)
                .describe("Shortest length in minutes.")
                .optional(),
              /**Longest length in minutes.*/
              max_minutes: z
                .number()
                .int()
                .gte(0)
                .describe("Longest length in minutes.")
                .optional(),
              /**Only episodes of these shows.*/
              source_ids: z
                .array(z.string().regex(new RegExp("^msrc-[a-z0-9]{6,}$")))
                .refine(
                  (arr) => arr.every((item, i) => arr.indexOf(item) == i),
                  "All items must be unique!",
                )
                .describe("Only episodes of these shows.")
                .optional(),
              /**Only episodes published in the last N days.*/
              released_within_days: z
                .number()
                .int()
                .gte(1)
                .describe("Only episodes published in the last N days.")
                .optional(),
            })
            .strict(),
        ];
        const { errors, failed } = schemas.reduce<{
          errors: z.core.$ZodIssue[];
          failed: number;
        }>(
          ({ errors, failed }, schema) =>
            ((result) =>
              result.error
                ? {
                    errors: [...errors, ...result.error.issues],
                    failed: failed + 1,
                  }
                : { errors, failed })(schema.safeParse(x)),
          { errors: [], failed: 0 },
        );
        const passed = schemas.length - failed;
        if (passed !== 1) {
          ctx.addIssue(
            errors.length
              ? {
                  path: [],
                  code: "invalid_union",
                  errors: [errors],
                  message:
                    "Invalid input: Should pass single schema. Passed " +
                    passed,
                }
              : {
                  path: [],
                  code: "custom",
                  errors: [errors],
                  message:
                    "Invalid input: Should pass single schema. Passed " +
                    passed,
                },
          );
        }
      })
      .describe(
        "Null for every kind but filter. For kind filter, the saved episode filter: every rule given must match (AND). Omitted rules do not restrict. Evaluated by the hub against the person's own progress and the shows they can see.",
      )
      .default(null),
    /**TRASH-01. Set when a person moves the record to the household trash; null while live. A trashed record is hidden everywhere and restorable until trash_until.*/
    deleted_at: z
      .union([
        z
          .string()
          .datetime({ offset: true })
          .describe(
            "TRASH-01. Set when a person moves the record to the household trash; null while live. A trashed record is hidden everywhere and restorable until trash_until.",
          ),
        z
          .null()
          .describe(
            "TRASH-01. Set when a person moves the record to the household trash; null while live. A trashed record is hidden everywhere and restorable until trash_until.",
          ),
      ])
      .describe(
        "TRASH-01. Set when a person moves the record to the household trash; null while live. A trashed record is hidden everywhere and restorable until trash_until.",
      )
      .default(null),
    /**TRASH-01. When the trash purges the record for good; set together with deleted_at.*/
    trash_until: z
      .union([
        z
          .string()
          .datetime({ offset: true })
          .describe(
            "TRASH-01. When the trash purges the record for good; set together with deleted_at.",
          ),
        z
          .null()
          .describe(
            "TRASH-01. When the trash purges the record for good; set together with deleted_at.",
          ),
      ])
      .describe(
        "TRASH-01. When the trash purges the record for good; set together with deleted_at.",
      )
      .default(null),
    created_at: z.string().datetime({ offset: true }),
    /**Hybrid logical clock: wall_ms:counter:node (7.3).*/
    hlc: z
      .string()
      .regex(new RegExp("^[0-9]+:[0-9]+:[a-z0-9]{6,}$"))
      .describe("Hybrid logical clock: wall_ms:counter:node (7.3)."),
    provenance: z.string().min(1),
  })
  .strict()
  .describe(
    "MEDIA-SPEC-01 (media design section 7). A person's ordered references to media items: liked, watch later, the queue, a playlist, the watchlist, pins. One liked, one watch_later and one queue per person exist by construction. The list record stays for text lists (its items are text with a checked state; these are references with order, status and a pointer). PODCAST-PORT-03: a filter is a saved episode filter; its items stay empty and its rules say which episodes match. VIDEO-LD-04: family_picks is one shared household collection where anyone adds and everyone votes; the top pick plays next.",
  );
export type MediaCollection = z.infer<typeof MediaCollection>;
