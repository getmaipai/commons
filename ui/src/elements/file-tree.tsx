"use client";

import type { ComponentProps } from "react";
import { ChevronDownIcon, FileIcon, FolderIcon } from "lucide-react";
import { cn } from "cn";
import { i18n } from "@/kit/i18n";
import { mono, paper } from "./surfaces";
import { take } from "./range";

export interface FileTreeNode {
  path: string;
  name: string;
  depth: number;
  kind: "folder" | "file";
  additions?: number;
  deletions?: number;
}

export function FileTree({
  nodes,
  visibleCount = Number.POSITIVE_INFINITY,
  live = false,
  selectedPath,
  onSelect,
  totalAdditions,
  totalDeletions,
  summary,
  className,
  ...props
}: Omit<
  ComponentProps<"div">,
  "children" | "nodes" | "visibleCount" | "totalAdditions" | "totalDeletions" | "onSelect"
> & {
  nodes: readonly FileTreeNode[];
  /** Reveal animation: how many rows show. Ignored when `live`. */
  visibleCount?: number;
  /** Live mode: every node shows at once, with no reveal animation. */
  live?: boolean;
  /** Path of the row marked selected (`aria-selected`). */
  selectedPath?: string;
  /** Makes rows focusable and fires on click, Enter and Space. */
  onSelect?: (path: string) => void;
  totalAdditions: number;
  totalDeletions: number;
  /** The heading for the number of changed files, already plural and translated by the host. Defaults to English "1 file changed" / "N files changed". */
  summary?: (files: number) => string;
}) {
  const files = nodes.filter((node) => node.kind === "file").length;
  const interactive = onSelect !== undefined;
  const selectable = interactive || selectedPath !== undefined;
  const shown = live ? nodes : take(nodes, visibleCount);

  return (
    <div
      data-slot="file-tree"
      className={cn(
        paper,
        "flex w-full max-w-sm flex-col gap-2 rounded-2xl p-3.5",
        className,
      )}

      {...props}
    >
      <div className="flex items-baseline justify-between px-1">
        <span className="text-[13.5px] font-medium">{summary ? summary(files) : `${files} ${files === 1 ? i18n._({ id: "ui.file changed", message: "file changed" }) : i18n._({ id: "ui.files changed", message: "files changed" })}`}</span>
        <span className={cn(mono, "tabular-nums")}>
          <span className="text-status-ok-ink">
            +{totalAdditions}
          </span>{" "}
          <span className="text-destructive">
            −{totalDeletions}
          </span>
        </span>
      </div>

      <div className="flex flex-col" role={selectable ? "tree" : undefined}>
        {shown.map((node) => (
          <div
            key={node.path}
            role={selectable ? "treeitem" : undefined}
            aria-selected={selectable ? node.path === selectedPath : undefined}
            tabIndex={interactive ? 0 : undefined}
            onClick={interactive ? () => onSelect(node.path) : undefined}
            onKeyDown={
              interactive
                ? (event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      onSelect(node.path);
                    }
                  }
                : undefined
            }
            className={cn(
              !live && "fade-in slide-in-from-left-1 animate-in fill-mode-both",
              "hover:bg-foreground/[0.03] flex items-center gap-2 rounded-lg px-1 py-1 text-[13px] transition-colors duration-300",
              interactive && "cursor-pointer focus-visible:ring-ring/50 focus-visible:ring-2 focus-visible:outline-none",
              node.path === selectedPath && "bg-foreground/[0.06]",
            )}
            style={{ paddingInlineStart: `${0.25 + node.depth * 0.85}rem` }}
          >
            {node.kind === "folder" ? (
              <>
                <ChevronDownIcon className="text-foreground/25 size-3 shrink-0" />
                <FolderIcon className="text-foreground/35 size-3.5 shrink-0" />
                <span className="text-muted-foreground min-w-0 flex-1 truncate">
                  {node.name}
                </span>
              </>
            ) : (
              <>
                <FileIcon className="text-foreground/30 ms-3 size-3.5 shrink-0" />
                <span className="text-foreground/85 min-w-0 flex-1 truncate">
                  {node.name}
                </span>
                <span className={cn(mono, "shrink-0 tabular-nums")}>
                  {node.additions ? (
                    <span className="text-status-ok-ink">
                      +{node.additions}
                    </span>
                  ) : null}{" "}
                  {node.deletions ? (
                    <span className="text-destructive">
                      −{node.deletions}
                    </span>
                  ) : null}
                </span>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
