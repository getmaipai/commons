"use client";

import type { ComponentProps } from "react";
import { cn } from "cn";
import { mono } from "./surfaces";

export interface DatedMessage {
  id: string;
  day: string;
  time: string;
  role: "user" | "assistant";
  text: string;
}

/**
 * The day line on its own: a centred label between two hairlines. Exported
 * so a host that already renders its messages (the kit Thread, through its
 * `MessageBefore` slot) can draw the same divider without a second list.
 * `variant="plain"` is the label alone, no hairlines, for a transcript whose
 * sections are set apart by space.
 */
export function DayDivider({
  label,
  variant = "rule",
  className,
  ...props
}: Omit<ComponentProps<"div">, "children"> & { label: string; variant?: "rule" | "plain" }) {
  return (
    <div
      data-slot="day-divider"
      role="separator"
      aria-label={label}
      data-variant={variant}
      className={cn("flex items-center gap-2.5", variant === "plain" ? "justify-center py-2.5" : "py-1", className)}
      {...props}
    >
      {variant === "rule" ? <span className="bg-foreground/[0.08] h-px flex-1" /> : null}
      <span className={cn(variant === "plain" ? "text-xs" : mono, "text-muted-foreground")}>{label}</span>
      {variant === "rule" ? <span className="bg-foreground/[0.08] h-px flex-1" /> : null}
    </div>
  );
}

export function DaySeparator({
  messages,
  className,
  ...props
}: Omit<ComponentProps<"div">, "children" | "messages"> & {
  messages: readonly DatedMessage[];
}) {
  let lastDay = "";

  return (
    <div
      data-slot="day-separator"
      className={cn("flex w-full max-w-sm flex-col gap-2", className)}

      {...props}
    >
      {messages.map((message) => {
        const newDay = message.day !== lastDay;
        lastDay = message.day;

        return (
          <div key={message.id} className="flex flex-col gap-2">
            {newDay && <DayDivider label={message.day} />}
            <div
              className={cn(
                "group flex items-baseline gap-2",
                message.role === "user" && "flex-row-reverse",
              )}
            >
              <span
                className={cn(
                  "max-w-[80%] text-[13.5px] leading-relaxed break-words",
                  message.role === "user"
                    ? "bg-foreground/[0.05] rounded-2xl px-3.5 py-2"
                    : "text-foreground/75",
                )}
              >
                {message.text}
              </span>
              <span
                className={cn(
                  mono,
                  "text-foreground/0 group-hover:text-muted-foreground shrink-0 tabular-nums transition-colors",
                )}
              >
                {message.time}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
