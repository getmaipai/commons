"use client";

import { useEffect, useId, useRef, type ComponentProps, type ReactNode } from "react";
import { SearchIcon } from "lucide-react";
import { cn } from "cn";
import { Dialog, DialogContent, DialogTitle } from "../ui/dialog";
import { field, mono } from "./surfaces";
import { SafeImage } from "../primitives/SafeImage";
import { i18n } from "@/kit/i18n";
import { ShortcutKeys } from "./shortcut-keys";

export interface PaletteCommand {
  id: string;
  label: string;
  group: string;
  keys: readonly string[];
  /** Optional detail shown beneath the command label. */
  subtitle?: string;
  /** Optional icon component or image URL for the result tile. */
  icon?: ComponentProps<"span">["children"];
  iconUrl?: string;
  /** [start, end) of the part of `label` to emphasize, e.g. the matched text of a search. */
  match?: readonly [number, number];
  /** A small label above the title naming where the result lives, e.g. "Wikipedia". Makes the row a rich card. */
  source?: string;
  /** Up to two lines of text under the title, e.g. a search snippet. Makes the row a rich card. */
  description?: string;
  /** A line of facts under the description, e.g. "Article · 12 min read". */
  meta?: string;
  /** A picture shown at the end of a rich card. */
  thumbnailUrl?: string;
  /** Text of a button-looking affordance shown on the active row; running the row does what it says. */
  actionLabel?: string;
  /** A short explanation shown when this command cannot run. */
  disabledReason?: string;
  /** One-line explanation of what this command does. */
  about?: string;
}

export interface PaletteTab {
  id: string;
  label: string;
  /** A tab whose results are fetched only when the person presses Enter, never while they type (e.g. a web search, where
   * each query leaves the house). Enter calls `onSubmitQuery` until `submittedQuery` matches the query, then runs the active row. */
  submit?: boolean;
}

export type CommandPaletteDialogProps = Omit<ComponentProps<typeof CommandPalette>, "className" | "size"> & {
  size?: "default" | "lg";
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
};

export function CommandPaletteDialog({
  open,
  onOpenChange,
  title,
  size = "default",
  variant = "default",
  ...paletteProps
}: CommandPaletteDialogProps) {
  const returnFocusRef = useRef<HTMLElement | null>(null);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        variant="command"
        size={size}
        className={variant === "spotlight" ? "top-[14%] translate-y-0" : undefined}
        showCloseButton={false}
        aria-describedby={undefined}
        onOpenAutoFocus={() => {
          returnFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          if (returnFocusRef.current?.isConnected) returnFocusRef.current.focus();
          returnFocusRef.current = null;
        }}
      >
        <DialogTitle className="sr-only">{title}</DialogTitle>
        <CommandPalette size={size} variant={variant} {...paletteProps} />
      </DialogContent>
    </Dialog>
  );
}

export function CommandPalette({
  commands,
  query,
  activeId,
  onQueryChange,
  onActiveChange,
  onRun,
  size = "default",
  placeholder = i18n._({ id: "ui.Type a command", message: "Type a command" }),
  prefiltered = false,
  emptyMessage,
  tabs,
  activeTab,
  onTabChange,
  onSubmitQuery,
  submittedQuery,
  footer,
  variant = "default",
  topHitLabel,
  className,
  ...props
}: Omit<
  ComponentProps<"div">,
  | "children"
  | "commands"
  | "query"
  | "activeId"
  | "onQueryChange"
  | "onActiveChange"
  | "onRun"
> & {
  commands: readonly PaletteCommand[];
  query: string;
  activeId: string;
  onQueryChange?: (query: string) => void;
  onActiveChange?: (id: string) => void;
  onRun?: (id: string) => void;
  // "lg" fills a wide dialog at a fixed viewport-bound height; the list scrolls inside.
  size?: "default" | "lg";
  /** Input placeholder and accessible name; a search caller says "Search". */
  placeholder?: string;
  /** True when the caller already filtered and ranked `commands` (a server search): they all show, in the caller's order. */
  prefiltered?: boolean;
  /** Replaces the empty-result line, which otherwise names the query as a command. */
  emptyMessage?: string;
  /** A row of tabs under the input; the caller filters `commands` for the active one. */
  tabs?: readonly PaletteTab[];
  activeTab?: string;
  onTabChange?: (id: string) => void;
  /** Called with the query when Enter is pressed on a `submit` tab whose results are not yet for this query. */
  onSubmitQuery?: (query: string) => void;
  /** The query the caller last submitted; once it equals the query, Enter runs the active row instead of submitting. */
  submittedQuery?: string;
  /** A line under the list, e.g. a hint about keys. */
  footer?: ReactNode;
  /** Visual style. "spotlight" is the Mac Spotlight look: rounded panel, pill tabs, a large top hit and key hints. */
  variant?: "default" | "spotlight";
  /** In spotlight, with a non-empty query the first match is drawn alone under this heading. */
  topHitLabel?: string;
}) {
  const listId = useId();
  const optionId = (id: string) => `${listId}-${id}`;
  const matches = prefiltered
    ? commands
    : commands.filter((command) =>
        command.label.toLowerCase().includes(query.toLowerCase()),
      );
  const groups = [...new Set(matches.map((command) => command.group))];
  // display order, which is grouped and so differs from the filter order
  const ordered = groups.flatMap((group) =>
    matches.filter((command) => command.group === group),
  );
  const activeCommand = ordered.find((command) => command.id === activeId);
  const activeTabIndex = tabs?.findIndex((tab) => tab.id === activeTab) ?? -1;

  const spotlight = variant === "spotlight";
  // spotlight: the first match in display order becomes a lone top hit; `ordered` keeps it first so ArrowDown moves
  // from the top hit to the next row.
  const topHit =
    spotlight && topHitLabel && query.trim() !== "" && ordered.length > 0
      ? ordered[0]
      : undefined;
  const rest = topHit
    ? matches.filter((command) => command.id !== topHit.id)
    : matches;
  // a group whose only row was the top hit disappears
  const bodyGroups = topHit
    ? [...new Set(rest.map((command) => command.group))]
    : groups;

  const move = (delta: number) => {
    if (ordered.length === 0) return;
    const at = ordered.findIndex((command) => command.id === activeId);
    // activeId can be filtered out by the query; start from the edge the key implies
    const from = at === -1 ? (delta > 0 ? -1 : 0) : at;
    const next = ordered[(from + delta + ordered.length) % ordered.length];
    if (next && onActiveChange) onActiveChange(next.id);
  };

  // aria-activedescendant moves the highlight without moving focus, and only
  // focus scrolls; the list is short enough to walk the active row out of view.
  useEffect(() => {
    document
      .getElementById(optionId(activeId))
      ?.scrollIntoView({ block: "nearest" });
  }, [activeId, listId]);

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      move(1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      move(-1);
    } else if (event.key === "Enter") {
      event.preventDefault();
      const submitTab = tabs?.find((tab) => tab.id === activeTab)?.submit === true;
      if (submitTab && query.trim() !== "" && query.trim() !== submittedQuery) {
        onSubmitQuery?.(query.trim());
        return;
      }
      const active = ordered.find((command) => command.id === activeId);
      if (active && !active.disabledReason && onRun) onRun(active.id);
    } else if (event.key === "Tab" && tabs?.length && onTabChange) {
      event.preventDefault();
      const start = activeTabIndex < 0 ? (event.shiftKey ? 0 : -1) : activeTabIndex;
      onTabChange(tabs[(start + (event.shiftKey ? -1 : 1) + tabs.length) % tabs.length]!.id);
    }
  };

  const groupHeader = (label: string) => (
    <span
      aria-hidden
      className={cn(mono, "text-muted-foreground px-3 pt-3 pb-1 text-[10px] font-medium uppercase tracking-wider")}
    >
      {label}
    </span>
  );

  // One result row. In spotlight the picture sits in a leading rounded tile and the source
  // trails as a muted type label; the default row is unchanged.
  const row = (command: PaletteCommand, isTop = false) => {
    const rich = Boolean(command.description || command.source || command.thumbnailUrl);
    const className = cn(
      "flex items-center gap-3 rounded-xl px-3 py-2 text-start transition-colors",
      rich ? "min-h-20 py-3" : "min-h-14",
      command.id === activeId
        ? "bg-accent text-accent-foreground"
        : onRun && !command.disabledReason
          ? "hover:bg-foreground/[0.03]"
          : undefined,
      command.disabledReason && "text-muted-foreground [&_img]:opacity-50 [&_svg]:opacity-50",
    );
    const keys = (
      <span className="flex shrink-0 gap-1">
        {command.keys.map((key) => (
          <span
            key={key}
            className={cn(
              field,
              mono,
              "text-muted-foreground rounded-md px-1.5 py-0.5",
            )}
          >
            {key}
          </span>
        ))}
      </span>
    );
    const action = command.actionLabel && command.id === activeId ? (
      <span className={cn(field, "text-foreground shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium")}>{command.actionLabel}</span>
    ) : null;
    const details = (
      <>
        {command.subtitle ? <span className="text-muted-foreground truncate text-xs">{command.subtitle}</span> : null}
        {command.description ? <span className="text-muted-foreground line-clamp-2 text-xs">{command.description}</span> : null}
        {command.meta ? <span className="text-muted-foreground truncate pt-1 text-xs">{command.meta}</span> : null}
      </>
    );
    const tileImage = command.iconUrl ?? command.thumbnailUrl;
    const content = spotlight ? (
      <>
        <span className={cn("bg-foreground/[0.05] text-muted-foreground flex shrink-0 items-center justify-center overflow-hidden rounded-xl [&_svg]:size-5", isTop ? "size-12" : "size-10")}>
          {tileImage ? <SafeImage src={tileImage} alt="" className={cn("size-full object-cover", command.disabledReason && "opacity-50")} /> : command.icon}
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className={cn("font-medium", isTop ? "text-base" : "text-sm", rich ? "" : "truncate", command.disabledReason && "text-muted-foreground")}>{highlighted(command.label, command.match)}</span>
          {details}
        </span>
        {action}
        {command.source ? <span data-slot="command-palette-type" className="text-supporting text-muted-foreground shrink-0 max-sm:hidden">{command.source}</span> : null}
        {keys}
      </>
    ) : (
      <>
        {command.thumbnailUrl ? (
          <SafeImage src={command.thumbnailUrl} alt="" className={cn("size-10 shrink-0 rounded-lg object-cover", command.disabledReason && "opacity-50")} />
        ) : command.iconUrl ? (
          <SafeImage src={command.iconUrl} alt="" className={cn("size-8 shrink-0 rounded-lg object-cover", command.disabledReason && "opacity-50")} />
        ) : command.icon ? (
          <span className={cn("bg-foreground/[0.05] text-muted-foreground flex size-8 shrink-0 items-center justify-center rounded-lg [&_svg]:size-4", command.disabledReason && "opacity-50")}>{command.icon}</span>
        ) : (
          <span aria-hidden className="bg-foreground/[0.05] size-8 shrink-0 rounded-lg" />
        )}
        <span className="flex min-w-0 flex-1 flex-col">
          {command.source ? <span className="text-muted-foreground truncate text-xs">{command.source}</span> : null}
          <span className={cn("text-sm font-medium", rich ? "" : "truncate", command.disabledReason && "text-muted-foreground")}>{highlighted(command.label, command.match)}</span>
          {details}
        </span>
        {action}
        {keys}
      </>
    );

    return onRun ? (
      <button
        key={command.id}
        id={optionId(command.id)}
        type="button"
        role="option"
        tabIndex={-1}
        aria-selected={command.id === activeId}
        aria-disabled={command.disabledReason ? true : undefined}
        title={command.disabledReason || undefined}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => { if (!command.disabledReason) onRun(command.id); }}
        className={className}
      >
        {content}
      </button>
    ) : (
      <div
        key={command.id}
        id={optionId(command.id)}
        role="option"
        aria-selected={command.id === activeId}
        className={className}
      >
        {content}
      </div>
    );
  };

  return (
    <div
      data-slot="command-palette"
      data-variant={spotlight ? "spotlight" : undefined}
      className={cn(
        "surface-dialog flex w-full flex-col overflow-hidden backdrop-blur-2xl",
        spotlight
          ? size === "lg"
            ? "max-h-[min(40rem,calc(100dvh-6rem))] max-w-none"
            : "max-w-xl"
          : size === "lg"
            ? "h-[min(40rem,calc(100dvh-4rem))] max-w-none"
            : "max-w-xl",
        spotlight && "rounded-3xl",
        className,
      )}

      {...props}
    >
      <div className={cn("border-foreground/[0.07] flex items-center border-b", spotlight ? "gap-4 px-5 py-4" : "gap-4 px-6 py-5")}>
        <SearchIcon aria-hidden className="text-muted-foreground size-6 shrink-0" />
        <input
          value={query}
          onChange={(event) => onQueryChange?.(event.target.value)}
          onKeyDown={onKeyDown}
          placeholder={placeholder}
          aria-label={placeholder}
          role="combobox"
          aria-expanded={ordered.length > 0}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={
            ordered.some((command) => command.id === activeId)
              ? optionId(activeId)
              : undefined
          }
          className="text-foreground placeholder:text-muted-foreground min-w-0 flex-1 bg-transparent text-xl outline-none"
        />
        <span
          className={cn(
            field,
            mono,
            "text-muted-foreground rounded px-1.5 py-0.5",
          )}
        >
          {i18n._({ id: "ui.esc", message: "esc" })}
        </span>
      </div>

      {tabs && tabs.length > 0 ? (
        <div role="tablist" aria-label={i18n._({ id: "ui.Result type", message: "Result type" })} className={cn("flex shrink-0 overflow-x-auto overflow-y-hidden px-6", spotlight ? "gap-2 py-2" : "border-foreground/[0.07] gap-5 border-b")}>
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={tab.id === activeTab}
              tabIndex={-1}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => onTabChange?.(tab.id)}
              className={cn(
                "shrink-0 text-sm transition-colors",
                spotlight
                  ? cn("rounded-full px-3 py-1", tab.id === activeTab ? "bg-accent text-accent-foreground font-medium" : "text-muted-foreground hover:text-foreground")
                  : cn("-mb-px border-b-2 py-2.5", tab.id === activeTab ? "border-primary text-foreground font-medium" : "text-muted-foreground hover:text-foreground border-transparent"),
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      ) : null}

      <div
        id={listId}
        role="listbox"
        aria-label={i18n._({ id: "ui.Commands", message: "Commands" })}
        className={cn(
          "flex flex-col overflow-y-auto px-3 py-2",
          size === "lg" ? "min-h-0 flex-1" : "max-h-72",
        )}
      >
        {topHit && topHitLabel ? (
          <div role="group" aria-label={topHitLabel} className="flex flex-col gap-1 pb-2">
            {groupHeader(topHitLabel)}
            {row(topHit, true)}
          </div>
        ) : null}
        {bodyGroups.map((group) => (
          <div
            key={group}
            role="group"
            aria-label={group}
              className="flex flex-col gap-1 pb-2"
          >
            {groupHeader(group)}
            {rest
              .filter((command) => command.group === group)
              .map((command) => row(command))}
          </div>
        ))}
      </div>
      {matches.length === 0 && (
        <div className="border-foreground/[0.07] border-t p-1.5">
          <span className="text-muted-foreground block px-2 py-4 text-center text-xs break-words">
            {emptyMessage ?? i18n._({ id: "ui.No command matches “{query}”", message: "No command matches “{query}”", values: { query } })}
          </span>
        </div>
      )}
      {spotlight ? (
        <div className="border-foreground/[0.07] text-muted-foreground flex items-center gap-3 border-t px-6 py-3 text-xs">
          {footer ? <span className="min-w-0 flex-1">{footer}</span> : <span className={cn("min-w-0 flex-1 truncate", activeCommand?.disabledReason && "text-[var(--color-status-warning-ink)]")} title={activeCommand?.disabledReason ?? activeCommand?.about}>{activeCommand?.disabledReason ?? activeCommand?.about}</span>}
          <div data-slot="command-palette-hints" className="max-sm:hidden ml-auto flex items-center gap-3">
            <span className="flex items-center gap-1">
              <ShortcutKeys keys={["ArrowUp", "/", "ArrowDown"]} />
              {i18n._({ id: "ui.to move", message: "to move" })}
            </span>
            <span className="flex items-center gap-1">
              <ShortcutKeys keys="Enter" />
              {i18n._({ id: "ui.to open", message: "to open" })}
            </span>
            {tabs?.length ? <span className="flex items-center gap-1"><ShortcutKeys keys="Tab" />{i18n._({ id: "ui.to scope", message: "to scope" })}</span> : null}
          </div>
        </div>
      ) : footer ? (
        <div className="border-foreground/[0.07] text-muted-foreground border-t px-6 py-3 text-center text-xs">{footer}</div>
      ) : null}
      <span role="status" aria-live="polite" className="sr-only">{activeCommand?.disabledReason ?? ""}</span>
    </div>
  );
}

function highlighted(label: string, match: PaletteCommand["match"]) {
  if (!match || match[0] < 0 || match[1] > label.length || match[0] >= match[1]) return label;
  return (
    <>
      {label.slice(0, match[0])}
      <mark className="bg-transparent font-semibold text-inherit underline decoration-primary/60 underline-offset-2">{label.slice(match[0], match[1])}</mark>
      {label.slice(match[1])}
    </>
  );
}
