"use client";

import type { ComponentProps } from "react";
import { ArrowUpIcon } from "lucide-react";
import { cn } from "cn";
import { inkButton, paper } from "./surfaces";
import { i18n } from "@/kit/i18n";

export function EmptyState({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="empty-state"
      className={cn(
        // A page-sized greeting takes the composer's width, so it does not wrap one word onto a second line above a wider box.
        "mx-auto flex w-full max-w-md flex-col items-center gap-7 has-[[data-size=lg]]:max-w-[40rem]",
        className,
      )}
      {...props}
    />
  );
}

export function EmptyStateGreeting({
  size = "default",
  className,
  ...props
}: ComponentProps<"h2"> & { size?: "default" | "lg" }) {
  return (
    <h2
      data-slot="empty-state-greeting"
      data-size={size}
      className={cn(
        "fade-in-60 slide-in-from-bottom-1 animate-in text-center font-medium tracking-tight duration-500 motion-reduce:animate-none",
        size === "lg" ? "text-3xl text-balance" : "text-2xl",
        className,
      )}
      {...props}
    />
  );
}

export function EmptyStateSuggestions({
  className,
  ...props
}: ComponentProps<"div">) {
  return (
    <div
      data-slot="empty-state-suggestions"
      className={cn("flex flex-wrap justify-center gap-x-2 gap-y-3", className)}
      {...props}
    />
  );
}

export function EmptyStateSuggestion({
  index = 0,
  className,
  style,
  ...props
}: ComponentProps<"button"> & { index?: number }) {
  return (
    <button
      type="button"
      data-slot="empty-state-suggestion"
      style={{ animationDelay: `${120 + index * 70}ms`, ...style }}
      className={cn(
        paper,
        // `relative before:inset-[min(0px,calc((100%-49px)/2))]`: the 13px chip is 36px tall; the pseudo-element
        // brings the touch target to the 48px floor without changing the look.
        "relative before:absolute before:inset-[min(0px,calc((100%-49px)/2))] before:content-[''] fade-in slide-in-from-bottom-2 animate-in fill-mode-both focus-visible:ring-foreground/20 rounded-full px-4 py-2 text-[13px] transition-transform duration-500 outline-none hover:-translate-y-px focus-visible:ring-1 active:scale-[0.96] disabled:pointer-events-none disabled:opacity-50 motion-reduce:animate-none",
        className,
      )}
      {...props}
    />
  );
}

export function EmptyStateComposer({
  placeholder,
  onSend,
  className,
  style,
  ...props
}: Omit<ComponentProps<"div">, "children" | "placeholder"> & {
  placeholder: string;
  onSend?: () => void;
}) {
  return (
    <div
      data-slot="empty-state-composer"
      style={{ animationDelay: "360ms", ...style }}
      className={cn(
        paper,
        "fade-in slide-in-from-bottom-2 animate-in fill-mode-both flex h-13 w-full items-center justify-between rounded-full py-2 ps-5 pe-2.5 duration-500 motion-reduce:animate-none",
        className,
      )}
      {...props}
    >
      <span className="text-muted-foreground text-[15px]">{placeholder}</span>
      <button
        type="button"
        aria-label={i18n._({ id: "ui.Send", message: "Send" })}
        onClick={onSend}
        disabled={!onSend}
        className={cn(
          inkButton,
          "flex size-8 items-center justify-center rounded-full disabled:pointer-events-none disabled:opacity-30",
        )}
      >
        <ArrowUpIcon className="size-4" />
      </button>
    </div>
  );
}
