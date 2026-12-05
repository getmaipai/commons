// SPEECH-STYLE-01 (docs/design/companion-speech-style-2026-10-25.md): the master list of speech sounds, the companion `speech_style`
// checks and the per-companion settings key families. Data lives in `voice/speech-sounds.json` and `settings/key-families.json`;
// this file only reads them. Which voices say an entry badly is kept on the voice's own catalog record (`says_badly`), never here.
import soundsFile from "../speech-sounds.json" with { type: "json" };
import familiesFile from "../../settings/key-families.json" with { type: "json" };

export const SPEECH_RATES = ["none", "sparse", "light", "natural", "lively"] as const;
export type SpeechRate = (typeof SPEECH_RATES)[number];

export type SpeechSoundKind = "filler" | "interjection" | "tag";
export type SpeechSituation = "any" | "surprise" | "agreement" | "humor" | "sympathy" | "excitement" | "opener";

export interface SpeechSound {
  id: string;
  kind: SpeechSoundKind;
  /** What is handed to the speech engine (an engine tag name for a tag). */
  text: string;
  /** Filler: start, inline. Interjection and tag: before, after a sentence. */
  where: string[];
  /** The situation the entry answers. Fillers answer "any". */
  on: SpeechSituation[];
  /** Reviewed against the child floor for every band; a unit test keeps it true. */
  floor: "reviewed";
}

export const SPEECH_SOUNDS: readonly SpeechSound[] = soundsFile.sounds as SpeechSound[];

export function soundById(id: string): SpeechSound | undefined {
  return SPEECH_SOUNDS.find((sound) => sound.id === id);
}

export interface SpeechStyleLike {
  rate?: SpeechRate;
  sounds?: ReadonlyArray<{ id: string; weight: number }>;
  custom?: ReadonlyArray<{ id: string; kind: string; text: string; where: readonly string[]; on?: readonly string[] }>;
}

/** Plain-sentence problems with a style, empty when it is fine: an unknown id, a repeated id, a custom id that shadows a master entry, a custom tag. */
export function checkSpeechStyle(style: SpeechStyleLike): string[] {
  const problems: string[] = [];
  const seen = new Set<string>();
  for (const sound of style.sounds ?? []) {
    if (!soundById(sound.id)) problems.push(`The sound "${sound.id}" is not on the master list. Pick one from the list.`);
    if (seen.has(sound.id)) problems.push(`The sound "${sound.id}" is listed twice. Keep one entry and set its weight.`);
    seen.add(sound.id);
  }
  for (const entry of style.custom ?? []) {
    if (soundById(entry.id)) problems.push(`The custom sound "${entry.id}" uses a name the master list already has. Give it its own name.`);
    if (seen.has(entry.id)) problems.push(`The sound "${entry.id}" is listed twice. Keep one entry.`);
    if (entry.kind === "tag") problems.push(`The custom sound "${entry.id}" is a tag. Only the speech engine's own tags exist, so use a filler or an interjection.`);
    seen.add(entry.id);
  }
  return problems;
}

export interface KeyFamily {
  family: string;
  key_template: string;
  scope: "household" | "person" | "device";
  selector: string;
  range?: { options?: string[]; options_from?: string };
  default: string;
  label: string;
  help: string;
  copy?: { does: string; options?: Record<string, string>; option_labels?: Record<string, string> };
  level: string;
  secret: boolean;
  lives_in: string;
  honoured_by: string[];
}

export function companionKeyFamilies(): readonly KeyFamily[] {
  return familiesFile as unknown as KeyFamily[];
}

function fill(text: string, name: string): string {
  return text.replaceAll("{name}", name);
}

/** The settings key for one companion in a family. A setting key cannot hold a hyphen, so `lively-child` becomes `lively_child`. */
export function companionSettingKey(family: string, companionId: string, displayName: string): Omit<KeyFamily, "family" | "key_template"> & { key: string } {
  const found = companionKeyFamilies().find((entry) => entry.family === family);
  if (!found) throw new Error(`No companion key family named ${family}.`);
  const { family: _family, key_template: _template, copy, ...rest } = found;
  void _family; void _template;
  return {
    ...rest,
    key: `${found.family}.${companionId.replace(/-/g, "_")}`,
    label: fill(found.label, displayName),
    help: fill(found.help, displayName),
    ...(copy ? { copy: {
      does: fill(copy.does, displayName),
      ...(copy.options ? { options: Object.fromEntries(Object.entries(copy.options).map(([k, v]) => [k, fill(v, displayName)])) } : {}),
      ...(copy.option_labels ? { option_labels: copy.option_labels } : {}),
    } } : {}),
  };
}
