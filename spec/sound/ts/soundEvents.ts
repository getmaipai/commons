import { z } from "zod";
import vocabJson from "../../vocab/sound-events.json" with { type: "json" };

export const SoundClassId = z.enum([
  "smoke_alarm",
  "siren",
  "glass_breaking",
  "doorbell",
  "door_knock",
  "dog_barking",
  "cat",
  "baby_crying",
  "shouting",
  "water_running",
  "appliance_beep",
  "music_tv",
]);
export type SoundClassId = z.infer<typeof SoundClassId>;

const SoundTier = z.enum(["E", "N", "A"]);
const SoundEventsVocabulary = z
  .object({
    $comment: z.string(),
    classes: z.array(z.object({ id: SoundClassId, label: z.string().min(1), tier: SoundTier }).strict()).length(12),
    debounce_seconds: z.object({ E: z.literal(10), N: z.literal(60), A: z.literal(60) }).strict(),
  })
  .strict();

export const SOUND_CLASSES = SoundEventsVocabulary.parse(vocabJson);
