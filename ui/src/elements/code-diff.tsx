"use client";

import { Fragment, type ComponentProps, type ReactNode } from "react";
import { MessageSquarePlusIcon } from "lucide-react";
import { cn } from "cn";
import { codeScroll, codeSurface, mono, paper } from "./surfaces";

export type DiffKind = "context" | "added" | "removed";

export interface DiffLine {
  kind: DiffKind;
  text: string;
  /** Line number in the file; `onLineComment` reports it. Defaults to the 1-based row. */
  line?: number;
}

/** The hover button that adds a comment on one diff line. */
export function LineCommentButton({
  label,
  onClick,
}: {
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="text-muted-foreground hover:text-foreground/90 ms-auto flex shrink-0 items-center ps-3 opacity-0 transition-opacity duration-150 group-hover/line:opacity-100 focus-visible:opacity-100"
    >
      <MessageSquarePlusIcon className="size-3" />
    </button>
  );
}

export function defaultCommentLabel(line: number) {
  return `Comment on line ${line}`;
}

const GUTTER: Record<DiffKind, string> = {
  context: "",
  added: "+",
  removed: "−",
};

export function CodeDiff({
  filename,
  additions,
  deletions,
  lines,
  cycle = 0,
  wrap = false,
  compareLabel,
  onLineComment,
  commentLabel = defaultCommentLabel,
  renderLineNote,
  className,
  ...props
}: Omit<
  ComponentProps<"div">,
  "children" | "filename" | "additions" | "deletions" | "lines" | "cycle" | "wrap" | "compareLabel"
> & {
  filename: string;
  additions: number;
  deletions: number;
  lines: readonly DiffLine[];
  /** Restarts the reveal animation when it changes; off by default. */
  cycle?: number;
  /** Fold long lines onto the next row instead of scrolling sideways (a narrow column). Off by default. */
  wrap?: boolean;
  /** Names what the diff is compared against, for example "vs main". */
  compareLabel?: ReactNode;
  /** Hover a line to add a comment; receives the filename and line number. */
  onLineComment?: (path: string, line: number) => void;
  commentLabel?: (line: number) => string;
  /** Optional note under a line: a full-width row renders when it returns something. `side` is "old" for a removed line, "new" otherwise. */
  renderLineNote?: (line: { path: string; line: number; side: "old" | "new" }) => ReactNode;
}) {
  return (
    <div
      data-slot="code-diff"
      className={cn(
        paper,
        "w-full max-w-md overflow-hidden rounded-[var(--radius-card)] font-mono text-xs",
        className,
      )}

      {...props}
    >
      <div className="flex items-center justify-between px-4 pt-3 pb-2">
        <span className="text-foreground/90">{filename}</span>
        {compareLabel ? (
          <span className={cn(mono, "text-muted-foreground ms-2 me-auto")}>
            {compareLabel}
          </span>
        ) : null}
        <span className={cn(mono, "tabular-nums")}>
          <span className="text-status-ok-ink">
            +{additions}
          </span>{" "}
          <span className="text-destructive">−{deletions}</span>
        </span>
      </div>
      <div className={codeScroll}>
        <div className={wrap ? "w-full" : codeSurface}>
          {lines.map((line, i) => {
            const note = renderLineNote?.({
              path: filename,
              line: line.line ?? i + 1,
              side: line.kind === "removed" ? "old" : "new",
            });
            return (
            <Fragment key={`${cycle}-${i}-${line.text}`}>
            <div
              data-wrap={wrap ? "" : undefined}
              className={cn(
                onLineComment && "group/line",
                "fade-in animate-in fill-mode-both flex px-4 py-0.5 leading-relaxed duration-300",
                wrap ? "break-words whitespace-pre-wrap" : "whitespace-pre",
                line.kind === "context" && "text-muted-foreground",
                line.kind === "added" &&
                  "bg-status-ok/10 text-status-ok-ink",
                line.kind === "removed" &&
                  "bg-destructive/10 text-destructive",
              )}
              style={{ animationDelay: `${i * 60}ms` }}
            >
              <span className="w-4 shrink-0 select-none">
                {GUTTER[line.kind]}
              </span>
              <span className={wrap ? "min-w-0" : undefined}>{line.text}</span>
              {onLineComment ? (
                <LineCommentButton
                  label={commentLabel(line.line ?? i + 1)}
                  onClick={() => onLineComment(filename, line.line ?? i + 1)}
                />
              ) : null}
            </div>
            {note ? (
              <div data-slot="code-diff-line-note" className="flex px-4 py-0.5 whitespace-normal">
                {note}
              </div>
            ) : null}
            </Fragment>
            );
          })}
        </div>
      </div>
    </div>
  );
}
