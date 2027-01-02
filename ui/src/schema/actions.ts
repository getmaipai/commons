import { useCallback, useContext, useState } from "react";
import { i18n } from "@/kit/i18n"
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { request } from "@/kit/http";
import { fillTemplate, fillTemplateDeep, readField } from "@/kit/schema/fieldPath";
import type { Action, Binding } from "@/kit/schema/types";
import {
  PackageScopeContext,
  packageActionRefused,
  reportPageRejected,
  underAppRoute,
  underPluginApi,
  type PackageScope,
} from "@/kit/schema/packageScope";
import { shareHubLink } from "@/kit/schema/shareLink";
import { adultOnlyPageOnly, MediaHostContext, playUnavailable, type MediaHost } from "@/kit/schema/mediaHost";

/** How a dispatch runs. `quiet`: no refetch of the page's bindings and no error under the node (a player's progress
 * report every 10 s). `keepalive`: a `call` survives the page closing (the last progress report on unload). */
/** One of this hub's own API addresses: never another site, never a climb out of `/api/`. */
export function ownAddress(value: unknown): value is string {
  return typeof value === "string" && /^\/api\/(?!.*\.\.)[^\\]*$/.test(value);
}

export function runOpenUrl(url: unknown): void {
  if (typeof url !== "string" || !url.startsWith("https://")) throw new Error(packageActionRefused());
  window.open(url, "_blank", "noopener,noreferrer");
}

export interface DispatchOptions {
  quiet?: boolean;
  keepalive?: boolean;
  /** Whole call-argument placeholders keep JSON types (Reader's locator and percent). */
  typedArgs?: boolean;
  onSuccess?: () => void;
  /** VIDEO-STUDIO-05: the JSON reply of a `call` (the studio's `add` handler reads the piece it returns). Absent: the reply is dropped. */
  onReply?: (reply: unknown) => void;
  /** VIDEO-STUDIO-05: the plain message of a failed dispatch, besides `lastError`. */
  onError?: (message: string) => void;
}

// The five declared actions (platform plan 6.2). `play` hands the item to the
// host's player (MEDIA-PLAYER-01, mediaHost.ts). `ask` is the explicit,
// review-before-send handoff into Chat for a prompt created on another page.
async function runAction(
  action: Action,
  item: Record<string, unknown>,
  navigate: (to: string, options?: { state?: unknown }) => void,
  scope: PackageScope | null = null,
  host: MediaHost | null = null,
  options: DispatchOptions = {},
): Promise<void> {
  if ("navigate" in action) {
    const to = fillTemplate(action.navigate.to, item);
    // APP-KIND-02: a package page navigates only inside its own app.
    if (scope && !underAppRoute(to, scope.packageId)) {
      reportPageRejected();
      throw new Error(packageActionRefused());
    }
    navigate(to, action.navigate.state ? { state: { pageState: fillTemplateDeep(action.navigate.state, item) } } : undefined);
    return;
  }
  if ("call" in action) {
    let callItem = item;
    if (action.call.fresh_confirm) {
      if (!host?.confirmFresh) throw new Error("Fresh confirmation is not available on this screen.");
      const fresh = action.call.fresh_confirm;
      const id = item.id;
      if (typeof id !== "string") throw new Error("Fresh confirmation requires a row id.");
      const confirmed = await host.confirmFresh({ id }, { title: fresh.title, description: fresh.description, actionLabel: fresh.action_label });
      if (!confirmed) return;
      callItem = { ...item, ticket: confirmed.ticket };
    }
    const target = fillTemplate(action.call.target, callItem);
    // APP-KIND-02: and calls only under its own API prefix.
    if (scope && !underPluginApi(target, scope.packageId)) {
      reportPageRejected();
      throw new Error(packageActionRefused());
    }
    const args = action.call.args ? fillTemplateDeep(action.call.args, callItem, options.typedArgs) : undefined;
    const reply = await request<unknown>(target, { method: action.call.method ?? "POST", body: args ? JSON.stringify(args) : undefined, keepalive: options.keepalive });
    options.onReply?.(reply);
    // QA-FINISH-01: a call that names a `success_label` says so once it worked. A quiet call (progress reports) stays silent.
    if (action.call.success_label && !options.quiet) toast(fillTemplate(action.call.success_label, callItem));
    // Like-this: a call may then navigate, with the response merged over the item (`{band_id}`). Navigation only.
    if (action.call.then) {
      const merged = reply && typeof reply === "object" && !Array.isArray(reply) ? { ...callItem, ...(reply as Record<string, unknown>) } : callItem;
      await runAction(action.call.then, merged, navigate, scope, host, options);
    }
    return;
  }
  if ("play" in action) {
    // MEDIA-PLAYER-01: hand the item to the host's player (mediaHost.ts). A package page reaches only its own rows, so
    // the id came from its own data; the host still decides whether this person may play it.
    if (!host) throw new Error(playUnavailable());
    // ADULT-LOCK-01: an adult-only item never goes to the host's player (no dock, no audio session, no Now Playing).
    if (item.adult_only === true) throw new Error(adultOnlyPageOnly());
    // HANDOFF-01c: a start position, a number or a `{field}` string, passed on only when it resolves to a finite number >= 0.
    const raw = action.play.position_s;
    const resolved = typeof raw === "string" ? fillTemplate(raw, item).trim() : raw;
    const position = typeof resolved === "number" ? resolved : typeof resolved === "string" && resolved !== "" ? Number(resolved) : NaN;
    const options = Number.isFinite(position) && position >= 0 ? { position_s: position } : undefined;
    await host.onPlay(fillTemplate(action.play.media_id, item), item, options);
    return;
  }
  if ("share" in action) {
    // PARITY-01: a link to a page of this hub. A package page shares only its own pages.
    const to = fillTemplate(action.share.to, item);
    if (scope && !underAppRoute(to.split(/[?#]/)[0]!, scope.packageId)) {
      reportPageRejected();
      throw new Error(packageActionRefused());
    }
    await shareHubLink(to, action.share.title ? fillTemplate(action.share.title, item) : undefined);
    return;
  }
  if ("share_with" in action) {
    if (!host?.shareWith) throw new Error("Sharing is not available on this screen.");
    host.shareWith({ kind: fillTemplate(action.share_with.kind, item), id: fillTemplate(action.share_with.id, item) });
    return;
  }
  if ("download" in action) {
    const own = action.download.url_field ? readField(item, action.download.url_field) : undefined;
    // A row may only name one of this app's own addresses, never another site.
    if (action.download.url_field && !ownAddress(own)) throw new Error(packageActionRefused());
    const filename = String(readField(item, action.download.filename_field) ?? "download").replace(/[\\/:*?\"<>|]/g, "_");
    const link = document.createElement("a");
    link.href = typeof own === "string" ? own : `/api/media/${encodeURIComponent(fillTemplate(action.download.media_id!, item))}/file`;
    link.download = filename || "download";
    link.hidden = true;
    document.body.append(link);
    link.click();
    link.remove();
    return;
  }
  if ("open_url" in action) {
    runOpenUrl(readField(item, action.open_url.url_field));
    return;
  }
  if ("choose" in action) {
    if (!host?.choose) throw new Error("Choosing an item is not available on this screen.");
    const choice = await host.choose(action.choose);
    if (choice) {
      const next = "call" in action.choose.then
        ? { call: { ...action.choose.then.call, args: { ...(action.choose.then.call.args ?? {}), choice } } } as Action
        : action.choose.then;
      await runAction(next, { ...item, choice }, navigate, scope, host, options);
    }
    return;
  }
  if ("confirm" in action) {
    // Handled by useDispatchAction itself (below), which needs to show a
    // real dialog and await the household member's choice before
    // recursing into on_confirm - a plain async function can't pause for
    // that the way a React confirm dialog needs to.
    throw new Error("kit/schema: confirm must be dispatched through useDispatchAction, not runAction directly");
  }
  if ("ask" in action) {
    // An explicit platform handoff from a package page into Chat. Packages
    // cannot navigate to other apps directly; this typed action is the one
    // deliberate exception, and Chat still sends nothing until the person
    // reviews and submits the prompt in its own composer.
    navigate("/chat", { state: { pageState: { ask: fillTemplate(action.ask.prompt, item) } } });
    return;
  }
}

export interface PendingConfirm {
  prompt: string;
  /** MEDIA-PARITY-02: the package binding of a status-card row the dialog draws above its buttons. */
  status?: Binding;
  busy: boolean;
  error: string | null;
  confirm(): void;
  cancel(): void;
}

// `{count}` is the one placeholder fillTemplate can't resolve from a
// single item's own fields (spec/ui/schema.json's action.confirm.prompt
// doc comment) - substituted BEFORE fillTemplate runs, not after (a code
// review, 2026-09-05, found the original order let a bound item with its
// own field literally named `count` silently win: fillTemplate would
// already have consumed the `{count}` token from that field before this
// function ever saw it). Resolving it first turns `{count}` into a plain
// number, which fillTemplate's own `{field}` regex can't match again.
function fillCount(template: string, count: number): string {
  return template.replace(/\{count\}/g, String(count));
}

/** Dispatches any of the five actions against one or more bound items
 * (a row_action passes exactly one; a list's batch action passes every
 * selected item, or every loaded item for `scope: "all"`), resolving
 * `{field}`/`{count}` placeholders. `confirm` shows a real dialog and
 * waits for the household member's choice rather than executing
 * immediately; every other action kind runs straight away, once per
 * item, sequentially (never `Promise.all` - a partial failure has to
 * stop at the item that failed, not fire the rest of the batch anyway).
 * Every schema-bound query is invalidated (kit/schema/binding.ts's
 * `["schema-binding", path]` key) once the loop settles, success or
 * failure - a code review (2026-09-05) found the original version only
 * invalidated on full success, so items that DID mutate ahead of a
 * later failure in the same loop never refreshed out of the stale list,
 * and the failure itself surfaced nowhere (an unhandled rejection, no
 * user-visible error). `lastError` carries that message for a
 * non-confirm dispatch; `pendingConfirm.error` carries the equivalent
 * for a confirmed one. `onSettled` (a code review, 2026-09-05) is for a
 * caller like a list's own select-mode UI that needs to know when the
 * action actually FINISHED, not when it was merely dispatched - the
 * original version exited select mode (clearing the selection) the
 * instant a batch action was clicked, including a `confirm`-wrapped one,
 * so the selection was already gone underneath the confirm dialog before
 * the household member had even answered it; cancelling lost the
 * selection for nothing. `onSettled` fires once the action truly runs
 * (success or failure), never on a plain `cancel()`. */
export function useDispatchAction(): {
  dispatch(action: Action, items?: Record<string, unknown>[], onSettled?: () => void, options?: DispatchOptions): void;
  pendingConfirm: PendingConfirm | null;
  lastError: string | null;
} {
  const navigateTo = useNavigate();
  const queryClient = useQueryClient();
  const scope = useContext(PackageScopeContext);
  const host = useContext(MediaHostContext);
  const [pending, setPending] = useState<{
    action: Action;
    items: Record<string, unknown>[];
    onSettled?: () => void;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastError, setLastError] = useState<string | null>(null);

  const navigate = useCallback((to: string, options?: { state?: unknown }) => navigateTo(to, options), [navigateTo]);

  const runAndInvalidate = useCallback(
    async (action: Action, items: Record<string, unknown>[], options: DispatchOptions = {}) => {
      if (options.quiet) {
        for (const item of items) await runAction(action, item, navigate, scope, host, options);
        return;
      }
      try {
        for (const item of items) await runAction(action, item, navigate, scope, host, options);
      } finally {
        // Whatever succeeded before a failure still needs to leave the
        // stale list, so this runs even when the loop above threw.
        await queryClient.invalidateQueries({ queryKey: ["schema-binding"] });
      }
    },
    [navigate, queryClient, scope, host],
  );

  const dispatch = useCallback(
    (action: Action, items: Record<string, unknown>[] = [{}], onSettled?: () => void, options: DispatchOptions = {}) => {
      if ("confirm" in action) {
        setError(null);
        // A stale lastError from an earlier failed non-confirm dispatch (a
        // code review, 2026-09-05, found it was never cleared by any later
        // confirm-based action, success or failure) would otherwise sit
        // under the list forever once set - clearing it here means
        // opening a new confirm always starts from a clean slate.
        setLastError(null);
        setPending({ action, items, onSettled });
        return;
      }
      if (options.quiet) {
        void runAndInvalidate(action, items, options)
          .catch((e: unknown) => console.warn("kit/schema: a quiet action failed", e instanceof Error ? e.message : e))
          .finally(() => onSettled?.());
        return;
      }
      setLastError(null);
      void runAndInvalidate(action, items, options)
        .then(() => options.onSuccess?.())
        .catch((e: unknown) => { const message = e instanceof Error ? e.message : i18n._({ id: "ui.Something went wrong.", message: "Something went wrong." }); setLastError(message); options.onError?.(message); })
        .finally(() => onSettled?.());
    },
    [runAndInvalidate],
  );

  const pendingConfirm: PendingConfirm | null = pending
    ? {
        prompt: fillTemplate(
          fillCount((pending.action as { confirm: { prompt: string } }).confirm.prompt, pending.items.length),
          pending.items[0] ?? {},
        ),
        status: (pending.action as { confirm: { status?: Binding } }).confirm.status,
        busy,
        error,
        confirm() {
          setBusy(true);
          setError(null);
          void runAndInvalidate((pending.action as { confirm: { on_confirm: Action } }).confirm.on_confirm, pending.items)
            .then(() => {
              pending.onSettled?.();
              setPending(null);
            })
            .catch((e: unknown) => setError(e instanceof Error ? e.message : i18n._({ id: "ui.Something went wrong.", message: "Something went wrong." })))
            .finally(() => setBusy(false));
        },
        cancel() {
          setPending(null);
          setError(null);
        },
      }
    : null;

  return { dispatch, pendingConfirm, lastError };
}
