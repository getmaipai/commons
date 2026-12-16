"use client";

import type { ComponentProps } from "react";
import { ArrowUpIcon, XIcon } from "lucide-react";
import { cn } from "cn";
import { field, ghostButton, mono, paper } from "./surfaces";
import { i18n } from "@/kit/i18n";

export interface QueuedMessage {
  id: string;
  text: string;
}

export function MessageQueue({
  running,
  queued,
  onCancel,
  onSendNow,
  cancelLabel,
  width = "card",
  className,
  ...props
}: Omit<
  ComponentProps<"div">,
  "children" | "running" | "queued" | "onCancel" | "width"
> & {
  running: string;
  queued: readonly QueuedMessage[];
  onCancel?: (id: string) => void;
  /** Sends one waiting message ahead of the run in flight. */
  onSendNow?: (id: string) => void;
  /** Words on the cancel button ("Take back"); absent keeps the small X. */
  cancelLabel?: string | undefined;
  /** "card" keeps the small card; "fill" spans its column, for a queue pinned above a composer. */
  width?: "card" | "fill" | undefined;
}) {
  return (
    <div
      data-slot="message-queue"
      className={cn("flex w-full flex-col gap-2", width === "fill" ? "max-w-none" : "max-w-sm", className)}
      data-width={width}

      {...props}
    >
      <div className={cn(paper, "flex items-center gap-2.5 rounded-2xl p-3")}>
        <span className="relative flex size-2 shrink-0">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary/60 motion-reduce:hidden" />
          <span className="relative inline-flex size-2 rounded-full bg-primary" />
        </span>
        <span className="text-foreground/90 min-w-0 flex-1 truncate text-[13.5px]">
          {running}
        </span>
        <span className={cn(mono, "text-muted-foreground shrink-0")}>{i18n._({ id: "ui.running", message: "running" })}</span>
      </div>

      {queued.length > 0 && (
        <div className="flex items-baseline justify-between px-1">
          <span className={cn(mono, "text-muted-foreground")}>
            {i18n._({ id: "ui.{count} queued", message: "{count} queued", values: { count: queued.length } })}
          </span>
          <span className={cn(mono, "text-muted-foreground")}>
            {i18n._({ id: "ui.sends when this finishes", message: "sends when this finishes" })}
          </span>
        </div>
      )}

      <ul className="flex flex-col gap-1.5">
        {queued.map((message, index) => (
          <li
            key={message.id}
            className={cn(
              field,
              "fade-in slide-in-from-bottom-1 animate-in fill-mode-both flex items-center gap-2.5 rounded-2xl py-2 pr-2 pl-3 duration-300",
            )}
          >
            <span
              className={cn(
                mono,
                "text-muted-foreground w-3 shrink-0 tabular-nums",
              )}
            >
              {index + 1}
            </span>
            <span className="text-muted-foreground min-w-0 flex-1 truncate text-[13.5px]">
              {message.text}
            </span>
            <ArrowUpIcon className="text-foreground/25 size-3 shrink-0" />
            {onSendNow && (
              <button
                type="button"
                onClick={() => onSendNow(message.id)}
                className={cn(
                  ghostButton,
                  "h-6 shrink-0 px-2.5 text-xs font-medium",
                )}
              >
                {i18n._({ id: "ui.Send now", message: "Send now" })}
              </button>
            )}
            {onCancel && (
              <button
                type="button"
                {...(cancelLabel ? {} : { "aria-label": i18n._({ id: "ui.Remove \"{text}\" from the queue", message: "Remove \"{text}\" from the queue", values: { text: message.text } }) })}
                onClick={() => onCancel(message.id)}
                className={cn(ghostButton, cancelLabel ? "h-6 shrink-0 px-2.5 text-xs font-medium" : "size-6 shrink-0")}
              >
                {cancelLabel ?? <XIcon className="size-3.5" />}
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
