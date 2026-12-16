"use client";

import { i18n } from "@/kit/i18n"
import { useState, useEffect, useRef, type ComponentProps } from "react";
import { CheckIcon, Loader2Icon } from "lucide-react";
import { cn } from "cn";
import { inkButton, mono, paper } from "./surfaces";
import { clamp } from "./range";

export interface OptionListOption {
  id: string;
  label: string;
  description?: string | undefined;
  disabled?: boolean | undefined;
  /** This option is the one worth picking; it alone wears the suggestion tag. */
  suggested?: boolean | undefined;
}

export interface OptionListProps extends Omit<
  ComponentProps<"div">,
  "children" | "defaultValue" | "onChange"
> {
  options: readonly OptionListOption[];
  /** One option answers the question, or several do. */
  selectionMode?: "single" | "multiple" | undefined;
  /**
   * Options the list starts selected: checked in a multiple selection, and
   * marked as the current answer in a single one.
   */
  defaultValue?: readonly string[] | undefined;
  /** The fewest options a multiple selection confirms with. */
  minSelections?: number | undefined;
  /** The most options a multiple selection may hold. */
  maxSelections?: number | undefined;
  /**
   * Commits the answer: a single selection commits on pick, a multiple one on
   * the confirm button. Without it the list only displays its options. A
   * rejected promise reopens the list, because the answer never landed.
   */
  onConfirm?: ((ids: string[]) => void | Promise<void>) | undefined;
  confirmLabel?: string | undefined;
  /** The "n of m" counter beside the confirm button. */
  countLabel?: ((count: number, max: number) => string) | undefined;
  /** Receipt wording when the committed answer is empty. */
  emptyLabel?: string | undefined;
  /** Screen-reader prefix on each receipt row. */
  selectedLabel?: string | undefined;
  /**
   * The committed answer. Once set, the list is a receipt of just these
   * options and takes no further input.
   */
  choice?: readonly string[] | undefined;
  /** Each option shows its number, and pressing that key picks it. */
  numbered?: boolean | undefined;
  /** The name on the suggestion tag of a suggested option. */
  suggestedBy?: string | undefined;
  /** "list" (default) stacks the options; "row" sets them side by side as compact filled tiles that wrap, for a short single choice. */
  layout?: "list" | "row" | undefined;
}

const row =
  "flex w-full items-start gap-2.5 rounded-xl px-2 py-2 text-start transition-colors outline-none focus-visible:ring-1 focus-visible:ring-foreground/20";

const numberSlot = cn(mono, "text-muted-foreground w-3 shrink-0 tabular-nums");

/** True while the person types somewhere else, so a bare digit belongs to them. */
function typingElsewhere(): boolean {
  const active = typeof document === "undefined" ? null : document.activeElement;
  return Boolean(
    active &&
      (active instanceof HTMLInputElement ||
        active instanceof HTMLTextAreaElement ||
        (active as HTMLElement).isContentEditable),
  );
}

function OptionText({ option, tag }: { option: OptionListOption; tag?: string }) {
  return (
    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
      <span className="text-[13.5px] leading-5 break-words">
        {option.label}
        {tag ? (
          <span className="text-supporting text-muted-foreground ms-1.5 rounded-full border border-border/60 px-1.5 align-middle">
            {tag}
          </span>
        ) : null}
      </span>
      {option.description ? (
        <span className="text-muted-foreground text-xs leading-4 break-words">
          {option.description}
        </span>
      ) : null}
    </span>
  );
}

export function OptionList({
  options,
  selectionMode = "single",
  defaultValue,
  minSelections = 1,
  maxSelections,
  onConfirm,
  confirmLabel = i18n._({ id: "ui.Confirm", message: "Confirm" }),
  countLabel = (count, max) => i18n._({ id: "ui.{count} of {max}", message: "{count} of {max}", values: { count, max } }),
  emptyLabel = i18n._({ id: "ui.Nothing selected", message: "Nothing selected" }),
  selectedLabel = i18n._({ id: "ui.Selected:", message: "Selected:" }),
  choice,
  numbered,
  suggestedBy = "MaiPai",
  layout = "list",
  className,
  ...props
}: OptionListProps) {
  const tiles = layout === "row" && selectionMode !== "multiple";
  const multiple = selectionMode === "multiple";
  const [selected, setSelected] = useState<readonly string[]>(() =>
    (defaultValue ?? []).filter((id) => options.some((o) => o.id === id)),
  );
  const [pending, setPending] = useState<readonly string[] | null>(null);
  const [confirmed, setConfirmed] = useState<readonly string[] | undefined>();
  const [error, setError] = useState<string | null>(null);

  const root = cn(
    paper,
    "flex w-full max-w-sm flex-col gap-1 rounded-2xl p-2",
    className,
    tiles && "grid grid-cols-[repeat(auto-fit,minmax(9rem,1fr))] gap-2",
  );

  const suggestTag = (name: string) =>
    i18n._({ id: "ui.{name} suggests", message: "{name} suggests", values: { name } });

  const locked = pending !== null;
  const max = Math.floor(
    clamp(maxSelections ?? options.length, 0, options.length),
  );
  const min = Math.floor(clamp(minSelections, 0, max));
  const optionIds = new Set(options.map((option) => option.id));
  const selectedIds = selected.filter((id) => optionIds.has(id));

  const commit = (ids: string[]) => {
    if (locked) return;
    setPending(ids);
    setError(null);
    void (async () => {
      try {
        await onConfirm?.(ids);
        setConfirmed(ids);
      } catch (commitError) {
        setPending(null);
        setError(
          commitError instanceof Error
            ? commitError.message
            : String(commitError),
        );
      }
    })();
  };

  const toggle = (id: string) => {
    if (locked) return;
    setSelected((current) => {
      const available = current.filter((value) => optionIds.has(value));
      return available.includes(id)
        ? available.filter((value) => value !== id)
        : available.length < max
          ? [...available, id]
          : available;
    });
  };

  const pick = (index: number) => {
    const option = options[index];
    if (!option || option.disabled === true) return;
    if (multiple) toggle(option.id);
    else commit([option.id]);
  };

  // A bare digit belongs to the list only while nobody types elsewhere.
  const pickRef = useRef(pick);
  pickRef.current = pick;
  useEffect(() => {
    if (!numbered) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (!/^[1-9]$/.test(event.key)) return;
      if (typingElsewhere()) return;
      pickRef.current(Number(event.key) - 1);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [numbered]);

  const confirmedChoice = choice ?? confirmed;

  if (confirmedChoice !== undefined) {
    const chosen = options.filter((option) =>
      confirmedChoice.includes(option.id),
    );
    return (
      <div
        data-slot="option-list"
        data-state="receipt"
        className={root}
        {...props}
      >
        {chosen.length === 0 ? (
          <span className={cn(mono, "text-muted-foreground px-2 py-2")}>
            {emptyLabel}
          </span>
        ) : (
          chosen.map((option) => (
            <div key={option.id} className={cn(row, "text-foreground/70")}>
              {numbered ? (
                <span aria-hidden className={numberSlot}>
                  {options.indexOf(option) + 1}
                </span>
              ) : null}
              <span className="flex h-5 w-3.5 shrink-0 items-center justify-center">
                <CheckIcon
                  aria-hidden
                  className="text-foreground/45 size-3.5"
                />
                <span className="sr-only">{selectedLabel}</span>
              </span>
              <OptionText
                option={option}
                tag={option.suggested ? suggestTag(suggestedBy) : undefined}
              />
            </div>
          ))
        )}
      </div>
    );
  }

  if (!onConfirm) {
    return (
      <div data-slot="option-list" className={root} {...props}>
        {options.map((option, index) => (
          <div
            key={option.id}
            className={cn(row, option.disabled && "text-foreground/35")}
          >
            {numbered ? (
              <span aria-hidden className={numberSlot}>
                {index + 1}
              </span>
            ) : null}
            <OptionText
              option={option}
              tag={option.suggested ? suggestTag(suggestedBy) : undefined}
            />
          </div>
        ))}
      </div>
    );
  }

  const count = selectedIds.length;
  const canConfirm = !locked && count >= min && count <= max;

  return (
    <div
      role="group"
      data-slot="option-list"
      data-state={locked ? "pending" : "open"}
      aria-busy={locked || undefined}
      className={root}
      {...props}
    >
      {options.map((option, index) => {
        const isSelected = multiple
          ? selectedIds.includes(option.id)
          : (pending ?? selected).includes(option.id);
        const unavailable =
          option.disabled === true || (multiple && !isSelected && count >= max);
        return (
          <button
            key={option.id}
            type="button"
            {...(multiple
              ? { role: "checkbox", "aria-checked": isSelected }
              : {})}
            aria-disabled={unavailable || locked || undefined}
            disabled={option.disabled}
            onClick={() => {
              if (unavailable) return;
              if (multiple) toggle(option.id);
              else commit([option.id]);
            }}
            data-layout={tiles ? "row" : undefined}
            className={cn(
              row,
              tiles && "items-center bg-foreground/[0.05] px-2.5",
              isSelected
                ? tiles ? "bg-foreground/[0.1]" : "bg-foreground/[0.06]"
                : !unavailable && !locked && (tiles ? "hover:bg-foreground/[0.08]" : "hover:bg-foreground/[0.035]"),
              unavailable ? "text-muted-foreground" : "text-foreground/90",
              (unavailable || locked) && "cursor-default",
            )}
          >
            {multiple ? (
              <span
                aria-hidden
                className="flex h-5 w-3.5 shrink-0 items-center justify-center"
              >
                <span
                  className={cn(
                    "flex size-3.5 items-center justify-center rounded-[5px] border transition-colors",
                    isSelected
                      ? "border-foreground bg-foreground"
                      : "border-foreground/15",
                  )}
                >
                  {isSelected ? (
                    <CheckIcon className="fade-in zoom-in-90 animate-in text-background size-2.5 duration-200 motion-reduce:animate-none" />
                  ) : null}
                </span>
              </span>
            ) : pending?.includes(option.id) ? (
              <span
                aria-hidden
                className="flex h-5 w-3.5 shrink-0 items-center justify-center"
              >
                <Loader2Icon className="text-foreground/45 size-3.5 animate-spin motion-reduce:animate-none" />
              </span>
            ) : null}
            {numbered ? (
              <span aria-hidden className={cn(numberSlot, tiles && "flex size-5 w-5 items-center justify-center rounded-md bg-foreground/[0.08] text-[11px]")}>
                {index + 1}
              </span>
            ) : null}
            <OptionText
              option={option}
              tag={option.suggested ? suggestTag(suggestedBy) : undefined}
            />
          </button>
        );
      })}
      {error ? (
        <p
          role="alert"
          className="px-2 pb-1 text-xs break-words text-destructive"
        >
          {error}
        </p>
      ) : null}
      {multiple ? (
        <div className="flex items-center justify-between gap-3 px-2 pt-1.5 pb-1">
          <span className={cn(mono, "text-muted-foreground tabular-nums")}>
            {countLabel(count, max)}
          </span>
          <button
            type="button"
            aria-disabled={!canConfirm || undefined}
            onClick={() => {
              if (!canConfirm) return;
              commit(
                options
                  .filter((option) => selectedIds.includes(option.id))
                  .map((option) => option.id),
              );
            }}
            className={cn(
              inkButton,
              "flex h-8 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium",
              !canConfirm && "cursor-default opacity-40 hover:opacity-40",
            )}
          >
            {locked ? (
              <Loader2Icon
                aria-hidden
                className="size-3.5 animate-spin motion-reduce:animate-none"
              />
            ) : null}
            {confirmLabel}
          </button>
        </div>
      ) : null}
    </div>
  );
}
