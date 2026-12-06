// The equalizer element (kit K3): one gain slider per named band, an optional response curve, an On switch and a slot for a preset
// menu, plus an optional preamp slider. Controlled: the host owns the gains. The one equalizer definition: the studio and Home's player share it.
import type { ReactNode } from "react";
import { cn } from "@/kit/utils";
import { i18n, kitLocaleTag } from "@/kit/i18n";
import { Slider } from "@/kit/ui/slider";
import { Switch } from "@/kit/ui/switch";
import { eyebrow } from "./surfaces";

export interface EqualizerProps {
  /** Centre frequency of each band, in Hz, low to high (default `EQ_ISO_BANDS_HZ`, ten bands). */
  bandsHz?: readonly number[];
  /** Gain in dB for each band, in the order of `bandsHz`. */
  gains: readonly number[];
  /** Reports the whole gains array after one band moves. */
  onChange(g: number[]): void;
  /** Lowest and highest gain in dB (default -12 and 12). */
  min?: number;
  max?: number;
  /** Direction of the band sliders (default "vertical"). */
  orientation?: "vertical" | "horizontal";
  /** Whether the equalizer is on (default true). With false the sliders are disabled. */
  enabled?: boolean;
  /** Passing this shows the On switch. */
  onEnabledChange?(b: boolean): void;
  /** Preamp gain in dB, same range as the bands (default 0). Shown only with `onPreampChange`. */
  preampDb?: number;
  /** Passing this shows a horizontal preamp slider above the bands. */
  onPreampChange?(db: number): void;
  /** Slot for a preset menu, shown beside the On switch. */
  presets?: ReactNode;
  /** Draw the response curve above the bands (default true). */
  showCurve?: boolean;
  /** Why the equalizer cannot be used right now: disables every control and is shown as text. */
  disabledReason?: string;
  /** Accessible name of the band group (default "Equalizer"). */
  label?: string;
}

/** The ten octave bands, 31 Hz to 16 kHz: the default `bandsHz`. */
export const EQ_ISO_BANDS_HZ: readonly number[] = [31, 62, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];

const STEP_DB = 0.5;
/** Narrowest a band column gets, so "+12 dB" never has to wrap; a narrower host scrolls sideways instead. */
const MIN_BAND_REM = 3.5;
const CURVE_W = 100;
const CURVE_H = 40;
const SAMPLES_PER_BAND = 12;

/** "60 Hz", "1.5 kHz". */
export const eqBandText = (hz: number): string => (hz >= 1000 ? `${hz / 1000} kHz` : `${hz} Hz`);

const formatFixed = (value: number, digits: number) => new Intl.NumberFormat(kitLocaleTag(), { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value);
/** "+4 dB", "-2.5 dB", "0 dB". */
export const eqDbText = (db: number): string => `${db > 0 ? "+" : ""}${formatFixed(db, Math.abs(db % 1) < 0.05 ? 0 : 1)} dB`;

/**
 * The SVG path (`d`) of the response curve in a 100 by 40 box. Bands sit at the centres of equal columns, the same places the
 * sliders take, and the line eases from one band's gain to the next. Flat gains give a straight line through the middle.
 */
export function eqCurvePath(gains: readonly number[], min = -12, max = 12): string {
  const n = gains.length;
  if (n === 0) return "";
  const span = max - min || 1;
  const yOf = (g: number) => CURVE_H - ((Math.min(max, Math.max(min, g)) - min) / span) * CURVE_H;
  const colW = CURVE_W / n;
  const pts: Array<[number, number]> = [[0, yOf(gains[0] ?? 0)]];
  for (let i = 0; i < n; i++) {
    const x0 = colW * (i + 0.5);
    pts.push([x0, yOf(gains[i] ?? 0)]);
    if (i < n - 1) {
      const y0 = gains[i] ?? 0;
      const y1 = gains[i + 1] ?? 0;
      for (let s = 1; s < SAMPLES_PER_BAND; s++) {
        const t = s / SAMPLES_PER_BAND;
        const e = (1 - Math.cos(Math.PI * t)) / 2;
        pts.push([x0 + colW * t, yOf(y0 + (y1 - y0) * e)]);
      }
    }
  }
  pts.push([CURVE_W, yOf(gains[n - 1] ?? 0)]);
  return pts.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(2)} ${y.toFixed(2)}`).join(" ");
}

export function Equalizer({ bandsHz = EQ_ISO_BANDS_HZ, gains, onChange, min = -12, max = 12, orientation = "vertical", enabled = true, onEnabledChange, preampDb = 0, onPreampChange, presets, showCurve = true, disabledReason, label }: EqualizerProps) {
  const off = !enabled || !!disabledReason;
  const vertical = orientation === "vertical";
  const setBand = (i: number, v: number) => {
    const next = bandsHz.map((_, k) => gains[k] ?? 0);
    next[i] = v;
    onChange(next);
  };
  const showHeader = !!presets || !!onEnabledChange;
  return (
    <div className="flex min-w-0 flex-col gap-3" data-slot="equalizer" data-orientation={orientation} data-enabled={enabled ? "" : undefined}>
      {showHeader ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">{presets}</div>
          {onEnabledChange ? (
            <label className="flex items-center gap-2 text-sm">
              <Switch checked={enabled} disabled={!!disabledReason} onCheckedChange={onEnabledChange} aria-label={i18n._({ id: "ui.On", message: "On" })} />
              <span aria-hidden="true">{i18n._({ id: "ui.On", message: "On" })}</span>
            </label>
          ) : null}
        </div>
      ) : null}
      {onPreampChange ? (
        <div className="flex min-h-12 min-w-0 items-center gap-3" data-slot="equalizer-preamp">
          <span className={cn(eyebrow, "w-16 shrink-0 text-[10px] whitespace-nowrap")}>{i18n._({ id: "ui.Preamp", message: "Preamp" })}</span>
          <div className="min-w-0 flex-1">
            <Slider orientation="horizontal" min={min} max={max} step={STEP_DB} value={[preampDb]} disabled={off} aria-label={i18n._({ id: "ui.Preamp, gain in decibels", message: "Preamp, gain in decibels" })} onValueChange={([v]) => onPreampChange(v ?? 0)} />
          </div>
          <span className="w-16 shrink-0 text-right text-xs whitespace-nowrap tabular-nums" data-eq-preamp-value="">{eqDbText(preampDb)}</span>
        </div>
      ) : null}
      <div className={cn("min-w-0", vertical && "overflow-x-auto")}>
        <div className="flex flex-col gap-2" style={vertical ? { minWidth: `${bandsHz.length * MIN_BAND_REM}rem` } : undefined}>
          {showCurve ? (
            <svg viewBox={`0 0 ${CURVE_W} ${CURVE_H}`} preserveAspectRatio="none" className={cn("text-primary h-16 w-full", off && "opacity-50")} role="img" aria-label={i18n._({ id: "ui.Equalizer response curve", message: "Equalizer response curve" })} data-slot="equalizer-curve">
              <line x1="0" x2={CURVE_W} y1={CURVE_H / 2} y2={CURVE_H / 2} stroke="currentColor" strokeOpacity="0.25" strokeDasharray="2 2" vectorEffect="non-scaling-stroke" />
              <path data-eq-curve="" d={eqCurvePath(gains, min, max)} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
            </svg>
          ) : null}
          <div
            className={vertical ? "grid gap-1" : "flex flex-col gap-1"}
            style={vertical ? { gridTemplateColumns: `repeat(${bandsHz.length}, minmax(${MIN_BAND_REM}rem, 1fr))` } : undefined}
            role="group"
            aria-label={label ?? i18n._({ id: "ui.Equalizer", message: "Equalizer" })}
            data-slot="equalizer-bands"
          >
            {bandsHz.map((hz, i) => {
              const band = eqBandText(hz);
              const slider = (
                <Slider
                  orientation={orientation}
                  min={min}
                  max={max}
                  step={STEP_DB}
                  value={[gains[i] ?? 0]}
                  disabled={off}
                  aria-label={i18n._({ id: "ui.EQ {band}, gain in decibels", message: "EQ {band}, gain in decibels", values: { band } })}
                  onValueChange={([v]) => setBand(i, v ?? 0)}
                />
              );
              const readout = <span className="text-xs whitespace-nowrap tabular-nums" data-eq-value={i}>{eqDbText(gains[i] ?? 0)}</span>;
              const name = <span className={cn(eyebrow, "text-[10px] whitespace-nowrap")}>{band}</span>;
              return vertical ? (
                <div key={hz} data-eq-band={i} className="flex min-w-14 flex-col items-center gap-2">
                  {readout}
                  {slider}
                  {name}
                </div>
              ) : (
                <div key={hz} data-eq-band={i} className="flex min-h-12 min-w-0 items-center gap-3">
                  <span className="w-16 shrink-0">{name}</span>
                  <div className="min-w-0 flex-1">{slider}</div>
                  <span className="w-16 shrink-0 text-right">{readout}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
      {disabledReason ? <p className="text-muted-foreground text-sm">{disabledReason}</p> : null}
    </div>
  );
}
