

import { Progress as ProgressPrimitive } from "@base-ui/react/progress"

import { cn } from "../../lib/utils"

// PREP-53: a meter's colour by what it says, so a caller never overrides classes. Default keeps the accent bar.
type ProgressTone = "default" | "neutral" | "warning" | "destructive"
const TONE: Record<ProgressTone, string> = { default: "", neutral: "bg-muted-foreground", warning: "bg-status-warning", destructive: "bg-destructive" }

function Progress({
  className,
  children,
  value,
  tone = "default",
  ...props
}: ProgressPrimitive.Root.Props & { tone?: ProgressTone }) {
  return (
    <ProgressPrimitive.Root
      value={value}
      data-slot="progress"
      className={cn("cn-progress flex flex-wrap gap-3", className)}
      {...props}
    >
      {children}
      <ProgressTrack>
        <ProgressIndicator data-tone={tone} className={TONE[tone]} />
      </ProgressTrack>
    </ProgressPrimitive.Root>
  )
}

// PREP-53: two readings in one bar, split lengthwise (upper and lower half), each with its own fill. A value left null draws an empty half.
type SplitHalf = { value: number | null; tone?: ProgressTone; label: string }

function SplitProgress({ upper, lower }: { upper: SplitHalf; lower: SplitHalf }) {
  return (
    <span data-slot="split-progress" className="flex h-2 w-full flex-col overflow-hidden rounded-full bg-muted">
      {[upper, lower].map(({ value, tone = "default", label }, half) => (
        <ProgressPrimitive.Root key={half} value={value ?? 0} aria-label={label} data-slot="split-progress-half" className="block h-1">
          <ProgressTrack className="rounded-none">
            <ProgressIndicator data-tone={tone} className={TONE[tone]} />
          </ProgressTrack>
        </ProgressPrimitive.Root>
      ))}
    </span>
  )
}

function ProgressTrack({ className, ...props }: ProgressPrimitive.Track.Props) {
  return (
    <ProgressPrimitive.Track
      className={cn(
        "cn-progress-track relative flex h-1 w-full items-center overflow-x-hidden rounded-full bg-muted",
        className
      )}
      data-slot="progress-track"
      {...props}
    />
  )
}

function ProgressIndicator({
  className,
  ...props
}: ProgressPrimitive.Indicator.Props) {
  return (
    <ProgressPrimitive.Indicator
      data-slot="progress-indicator"
      className={cn("cn-progress-indicator h-full bg-primary transition-all", className)}
      {...props}
    />
  )
}

function ProgressLabel({ className, ...props }: ProgressPrimitive.Label.Props) {
  return (
    <ProgressPrimitive.Label
      className={cn("text-sm font-medium", className)}
      data-slot="progress-label"
      {...props}
    />
  )
}

function ProgressValue({ className, ...props }: ProgressPrimitive.Value.Props) {
  return (
    <ProgressPrimitive.Value
      className={cn(
        "ml-auto text-sm text-muted-foreground tabular-nums",
        className
      )}
      data-slot="progress-value"
      {...props}
    />
  )
}

export {
  Progress,
  ProgressTrack,
  ProgressIndicator,
  ProgressLabel,
  ProgressValue,
  SplitProgress,
}
