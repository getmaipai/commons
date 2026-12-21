import * as React from "react"
import { CheckIcon, LoaderCircleIcon, XIcon } from "lucide-react"
import { cn } from "@/kit/utils"
import { i18n } from "@/kit/i18n"

export type StepListState = "done" | "active" | "pending" | "failed"

export interface StepListStep {
  id: string
  label: string
  state: StepListState
  /** Whole seconds spent on the step so far (or in total, for a done step). Shown as "12 s" when given. */
  elapsedS?: number
}

export interface StepListProps extends Omit<React.ComponentProps<"ol">, "children"> {
  steps: readonly StepListStep[]
}

const stateLabel = (state: StepListState): string => {
  switch (state) {
    case "done": return i18n._({ id: "ui.done", message: "done" })
    case "active": return i18n._({ id: "ui.active", message: "active" })
    case "pending": return i18n._({ id: "ui.pending", message: "pending" })
    case "failed": return i18n._({ id: "ui.failed", message: "failed" })
  }
}

/** A short ordered list of the stages of one job. The active row carries aria-current="step"; every row says its state to a screen reader. */
export function StepList({ steps, className, ...props }: StepListProps) {
  return (
    <ol data-slot="step-list" className={cn("flex flex-col gap-1", className)} {...props}>
      {steps.map((step) => (
        <li
          key={step.id}
          aria-current={step.state === "active" ? "step" : undefined}
          data-state={step.state}
          className="flex items-start gap-2.5 py-0.5 text-sm"
        >
          <span aria-hidden className="flex h-5 w-4 shrink-0 items-center justify-center">
            {step.state === "done" ? <CheckIcon className="size-3.5 text-[var(--status-done-ink)]" />
              : step.state === "active" ? <LoaderCircleIcon className="size-3.5 animate-spin text-[var(--status-progress-ink)] motion-reduce:animate-none" />
              : step.state === "failed" ? <XIcon className="size-3.5 text-[var(--status-attention-ink)]" />
              : <span className="size-3 rounded-full border border-[var(--hairline)]" />}
          </span>
          <span className="sr-only">{stateLabel(step.state)}</span>
          <span className={cn("min-w-0 flex-1 break-words leading-5", step.state === "active" ? "font-semibold text-foreground" : step.state === "done" ? "text-muted-foreground" : "text-muted-foreground")}>{step.label}</span>
          {step.elapsedS !== undefined ? (
            <span className="shrink-0 text-xs leading-5 text-muted-foreground tabular-nums">
              {i18n._({ id: "ui.{seconds} s", message: "{seconds} s", values: { seconds: Math.max(0, Math.floor(step.elapsedS)) } })}
            </span>
          ) : null}
        </li>
      ))}
    </ol>
  )
}
