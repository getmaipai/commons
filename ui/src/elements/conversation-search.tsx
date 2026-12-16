"use client";

import type { ComponentProps } from "react";
import { ChevronDownIcon, ChevronUpIcon, SearchIcon } from "lucide-react";
import { cn } from "cn";
import { field, ghostButton, mono, paper } from "./surfaces";
import { i18n } from "@/kit/i18n";

export interface SearchHit {
  id: string;
  before: string;
  match: string;
  after: string;
  position: number;
}

/** One occurrence of a query inside a piece of text, as offsets into it. */
export type TextMatch = { start: number; end: number };

/** An occurrence with the text node it lives in, so a caller can build a Range over it. */
export type TextNodeMatch = TextMatch & { node: Text };

/** Every occurrence of `query` in `text`, case-insensitively and in order. An empty query matches nothing. */
export function findMatches(text: string, query: string): TextMatch[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return [];
  const haystack = text.toLowerCase();
  const matches: TextMatch[] = [];
  let at = haystack.indexOf(needle);
  while (at !== -1) {
    matches.push({ start: at, end: at + needle.length });
    at = haystack.indexOf(needle, at + needle.length);
  }
  return matches;
}

/** Every occurrence of `query` across the text nodes under `root`, in document order. This is how a find box counts hits per occurrence rather than per message. */
export function collectTextMatches(root: HTMLElement, query: string): TextNodeMatch[] {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const matches: TextNodeMatch[] = [];
  for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
    for (const match of findMatches(node.data, query)) matches.push({ ...match, node });
  }
  return matches;
}

export function ConversationSearch({
  query,
  hits,
  activeIndex,
  onQueryChange,
  onStep,
  className,
  ...props
}: Omit<
  ComponentProps<"div">,
  "children" | "query" | "hits" | "activeIndex" | "onQueryChange" | "onStep"
> & {
  query: string;
  hits: readonly SearchHit[];
  activeIndex: number;
  onQueryChange?: (query: string) => void;
  onStep?: (delta: number) => void;
}) {
  const index =
    hits.length === 0
      ? -1
      : Math.min(Math.max(activeIndex, 0), hits.length - 1);
  const active = index === -1 ? undefined : hits[index];

  return (
    <div
      data-slot="conversation-search"
      className={cn("flex w-full max-w-sm gap-2", className)}

      {...props}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div
          className={cn(
            paper,
            "flex items-center gap-2 rounded-full py-1.5 pr-1.5 pl-3",
          )}
        >
          <SearchIcon className="text-foreground/30 size-3.5 shrink-0" />
          <input
            value={query}
            onChange={(event) => onQueryChange?.(event.target.value)}
            placeholder={i18n._({ id: "ui.Find in conversation", message: "Find in conversation" })}
            aria-label={i18n._({ id: "ui.Find in conversation", message: "Find in conversation" })}
            className="text-foreground/85 placeholder:text-muted-foreground min-w-0 flex-1 bg-transparent text-[13px] outline-none"
          />
          <span
            className={cn(mono, "text-muted-foreground shrink-0 tabular-nums")}
          >
            {hits.length === 0 ? "0" : `${index + 1}/${hits.length}`}
          </span>
          {onStep && (
            <>
              <button
                type="button"
                aria-label={i18n._({ id: "ui.Previous match", message: "Previous match" })}
                onClick={() => onStep(-1)}
                className={cn(ghostButton, "size-6 shrink-0")}
              >
                <ChevronUpIcon className="size-3.5" />
              </button>
              <button
                type="button"
                aria-label={i18n._({ id: "ui.Next match", message: "Next match" })}
                onClick={() => onStep(1)}
                className={cn(ghostButton, "size-6 shrink-0")}
              >
                <ChevronDownIcon className="size-3.5" />
              </button>
            </>
          )}
        </div>

        {active && (
          <div
            className={cn(
              field,
              "fade-in animate-in rounded-xl px-3 py-2 text-xs leading-relaxed duration-200",
            )}
          >
            <span className="text-muted-foreground">{active.before}</span>
            <span className="text-foreground/95 rounded bg-status-warning/35 px-0.5">
              {active.match}
            </span>
            <span className="text-muted-foreground">{active.after}</span>
          </div>
        )}
      </div>

      <div className="bg-foreground/[0.04] relative w-1.5 shrink-0 rounded-full">
        {hits.map((hit, i) => (
          <span
            key={hit.id}
            aria-hidden
            className={cn(
              "absolute inset-x-0 h-1 rounded-full transition-colors duration-200",
              i === index ? "bg-status-warning" : "bg-status-warning/35",
            )}
            style={{ top: `${hit.position}%` }}
          />
        ))}
      </div>
    </div>
  );
}
