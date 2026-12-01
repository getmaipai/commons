// DOWNLOADS-01. Reads the downloads list now, on every change the Stack's event feed reports, and every `pollMs` while any is open.
import { useCallback, useEffect, useRef, useState } from "react";
import { sentenceOf } from "./StackClient";
import type { StackClient, StackDownload } from "./StackClient";

const pokes = new Set<() => void>();
/** Tell every open Downloads panel and chip to read the list now (a download was just started from a card or sheet). */
export function pokeDownloads(): void { for (const poke of pokes) poke(); }

export interface StackDownloadsState {
  rows: StackDownload[];
  /** The sentence for the last failed read or write; empty when all is well. */
  error: string;
  /** Ids with a write in flight. */
  busy: ReadonlySet<string>;
  act(kind: "pause" | "resume" | "stop", id: string): Promise<void>;
}

export function useStackDownloads(client: StackClient, pollMs = 2000): StackDownloadsState {
  const api = client.downloads;
  const [rows, setRows] = useState<StackDownload[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<ReadonlySet<string>>(new Set());
  const open = useRef(false);
  const refresh = useCallback(async () => {
    if (!api) return;
    try { const next = await api.list(); open.current = next.length > 0; setRows(next); setError(""); } catch (e) { setError(sentenceOf(e, "The downloads could not be read. Check that the Stack is running, then try again.")); }
  }, [api]);
  useEffect(() => {
    void refresh();
    const poke = () => { void refresh(); window.setTimeout(() => { void refresh(); }, 600); };
    pokes.add(poke);
    const unsubscribe = client.subscribe?.(() => { void refresh(); });
    const timer = pollMs > 0 ? window.setInterval(() => { if (open.current) void refresh(); }, pollMs) : null;
    return () => { pokes.delete(poke); unsubscribe?.(); if (timer !== null) window.clearInterval(timer); };
  }, [client, pollMs, refresh]);
  const act = useCallback(async (kind: "pause" | "resume" | "stop", id: string) => {
    if (!api) return;
    setBusy((b) => new Set(b).add(id));
    let failure = "";
    try { await api[kind](id); } catch (e) {
      const word = kind === "stop" ? "stopped" : kind === "pause" ? "paused" : "resumed";
      failure = sentenceOf(e, `That download could not be ${word}. Try again in a moment.`);
    }
    setBusy((b) => { const n = new Set(b); n.delete(id); return n; });
    await refresh();
    if (failure) setError(failure);
  }, [api, refresh]);
  return { rows, error, busy, act };
}
