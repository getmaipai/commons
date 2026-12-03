"use client";

// K2: the range controls of an audio TrackStudio's selection bar: Start here and End here (at the playhead), From and To number fields, and the Loop
// selection toggle. The readout and Clear selection stay in track-studio.tsx. The range math is `makeSelection` (track-studio-fx.ts).

import { RepeatIcon } from "lucide-react";
import { Button } from "@/kit/ui/button";
import { Input } from "@/kit/ui/input";
import { i18n } from "@/kit/i18n";
import { makeSelection, type StudioSelection } from "./track-studio-fx";

/** A new range that starts at `t` and keeps the current end when it is still after `t`, else runs to the end of the film. The `[` key does the same. */
export const selectionStartAt = (cur: StudioSelection | null, t: number, film: number): StudioSelection | null => makeSelection(t, cur && cur.end_s > t ? cur.end_s : film, film);
/** A new range that ends at `t` and keeps the current start when it is still before `t`, else starts at 0. The `]` key does the same. */
export const selectionEndAt = (cur: StudioSelection | null, t: number, film: number): StudioSelection | null => makeSelection(cur && cur.start_s < t ? cur.start_s : 0, t, film);

interface SelectionControlsProps {
  selection: StudioSelection | null;
  film: number;
  playhead: () => number;
  setSelection: (next: StudioSelection | null) => void;
  loopSelection: boolean;
  setLoopSelection: (on: boolean) => void;
}

export function SelectionControls({ selection, film, playhead, setSelection, loopSelection, setLoopSelection }: SelectionControlsProps) {
  // A field is read when the person leaves it or presses Enter; a half-typed number never moves the range. Not a number, or a range too short to keep: the field shows the range again.
  const commit = (el: HTMLInputElement, which: "start" | "end") => {
    const current = which === "start" ? selection?.start_s : selection?.end_s;
    const text = el.value.trim();
    const v = Number(text);
    if (text === "" || !Number.isFinite(v)) { el.value = current === undefined ? "" : String(current); return; }
    if (v === current) return;
    const next = which === "start" ? selectionStartAt(selection, v, film) : selectionEndAt(selection, v, film);
    if (next) setSelection(next);
    else el.value = current === undefined ? "" : String(current);
  };
  const field = (which: "start" | "end", label: string) => (
    <label className="flex items-center gap-2 text-sm">
      <span className="text-muted-foreground">{which === "start" ? i18n._({ id: "ui.From", message: "From" }) : i18n._({ id: "ui.To", message: "To" })}</span>
      <Input
        key={`${which}-${selection ? selection[which === "start" ? "start_s" : "end_s"] : "none"}`}
        type="number"
        inputMode="decimal"
        min={0}
        max={film}
        step={0.1}
        className="w-24"
        aria-label={label}
        defaultValue={selection ? selection[which === "start" ? "start_s" : "end_s"] : ""}
        onBlur={(e) => commit(e.currentTarget, which)}
        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); commit(e.currentTarget, which); } }}
      />
    </label>
  );
  return (
    <>
      <Button variant="secondary" size="sm" className="rounded-full" onClick={() => setSelection(selectionStartAt(selection, playhead(), film))}>{i18n._({ id: "ui.Start here", message: "Start here" })}</Button>
      <Button variant="secondary" size="sm" className="rounded-full" onClick={() => setSelection(selectionEndAt(selection, playhead(), film))}>{i18n._({ id: "ui.End here", message: "End here" })}</Button>
      {field("start", i18n._({ id: "ui.From, seconds", message: "From, seconds" }))}
      {field("end", i18n._({ id: "ui.To, seconds", message: "To, seconds" }))}
      <Button
        variant="outline"
        size="sm"
        className="rounded-full"
        aria-pressed={loopSelection}
        disabled={!selection}
        title={selection ? undefined : i18n._({ id: "ui.There is no selection to loop.", message: "There is no selection to loop." })}
        onClick={() => setLoopSelection(!loopSelection)}
      ><RepeatIcon />{i18n._({ id: "ui.Loop selection", message: "Loop selection" })}</Button>
    </>
  );
}
