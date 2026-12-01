// ACTIVITY-01. Reads the Stack's activity now, on every change its event feed reports, and every `pollMs` (default 2 s) while anything runs or waits.
// Idle, it reads every 10 s so a job started elsewhere shows within seconds even when the feed is quiet.
import { useCallback, useEffect, useRef, useState } from "react";
import type { StackActivity } from "@maipai/spec/stack/ts/stack-activity";
import { sentenceOf } from "./StackClient";
import type { StackClient } from "./StackClient";

export interface StackActivityState {
  data: StackActivity | null;
  /** The sentence for the last failed read or write; empty when all is well. */
  error: string;
  /** Ids with a write in flight. */
  busy: ReadonlySet<string>;
  act(kind: "pause" | "resume" | "cancel", id: string): Promise<void>;
}

export function useStackActivity(client: StackClient, pollMs = 2000): StackActivityState {
  const api = client.activity;
  const [data, setData] = useState<StackActivity | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<ReadonlySet<string>>(new Set());
  const active = useRef(false);
  const refresh = useCallback(async () => {
    if (!api) return;
    try { const next = await api.read(); active.current = next.running.length + next.queued.length > 0; setData(next); setError(""); } catch (e) { setError(sentenceOf(e, "What the Stack is doing could not be read. Check that the Stack is running.")); }
  }, [api]);
  useEffect(() => {
    void refresh();
    const unsubscribe = client.subscribe?.(() => { void refresh(); });
    const timer = pollMs > 0 ? window.setInterval(() => { void refresh(); }, pollMs) : null;
    const idle = pollMs > 0 ? window.setInterval(() => { if (!active.current) void refresh(); }, 10_000) : null;
    return () => { unsubscribe?.(); if (timer !== null) window.clearInterval(timer); if (idle !== null) window.clearInterval(idle); };
  }, [client, pollMs, refresh]);
  const act = useCallback(async (kind: "pause" | "resume" | "cancel", id: string) => {
    if (!api) return;
    setBusy((b) => new Set(b).add(id));
    let failure = "";
    try { await api[kind](id); } catch (e) {
      const word = kind === "cancel" ? "stopped" : kind === "pause" ? "paused" : "resumed";
      failure = sentenceOf(e, `That could not be ${word}. Try again in a moment.`);
    }
    setBusy((b) => { const n = new Set(b); n.delete(id); return n; });
    await refresh();
    if (failure) setError(failure);
  }, [api, refresh]);
  return { data, error, busy, act };
}
