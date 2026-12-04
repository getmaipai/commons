// VIDEO-STUDIO-04 and -05 (K3): the TrackStudio timeline model. Pure functions and plain data, no DOM, so the math of trim, split,
// delete, join order, ripple, crossfade overlap, level and fade curves is tested without a browser. The Element (track-studio.tsx)
// draws this model; the preview engine (track-studio-engine.ts) plays it; `toPlan` is what Export hands the host.
import { i18n } from "@/kit/i18n"


export type StemId = "vocals" | "drums" | "bass" | "other";
export type StemLaneId = `stem-${StemId}`;
export type LaneId = "video" | "voice" | "music" | StemLaneId;
/** The three lanes every studio has. */
export const LANE_IDS: readonly LaneId[] = ["video", "voice", "music"];
/** MP-03: the stem lane kind of an audio studio, one lane per stem. A host lists the ones it has; a lane that is not listed does not exist. */
export const STEM_IDS: readonly StemId[] = ["vocals", "drums", "bass", "other"];
export const STEM_LANE_IDS: readonly LaneId[] = STEM_IDS.map((s) => `stem-${s}` as StemLaneId);
export const isStemLane = (id: LaneId): id is StemLaneId => id.startsWith("stem-");
/** The lanes that carry sound pieces played by audio elements (voice, music and every stem), as this state has them. */
export const audioLaneIds = (state: StudioState): LaneId[] => state.lanes.map((l) => l.id).filter((id) => id !== "video");

/** The shortest a piece may be, in seconds: a trim or a split never leaves less than this. */
export const MIN_PIECE_S = 0.2;
/** A crossfade is a cut (0) or 0.3 to 1 second (the Stack's `crossfade` op). */
export const CROSSFADE_MIN_S = 0.3;
export const CROSSFADE_MAX_S = 1;
export const STUDIO_AUDIO_LEAD_MAX_S = 2;
export const STUDIO_TRANSITION_KINDS = [
  { kind: "fade" }, { kind: "dissolve" }, { kind: "wipeleft" }, { kind: "wiperight" }, { kind: "wipeup" }, { kind: "wipedown" }, { kind: "slideleft" }, { kind: "slideright" }, { kind: "slideup" }, { kind: "slidedown" }, { kind: "circleopen" }, { kind: "circleclose" }, { kind: "fadeblack" }, { kind: "fadewhite" }, { kind: "zoomin" }, { kind: "pixelize" },
] as const;
export const STUDIO_TRANSITION_LABELS = {
  fade: i18n._({ id: "ui.Blend", message: "Blend" }), dissolve: i18n._({ id: "ui.Dissolve", message: "Dissolve" }), wipeleft: i18n._({ id: "ui.Wipe left", message: "Wipe left" }), wiperight: i18n._({ id: "ui.Wipe right", message: "Wipe right" }),
  wipeup: i18n._({ id: "ui.Wipe up", message: "Wipe up" }), wipedown: i18n._({ id: "ui.Wipe down", message: "Wipe down" }), slideleft: i18n._({ id: "ui.Slide left", message: "Slide left" }), slideright: i18n._({ id: "ui.Slide right", message: "Slide right" }),
  slideup: i18n._({ id: "ui.Slide up", message: "Slide up" }), slidedown: i18n._({ id: "ui.Slide down", message: "Slide down" }), circleopen: i18n._({ id: "ui.Circle open", message: "Circle open" }), circleclose: i18n._({ id: "ui.Circle close", message: "Circle close" }),
  fadeblack: i18n._({ id: "ui.Dip to black", message: "Dip to black" }), fadewhite: i18n._({ id: "ui.Dip to white", message: "Dip to white" }), zoomin: i18n._({ id: "ui.Zoom in", message: "Zoom in" }), pixelize: i18n._({ id: "ui.Pixelate", message: "Pixelate" }),
};
export type StudioTransitionKind = typeof STUDIO_TRANSITION_KINDS[number]["kind"];
export const LEVEL_DB_MIN = -24;
export const LEVEL_DB_MAX = 12;
export const PAN_MIN = -1;
export const PAN_MAX = 1;
export const FADE_MAX_S = 5;
export const STUDIO_TITLE_MAX = 6;
export const STUDIO_TITLE_TEXT_MAX = 120;
export const STUDIO_TITLE_LEN_MIN_S = 0.5;
export const STUDIO_TITLE_LEN_MAX_S = 10;
export type StudioTitlePosition = "top" | "middle" | "bottom";
export interface StudioTitle { id: string; text: string; at_s: number; len_s: number; position: StudioTitlePosition }
export const titleAtTime = (titles: readonly StudioTitle[], t: number): StudioTitle | null => titles.find((title) => t >= title.at_s && t < title.at_s + title.len_s) ?? null;

export interface StudioPiece {
  id: string;
  /** The clip id (video lane) or the file id (voice and music lanes) the host knows it by. Goes into the plan. */
  ref: string;
  /** What the preview plays: a same-origin path or an own-origin `blob:` URL. Never part of the plan. */
  src: string;
  label?: string;
  poster?: string;
  /** Seconds into the source where the piece starts and ends. */
  in_s: number;
  out_s: number;
  /** The source's own length when known; a piece can never be dragged past it. */
  source_s?: number;
  /** Voice and music: where the piece starts on the timeline. Video pieces ignore it (they ripple). */
  at_s: number;
  level_db: number;
  fade_in_s: number;
  fade_out_s: number;
  /** Video pieces after the first: seconds this piece overlaps the one before it (0 is a cut). */
  crossfade_s: number;
  /** Audio offset at the seam before this piece. Positive starts this piece's sound early; negative carries the prior sound over. */
  audio_lead_s?: number;
  /** Optional video transition after this piece; absent means blend (the historical crossfade). */
  transition_kind?: StudioTransitionKind;
  /** A music piece: lower it under speech. */
  duck: boolean;
  /** Sound pieces: the host's own waveform of the whole source (0 to 1, about 400 to 800 values), so the browser need not decode it; or a JSON file of them. */
  peaks?: number[];
  peaks_url?: string;
  /** Video media lifecycle. Absent means the media is ready. */
  state?: "planned" | "running" | "failed";
  progress?: number;
  reason?: string;
}

export interface StudioLane {
  id: LaneId;
  label: string;
  hue: string;
  /** The lane's own level, in dB, on top of each piece's level. */
  level_db: number;
  /** Stereo position of the lane's sound, -1 (left) to 1 (right); 0 is centre. Heard in the preview and carried in the plan. */
  pan: number;
  muted: boolean;
  pieces: StudioPiece[];
}

export interface StudioState {
  lanes: StudioLane[];
  titles: StudioTitle[];
}

export const laneDefaults = (): Record<LaneId, { label: string; hue: string }> => ({
  "stem-vocals": { label: i18n._({ id: "ui.Vocals", message: "Vocals" }), hue: "pink" },
  "stem-drums": { label: i18n._({ id: "ui.Drums", message: "Drums" }), hue: "orange" },
  "stem-bass": { label: i18n._({ id: "ui.Bass", message: "Bass" }), hue: "blue" },
  "stem-other": { label: i18n._({ id: "ui.Other", message: "Other" }), hue: "teal" },
  video: { label: i18n._({ id: "ui.1. Video", message: "1. Video" }), hue: "blue" },
  voice: { label: i18n._({ id: "ui.2. Voice", message: "2. Voice" }), hue: "pink" },
  music: { label: i18n._({ id: "ui.3. Music", message: "3. Music" }), hue: "orange" },
});

export const round = (n: number, places = 3) => Math.round(n * 10 ** places) / 10 ** places;
export const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const finite = (n: unknown, fallback: number) => (typeof n === "number" && Number.isFinite(n) ? n : fallback);

export const dbToGain = (db: number): number => 10 ** (db / 20);
export const gainToDb = (gain: number): number => (gain <= 0 ? -Infinity : 20 * Math.log10(gain));

export const pieceDuration = (p: Pick<StudioPiece, "in_s" | "out_s">): number => Math.max(0, p.out_s - p.in_s);

// ---------------------------------------------------------------------------------------------------------------------
// Building a state from the host's row, and reading it back

export interface RawPiece {
  id?: unknown; ref?: unknown; src?: unknown; label?: unknown; poster?: unknown; in_s?: unknown; out_s?: unknown; source_s?: unknown; at_s?: unknown;
  level_db?: unknown; fade_in_s?: unknown; fade_out_s?: unknown; crossfade_s?: unknown; audio_lead_s?: unknown; transition_kind?: unknown; duck?: unknown; peaks?: unknown; peaks_url?: unknown; state?: unknown; progress?: unknown; reason?: unknown;
}
export interface RawLane { id?: unknown; label?: unknown; hue?: unknown; level_db?: unknown; pan?: unknown; muted?: unknown; pieces?: unknown }

/** One piece from a host row. A piece with no usable `src`, or whose cut is empty, is dropped. */
export function readPiece(raw: RawPiece, fallbackId: string): StudioPiece | null {
  const src = typeof raw.src === "string" ? raw.src : "";
  if (!src) return null;
  const inS = Math.max(0, finite(raw.in_s, 0));
  const sourceS = typeof raw.source_s === "number" && Number.isFinite(raw.source_s) && raw.source_s > 0 ? raw.source_s : undefined;
  let outS = finite(raw.out_s, sourceS ?? inS);
  if (sourceS !== undefined) outS = Math.min(outS, sourceS);
  if (outS - inS < MIN_PIECE_S) return null;
  const dur = outS - inS;
  return {
    id: typeof raw.id === "string" && raw.id ? raw.id : fallbackId,
    ref: typeof raw.ref === "string" && raw.ref ? raw.ref : typeof raw.id === "string" ? raw.id : fallbackId,
    src,
    label: typeof raw.label === "string" ? raw.label : undefined,
    poster: typeof raw.poster === "string" ? raw.poster : undefined,
    in_s: inS,
    out_s: outS,
    source_s: sourceS,
    at_s: Math.max(0, finite(raw.at_s, 0)),
    level_db: clamp(finite(raw.level_db, 0), LEVEL_DB_MIN, LEVEL_DB_MAX),
    fade_in_s: clamp(finite(raw.fade_in_s, 0), 0, Math.min(FADE_MAX_S, dur)),
    fade_out_s: clamp(finite(raw.fade_out_s, 0), 0, Math.min(FADE_MAX_S, dur)),
    crossfade_s: normalizeCrossfade(finite(raw.crossfade_s, 0)),
    audio_lead_s: round(clamp(finite(raw.audio_lead_s, 0), -STUDIO_AUDIO_LEAD_MAX_S, STUDIO_AUDIO_LEAD_MAX_S), 1),
    ...(STUDIO_TRANSITION_KINDS.some(({ kind }) => kind === raw.transition_kind) ? { transition_kind: raw.transition_kind as StudioTransitionKind } : {}),
    duck: raw.duck === true,
    ...givenPeaks(raw),
    ...(raw.state === "planned" || raw.state === "running" || raw.state === "failed" ? { state: raw.state } : {}),
    ...(typeof raw.progress === "number" && Number.isFinite(raw.progress) ? { progress: clamp(raw.progress, 0, 1) } : {}),
    ...(typeof raw.reason === "string" ? { reason: raw.reason } : {}),
  };
}

function givenPeaks(raw: RawPiece): Pick<StudioPiece, "peaks" | "peaks_url"> {
  const out: Pick<StudioPiece, "peaks" | "peaks_url"> = {};
  if (Array.isArray(raw.peaks) && raw.peaks.length >= 2) out.peaks = raw.peaks.slice(0, 4000).map((v) => (typeof v === "number" && Number.isFinite(v) ? clamp(v, 0, 1) : 0));
  if (typeof raw.peaks_url === "string" && raw.peaks_url) out.peaks_url = raw.peaks_url;
  return out;
}

/** A state with all three lanes, from the host's `lanes` array (missing lanes are empty; unknown lane ids are ignored), then each stem lane
 * the host listed (`stem-vocals`, `stem-drums`, `stem-bass`, `stem-other`), in that order. */
export function readState(input: unknown): StudioState {
  const rawLanes = Array.isArray(input) ? input : input && typeof input === "object" ? (input as { lanes?: unknown }).lanes : undefined;
  const list = Array.isArray(rawLanes) ? (rawLanes as RawLane[]) : [];
  const stems = STEM_LANE_IDS.filter((id) => list.some((l) => l && l.id === id));
  const lanes = [...LANE_IDS, ...stems].map((id): StudioLane => {
    const raw = list.find((l) => l && l.id === id);
    const rawPieces = Array.isArray(raw?.pieces) ? (raw!.pieces as RawPiece[]) : [];
    const pieces: StudioPiece[] = [];
    rawPieces.forEach((p, i) => {
      const piece = p && typeof p === "object" ? readPiece(p, `${id}-${i + 1}`) : null;
      if (piece && !pieces.some((q) => q.id === piece.id)) pieces.push(piece);
    });
    if (id === "video") {
      if (pieces[0]) pieces[0] = { ...pieces[0], crossfade_s: 0, audio_lead_s: 0, transition_kind: undefined };
      for (let i = 1; i < pieces.length; i++) if (pieces[i]!.crossfade_s > 0) pieces[i] = { ...pieces[i]!, audio_lead_s: 0 };
    }
    return {
      id,
      label: typeof raw?.label === "string" && raw.label ? raw.label : laneDefaults()[id].label,
      hue: typeof raw?.hue === "string" && /^[a-z]+$/.test(raw.hue) ? raw.hue : laneDefaults()[id].hue,
      level_db: clamp(finite(raw?.level_db, 0), LEVEL_DB_MIN, LEVEL_DB_MAX),
      pan: round(clamp(finite(raw?.pan, 0), PAN_MIN, PAN_MAX), 2),
      muted: raw?.muted === true,
      pieces,
    };
  });
  const rawTitles = input && !Array.isArray(input) && typeof input === "object" ? (input as { titles?: unknown }).titles : undefined;
  const end = filmLength({ lanes, titles: [] });
  const titles: StudioTitle[] = Array.isArray(rawTitles) ? rawTitles.slice(0, STUDIO_TITLE_MAX).flatMap((raw, i) => {
    if (!raw || typeof raw !== "object") return [];
    const item = raw as Partial<StudioTitle>;
    if (typeof item.text !== "string" || !["top", "middle", "bottom"].includes(item.position ?? "")) return [];
    const at_s = clamp(finite(item.at_s, 0), 0, end);
    const len_s = clamp(finite(item.len_s, 3), STUDIO_TITLE_LEN_MIN_S, STUDIO_TITLE_LEN_MAX_S);
    return [{ id: typeof item.id === "string" && item.id ? item.id : `title-${i + 1}`, text: item.text.slice(0, STUDIO_TITLE_TEXT_MAX), at_s: round(Math.min(at_s, Math.max(0, end - len_s))), len_s: round(Math.min(len_s, Math.max(STUDIO_TITLE_LEN_MIN_S, end - at_s))), position: item.position as StudioTitlePosition }];
  }) : [];
  return { lanes, titles };
}

export const laneOf = (state: StudioState, id: LaneId): StudioLane => state.lanes.find((l) => l.id === id)!;

// ---------------------------------------------------------------------------------------------------------------------
// Layout: where each piece sits on the timeline

export interface Placed { piece: StudioPiece; start: number; end: number }

/** The crossfade a seam really has: never longer than either piece it joins. */
export function effectiveCrossfade(prev: StudioPiece, next: StudioPiece): number {
  const x = next.crossfade_s;
  if (x <= 0) return 0;
  const m = Math.min(x, pieceDuration(prev) - 0.05, pieceDuration(next) - 0.05);
  return m > 0 ? m : 0;
}

/** Video pieces ripple: each starts where the one before it ends, less the crossfade overlap, so deleting or trimming closes the gap. Voice and music
 * pieces sit at their own `at_s`. */
export function layoutLane(lane: StudioLane): Placed[] {
  if (lane.id !== "video") return lane.pieces.map((piece) => ({ piece, start: piece.at_s, end: piece.at_s + pieceDuration(piece) }));
  const out: Placed[] = [];
  let cursor = 0;
  lane.pieces.forEach((piece, i) => {
    const overlap = i === 0 ? 0 : effectiveCrossfade(lane.pieces[i - 1]!, piece);
    const start = Math.max(0, cursor - overlap);
    const end = start + pieceDuration(piece);
    out.push({ piece, start: round(start), end: round(end) });
    cursor = end;
  });
  return out;
}

export const laneEnd = (lane: StudioLane): number => layoutLane(lane).reduce((m, p) => Math.max(m, p.end), 0);

/** The film is as long as the video lane; with no picture it is the longest audio lane. */
export function filmLength(state: StudioState): number {
  const video = laneEnd(laneOf(state, "video"));
  if (video > 0) return video;
  return audioLaneIds(state).reduce((m, id) => Math.max(m, laneEnd(laneOf(state, id))), 0);
}

export function findPiece(state: StudioState, id: string | null | undefined): { lane: StudioLane; index: number; piece: StudioPiece; placed: Placed } | null {
  if (!id) return null;
  for (const lane of state.lanes) {
    const placed = layoutLane(lane);
    const index = lane.pieces.findIndex((p) => p.id === id);
    if (index >= 0) return { lane, index, piece: lane.pieces[index]!, placed: placed[index]! };
  }
  return null;
}

/** The piece of a lane under a timeline time (the first when two overlap), or null. */
export function pieceAt(lane: StudioLane, t: number): Placed | null {
  const placed = layoutLane(lane);
  // A crossfade overlap belongs to the incoming piece: the preview cuts at its start.
  for (let i = placed.length - 1; i >= 0; i--) if (t >= placed[i]!.start - 1e-6 && t < placed[i]!.end - 1e-6) return placed[i]!;
  return null;
}

/** Where a video piece's preview plays until: its own end, or the start of the next piece when they overlap (the preview cuts where the
 * export dissolves). */
export function previewEnd(lane: StudioLane, index: number): number {
  const placed = layoutLane(lane);
  const here = placed[index]!;
  const next = placed[index + 1];
  return next ? Math.min(here.end, next.start) : here.end;
}

// ---------------------------------------------------------------------------------------------------------------------
// Level and fade curves

/** Fades and the crossfade share one ramp: a seam of length x fades the outgoing piece out and the incoming piece in over x, and the
 * longer of the piece's own fade and the seam wins. Piecewise linear, so Web Audio can schedule it exactly. */
export function envelopePoints(p: StudioPiece, xIn = 0, xOut = 0): { t: number; g: number }[] {
  const dur = pieceDuration(p);
  const fi = clamp(Math.max(p.fade_in_s, xIn), 0, dur);
  const fo = clamp(Math.max(p.fade_out_s, xOut), 0, dur);
  const peak = dbToGain(p.level_db);
  const pts: { t: number; g: number }[] = [];
  pts.push({ t: 0, g: fi > 0 ? 0 : peak });
  if (fi > 0) pts.push({ t: fi, g: peak });
  if (fo > 0) {
    // When the two ramps overlap they meet at the lower of the two heights.
    if (fi + fo > dur) {
      const t = (dur * fi) / (fi + fo);
      const g = peak * (t / fi);
      pts.pop();
      pts.push({ t, g });
    } else pts.push({ t: dur - fo, g: peak });
    pts.push({ t: dur, g: 0 });
  } else pts.push({ t: dur, g: peak });
  return pts;
}

export function gainAt(points: readonly { t: number; g: number }[], t: number): number {
  if (points.length === 0) return 1;
  if (t <= points[0]!.t) return points[0]!.g;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!;
    const b = points[i]!;
    if (t <= b.t) return b.t === a.t ? b.g : a.g + ((b.g - a.g) * (t - a.t)) / (b.t - a.t);
  }
  return points[points.length - 1]!.g;
}

/** The crossfade lengths at the two ends of a video piece: how long it fades in from the seam before it and out into the seam after it. */
export function seamsOf(lane: StudioLane, index: number): { xIn: number; xOut: number } {
  if (lane.id !== "video") return { xIn: 0, xOut: 0 };
  const prev = lane.pieces[index - 1];
  const here = lane.pieces[index]!;
  const next = lane.pieces[index + 1];
  return { xIn: prev ? effectiveCrossfade(prev, here) : 0, xOut: next ? effectiveCrossfade(here, next) : 0 };
}

export function pieceEnvelope(lane: StudioLane, index: number): { t: number; g: number }[] {
  const { xIn, xOut } = seamsOf(lane, index);
  return envelopePoints(lane.pieces[index]!, xIn, xOut);
}

/** The gain a whole lane contributes: 0 when muted, or when another lane is solo and this one is not. Solo is a preview choice only. */
export function laneGain(lane: StudioLane, solo: LaneId | null): number {
  if (lane.muted) return 0;
  if (solo && solo !== lane.id) return 0;
  return dbToGain(lane.level_db);
}

/** 0 is a cut; anything from 0.3 to 1 s is a crossfade; a value between is lifted to 0.3. */
export function normalizeCrossfade(s: number): number {
  if (!Number.isFinite(s) || s <= 0.05) return 0;
  return round(clamp(s, CROSSFADE_MIN_S, CROSSFADE_MAX_S), 1);
}

// ---------------------------------------------------------------------------------------------------------------------
// The setters the lane controls and the Volume panel use (VIDEO-STUDIO-04). The editing tools are in track-studio-edit.ts (VIDEO-STUDIO-05).

export function mapLane(state: StudioState, id: LaneId, f: (l: StudioLane) => StudioLane): StudioState {
  return { ...state, lanes: state.lanes.map((l) => (l.id === id ? f(l) : l)) };
}
export function mapPiece(state: StudioState, pieceId: string, f: (p: StudioPiece, l: StudioLane) => StudioPiece): StudioState {
  return { ...state, lanes: state.lanes.map((l) => (l.pieces.some((p) => p.id === pieceId) ? { ...l, pieces: l.pieces.map((p) => (p.id === pieceId ? f(p, l) : p)) } : l)) };
}
export function setPieceLevel(state: StudioState, pieceId: string, db: number): StudioState {
  return mapPiece(state, pieceId, (p) => ({ ...p, level_db: round(clamp(db, LEVEL_DB_MIN, LEVEL_DB_MAX), 1) }));
}
export function setDuck(state: StudioState, pieceId: string, duck: boolean): StudioState {
  return mapPiece(state, pieceId, (p) => ({ ...p, duck }));
}
export function setLaneLevel(state: StudioState, id: LaneId, db: number): StudioState {
  return mapLane(state, id, (l) => ({ ...l, level_db: round(clamp(db, LEVEL_DB_MIN, LEVEL_DB_MAX), 1) }));
}
export function setLanePan(state: StudioState, id: LaneId, pan: number): StudioState {
  return mapLane(state, id, (l) => ({ ...l, pan: round(clamp(finite(pan, 0), PAN_MIN, PAN_MAX), 2) }));
}
export function setLaneMuted(state: StudioState, id: LaneId, muted: boolean): StudioState {
  return mapLane(state, id, (l) => ({ ...l, muted }));
}

// ---------------------------------------------------------------------------------------------------------------------
// Time words and the ruler

export function formatTime(t: number): string {
  const s = Math.max(0, Math.floor(t + 1e-6));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
/** A time a person can say: "6 seconds", "1 minute 5 seconds". */
export function spokenTime(t: number): string {
  const s = Math.max(0, Math.round(t));
  const m = Math.floor(s / 60);
  const r = s % 60;
  const minutes = (n: number) => i18n._({ id: "ui.{count, plural, one {# minute} other {# minutes}}", message: "{count, plural, one {# minute} other {# minutes}}", values: { count: n } });
  const seconds = (n: number) => i18n._({ id: "ui.{count, plural, one {# second} other {# seconds}}", message: "{count, plural, one {# second} other {# seconds}}", values: { count: n } });
  return m > 0 ? (r > 0 ? i18n._({ id: "ui.{minutes} {seconds}", message: "{minutes} {seconds}", values: { minutes: minutes(m), seconds: seconds(r) } }) : minutes(m)) : seconds(r);
}
/** The ruler's tick step in seconds for a scale, so ticks stay at least 52 px apart. */
export function rulerStep(pxPerSec: number): number {
  for (const step of [1, 2, 5, 10, 15, 30, 60]) if (step * pxPerSec >= 52) return step;
  return 60;
}
export function rulerTicks(length: number, pxPerSec: number): number[] {
  const step = rulerStep(pxPerSec);
  const out: number[] = [];
  for (let t = 0; t <= length + 1e-6; t += step) out.push(t);
  return out;
}
