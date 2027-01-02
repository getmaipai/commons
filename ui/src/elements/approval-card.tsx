"use client";

import { i18n } from "@/kit/i18n"
import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { CheckIcon, Loader2Icon, TerminalIcon, XIcon } from "lucide-react";
import { cn } from "cn";
import { attentionPaper, field, inkButton, paper } from "./surfaces";
import { InlineDiff } from "./inline-diff";
import { hasLookalikes, markLookalikeText } from "./lookalikes";

export type ApprovalState = "request" | "running" | "done" | "denied";

/** The words beside the settled states' icons. Each is optional; an unset
 * one keeps the card's own words. */
export type ApprovalStatusLabels = {
  running?: ReactNode;
  done?: ReactNode;
  denied?: ReactNode;
};

/** How long an allowance lasts. */
export type ApprovalScope = "once" | "session";

/** What the person chose: let it run, or not. */
export type ApprovalDecision = "allow" | "deny";

/** What an ask would change. `complete: false` means it cannot be shown whole, so the card offers no Allow. */
export type ApprovalChange = {
  kind: "edit" | "write" | "delete";
  complete: boolean;
  /** Old and new text of each replaced piece (edit), or of the whole file (write). */
  edits?: readonly { before: string; after: string }[] | undefined;
  /** How many files a delete removes, and which of them are unsaved. */
  count?: number | undefined;
  unsaved?: readonly string[] | undefined;
};

export type ApprovalField = {
  key: string;
  label: string;
  type: "string" | "number";
  value: string | number;
};

/** More than three lines can show: `detail` is cut until More opens it. */
const isCut = (detail: string): boolean => detail.length > 200 || detail.split("\n").length > 3;

/** True when part of the request can be out of sight (a cut `detail`, or a change in a scrolling box), so it has to be read to its end before an allow. */
export function needsReading(detail: string | undefined, change: ApprovalChange | undefined): boolean {
  if (detail !== undefined && isCut(detail)) return true;
  if (change?.complete !== true) return false;
  return change.kind === "delete" ? (change.unsaved?.length ?? 0) > 0 : (change.edits?.length ?? 0) > 0;
}

/** What was read is only read for exactly this text. */
export function approvalContentKey(command: string | undefined, detail: string | undefined, change: ApprovalChange | undefined): string {
  return JSON.stringify([command ?? "", detail ?? "", change ?? null]);
}

/** Marks the end of something: `onSeen` runs once it is really on screen, past every box that scrolls or clips it.
 * Where the screen cannot tell (no IntersectionObserver) it never runs, so the allow stays off. */
export function ReadEnd({ onSeen, as: Tag = "span" }: { onSeen: () => void; as?: "span" | "li" }) {
  const ref = useRef<HTMLElement | null>(null);
  const seen = useRef(onSeen);
  seen.current = onSeen;
  useEffect(() => {
    if (!ref.current || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting && entry.intersectionRatio > 0)) return;
      observer.disconnect();
      seen.current();
    });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return <Tag ref={ref as never} aria-hidden data-slot="approval-end" className="block h-px shrink-0" />;
}

/**
 * Optional, additive props (unset keeps the card exactly as before):
 * `icon` replaces the terminal glyph in the leading tile; `command` may be
 * left out, and the monospace box is then not drawn (an ask that is not a
 * command); `statusLabels` words the running, done and denied rows;
 * `allowHint` renders inside the Allow once button after its label (a
 * keyboard hint such as a Kbd). A request with no handlers draws no
 * empty button row (an ask someone else answers). `detail` names the exact
 * command, path or host in a wrapped monospace block under the command; `scopes`
 * swaps the allow buttons for "Allow once" and, when it lists "session", "Allow
 * for this session", reported through `onDecide(decision, scope)`; `numbered`
 * lets keys 1 to 3 pick those buttons in order. `change` shows what would change
 * and, when it is not complete, takes the allow buttons away; `onInstead` adds
 * "No, do this instead" with a text box; `armMs` keeps every answer off (keys
 * too) for that long after the request appears. When `onDecide` or `onInstead`
 * returns a promise, answers are off until it settles, and "lost" is said;
 * `markLookalikes` marks hidden and look-alike characters in `command` and `detail`.
 * `reason` says why it asks; a long `detail` is cut to three lines with a More
 * button (`detailOpen` shows the whole of it from the start, in a scrolling box, for text the person must read before they answer);
 * a cut `detail` or a `change` keeps every allow off until it was opened and its end was on screen (Deny is never held), and `onRead` says when;
 * `onShowScreen` offers "Show the agent's screen"; `sending` holds the
 * answers while the caller's answer goes.
 */

const quiet = "text-muted-foreground hover:bg-foreground/[0.06] hover:text-foreground/90 h-8 rounded-full px-3.5 text-xs font-medium transition-[background-color,color,scale] duration-150 active:scale-[0.96] disabled:opacity-50";

export function ApprovalCard({
  state,
  command,
  title,
  subtitle,
  icon,
  statusLabels,
  allowHint,
  detail,
  detailOpen,
  reason,
  onInstead,
  onShowScreen,
  sending: sendingProp = false,
  scopes,
  numbered,
  fields,
  onFieldChange,
  onAllowOnce,
  onAlwaysAllow,
  onDeny,
  onDecide,
  width = "card",
  change,
  armMs = 0,
  markLookalikes,
  onRead,
  tone = "default",
  className,
  ...props
}: Omit<
  ComponentProps<"div">,
  | "children"
  | "state"
  | "command"
  | "title"
  | "subtitle"
  | "icon"
  | "statusLabels"
  | "allowHint"
  | "detail"
  | "detailOpen"
  | "reason"
  | "onInstead"
  | "onShowScreen"
  | "sending"
  | "scopes"
  | "numbered"
  | "fields"
  | "onFieldChange"
  | "onAllowOnce"
  | "onAlwaysAllow"
  | "onDeny"
  | "onDecide"
  | "width"
  | "change"
  | "armMs"
  | "markLookalikes"
  | "onRead"
  | "tone"
> & {
  state: ApprovalState;
  command?: string | undefined;
  title: string;
  subtitle: string;
  icon?: ReactNode;
  statusLabels?: ApprovalStatusLabels | undefined;
  allowHint?: ReactNode;
  /** The exact command, path or host behind the ask. */
  detail?: string | undefined;
  detailOpen?: boolean | undefined;
  /** Why it is asking, in a sentence. */
  reason?: string | undefined;
  /** "No, do this instead": gets the person's words. */
  onInstead?: ((text: string) => unknown) | undefined;
  /** Opens what the agent is looking at. */
  onShowScreen?: (() => void) | undefined;
  /** The answer is on its way: buttons and keys are held. */
  sending?: boolean | undefined;
  /** Which allowances the buttons offer. */
  scopes?: readonly ApprovalScope[] | undefined;
  /** Keys 1 to 3 pick the request's buttons in order. */
  numbered?: boolean | undefined;
  fields?: readonly ApprovalField[] | undefined;
  onFieldChange?: ((key: string, value: string | number) => void) | undefined;
  onAllowOnce?: () => void;
  onAlwaysAllow?: () => void;
  onDeny?: () => void;
  onDecide?: ((decision: ApprovalDecision, scope: ApprovalScope) => unknown) | undefined;
  /** "card" keeps the small card; "fill" spans its column, for a request pinned above a composer. */
  width?: "card" | "fill" | undefined;
  change?: ApprovalChange | undefined;
  armMs?: number | undefined;
  markLookalikes?: boolean | undefined;
  /** A request that had to be read to its end now has been. */
  onRead?: (() => void) | undefined;
  /** "attention" marks a request the person has to answer: stronger tinted surface, an attention dot on the title and Allow in the accent color. */
  tone?: "default" | "attention" | undefined;
}) {
  const hasActions = Boolean(onDeny || onAlwaysAllow || onAllowOnce || onDecide || onInstead || onShowScreen);
  const showSession = scopes?.includes("session") ?? false;
  const [instead, setInstead] = useState<string | null>(null);
  const long = detail !== undefined && isCut(detail);
  const contentKey = approvalContentKey(command, detail, change);
  // What the person opened or closed counts for this text only; a new text starts as the caller asks.
  const [toggled, setToggled] = useState({ key: "", open: false });
  const more = toggled.key === contentKey ? toggled.open : detailOpen === true;
  const [read, setRead] = useState({ key: "", detail: false, change: false });
  const hasRead = (part: "detail" | "change"): boolean => read.key === contentKey && read[part];
  const markRead = (part: "detail" | "change") => () => setRead((was) => ({ ...(was.key === contentKey ? was : { key: contentKey, detail: false, change: false }), [part]: true }));
  const detailUnread = long && !hasRead("detail");
  const changeUnread = needsReading(undefined, change) && !hasRead("change");
  const unread = detailUnread || changeUnread;
  const onReadRef = useRef(onRead);
  onReadRef.current = onRead;
  const wasRead = needsReading(detail, change) && !unread;
  useEffect(() => { if (wasRead) onReadRef.current?.(); }, [wasRead, contentKey]);

  const blocked = change?.complete === false;
  // A card that appears under a moving hand or a held key takes no answer for a moment.
  const armKey = `${state} ${command ?? ""} ${detail ?? ""}`;
  const [armedKey, setArmedKey] = useState<string | null>(null);
  const armed = armMs <= 0 || armedKey === armKey;
  useEffect(() => {
    if (armMs <= 0) return;
    const timer = setTimeout(() => setArmedKey(armKey), armMs);
    return () => clearTimeout(timer);
  }, [armKey, armMs]);
  const [busy, setBusy] = useState(false);
  const [lost, setLost] = useState(false);
  const off = !armed || busy || sendingProp;
  /* A handler may return a promise of "sent" or "lost": answers are off until it settles, and "lost" is said. */
  const send = (answer: () => unknown): void => {
    const reply = answer();
    if (!(reply instanceof Promise)) { setLost(reply === "lost"); return; }
    setBusy(true);
    setLost(false);
    void reply.then((outcome) => setLost(outcome === "lost"), () => {}).finally(() => setBusy(false));
  };
  const decide = onDecide ? (decision: ApprovalDecision, scope: ApprovalScope) => send(() => onDecide(decision, scope)) : undefined;
  const offRef = useRef(off);
  offRef.current = off;
  const marked = (text: string): ReactNode => (markLookalikes ? markLookalikeText(text) : text);
  const lookalike = markLookalikes === true && hasLookalikes(`${command ?? ""}${detail ?? ""}`);

  // Keys belong to the card only while nobody types somewhere else.
  const decideRef = useRef<((index: number) => void) | null>(null);
  decideRef.current = decide
    ? (index) => {
        if (index === 0) { if (!blocked && !unread) decide?.("allow", "once"); }
        else if (showSession && index === 1) { if (!blocked && !unread) decide?.("allow", "session"); }
        else if (showSession ? index === 2 : index === 1) decide?.("deny", "once");
      }
    : onAllowOnce || onAlwaysAllow || onDeny
      ? (index) => {
          const held = blocked || unread;
          const buttons = [held ? undefined : onAllowOnce, held ? undefined : onAlwaysAllow, onDeny];
          buttons[index]?.();
        }
      : null;

  useEffect(() => {
    if (!numbered || state !== "request") return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.repeat || offRef.current) return;
      if (!/^[1-9]$/.test(event.key)) return;
      const active = document.activeElement as HTMLElement | null;
      if (
        active &&
        (active instanceof HTMLInputElement ||
          active instanceof HTMLTextAreaElement ||
          active.isContentEditable)
      )
        return;
      decideRef.current?.(Number(event.key) - 1);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [numbered, state]);
  return (
    <div
      data-slot="approval-card"
      className={cn(
        tone === "attention" ? attentionPaper : paper,
        "flex w-full flex-col gap-3.5 rounded-[var(--radius-card)] p-4",
        width === "fill" ? "max-w-none" : "max-w-sm",
        className,
      )}
      data-width={width}
      data-tone={tone}

      {...props}
    >
      <div className="flex items-center gap-3">
        <span className="bg-foreground/[0.05] text-muted-foreground flex size-9 shrink-0 items-center justify-center rounded-xl">
          {icon ?? <TerminalIcon className="size-4" />}
        </span>
        <div className="flex flex-col">
          <p className="flex items-center gap-1.5 text-[13.5px] font-medium">{tone === "attention" ? <span aria-hidden data-slot="approval-dot" className="size-2 shrink-0 rounded-full bg-[var(--status-attention-ink)]" /> : null}{title}</p>
          <p className="text-muted-foreground text-xs">{subtitle}</p>
        </div>
      </div>

      {reason !== undefined && <p data-slot="approval-reason" className="text-[13px] leading-5">{reason}</p>}

      {command !== undefined && (
        <div
          className={cn(
            field,
            "text-foreground/70 rounded-[var(--radius-sm)] px-3.5 py-2.5 font-mono text-xs break-words",
          )}
        >
          {marked(command)}
        </div>
      )}

      {detail !== undefined && (
        <div
          data-slot="approval-detail"
          className={cn(
            field,
            "text-foreground/70 rounded-[var(--radius-sm)] px-3.5 py-2.5 font-mono text-xs whitespace-pre-wrap break-words",
          )}
        >
          {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scrolling box must take the keyboard, or its end can never be read */}
          <span tabIndex={detailOpen && more ? 0 : undefined} className={cn("block", long && !more && "line-clamp-3", detailOpen && more && "max-h-80 overflow-y-auto")}>
            {marked(detail)}
            {long && more && state === "request" ? <ReadEnd key={contentKey} onSeen={markRead("detail")} /> : null}
          </span>
          {long ? (
            <button type="button" aria-expanded={more} onClick={() => setToggled({ key: contentKey, open: !more })} className="text-muted-foreground hover:text-foreground mt-1 font-sans text-xs font-medium underline underline-offset-2">
              {more ? i18n._({ id: "ui.Less", message: "Less" }) : i18n._({ id: "ui.More", message: "More" })}
            </button>
          ) : null}
        </div>
      )}

      {change?.complete && change.edits && (
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scrolling box must take the keyboard, or its end can never be read
        <div data-slot="approval-change" tabIndex={0} className="flex max-h-72 flex-col gap-2 overflow-y-auto">
          {change.edits.map((edit, index) => (
            <InlineDiff
              key={index}
              path={change.kind === "write" && edit.before === "" ? i18n._({ id: "ui.New file", message: "New file" }) : i18n._({ id: "ui.Change", message: "Change" })}
              patch={[...(edit.before === "" ? [] : edit.before.split("\n").map((line) => `-${line}`)), ...(edit.after === "" ? [] : edit.after.split("\n").map((line) => `+${line}`))].join("\n")}
              className="shrink-0"
              wrap
            />
          ))}
          {state === "request" ? <ReadEnd key={contentKey} onSeen={markRead("change")} /> : null}
        </div>
      )}

      {change?.complete && change.kind === "delete" && (
        <div data-slot="approval-change" className="flex flex-col gap-1.5 text-xs">
          <p className="font-medium">{i18n._({ id: "ui.{count, plural, one {# file will be deleted} other {# files will be deleted}}", message: "{count, plural, one {# file will be deleted} other {# files will be deleted}}", values: { count: change.count ?? 0 } })}</p>
          {change.unsaved && change.unsaved.length > 0 ? (
            <>
              <p className="text-muted-foreground">{i18n._({ id: "ui.Not saved in git, so they cannot be brought back:", message: "Not saved in git, so they cannot be brought back:" })}</p>
              {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scrolling box must take the keyboard, or its end can never be read */}
              <ul tabIndex={0} className={cn(field, "max-h-40 overflow-y-auto rounded-[var(--radius-sm)] px-3.5 py-2.5 font-mono break-all")}>
                {change.unsaved.map((file) => <li key={file}>{file}</li>)}
                {state === "request" ? <ReadEnd key={contentKey} as="li" onSeen={markRead("change")} /> : null}
              </ul>
            </>
          ) : (
            <p className="text-muted-foreground">{i18n._({ id: "ui.Every one of them is saved in git.", message: "Every one of them is saved in git." })}</p>
          )}
        </div>
      )}

      {blocked && state === "request" && (
        <p data-slot="approval-blocked" className="text-muted-foreground text-xs">
          {i18n._({ id: "ui.This change cannot be shown in full, so it cannot be allowed. Say no, or say what to do instead.", message: "This change cannot be shown in full, so it cannot be allowed. Say no, or say what to do instead." })}
        </p>
      )}

      {unread && !blocked && state === "request" && (onDecide || onAllowOnce || onAlwaysAllow) && (
        <p data-slot="approval-unread" className="text-muted-foreground text-xs">
          {detailUnread && !more
            ? i18n._({ id: "ui.This is cut short. Choose More and read to the end before you allow it.", message: "This is cut short. Choose More and read to the end before you allow it." })
            : i18n._({ id: "ui.Scroll to the end of what this would do before you allow it.", message: "Scroll to the end of what this would do before you allow it." })}
        </p>
      )}

      {lookalike && (
        <p className="text-status-warning text-xs">
          {i18n._({ id: "ui.Marked characters look like others or are hidden. Check them before you allow this.", message: "Marked characters look like others or are hidden. Check them before you allow this." })}
        </p>
      )}

      {lost && state === "request" && (
        <p role="status" className="text-muted-foreground text-xs">
          {i18n._({ id: "ui.Your answer did not arrive. Check your connection, then choose again.", message: "Your answer did not arrive. Check your connection, then choose again." })}
        </p>
      )}

      {instead !== null && state === "request" && onInstead && (
        <div className="flex flex-col gap-2">
          <label className="text-muted-foreground flex flex-col gap-1 text-xs">
            {i18n._({ id: "ui.What to do instead", message: "What to do instead" })}
            <textarea
              autoFocus
              rows={2}
              maxLength={2000}
              value={instead}
              onChange={(event) => setInstead(event.currentTarget.value)}
              className={cn(field, "text-foreground rounded-[var(--radius-sm)] px-3.5 py-2 text-sm")}
            />
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setInstead(null)} className={quiet}>
              {i18n._({ id: "ui.Cancel", message: "Cancel" })}
            </button>
            <button type="button" disabled={off || !instead.trim()} onClick={() => send(() => onInstead(instead.trim()))} className={cn(inkButton, "flex h-8 items-center rounded-full px-3.5 text-xs font-medium disabled:opacity-50")}>
              {i18n._({ id: "ui.Send", message: "Send" })}
            </button>
          </div>
        </div>
      )}

      {fields && fields.length > 0 && (
        <div className="flex flex-col gap-2">
          {fields.map((item) => (
            <label key={item.key} className="text-muted-foreground flex flex-col gap-1 text-xs">
              {item.label}
              <input
                type={item.type === "number" ? "number" : "text"}
                value={item.value}
                disabled={state !== "request"}
                onChange={(event) => {
                  if (item.type === "number") {
                    const value = event.currentTarget.value;
                    onFieldChange?.(item.key, value === "" ? "" : Number(value));
                  } else {
                    onFieldChange?.(item.key, event.currentTarget.value);
                  }
                }}
                className={cn(field, "text-foreground rounded-[var(--radius-sm)] px-3.5 py-2 text-sm disabled:opacity-60")}
              />
            </label>
          ))}
        </div>
      )}

      {(state !== "request" || hasActions) && (
        <div className={cn("flex min-h-8 flex-wrap items-center justify-end gap-2", instead !== null && "hidden")}>
          {state === "request" && sendingProp ? (
            <div role="status" className="text-muted-foreground flex items-center gap-2 text-xs">
              <Loader2Icon className="text-foreground/45 size-3.5 animate-spin" />
              {i18n._({ id: "ui.Sending", message: "Sending" })}
            </div>
          ) : state === "request" ? (
            <>
              {onDecide && !blocked && (
                <button
                  type="button"
                  disabled={off || unread}
                  onClick={() => decide?.("allow", "once")}
                  className={cn(
                    tone === "attention" ? "bg-primary text-primary-foreground hover:opacity-90" : inkButton,
                    "flex h-8 items-center rounded-full px-3.5 text-xs font-medium disabled:opacity-50",
                  )}
                >
                  {i18n._({ id: "ui.Allow once", message: "Allow once" })}
                  {allowHint}
                </button>
              )}
              {onDecide && showSession && !blocked && (
                <button
                  type="button"
                  disabled={off || unread}
                  onClick={() => decide?.("allow", "session")}
                  className="text-muted-foreground hover:bg-foreground/[0.06] hover:text-foreground/90 h-8 rounded-full px-3.5 text-xs font-medium transition-[background-color,color,scale] duration-150 active:scale-[0.96] disabled:opacity-50"
                >
                  {i18n._({ id: "ui.Allow for this session", message: "Allow for this session" })}
                </button>
              )}
              {onDeny || onDecide ? (
                <button
                  type="button"
                  disabled={off}
                  onClick={() => (decide ? decide("deny", "once") : onDeny?.())}
                  className="text-muted-foreground hover:bg-foreground/[0.06] hover:text-foreground/90 h-8 rounded-full px-3.5 text-xs font-medium transition-[background-color,color,scale] duration-150 active:scale-[0.96] disabled:opacity-50"
                >
                  {i18n._({ id: "ui.Deny", message: "Deny" })}
                </button>
              ) : null}
              {onInstead && (
                <button type="button" disabled={off} onClick={() => setInstead("")} className={quiet}>
                  {i18n._({ id: "ui.No, do this instead", message: "No, do this instead" })}
                </button>
              )}
              {onShowScreen && (
                <button type="button" onClick={onShowScreen} className={quiet}>
                  {i18n._({ id: "ui.Show the agent's screen", message: "Show the agent's screen" })}
                </button>
              )}
              {onAlwaysAllow && !blocked && (
                <button
                  type="button"
                  disabled={off || unread}
                  onClick={onAlwaysAllow}
                  className="text-muted-foreground hover:bg-foreground/[0.06] hover:text-foreground/90 h-8 rounded-full px-3.5 text-xs font-medium transition-[background-color,color,scale] duration-150 active:scale-[0.96] disabled:opacity-50"
                >
                  {i18n._({ id: "ui.Always allow", message: "Always allow" })}
                </button>
              )}
              {onAllowOnce && !blocked && (
                <button
                  type="button"
                  disabled={off || unread}
                  onClick={onAllowOnce}
                  className={cn(
                    tone === "attention" ? "bg-primary text-primary-foreground hover:opacity-90" : inkButton,
                    "flex h-8 items-center rounded-full px-3.5 text-xs font-medium disabled:opacity-50",
                  )}
                >
                  {i18n._({ id: "ui.Allow once", message: "Allow once" })}
                  {allowHint}
                </button>
              )}
            </>
          ) : (
            <div
              key={state}
              className="fade-in animate-in text-muted-foreground flex items-center gap-2 text-xs duration-300"
            >
              {state === "running" ? (
                <>
                  <Loader2Icon className="text-foreground/45 size-3.5 animate-spin" />
                  {statusLabels?.running ?? i18n._({ id: "ui.Approved, running", message: "Approved, running" })}
                </>
              ) : state === "denied" ? (
                <>
                  <XIcon className="text-foreground/45 size-3.5" />
                  {statusLabels?.denied ?? i18n._({ id: "ui.Denied", message: "Denied" })}
                </>
              ) : (
                <>
                  <CheckIcon className="size-3.5 text-status-ok" />
                  {statusLabels?.done ?? i18n._({ id: "ui.Finished with exit 0", message: "Finished with exit 0" })}
                </>
              )}
            </div>
          )}
        </div>
      )}

    </div>
  );
}
