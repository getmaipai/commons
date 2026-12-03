"use client";

// K1 AudioCompare: two audio sources (takes A and B, or a result next to its original) behind ONE <audio> element and one playhead. Switching
// sides swaps the source at the same second and keeps playing if it was playing. The position-keeping player (`useComparePlayer`) is also what
// TrackStudio's Compare bar uses. Owned by the Element: the source is paused, emptied and removed when it unmounts.

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { CheckIcon, PauseIcon, PlayIcon } from "lucide-react";
import { cn } from "cn";
import { Button } from "@/kit/ui/button";
import { i18n } from "@/kit/i18n";
import { formatTime } from "../primitives/playerLogic";
import { sliceBars } from "./track-studio-media";

export type AudioCompareSide = "a" | "b";
export interface AudioCompareTake { url: string; label: string; peaks?: readonly number[] }
export interface AudioCompareProps {
  a: AudioCompareTake;
  b: AudioCompareTake;
  /** Controlled side. Without it the element keeps its own (starting on A). */
  side?: AudioCompareSide;
  onSideChange?: (side: AudioCompareSide) => void;
  /** Slot under the player: "Save as a new version", "Discard" and the like. */
  actions?: ReactNode;
  /** Which side is marked preferred; null for none. Shown only with `onPrefer`. */
  preferred?: AudioCompareSide | null;
  onPrefer?: (side: AudioCompareSide) => void;
  /** Text of the mark-preferred button. */
  preferLabel?: string;
  className?: string;
}

/** The bars drawn per waveform. */
export const AUDIO_COMPARE_BARS = 64;

export interface ComparePlayer {
  audio: RefObject<HTMLAudioElement | null>;
  playing: boolean;
  time: number;
  duration: number;
  toggle: () => void;
  seek: (to: number) => void;
  /** Wire these onto the <audio>. */
  events: { onPlay: () => void; onPause: () => void; onEnded: () => void; onTimeUpdate: () => void; onDurationChange: () => void };
}

/** One <audio> whose source follows `url`: a change of `url` resumes at the second (and play state) the last source was left at, starting at `startAt`. */
export function useComparePlayer(url: string, startAt = 0): ComparePlayer {
  const audio = useRef<HTMLAudioElement | null>(null);
  const resume = useRef<{ at: number; play: boolean }>({ at: startAt, play: false });
  const pending = useRef(false);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(startAt);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    const el = audio.current;
    if (!el) return;
    const { at, play } = resume.current;
    const go = () => {
      pending.current = false;
      try { el.currentTime = at; } catch { /* not seekable yet */ }
      setTime(at);
      if (play) void el.play()?.catch?.(() => setPlaying(false));
    };
    pending.current = true;
    el.addEventListener("loadedmetadata", go, { once: true });
    el.src = url;
    try { el.load(); } catch { /* jsdom */ }
    return () => {
      el.removeEventListener("loadedmetadata", go);
      // Leaving this source: remember where it was, unless it never got to load (then the earlier spot still stands).
      if (!pending.current) resume.current = { at: el.currentTime, play: !el.paused };
    };
  }, [url]);
  useEffect(() => {
    // Held here: React clears the ref before an unmount cleanup runs.
    const el = audio.current;
    return () => {
      if (!el) return;
      try { el.pause(); } catch { /* gone */ }
      el.removeAttribute("src");
      try { el.load(); } catch { /* jsdom */ }
    };
  }, []);

  const toggle = useCallback(() => {
    const el = audio.current;
    if (!el) return;
    if (el.paused) {
      resume.current.play = true;
      setPlaying(true);
      void el.play()?.catch?.(() => setPlaying(false));
    } else {
      resume.current.play = false;
      setPlaying(false);
      el.pause();
    }
  }, []);
  const seek = useCallback((to: number) => {
    const el = audio.current;
    if (!el) return;
    const max = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : Infinity;
    const at = Math.min(max, Math.max(0, to));
    try { el.currentTime = at; } catch { /* not seekable yet */ }
    resume.current.at = at;
    setTime(at);
  }, []);
  const events = {
    onPlay: () => setPlaying(true),
    onPause: () => setPlaying(false),
    onEnded: () => setPlaying(false),
    onTimeUpdate: () => { const el = audio.current; if (el) setTime(el.currentTime); },
    onDurationChange: () => { const el = audio.current; if (el && Number.isFinite(el.duration)) setDuration(el.duration); },
  };
  return { audio, playing, time, duration, toggle, seek, events };
}

export function AudioCompare({ a, b, side: sideProp, onSideChange, actions, preferred = null, onPrefer, preferLabel, className }: AudioCompareProps) {
  const [own, setOwn] = useState<AudioCompareSide>("a");
  const side = sideProp ?? own;
  const take = side === "a" ? a : b;
  const player = useComparePlayer(take.url);
  const radios = useRef<Record<AudioCompareSide, HTMLButtonElement | null>>({ a: null, b: null });

  const pick = (next: AudioCompareSide, focus = false) => {
    if (focus) radios.current[next]?.focus();
    if (next === side) return;
    if (sideProp === undefined) setOwn(next);
    onSideChange?.(next);
  };
  const onKey = (e: KeyboardEvent<HTMLElement>) => {
    const next: AudioCompareSide | null =
      e.key === "ArrowRight" || e.key === "ArrowDown" ? (side === "a" ? "b" : "a")
      : e.key === "ArrowLeft" || e.key === "ArrowUp" ? (side === "b" ? "a" : "b")
      : e.key === "Home" ? "a" : e.key === "End" ? "b" : null;
    if (!next) return;
    e.preventDefault();
    pick(next, true);
  };

  const frac = player.duration > 0 ? Math.min(1, player.time / player.duration) : 0;
  const bars = take.peaks && take.peaks.length > 0 ? sliceBars(take.peaks, 1, 0, 1, AUDIO_COMPARE_BARS) : [];
  const playLabel = player.playing ? i18n._({ id: "ui.Pause", message: "Pause" }) : i18n._({ id: "ui.Play", message: "Play" });
  const heardPreferred = preferred === side;
  const radio = (s: AudioCompareSide, label: string) => (
    <Button
      key={s}
      ref={(el: HTMLButtonElement | null) => { radios.current[s] = el; }}
      type="button"
      role="radio"
      aria-checked={side === s}
      tabIndex={side === s ? 0 : -1}
      variant={side === s ? "default" : "secondary"}
      className="min-w-12 rounded-full"
      data-slot="audio-compare-side"
      data-side={s}
      onClick={() => pick(s)}
      onKeyDown={onKey}
    >
      {label}
      {preferred === s ? <CheckIcon aria-label={i18n._({ id: "ui.Preferred", message: "Preferred" })} /> : null}
    </Button>
  );

  return (
    <div className={cn("bg-card flex min-w-0 flex-col gap-3 rounded-2xl p-3", className)} data-slot="audio-compare" data-side={side}>
      {/* A song has no captions to draw; this element only plays. */}
      {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
      <audio ref={player.audio} preload="auto" data-slot="audio-compare-audio" {...player.events} />
      <div className="flex min-w-0 flex-wrap items-center gap-3">
        <Button type="button" className="rounded-full" onClick={player.toggle} aria-label={playLabel}>
          {player.playing ? <PauseIcon /> : <PlayIcon />}
          {playLabel}
        </Button>
        <div role="radiogroup" aria-label={i18n._({ id: "ui.Version to hear", message: "Version to hear" })} className="flex gap-1">
          {radio("a", a.label)}
          {radio("b", b.label)}
        </div>
        <p className="text-muted-foreground ml-auto text-sm tabular-nums" aria-hidden>
          {formatTime(player.time)}{player.duration > 0 ? ` / ${formatTime(player.duration)}` : ""}
        </p>
      </div>
      <div
        role="slider"
        tabIndex={0}
        aria-label={i18n._({ id: "ui.Playhead", message: "Playhead" })}
        aria-valuemin={0}
        aria-valuemax={Math.round(player.duration)}
        aria-valuenow={Math.round(player.time)}
        aria-valuetext={formatTime(player.time)}
        className="bg-muted relative flex h-16 min-w-0 cursor-pointer items-center gap-px overflow-hidden rounded-xl px-1 focus-visible:ring-2 focus-visible:ring-[var(--ring)] focus-visible:outline-none"
        data-slot="audio-compare-wave"
        onClick={(e) => {
          const box = e.currentTarget.getBoundingClientRect();
          if (box.width > 0 && player.duration > 0) player.seek(((e.clientX - box.left) / box.width) * player.duration);
        }}
        onKeyDown={(e) => {
          const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
          if (!step) return;
          e.preventDefault();
          player.seek(player.time + step);
        }}
      >
        {bars.map((v, i) => (
          <span
            key={i}
            className={cn("min-h-0.5 flex-1 rounded-full", (i + 0.5) / bars.length <= frac ? "bg-primary" : "bg-muted-foreground/50")}
            style={{ height: `${Math.max(4, Math.round(v * 100))}%` }}
            data-slot="audio-compare-bar"
          />
        ))}
        <span className="bg-foreground pointer-events-none absolute inset-y-0 w-0.5" style={{ left: `${frac * 100}%` }} aria-hidden data-slot="audio-compare-playhead" />
      </div>
      {onPrefer || actions ? (
        <div className="flex min-w-0 flex-wrap items-center gap-2" data-slot="audio-compare-actions">
          {onPrefer ? (
            <Button type="button" variant="secondary" className="rounded-full" aria-pressed={heardPreferred} onClick={() => onPrefer(side)}>
              <CheckIcon />
              {preferLabel ?? i18n._({ id: "ui.Mark as preferred", message: "Mark as preferred" })}
            </Button>
          ) : null}
          {actions}
        </div>
      ) : null}
    </div>
  );
}
