"use client";

// K2: the mixing controls under a TrackStudio lane's name: a level slider with its dB readout (double click resets to 0 dB), a pan slider, and the
// optional per-lane download. Drawn by LaneRow (track-studio.tsx), which owns the state and the text of the readout.

import { DownloadIcon } from "lucide-react";
import { cn, FOCUS_RING, HIT_FLOOR } from "@/kit/utils";
import { Slider } from "@/kit/ui/slider";
import { i18n } from "@/kit/i18n";
import { LEVEL_DB_MAX, LEVEL_DB_MIN, PAN_MAX, PAN_MIN, type LaneId, type StudioLane } from "./track-studio-model";

interface LaneMixControlsProps {
  lane: StudioLane;
  /** The lane's spoken name ("Voice"). */
  name: string;
  /** The level as the readout shows it ("-3 dB"). */
  levelText: string;
  onLevel: (db: number) => void;
  onPan: (pan: number) => void;
  /** Present: a Download icon button for this lane. */
  onDownload?: (laneId: LaneId) => void;
}

export function LaneMixControls({ lane, name, levelText, onLevel, onPan, onDownload }: LaneMixControlsProps) {
  const reset = () => onLevel(0);
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-1.5">
        <Slider min={LEVEL_DB_MIN} max={LEVEL_DB_MAX} step={0.5} value={[lane.level_db]} aria-label={i18n._({ id: "ui.{lane} level, decibels", message: "{lane} level, decibels", values: { lane: name } })} onValueChange={([v]) => onLevel(v ?? 0)} />
        <button
          type="button"
          data-slot="track-studio-lane-level-readout"
          title={i18n._({ id: "ui.Double click to reset {lane} to 0 dB", message: "Double click to reset {lane} to 0 dB", values: { lane: name } })}
          onDoubleClick={reset}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); reset(); } }}
          className={cn("text-muted-foreground w-11 shrink-0 rounded text-right text-[10px] leading-none tabular-nums", HIT_FLOOR, FOCUS_RING)}
        >{levelText}</button>
      </div>
      <div className="flex items-center gap-1.5">
        <Slider min={PAN_MIN} max={PAN_MAX} step={0.05} value={[lane.pan]} aria-label={i18n._({ id: "ui.{lane} pan", message: "{lane} pan", values: { lane: name } })} onValueChange={([v]) => onPan(v ?? 0)} />
        {onDownload ? (
          <button
            type="button"
            aria-label={i18n._({ id: "ui.Download {lane}", message: "Download {lane}", values: { lane: name } })}
            onClick={() => onDownload(lane.id)}
            className={cn("bg-muted text-foreground flex size-5 shrink-0 items-center justify-center rounded-full", HIT_FLOOR, FOCUS_RING)}
          ><DownloadIcon className="size-3" aria-hidden="true" /></button>
        ) : null}
      </div>
    </div>
  );
}
