"use client";

import { i18n } from "@/kit/i18n"
import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { CheckIcon, Loader2Icon, TerminalIcon, XIcon } from "lucide-react";
import { cn } from "cn";
import { attentionPaper, field, inkButton, paper } from "./surfaces";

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

export type ApprovalField = {
  key: string;
  label: string;
  type: "string" | "number";
  value: string | number;
};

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
 * lets keys 1 to 3 pick those buttons in order. `reason` says why it asks;
 * a long `detail` is cut to three lines with a More button; `onInstead`
 * offers "Say what to do instead" with a text box; `onShowScreen` offers
 * "Show the agent's screen"; `sending` holds the buttons while the answer goes,
 * and so does an `onDecide` that returns a promise, until it settles.
 */

export function ApprovalCard({
  state,
  command,
  title,
  subtitle,
  icon,
  statusLabels,
  allowHint,
  detail,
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
  onDecide: decide,
  width = "card",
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
  /** Why it is asking, in a sentence. */
  reason?: string | undefined;
  /** "Say what to do instead": gets the person's words. */
  onInstead?: ((text: string) => void) | undefined;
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
  onDecide?: ((decision: ApprovalDecision, scope: ApprovalScope) => void | Promise<unknown>) | undefined;
  /** "card" keeps the small card; "fill" spans its column, for a request pinned above a composer. */
  width?: "card" | "fill" | undefined;
  /** "attention" marks a request the person has to answer: stronger tinted surface, an attention dot on the title and Allow in the accent color. */
  tone?: "default" | "attention" | undefined;
}) {
  const [pending, setPending] = useState(false);
  const sending = sendingProp || pending;
  const onDecide = decide
    ? (decision: ApprovalDecision, scope: ApprovalScope) => {
        const result = decide(decision, scope);
        if (result instanceof Promise) {
          setPending(true);
          void result.finally(() => setPending(false));
        }
      }
    : undefined;
  const hasActions = Boolean(onDeny || onAlwaysAllow || onAllowOnce || onDecide);
  const showSession = scopes?.includes("session") ?? false;
  const [more, setMore] = useState(false);
  const [instead, setInstead] = useState<string | null>(null);
  const long = detail !== undefined && (detail.length > 200 || detail.split("\n").length > 3);

  // Keys belong to the card only while nobody types somewhere else.
  const decideRef = useRef<((index: number) => void) | null>(null);
  decideRef.current = onDecide
    ? (index) => {
        if (index === 0) onDecide("allow", "once");
        else if (showSession && index === 1) onDecide("allow", "session");
        else if (showSession ? index === 2 : index === 1) onDecide("deny", "once");
      }
    : onAllowOnce || onAlwaysAllow || onDeny
      ? (index) => {
          const buttons = [onAllowOnce, onAlwaysAllow, onDeny];
          buttons[index]?.();
        }
      : null;

  useEffect(() => {
    if (!numbered || sending || state !== "request") return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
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
  }, [numbered, sending, state]);
  return (
    <div
      data-slot="approval-card"
      className={cn(
        tone === "attention" ? attentionPaper : paper,
        "flex w-full flex-col gap-3.5 rounded-[20px] p-4",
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
            "text-foreground/70 rounded-xl px-3.5 py-2.5 font-mono text-xs",
          )}
        >
          {command}
        </div>
      )}

      {detail !== undefined && (
        <div
          data-slot="approval-detail"
          className={cn(
            field,
            "text-foreground/70 rounded-xl px-3.5 py-2.5 font-mono text-xs whitespace-pre-wrap break-words",
          )}
        >
          <span className={cn("block", long && !more && "line-clamp-3")}>{detail}</span>
          {long ? (
            <button type="button" aria-expanded={more} onClick={() => setMore(!more)} className="text-muted-foreground hover:text-foreground mt-1 font-sans text-xs font-medium underline underline-offset-2">
              {more ? i18n._({ id: "ui.Less", message: "Less" }) : i18n._({ id: "ui.More", message: "More" })}
            </button>
          ) : null}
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
                className={cn(field, "text-foreground rounded-xl px-3.5 py-2 text-sm disabled:opacity-60")}
              />
            </label>
          ))}
        </div>
      )}

      {(state !== "request" || hasActions) && (
        <div className="flex min-h-8 flex-wrap items-center justify-end gap-2">
          {state === "request" && sending ? (
            <div role="status" className="text-muted-foreground flex items-center gap-2 text-xs">
              <Loader2Icon className="text-foreground/45 size-3.5 animate-spin" />
              {i18n._({ id: "ui.Sending", message: "Sending" })}
            </div>
          ) : state === "request" ? (
            <>
              {onDecide && (
                <button
                  type="button"
                  onClick={() => onDecide("allow", "once")}
                  className={cn(
                    tone === "attention" ? "bg-primary text-primary-foreground hover:opacity-90" : inkButton,
                    "flex h-8 items-center rounded-full px-3.5 text-xs font-medium",
                  )}
                >
                  {i18n._({ id: "ui.Allow once", message: "Allow once" })}
                  {allowHint}
                </button>
              )}
              {onDecide && showSession && (
                <button
                  type="button"
                  onClick={() => onDecide("allow", "session")}
                  className="text-muted-foreground hover:bg-foreground/[0.06] hover:text-foreground/90 h-8 rounded-full px-3.5 text-xs font-medium transition-[background-color,color,scale] duration-150 active:scale-[0.96]"
                >
                  {i18n._({ id: "ui.Allow for this session", message: "Allow for this session" })}
                </button>
              )}
              {onDeny || onDecide ? (
                <button
                  type="button"
                  onClick={() => (onDecide ? onDecide("deny", "once") : onDeny?.())}
                  className="text-muted-foreground hover:bg-foreground/[0.06] hover:text-foreground/90 h-8 rounded-full px-3.5 text-xs font-medium transition-[background-color,color,scale] duration-150 active:scale-[0.96]"
                >
                  {i18n._({ id: "ui.Deny", message: "Deny" })}
                </button>
              ) : null}
              {onAlwaysAllow && (
                <button
                  type="button"
                  onClick={onAlwaysAllow}
                  className="text-muted-foreground hover:bg-foreground/[0.06] hover:text-foreground/90 h-8 rounded-full px-3.5 text-xs font-medium transition-[background-color,color,scale] duration-150 active:scale-[0.96]"
                >
                  {i18n._({ id: "ui.Always allow", message: "Always allow" })}
                </button>
              )}
              {onAllowOnce && (
                <button
                  type="button"
                  onClick={onAllowOnce}
                  className={cn(
                    tone === "attention" ? "bg-primary text-primary-foreground hover:opacity-90" : inkButton,
                    "flex h-8 items-center rounded-full px-3.5 text-xs font-medium",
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

      {state === "request" && !sending && (onInstead || onShowScreen) ? (
        instead !== null && onInstead ? (
          <form
            className="flex items-center gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              const text = instead.trim();
              if (!text) return;
              setInstead(null);
              onInstead(text);
            }}
          >
            <input
              autoFocus
              value={instead}
              aria-label={i18n._({ id: "ui.Say what to do instead", message: "Say what to do instead" })}
              onChange={(event) => setInstead(event.currentTarget.value)}
              onKeyDown={(event) => { if (event.key === "Escape") setInstead(null); }}
              className={cn(field, "text-foreground min-w-0 flex-1 rounded-full px-3.5 py-1.5 text-sm")}
            />
            <button type="submit" className={cn(inkButton, "h-8 rounded-full px-3.5 text-xs font-medium")}>{i18n._({ id: "ui.Send", message: "Send" })}</button>
          </form>
        ) : (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            {onInstead ? <button type="button" onClick={() => setInstead("")} className="text-muted-foreground hover:text-foreground text-xs font-medium underline underline-offset-2">{i18n._({ id: "ui.Say what to do instead", message: "Say what to do instead" })}</button> : null}
            {onShowScreen ? <button type="button" onClick={onShowScreen} className="text-muted-foreground hover:text-foreground text-xs font-medium underline underline-offset-2">{i18n._({ id: "ui.Show the agent's screen", message: "Show the agent's screen" })}</button> : null}
          </div>
        )
      ) : null}
    </div>
  );
}
