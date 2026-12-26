"use client";

import type { ComponentProps } from "react";
import { cn } from "cn";
import { mono, paper } from "./surfaces";
import { clamp, take } from "./range";

export type ChartVariant = "area" | "line" | "bars";

const W = 300;
const H = 88;
const PAD = 6;

const scale = (points: readonly number[]) => {
  const max = Math.max(...points, 1);
  const min = Math.min(...points, 0);
  const span = max - min || 1;
  return (value: number) => H - PAD - ((value - min) / span) * (H - PAD * 2);
};

export function Chart({
  label,
  value,
  delta,
  points,
  visibleCount,
  variant = "area",
  trend,
  upIsGood = true,
  width = "default",
  labelFace = "mono",
  className,
  ...props
}: Omit<
  ComponentProps<"div">,
  | "children"
  | "label"
  | "value"
  | "delta"
  | "points"
  | "visibleCount"
  | "variant"
  | "trend"
  | "upIsGood"
  | "width"
  | "labelFace"
> & {
  label: string;
  value: string;
  delta?: string;
  points: readonly number[];
  visibleCount: number;
  variant?: ChartVariant;
  trend?: "up" | "down" | "flat";
  upIsGood?: boolean;
  /** "fill" takes the whole width of its container (an agent card); "default" keeps the max-w-sm card. */
  width?: "default" | "fill";
  /** The label's face: "mono" (default) or "ui" for the surrounding interface font. */
  labelFace?: "mono" | "ui";
}) {
  const shown = take(points, clamp(visibleCount, 1, points.length));
  const y = scale(points);
  const step = points.length > 1 ? (W - PAD * 2) / (points.length - 1) : 0;
  const x = (i: number) => PAD + i * step;

  const coords = shown.map((p, i) => ({ x: x(i), y: y(p) }));
  const line = coords.map((c) => `${c.x},${c.y}`).join(" ");
  const last = coords.at(-1);
  const area = last
    ? `M ${PAD},${H - PAD} ${coords.map((c) => `L ${c.x},${c.y}`).join(" ")} L ${last.x},${H - PAD} Z`
    : "";
  const lastIndex = shown.length - 1;
  const direction = trend ?? (delta === undefined ? undefined : /^\s*[-−–]/.test(delta) ? "down" : "up");
  const good = direction === "up" || direction === "down" ? (direction === "up") === upIsGood : undefined;

  return (
    <div
      data-slot="chart"
      data-width={width === "fill" ? "fill" : undefined}
      className={cn(
        paper,
        "flex w-full flex-col gap-3 rounded-2xl p-4",
        width === "fill" ? "max-w-none" : "max-w-sm",
        className,
      )}

      {...props}
    >
      <div className="flex items-baseline justify-between">
        <span data-slot="chart-label" className={cn(labelFace === "ui" ? "text-[13px]" : mono, "text-muted-foreground")}>{label}</span>
        {delta !== undefined && (
          <span
            className={cn(
            mono,
            "tabular-nums",
              good === undefined ? "text-muted-foreground" : good ? "text-status-ok-ink" : "text-destructive",
            )}
            data-trend={direction}
          >
            {delta}
          </span>
        )}
      </div>

      <span className="text-2xl font-medium tracking-tight tabular-nums">
        {value}
      </span>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`${label}: ${value}`}
        className="h-[88px] w-full overflow-visible"
        preserveAspectRatio="none"
      >
        <line
          x1="0"
          x2={W}
          y1={H - PAD}
          y2={H - PAD}
          className="stroke-foreground/[0.08]"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
        />
        {variant === "bars" ? (
          shown.map((p, i) => {
            const top = y(p);
            const barWidth = Math.max(2, step * 0.55);
            return (
              <rect
                key={i}
                x={x(i) - barWidth / 2}
                y={top}
                width={barWidth}
                height={Math.max(1, H - PAD - top)}
                rx="1.5"
                className={cn(
                  "fade-in animate-in fill-mode-both duration-300",
                  i === lastIndex
                    ? "fill-primary"
                    : "fill-foreground/25",
                )}
                style={{ animationDelay: `${i * 40}ms` }}
              />
            );
          })
        ) : (
          <>
            {variant === "area" && shown.length > 1 && (
              <path
                d={area}
                className="fill-primary/12"
              />
            )}
            <polyline
              points={line}
              fill="none"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
              className="stroke-primary"
            />
            {last && (
              <circle
                cx={last.x}
                cy={last.y}
                r="3"
                className="fill-primary"
              />
            )}
          </>
        )}
      </svg>
    </div>
  );
}
