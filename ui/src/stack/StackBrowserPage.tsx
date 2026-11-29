// BROWSER-04b. The one "Browser" page: watch the hosted browser and take it over, for the Stack admin page and for Home (owner rule 2026-11-28: the Stack owns the
// screen, Home mounts it). It takes a `StackClient` (its optional `browser`), never `fetch`. The picture is a canvas fed by the viewer socket; while the agent
// drives, the person only watches. "Take over" locks the agent out until "Give back", so an agent never reads a password as it is typed. Kit primitives and tokens only.
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/kit/ui/button";
import { Card } from "@/kit/ui/card";
import { Input } from "@/kit/ui/input";
import { Skeleton } from "@/kit/ui/skeleton";
import { i18n } from "@/kit/i18n";
import { sentenceOf } from "./StackClient";
import type { StackBrowserSession, StackBrowserStream, StackClient } from "./StackClient";
import { NoticeLine, Pill } from "./StackParts";
import type { Notice } from "./StackParts";

const fallback = () => i18n._({ id: "ui.That could not be saved. Try again.", message: "That could not be saved. Try again." });
const newId = () => `person-${Math.random().toString(36).slice(2, 10).padEnd(8, "0")}`;

/** The held action in the words a person reads. */
function heldWords(action: string): string {
  switch (action) {
    case "click": return i18n._({ id: "ui.click something on the page", message: "click something on the page" });
    case "type": return i18n._({ id: "ui.type into the page", message: "type into the page" });
    case "select": return i18n._({ id: "ui.choose an option on the page", message: "choose an option on the page" });
    case "press": return i18n._({ id: "ui.press a key", message: "press a key" });
    case "scroll": return i18n._({ id: "ui.scroll the page", message: "scroll the page" });
    default: return i18n._({ id: "ui.act on the page", message: "act on the page" });
  }
}

export interface StackBrowserPageProps {
  client: StackClient;
  /** How often to ask for the session list again (default 2000; 0 turns it off). */
  pollMs?: number;
  /** A sentence from a gate that forbids changes; every control is disabled and the sentence shown. */
  locked?: string | null;
  /** Where a brand-new session goes first, so the picture is a real page and not a white `about:blank`. Sent once per session, only while the person is in control; with it set, a session this page starts is handed to the person at once (the Stack starts every session with the agent in control). */
  startAddress?: string;
}

export function StackBrowserPage({ client, pollMs = 2000, locked = null, startAddress }: StackBrowserPageProps) {
  const browser = client.browser;
  const [sessions, setSessions] = useState<StackBrowserSession[] | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [busy, setBusy] = useState(false);
  const [address, setAddress] = useState("");
  const [live, setLive] = useState<{ controller: "agent" | "person"; address: string } | null>(null);
  // The picture's own state: "connecting" until the socket says anything, "closed" with the reason when it ends, so a blank canvas is never unexplained.
  const [link, setLink] = useState<{ phase: "connecting" } | { phase: "open" } | { phase: "closed"; reason: string }>({ phase: "connecting" });
  const [attempt, setAttempt] = useState(0);
  const started = useRef<string | null>(null);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const stream = useRef<StackBrowserStream | null>(null);
  const session = sessions?.[0] ?? null;
  const fail = (cause: unknown) => setNotice({ kind: "error", text: sentenceOf(cause, fallback()) });

  const refresh = useCallback(async () => { if (browser) setSessions((await browser.list()).sessions); }, [browser]);
  useEffect(() => { void refresh().catch(fail); }, [refresh]);
  useEffect(() => {
    if (pollMs <= 0) return;
    const timer = window.setInterval(() => { void refresh().catch(() => undefined); }, pollMs);
    return () => window.clearInterval(timer);
  }, [pollMs, refresh]);

  const sessionId = session?.id ?? null;
  useEffect(() => {
    if (!browser || sessionId === null) return;
    setLink({ phase: "connecting" });
    const opened = browser.openStream(sessionId, (event) => {
      setLink((now) => (now.phase === "open" ? now : { phase: "open" }));
      if (event.t === "state") {
        setLive({ controller: event.controller, address: event.address });
        const blank = event.address === "" || event.address === "about:blank";
        if (blank && event.controller === "person" && startAddress && started.current !== sessionId) { started.current = sessionId; opened?.send({ t: "nav", url: startAddress }); }
        setAddress((now) => (now === "" ? (blank ? "" : event.address) : now));
        return;
      }
      void createImageBitmap(event.jpeg).then((bitmap) => {
        const target = canvas.current; if (!target) return;
        target.width = bitmap.width; target.height = bitmap.height;
        target.getContext("2d")?.drawImage(bitmap, 0, 0);
        bitmap.close();
      }).catch(() => undefined);
    }, (why) => { setLive(null); setLink({ phase: "closed", reason: why?.reason?.trim() || "" }); });
    stream.current = opened;
    return () => { opened.close(); stream.current = null; };
  }, [browser, sessionId, startAddress, attempt]);

  const act = async (work: () => Promise<unknown>) => { setBusy(true); try { await work(); await refresh(); } catch (cause) { fail(cause); } finally { setBusy(false); } };
  if (!browser) return <NoticeLine notice={{ kind: "error", text: i18n._({ id: "ui.The browser is not available in this app yet.", message: "The browser is not available in this app yet." }) }} />;
  // The first list failed: say why, with a retry, instead of a grey box that never ends.
  if (sessions === null && notice) return (
    <div className="flex flex-col items-start gap-3">
      <NoticeLine notice={notice} />
      <Button variant="outline" onClick={() => { setNotice(null); void refresh().catch(fail); }}>{i18n._({ id: "ui.Try again", message: "Try again" })}</Button>
    </div>
  );
  if (sessions === null) return <Skeleton className="h-64 w-full" />;

  const controller = live?.controller ?? session?.controller ?? "agent";
  const mine = controller === "person";
  const at = (event: { clientX: number; clientY: number }) => {
    const target = canvas.current; if (!target) return { x: 0, y: 0 };
    const box = target.getBoundingClientRect();
    return { x: ((event.clientX - box.left) * target.width) / Math.max(box.width, 1), y: ((event.clientY - box.top) * target.height) / Math.max(box.height, 1) };
  };
  const send = (input: Parameters<StackBrowserStream["send"]>[0]) => { if (mine && !locked) stream.current?.send(input); };

  return (
    <div className="flex flex-col gap-4">
      {notice && <NoticeLine notice={notice} />}
      {locked && <NoticeLine notice={{ kind: "error", text: locked }} />}
      {!session ? (
        <Card className="flex flex-col items-start gap-3 p-6">
          <p className="text-sm text-muted-foreground">{i18n._({ id: "ui.No browser session is open. Start one to watch a page or sign in to a site yourself.", message: "No browser session is open. Start one to watch a page or sign in to a site yourself." })}</p>
          <Button disabled={busy || !!locked} onClick={() => void act(async () => { const made = await browser.create({ id: newId() }); if (startAddress) await browser.handoff(made.id, "A person started this session."); })}>{i18n._({ id: "ui.Start a browser session", message: "Start a browser session" })}</Button>
        </Card>
      ) : (
        <Card className="flex flex-col gap-3 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <Pill tone={mine ? "primary" : "muted"}>{mine ? i18n._({ id: "ui.You are in control", message: "You are in control" }) : i18n._({ id: "ui.The agent is in control", message: "The agent is in control" })}</Pill>
            {session.resting_hosts.length > 0 && <Pill tone="warn">{i18n._({ id: "ui.Needs you on {sites}", message: "Needs you on {sites}", values: { sites: session.resting_hosts.join(", ") } })}</Pill>}
            <div className="ml-auto flex flex-wrap gap-2">
              {mine
                ? <Button variant="outline" disabled={busy || !!locked} onClick={() => void act(() => browser.resume(session.id))}>{i18n._({ id: "ui.Give back to the agent", message: "Give back to the agent" })}</Button>
                : <Button disabled={busy || !!locked} onClick={() => void act(() => browser.handoff(session.id, "A person took over."))}>{i18n._({ id: "ui.Take over", message: "Take over" })}</Button>}
              <Button variant="outline" disabled={busy || !!locked} onClick={() => void act(() => browser.close(session.id))}>{i18n._({ id: "ui.Close session", message: "Close session" })}</Button>
            </div>
          </div>
          {session.held && (
            <div className="flex flex-wrap items-center gap-2 rounded-lg border p-3">
              <p className="me-auto text-sm">{i18n._({ id: "ui.The agent wants to {action}. Approve it?", message: "The agent wants to {action}. Approve it?", values: { action: heldWords(session.held.action) } })}</p>
              <Button disabled={busy || !!locked} onClick={() => void act(() => browser.answerHeld(session.id, true))}>{i18n._({ id: "ui.Approve", message: "Approve" })}</Button>
              <Button variant="outline" disabled={busy || !!locked} onClick={() => void act(() => browser.answerHeld(session.id, false))}>{i18n._({ id: "ui.Refuse", message: "Refuse" })}</Button>
            </div>
          )}
          {mine && (
            <form className="flex gap-2" onSubmit={(event) => { event.preventDefault(); send({ t: "nav", url: address }); }}>
              <Input aria-label={i18n._({ id: "ui.Address", message: "Address" })} value={address} onChange={(event) => setAddress(event.target.value)} />
              <Button type="submit" variant="outline">{i18n._({ id: "ui.Go", message: "Go" })}</Button>
            </form>
          )}
          <div className="relative">
          <canvas
            ref={canvas} tabIndex={0} role="img"
            aria-label={i18n._({ id: "ui.The hosted browser's page", message: "The hosted browser's page" })}
            className="aspect-video w-full rounded-lg border bg-muted outline-none focus-visible:ring-2"
            onPointerMove={(event) => send({ t: "pointer", type: "move", ...at(event) })}
            onPointerDown={(event) => { event.currentTarget.focus(); send({ t: "pointer", type: "down", button: event.button === 2 ? "right" : "left", ...at(event) }); }}
            onPointerUp={(event) => send({ t: "pointer", type: "up", button: event.button === 2 ? "right" : "left", ...at(event) })}
            onWheel={(event) => send({ t: "pointer", type: "wheel", dy: event.deltaY, ...at(event) })}
            onContextMenu={(event) => event.preventDefault()}
            onKeyDown={(event) => {
              if (!mine) return;
              event.preventDefault();
              if (event.key.length === 1 && !event.ctrlKey && !event.metaKey) send({ t: "key", type: "char", key: event.key, text: event.key });
              else { send({ t: "key", type: "down", key: event.key }); send({ t: "key", type: "up", key: event.key }); }
            }}
          />
          {link.phase !== "open" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-lg bg-muted p-4 text-center" role="status">
              {link.phase === "connecting"
                ? <p className="text-sm text-muted-foreground">{i18n._({ id: "ui.Connecting to the browser...", message: "Connecting to the browser..." })}</p>
                : (
                  <>
                    <p className="text-sm text-muted-foreground">{link.reason || i18n._({ id: "ui.The live picture stopped. Check your connection, then reconnect.", message: "The live picture stopped. Check your connection, then reconnect." })}</p>
                    <Button variant="outline" onClick={() => setAttempt((n) => n + 1)}>{i18n._({ id: "ui.Reconnect", message: "Reconnect" })}</Button>
                  </>
                )}
            </div>
          )}
          </div>
          <p className="text-xs text-muted-foreground">{live?.address ?? session.address}</p>
        </Card>
      )}
    </div>
  );
}
