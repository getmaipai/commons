"use client";

import { cn } from "@/kit/utils";

/** One animated mark that says "working". The registry is the extension point: a new variant is one entry. */
export const activityGlyphVariants = {
  dots: () => (
    <>
      <i /><i /><i />
    </>
  ),
  ring: () => <i />,
  bars: () => (
    <>
      <i /><i /><i />
    </>
  ),
} as const;

export type ActivityGlyphVariant = keyof typeof activityGlyphVariants;

export interface ActivityGlyphProps {
  variant?: ActivityGlyphVariant;
  /** Stops the motion (finished or waiting). */
  idle?: boolean;
  /** Set when the glyph is the only signal; otherwise it is decorative. */
  label?: string;
  className?: string;
}

export function ActivityGlyph({ variant = "dots", idle = false, label, className }: ActivityGlyphProps) {
  const Body = activityGlyphVariants[variant];
  return (
    <span
      data-slot="activity-glyph"
      data-variant={variant}
      data-idle={idle ? "true" : "false"}
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
      className={cn("pro-glyph inline-flex size-4 shrink-0 items-center justify-center gap-[2px] text-[color:var(--pro-accent,currentColor)]", className)}
    >
      <Body />
    </span>
  );
}
