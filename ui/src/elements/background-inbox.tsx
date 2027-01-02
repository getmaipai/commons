"use client";

import type { ComponentProps } from "react";
import { CheckIcon, Loader2Icon, XIcon } from "lucide-react";
import { cn } from "cn";
import { Button } from "../ui/button";
import { mono, paper } from "./surfaces";
import { i18n } from "@/kit/i18n";

export type BackgroundState = "running" | "ready" | "failed";

export interface BackgroundRun {
  id: string;
  title: string;
  state: BackgroundState;
  elapsed: string;
  summary?: string;
  /** With `onStop`, this run carries its own Stop button. */
  stoppable?: boolean;
}

export function BackgroundInbox({
  runs,
  onCollect,
  onStop,
  heading,
  calm = false,
  size = "default",
  className,
  ...props
}: Omit<ComponentProps<"div">, "children" | "runs" | "onCollect" | "onStop" | "size"> & {
  runs: readonly BackgroundRun[];
  onCollect?: (id: string) => void;
  /** Stops one `stoppable` run. The caller confirms first. */
  onStop?: (id: string) => void;
  /** Replaces the "Running elsewhere" title. */
  heading?: string;
  /** Stops the running-state spinner. Unset keeps the existing animation. */
  calm?: boolean;
  /** Comfortable raises kit-owned text to the 16px base token. */
  size?: "default" | "comfortable";
}) {
  const ready = runs.filter((run) => run.state === "ready").length;
  const running = runs.filter((run) => run.state === "running").length;

  return (
    <div
      data-slot="background-inbox"
      className={cn(
        paper,
        "flex w-full max-w-sm flex-col gap-1 rounded-2xl p-3",
        className,
      )}

      {...props}
    >
      <div className="flex items-baseline justify-between px-1 pb-1">
        <span
          className={cn(
            "font-medium",
            size === "comfortable" ? "text-base" : "text-[13.5px]",
          )}
        >
          {heading ?? i18n._({ id: "ui.Running elsewhere", message: "Running elsewhere" })}
        </span>
        <span
          className={cn(
            mono,
            "tabular-nums",
            ready > 0
              ? "text-primary-ink"
              : "text-muted-foreground",
            size === "comfortable" && "text-base",
          )}
        >
          {ready > 0 ? i18n._({ id: "ui.{ready} ready", message: "{ready} ready", values: { ready } }) : i18n._({ id: "ui.{running} in flight", message: "{running} in flight", values: { running } })}
        </span>
      </div>

      {runs.map((run) => {
        const className = cn(
          "flex items-center gap-2.5 rounded-xl px-1.5 py-2 text-start transition-colors",
          run.state === "running"
            ? "cursor-default"
            : onCollect
              ? "hover:bg-foreground/[0.04]"
              : undefined,
        );
        const content = (
          <>
            <span className="flex size-3.5 shrink-0 items-center justify-center">
              {run.state === "running" ? (
                <Loader2Icon className={cn("text-foreground/30 size-3", !calm && "animate-spin", "motion-reduce:animate-none")} />
              ) : run.state === "failed" ? (
                <XIcon className="size-3 text-destructive" />
              ) : (
                <CheckIcon className="size-3 text-status-ok" />
              )}
            </span>

            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span
                className={cn(
                  "truncate",
                  size === "comfortable" ? "text-base" : "text-[13px]",
                  run.state === "running"
                    ? "text-muted-foreground"
                    : "text-foreground/90",
                )}
              >
                {run.title}
              </span>
              {run.summary && (
                <span
                  className={cn(
                    mono,
                    "text-muted-foreground truncate",
                    size === "comfortable" && "text-base",
                  )}
                >
                  {run.summary}
                </span>
              )}
            </span>

            <span
              className={cn(
                mono,
                "text-muted-foreground shrink-0 tabular-nums",
                size === "comfortable" && "text-base",
              )}
            >
              {run.elapsed}
            </span>
          </>
        );

        if (onStop && run.stoppable) {
          return (
            <div key={run.id} className={className}>
              {content}
              <Button variant="outline" size="sm" aria-label={i18n._({ id: "ui.Stop {title}", message: "Stop {title}", values: { title: run.title } })} onClick={() => onStop(run.id)}>
                {i18n._({ id: "ui.Stop", message: "Stop" })}
              </Button>
            </div>
          );
        }

        return onCollect ? (
          <button
            key={run.id}
            type="button"
            disabled={run.state === "running"}
            onClick={() => onCollect(run.id)}
            className={className}
          >
            {content}
          </button>
        ) : (
          <div key={run.id} className={className}>
            {content}
          </div>
        );
      })}
    </div>
  );
}
