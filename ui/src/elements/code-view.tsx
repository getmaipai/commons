"use client";

import { useEffect, useRef, type ComponentProps } from "react";
import { cn } from "cn";
import { mono, paper } from "./surfaces";
import { SyntaxHighlighter } from "./shiki-highlighter";

/**
 * A read-only file view: the kit's Shiki highlighter with a line-number
 * gutter. While `streaming` the code is drawn plain (no Shiki work) and the
 * gutter grows with it; settling adds color without moving a line.
 */
export function CodeView({
  code,
  language,
  filename,
  streaming = false,
  startLine = 1,
  targetLine,
  className,
  ...props
}: Omit<ComponentProps<"div">, "children"> & {
  code: string;
  language?: string;
  /** Shown in a small header above the code. */
  filename?: string;
  streaming?: boolean;
  /** Number of the first line, for a view that starts partway into a file. */
  startLine?: number;
  /** A line to go to: it is marked and scrolled into view. A line outside the file marks nothing. */
  targetLine?: number;
}) {
  const count = code.trim() === "" ? 1 : code.trim().split("\n").length;
  const numbers = Array.from({ length: count }, (_, i) => startLine + i);

  const target = useRef<HTMLSpanElement>(null);
  useEffect(() => { target.current?.scrollIntoView?.({ block: "center" }); }, [targetLine, code]);

  return (
    <div
      data-slot="code-view"
      data-streaming={streaming ? "" : undefined}
      className={cn(paper, "flex w-full flex-col overflow-hidden rounded-2xl", className)}
      {...props}
    >
      {filename ? (
        <div className={cn(mono, "text-foreground/90 px-4 pt-3 pb-2")}>{filename}</div>
      ) : null}
      <div className="flex overflow-x-auto">
        <div
          aria-hidden
          data-slot="code-view-gutter"
          className={cn(
            mono,
            "text-muted-foreground flex shrink-0 flex-col items-end py-3.5 ps-3.5 pe-2 text-[13px] leading-relaxed tabular-nums select-none",
          )}
        >
          {numbers.map((n) => (
            n === targetLine
              ? <span key={n} ref={target} data-slot="code-view-target" aria-current="location" className="bg-status-warning/25 text-foreground -mx-1 scroll-mt-16 rounded px-1 font-semibold">{n}</span>
              : <span key={n}>{n}</span>
          ))}
        </div>
        <SyntaxHighlighter
          code={code}
          language={language ?? "text"}
          streaming={streaming}
          className="min-w-0 flex-1 [&_pre]:rounded-none [&_pre]:border-0"
        />
      </div>
    </div>
  );
}
