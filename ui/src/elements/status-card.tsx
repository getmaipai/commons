import * as React from "react"
import { CheckIcon, CircleAlertIcon, InfoIcon, LoaderCircleIcon, PauseCircleIcon } from "lucide-react"
import { Button } from "@/kit/ui/button"
import { cn } from "@/kit/utils"
import { i18n } from "@/kit/i18n"
import { formatBytes } from "@/kit/format"

const DECIMAL_UNITS = ["B", "KB", "MB", "GB", "TB", "PB"]
const sizeOf = (bytes: number, decimal?: boolean) => {
  if (!decimal) return formatBytes(bytes)
  const exponent = bytes <= 0 ? 0 : Math.min(DECIMAL_UNITS.length - 1, Math.floor(Math.log10(bytes) / 3))
  const value = Number((bytes / 1000 ** exponent).toFixed(1))
  return `${value} ${DECIMAL_UNITS[exponent]}`
}
import { SafeImage } from "../primitives/SafeImage"

export type StatusCardKind = "progress" | "waiting" | "done" | "attention" | "problem" | "info"

export interface StatusCardProps {
  kind: StatusCardKind
  stateWord?: string
  title: React.ReactNode
  line?: React.ReactNode
  lead?: React.ReactNode
  icon?: React.ReactNode
  progress?: number
  thumb?: string
  bar?: number
  progressLabel?: string
  /** A tabular byte counter under the line: "120 MB of 1.2 GB", or just "120 MB" when the total is not known. `decimal` counts in 1000s, for a card whose title quotes a download size the way a store does. */
  bytes?: { done: number; total?: number; decimal?: boolean }
  textStyle?: "default" | "status"
  tone?: "tinted" | "neutral"
  action?: { label: string; onSelect: () => void; tone?: "primary" | "quiet" }
  secondary?: { label: string; onSelect: () => void }
  accent?: "app" | "create"
  className?: string
}

// STATUS-CARD-TINT-01: each kind has its own lead ink and soft wash, all theme tokens (tokens.css): progress lime, waiting muted, done teal,
// attention amber, problem red, info blue. A person's accent only recolors progress, and only when the consumer passes `accent`.
export const statusCardInk: Record<StatusCardKind, string> = {
  progress: "var(--status-progress-ink)", waiting: "var(--status-waiting-ink)", done: "var(--status-done-ink)",
  attention: "var(--status-attention-ink)", problem: "var(--tint-problem-border)", info: "var(--tint-info-border)",
}
export const statusCardWash: Record<StatusCardKind, string> = {
  progress: "color-mix(in srgb, var(--status-progress-ink) 12%, transparent)", waiting: "color-mix(in srgb, var(--status-waiting-ink) 8%, transparent)", done: "color-mix(in srgb, var(--status-done-ink) 12%, transparent)",
  attention: "var(--status-attention-wash)", problem: "var(--tint-problem)", info: "var(--tint-info)",
}
/** The card's own surface: a very light wash (about 8 percent) of the kind's ink over `--surface-2`, so the whole card carries its color while text keeps its AA contrast. */
export const statusCardSurface: Record<StatusCardKind, string> = {
  progress: "color-mix(in srgb, var(--status-progress-ink) 8%, var(--surface-2))", waiting: "color-mix(in srgb, var(--status-waiting-ink) 8%, var(--surface-2))", done: "color-mix(in srgb, var(--status-done-ink) 8%, var(--surface-2))",
  attention: "color-mix(in srgb, var(--status-attention-ink) 8%, var(--surface-2))", problem: "color-mix(in srgb, var(--tint-problem-border) 8%, var(--surface-2))", info: "color-mix(in srgb, var(--tint-info-border) 8%, var(--surface-2))",
}
const tint = statusCardInk
const bg = statusCardWash
const roles: Record<StatusCardKind, "status" | "alert"> = {
  progress: "status", waiting: "status", done: "status", attention: "alert", problem: "alert", info: "status",
}

export function StatusCard({ kind, stateWord, title, line, lead, icon, progress, thumb, bar, progressLabel, bytes, textStyle = "default", tone = "tinted", action, secondary, accent, className }: StatusCardProps) {
  const accentColor = accent === "create" ? "var(--accent-create)" : accent === "app" ? "var(--accent-app)" : tint.progress
  const ink = kind === "progress" ? accentColor : tint[kind]
  const barColor = kind === "progress" ? accentColor : tint[kind]
  const barValue = bar ?? (thumb && kind === "progress" ? progress : undefined)
  const ringProgress = Math.max(0, Math.min(100, progress ?? 0))
  const stateIcon = kind === "progress" ? <LoaderCircleIcon aria-hidden className="size-5" /> : kind === "done" ? <CheckIcon aria-hidden className="size-5" /> : kind === "problem" || kind === "attention" ? <CircleAlertIcon aria-hidden className="size-5" /> : kind === "info" ? <InfoIcon aria-hidden className="size-5" /> : <PauseCircleIcon aria-hidden className="size-5" />
  const defaultLead = textStyle === "status" ? (
    <div className="flex size-12 shrink-0 items-center justify-center rounded-full" style={{ background: bg[kind], color: ink }}>{icon ?? stateIcon}</div>
  ) : thumb && (kind === "progress" || kind === "waiting") ? (
    // STATUS-CARD-ONE-01: a clip or picture that is still being made shows its preview on the left; the share done sits on it as a small chip, so hero, toast, bell and Activity read as one card.
    <div className="relative size-14 shrink-0" data-slot="status-card-preview">
      <SafeImage src={thumb} alt="" kind="picture" width={56} height={56} className="size-14 rounded-xl object-cover" />
      {kind === "progress" && progress !== undefined ? <span className="absolute inset-x-0 bottom-0 rounded-b-xl bg-background/80 text-center text-[10px] font-semibold tabular-nums leading-4 text-foreground">{ringProgress}%</span> : null}
    </div>
  ) : kind === "progress" && progress !== undefined ? (
    <div aria-label={`${ringProgress}%`} className="flex size-14 shrink-0 items-center justify-center rounded-full" style={{ background: `conic-gradient(${accentColor} ${ringProgress}%, var(--surface-1) 0)` }}>
      <span className="flex size-11 items-center justify-center rounded-full bg-[var(--surface-2)] text-xs font-semibold tabular-nums">{ringProgress}%</span>
    </div>
  ) : thumb && kind === "done" ? <SafeImage src={thumb} alt="" kind="picture" width={56} height={56} className="size-14 shrink-0 rounded-xl object-cover" /> : (
    <div className="flex size-14 shrink-0 items-center justify-center rounded-full" style={{ background: bg[kind], color: ink }}>{icon}</div>
  )
  const neutral = tone === "neutral" && kind !== "attention" && kind !== "problem"
  const surface = neutral ? "var(--surface-2)" : statusCardSurface[kind]
  const background = neutral ? surface : kind === "attention" || kind === "problem" ? bg[kind] : surface
  return <section role={roles[kind]} data-status-kind={kind} data-tone={tone} style={{ background }} className={cn("@container flex flex-wrap items-center gap-4 rounded-[var(--radius-card)] p-4 ring-1 ring-inset ring-[var(--hairline)]", className)}>
    {lead ?? defaultLead}
    <div className="min-w-0 flex-1">
      {stateWord && <div className="text-[11px] font-medium uppercase tracking-[.1em]" style={{ color: ink }}>{stateWord}</div>}
      <div className={cn("truncate", textStyle === "status" ? "text-row font-semibold" : "text-base font-semibold")}>{title}</div>
      {line && <div className={cn("line-clamp-3 text-muted-foreground", textStyle === "status" ? "text-supporting" : "text-sm")}>{line}</div>}
      {bytes && <div data-slot="status-card-bytes" className={cn("text-muted-foreground tabular-nums", textStyle === "status" ? "text-supporting" : "text-sm")}>{bytes.total !== undefined ? i18n._({ id: "ui.{done} of {total}", message: "{done} of {total}", values: { done: sizeOf(bytes.done, bytes.decimal), total: sizeOf(bytes.total, bytes.decimal) } }) : sizeOf(bytes.done, bytes.decimal)}</div>}
      {barValue !== undefined && <div role={progressLabel ? "progressbar" : undefined} aria-label={progressLabel} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.max(0, Math.min(100, barValue))} className="mt-2 h-1 overflow-hidden rounded-full bg-[var(--surface-1)]"><div className="h-full rounded-full" style={{ width: `${Math.max(0, Math.min(100, barValue))}%`, background: barColor }} /></div>}
    </div>
    {(action || secondary) ? <div className="flex shrink-0 items-center gap-2 @max-[430px]:order-last @max-[430px]:basis-full @max-[430px]:ps-[72px]">
        {action && <span className="relative inline-flex before:absolute before:inset-[min(0px,calc((100%-45px)/2))] before:content-['']"><Button type="button" size="sm" shape="pill" variant={action.tone === "quiet" ? "outline" : "inverse"} onClick={action.onSelect}>{action.label}</Button></span>}
        {secondary && <button type="button" aria-label={secondary.label} title={secondary.label} className="relative flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted before:absolute before:inset-[min(0px,calc((100%-45px)/2))] before:content-['']" onClick={secondary.onSelect}><span aria-hidden="true">×</span></button>}
      </div> : null}
  </section>
}
