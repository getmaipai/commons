// GENERATED FILE. Do not edit by hand.
// Source: spec/schemas/perception-source.schema.json
// Regenerate with: cd spec && bun run gen:ts

import { z } from "zod";

/**PERCEPT-07: one thing in the household that can perceive - a robot, a pan-tilt-zoom camera, a fixed camera, a still camera, or the chat's own upload box. A source is registered once and then named by every PerceptionInput it produces, so a fact learned from the hallway camera and a fact learned from the robot's eyes stay traceable to different hardware with different limits. `can` is the honest capability list, not a wish: it says whether this source sees, hears, can aim itself, and whether it watches over time or only takes single pictures. Nothing here carries pixels or audio bytes - a source is a description of hardware, the bytes travel with the input.*/
export const PerceptionSource = z
  .object({
    /**Stable id, never reused, even after the source is unregistered. Every PerceptionInput names one of these.*/
    id: z
      .string()
      .regex(new RegExp("^source-[a-z0-9-]+$"))
      .describe(
        "Stable id, never reused, even after the source is unregistered. Every PerceptionInput names one of these.",
      ),
    /**What kind of hardware this is. `robot` is a body that moves and talks, `ptz_camera` pans, tilts and zooms on command, `fixed_camera` is bolted in one direction, `still` takes one picture at a time, `chat_upload` is a person dropping a file into a conversation.*/
    kind: z
      .enum(["robot", "ptz_camera", "fixed_camera", "still", "chat_upload"])
      .describe(
        "What kind of hardware this is. `robot` is a body that moves and talks, `ptz_camera` pans, tilts and zooms on command, `fixed_camera` is bolted in one direction, `still` takes one picture at a time, `chat_upload` is a person dropping a file into a conversation.",
      ),
    /**What this source can actually do. A reader branches on these four, never on `kind` alone, because two `fixed_camera` installs in different rooms may not share the same list.*/
    can: z
      .object({
        /**True when this source produces pictures.*/
        see: z.boolean().describe("True when this source produces pictures."),
        /**True when this source produces sound.*/
        hear: z.boolean().describe("True when this source produces sound."),
        /**How this source points itself. `none` is whatever direction it was installed in, `head_body` is a robot turning its head or body, `pan_tilt_zoom` is a camera that can be aimed and zoomed on command. A robot aims with head_body; a PTZ camera aims with pan_tilt_zoom; a still camera and a chat upload never aim.*/
        aim: z
          .enum(["none", "head_body", "pan_tilt_zoom"])
          .describe(
            "How this source points itself. `none` is whatever direction it was installed in, `head_body` is a robot turning its head or body, `pan_tilt_zoom` is a camera that can be aimed and zoomed on command. A robot aims with head_body; a PTZ camera aims with pan_tilt_zoom; a still camera and a chat upload never aim.",
          ),
        /**True when this source watches a scene continuously rather than taking single pictures. A robot sees one picture at a time, so its over_time is false even though it moves; a fixed camera and a PTZ camera on a live feed are true.*/
        over_time: z
          .boolean()
          .describe(
            "True when this source watches a scene continuously rather than taking single pictures. A robot sees one picture at a time, so its over_time is false even though it moves; a fixed camera and a PTZ camera on a live feed are true.",
          ),
      })
      .strict()
      .describe(
        "What this source can actually do. A reader branches on these four, never on `kind` alone, because two `fixed_camera` installs in different rooms may not share the same list.",
      ),
    /**Declared field of view and absolute aiming limits. Pitch is positive down.*/
    geometry: z
      .object({
        hfov_deg: z.number(),
        vfov_deg: z.number(),
        yaw_min_deg: z.number(),
        yaw_max_deg: z.number(),
        pitch_min_deg: z.number(),
        pitch_max_deg: z.number(),
      })
      .strict()
      .describe(
        "Declared field of view and absolute aiming limits. Pitch is positive down.",
      )
      .optional(),
    /**The place a source that never moves looks at, set by an admin.*/
    place_id: z
      .string()
      .describe(
        "The place a source that never moves looks at, set by an admin.",
      )
      .optional(),
  })
  .strict()
  .describe(
    "PERCEPT-07: one thing in the household that can perceive - a robot, a pan-tilt-zoom camera, a fixed camera, a still camera, or the chat's own upload box. A source is registered once and then named by every PerceptionInput it produces, so a fact learned from the hallway camera and a fact learned from the robot's eyes stay traceable to different hardware with different limits. `can` is the honest capability list, not a wish: it says whether this source sees, hears, can aim itself, and whether it watches over time or only takes single pictures. Nothing here carries pixels or audio bytes - a source is a description of hardware, the bytes travel with the input.",
  );
export type PerceptionSource = z.infer<typeof PerceptionSource>;
