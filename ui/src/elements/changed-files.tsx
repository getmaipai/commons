"use client";

import type { ComponentProps } from "react";
import { cn } from "cn";
import { hitArea } from "../utils";
import { i18n } from "@/kit/i18n";
import { mono, paper } from "./surfaces";

export interface ChangedFile {
  path: string;
  additions: number;
  deletions: number;
}

/** The changed files of one turn or diff: up to three rows with their counts, then one button for the rest. */
export function ChangedFiles({
  files,
  onOpen,
  width,
  className,
  ...props
}: Omit<ComponentProps<"div">, "children" | "files" | "onOpen"> & {
  files: readonly ChangedFile[];
  /** A row was pressed: its path, or `null` for the "All N files" button. */
  onOpen?: (path: string | null) => void;
  /** `"fill"` takes the whole column instead of the card's own cap. */
  width?: "fill";
}) {
  if (files.length === 0) return null;
  const shown = files.slice(0, 3);
  return (
    <div
      data-slot="changed-files"
      className={cn(paper, "my-2 flex w-full flex-col first:mt-0 last:mb-0 gap-1 rounded-[var(--radius-card)] p-2", width === "fill" ? "max-w-none" : "max-w-sm", className)}
      {...props}
    >
      {shown.map((file) => (
        <button
          key={file.path}
          type="button"
          data-slot="changed-file"
          onClick={() => onOpen?.(file.path)}
          className={cn(
            "hover:bg-foreground/[0.03] focus-visible:ring-ring/50 flex min-h-12 w-full items-center gap-2 rounded-[var(--radius-sm)] px-2 text-left text-[13px] transition-colors duration-300 outline-none focus-visible:ring-2",
            hitArea(1),
          )}
        >
          <span className="text-foreground/85 min-w-0 flex-1 truncate">{file.path}</span>
          <span className={cn(mono, "shrink-0 tabular-nums")}>
            {file.additions ? (
              <span className="text-status-ok-ink">+{file.additions}</span>
            ) : null}{" "}
            {file.deletions ? (
              <span className="text-destructive">-{file.deletions}</span>
            ) : null}
          </span>
        </button>
      ))}
      {files.length > 3 ? (
        <button
          type="button"
          data-slot="changed-files-all"
          onClick={() => onOpen?.(null)}
          className={cn(
            "hover:bg-foreground/[0.03] focus-visible:ring-ring/50 flex min-h-12 w-full items-center rounded-[var(--radius-sm)] px-2 text-left text-[13px] transition-colors duration-300 outline-none focus-visible:ring-2",
            hitArea(1),
          )}
        >
          <span className="text-muted-foreground">
            {i18n._({ id: "ui.All {count} files", message: "All {count} files", values: { count: files.length } })}
          </span>
        </button>
      ) : null}
    </div>
  );
}