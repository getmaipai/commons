// BROWSER-04b. The one "Browser" page: watch the hosted browser and take it over, for the Stack admin page and for Home (owner rule 2026-11-28: the Stack owns the
// screen, Home mounts it). It takes a `StackClient` (its optional `browser`), never `fetch`. The picture is a canvas fed by the viewer socket; while the agent
// drives, the person only watches. "Take over" locks the agent out until "Give back", so an agent never reads a password as it is typed. Kit primitives and tokens only.
import { useCallback, useEffect, useRef, useState } from "react";
import { getIcon } from "@/kit/icons";
import { Progress } from "@/kit/ui/progress";
import { Button } from "@/kit/ui/button";
import { Input } from "@/kit/ui/input";
import { Command, CommandItem, CommandList } from "@/kit/ui/command";
import { Skeleton } from "@/kit/ui/skeleton";
import { DropdownMenu, DropdownMenuContent, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/kit/ui/dropdown-menu";
import { i18n } from "@/kit/i18n";
import { sentenceOf } from "./StackClient";
import { Checkbox } from "@/kit/ui/checkbox";
import type { StackBrowserConnections, StackBrowserDownload, StackBrowserProfile, StackBrowserSession, StackBrowserStream, StackBrowserSuggestion, StackClient } from "./StackClient";
import { NoticeLine, Pill } from "./StackParts";
import { MasterClock, MediaClock, MediaStats } from "./browserSync";
import { createBrowserVideoPlayer, videoSupported, type BrowserVideoPlayer } from "./browserVideo";
import { audioSupported, createBrowserAudioPlayer, type BrowserAudioPlayer } from "./browserAudio";
import { isMac, keyMessages } from "./browserKeys";
import type { Notice } from "./StackParts";

const BackIcon = getIcon("arrow-left");
const ForwardIcon = getIcon("arrow-right");
const ReloadIcon = getIcon("rotate-cw");
const StopIcon = getIcon("x");
const SpinIcon = getIcon("refresh-cw");
const GlobeIcon = getIcon("globe");
const HistoryIcon = getIcon("history");
const SoundOnIcon = getIcon("volume-2");
const FullIcon = getIcon("maximize");
const ExitFullIcon = getIcon("minimize");
const SoundOffIcon = getIcon("volume-x");
const LockIcon = getIcon("lock");
const SearchIcon = getIcon("search");
const PlusIcon = getIcon("plus");
const ShieldIcon = getIcon("shield-check");
const ChevronIcon = getIcon("chevron-down");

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
  /** Show this session first when several are open (an alert that opens the session it is about). */
  focusSession?: string | null;
  /** False for a person who may watch and approve the sessions they have but may not start one: every way to start or restart a session is off. Default true. */
  canCreate?: boolean;
}

type Live = { controller: "agent" | "person"; address: string; title: string; loading: boolean; canBack: boolean; canForward: boolean; error: string | null };
const blank = (address: string) => address === "" || address === "about:blank";

/** The most text one paste carries, the same cap the Stack enforces (a larger paste is refused here in words rather than cut). */
const CLIP_ANSWER_MS = 5000; // how long a copy waits for the hosted page before saying so
const CLIP_MAX_CHARS = 16_000;

export function StackBrowserPage({ client, pollMs = 2000, locked: lockedProp = null, startAddress, focusSession = null, canCreate = true }: StackBrowserPageProps) {
  const browser = client.browser;
  const [sessions, setSessions] = useState<StackBrowserSession[] | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [busy, setBusy] = useState<"start" | "close" | "other" | null>(null);
  const [address, setAddress] = useState("");
  const [editing, setEditing] = useState(false);
  // Address suggestions: asked of the Stack (it owns the visited list) while the person types, like any browser's bar.
  const [suggestions, setSuggestions] = useState<StackBrowserSuggestion[]>([]);
  const [chosen, setChosen] = useState(-1);
  const typedByPerson = useRef(false);
  // Copy and cut asks still waiting for the page's answer, by id. The clipboard write starts in the key press with a promise these settle:
  // browsers only allow the write inside the person's gesture, and the page's answer arrives after it.
  const clipAsked = useRef(new Map<number, { settle: (text: string) => void; fail: (reason: "empty" | "silent") => void }>());
  const clipId = useRef(0);
  const [copyOffer, setCopyOffer] = useState<string | null>(null); // the page's text when the browser refused the write: one click on Copy writes it
  // An address just sent: like any browser, the bar keeps what was typed and the tab says it is loading until the page has moved, however long the site takes.
  const [pending, setPending] = useState<{ text: string; from: string; sawLoading: boolean } | null>(null);
  const [live, setLive] = useState<Live | null>(null);
  // The picture's own state: "connecting" until the socket says anything, "closed" with the reason when it ends, so a blank canvas is never unexplained.
  const [link, setLink] = useState<{ phase: "connecting" } | { phase: "open" } | { phase: "closed"; reason: string }>({ phase: "connecting" });
  const [attempt, setAttempt] = useState(0);
  // The connection: null is "automatic" (the Stack's rules), otherwise a route name or `direct`. `switching` is a choice waiting for a yes, because it restarts the browser.
  const [connections, setConnections] = useState<StackBrowserConnections | null>(null);
  const [choice, setChoice] = useState<string | null>(null);
  const [switching, setSwitching] = useState<string | null>(null);
  // Saved sign-ins and downloads (BROWSER-05, BROWSER-07): chosen before a session starts, shown while it runs.
  const [profiles, setProfiles] = useState<StackBrowserProfile[]>([]);
  const [profileName, setProfileName] = useState("");
  const [keepDownloads, setKeepDownloads] = useState(false);
  const [files, setFiles] = useState<StackBrowserDownload[]>([]);
  const started = useRef<string | null>(null);
  const pageWidth = useRef(0);
  const lastMove = useRef(0);
  const onWheel = useRef<(event: WheelEvent) => void>(() => undefined);
  const wheel = useRef<{ dy: number; x: number; y: number; frame: number | null }>({ dy: 0, x: 0, y: 0, frame: null });
  // An address typed into the empty frame: the new session goes there first, once.
  const typed = useRef<string | null>(null);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const pane = useRef<HTMLDivElement | null>(null);
  // Full screen: the whole browser window (tabs, toolbar, picture) goes full screen, so the address bar, sound and banners stay with the picture. The toolbar stays fixed at the top.
  const frame = useRef<HTMLDivElement | null>(null);
  const sendSize = useRef<() => void>(() => undefined);
  const [fs, setFs] = useState(false);
  const fullscreenOk = typeof document !== "undefined" && document.fullscreenEnabled === true && typeof HTMLElement !== "undefined" && typeof HTMLElement.prototype.requestFullscreen === "function";
  const stream = useRef<StackBrowserStream | null>(null);
  // Sound is off whenever a session or its socket is new (the Stack captures nothing until it is asked). "off" is the default; "unavailable" is the Stack's or this browser's answer.
  const [sound, setSound] = useState<"off" | "on" | "unavailable">("off");
  const player = useRef<BrowserAudioPlayer | null>(null);
  // Sound is on unless the person muted it: a browser keeps it silent until the first click, so `blocked` is true until the first click or key press anywhere unlocks it, silently (no message: the speaker icon shows the state).
  const wantSound = useRef(true);
  const [blocked, setBlocked] = useState(false);
  const stopSound = () => { player.current?.close(); player.current = null; clock.current.delayMs = 60; setBlocked(false); };
  const startSound = (): boolean => {
    clock.current.delayMs = 160;
    const made = createBrowserAudioPlayer(clock.current, master.current);
    if (made === null) { clock.current.delayMs = 60; return false; }
    player.current = made; setSound("on"); setBlocked(!made.running()); stream.current?.send({ t: "audio", on: true });
    return true;
  };
  useEffect(() => {
    if (!blocked) return;
    const unlock = () => { void player.current?.resume().then((ok) => { if (ok) setBlocked(false); }); };
    const events = ["pointerdown", "keydown", "touchend"] as const;
    for (const name of events) document.addEventListener(name, unlock, true);
    return () => { for (const name of events) document.removeEventListener(name, unlock, true); };
  }, [blocked]);
  // BROWSER-16: H.264 video when this browser can decode it and the Stack can encode it; otherwise JPEG pictures as before.
  const video = useRef<BrowserVideoPlayer | null>(null);
  // One clock for sound and picture (BROWSER-17): both are shown at their capture time plus a short shared delay. Sound on needs a little more of it.
  const clock = useRef(new MediaClock(60));
  // BROWSER-19: the clock both are played against: the audio context's own while sound plays, the wall clock otherwise.
  const master = useRef(new MasterClock());
  const stats = useRef(new MediaStats());
  const lastReport = useRef(0);
  // A person (or a test) can read what the page saw: `window.__maipaiBrowserStats`, refreshed each second while a session is open.
  useEffect(() => { const timer = window.setInterval(() => { (window as unknown as { __maipaiBrowserStats?: unknown }).__maipaiBrowserStats = stats.current.snapshot(); }, 1000); return () => window.clearInterval(timer); }, []);
  const session = sessions?.[0] ?? null;
  const noCreate = !canCreate;
  const locked = lockedProp ?? (noCreate && sessions !== null && sessions.length === 0 ? i18n._({ id: "ui.You can watch and approve the browser sessions your assistant opens for you. Starting one is for the owner or an admin.", message: "You can watch and approve the browser sessions your assistant opens for you. Starting one is for the owner or an admin." }) : null);
  useEffect(() => {
    if (!browser?.report || (session?.id ?? null) === null) return;
    lastReport.current = Date.now();
    const timer = window.setInterval(() => {
      const now = Date.now(); const elapsed = now - lastReport.current; lastReport.current = now;
      const seen = stats.current.interval(elapsed);
      if (seen.arrived === 0 && seen.fps === 0) return; // nothing is playing: nothing to report
      const target = canvas.current;
      const net = (navigator as unknown as { connection?: { effectiveType?: string; downlink?: number; rtt?: number } }).connection;
      browser.report!({
        mode: "video", ...seen, delayMs: Math.round(clock.current.totalDelayMs),
        decoderQueue: video.current?.queued() ?? 0, codec: video.current?.codec() ?? "", hardwareHint: video.current !== null,
        visible: document.visibilityState === "visible", devicePixelRatio: window.devicePixelRatio,
        canvasWidth: target?.width ?? 0, canvasHeight: target?.height ?? 0, paneWidth: Math.round(target?.clientWidth ?? 0), paneHeight: Math.round(target?.clientHeight ?? 0),
        sound: player.current !== null ? "on" : "off", connection: net?.effectiveType ?? "", downlinkMbps: net?.downlink ?? 0, rttMs: net?.rtt ?? 0,
      });
    }, 5000);
    return () => window.clearInterval(timer);
  }, [browser, session?.id]);
  const clipboardDenied = () => setNotice({ kind: "error", text: i18n._({ id: "ui.The text could not be copied to your clipboard. Allow clipboard access for this site in your browser, then try again.", message: "The text could not be copied to your clipboard. Allow clipboard access for this site in your browser, then try again." }) });
  const copyOfferClick = async () => {
    const text = copyOffer; if (text === null) return;
    try { await navigator.clipboard.writeText(text); setCopyOffer(null); } catch { clipboardDenied(); }
  };
  // Starts in the key press. The write is handed a promise for the page's text, which keeps the person's gesture alive while the Stack answers.
  const askClip = (kind: "copy" | "cut") => {
    const id = ++clipId.current;
    if (clipAsked.current.size > 8) { for (const waiting of clipAsked.current.values()) waiting.fail("silent"); clipAsked.current.clear(); }
    setCopyOffer(null);
    const answer = new Promise<string>((resolve, reject) => {
      const timer = window.setTimeout(() => { if (clipAsked.current.delete(id)) { reject("timeout"); } }, CLIP_ANSWER_MS);
      clipAsked.current.set(id, { settle: (text) => { window.clearTimeout(timer); resolve(text); }, fail: (reason) => { window.clearTimeout(timer); reject(reason); } });
    });
    answer.catch((reason) => {
      if (reason === "timeout") setNotice({ kind: "error", text: i18n._({ id: "ui.The hosted page did not answer, so nothing was copied. Select the text again and try once more.", message: "The hosted page did not answer, so nothing was copied. Select the text again and try once more." }) });
    });
    const Item = (globalThis as { ClipboardItem?: new (items: Record<string, Promise<Blob>>) => ClipboardItem }).ClipboardItem;
    const board = typeof navigator === "undefined" ? undefined : navigator.clipboard;
    if (Item && board?.write) {
      const blob = answer.then((text) => new Blob([text], { type: "text/plain" }));
      board.write([new Item({ "text/plain": blob })]).catch(() => { answer.then((text) => setCopyOffer(text), () => undefined); });
    } else {
      answer.then((text) => setCopyOffer(text), () => undefined); // no promise-based write here: the person's click on Copy is the gesture
    }
    stream.current?.send({ t: kind, id });
  };
  const fail = (cause: unknown) => setNotice({ kind: "error", text: sentenceOf(cause, fallback()) });

  const refresh = useCallback(async () => { if (browser) { const list = (await browser.list()).sessions; setSessions(focusSession === null ? list : [...list].sort((a, b) => Number(b.id === focusSession) - Number(a.id === focusSession))); } }, [browser, focusSession]);
  useEffect(() => { void refresh().catch(fail); }, [refresh]);
  useEffect(() => { void browser?.connections?.().then(setConnections).catch(() => undefined); }, [browser]);
  const sessionKey = sessions?.[0]?.id ?? null;
  useEffect(() => { void browser?.profiles?.().then((r) => setProfiles(r.profiles)).catch(() => undefined); }, [browser, sessionKey]);
  const keeps = sessions?.[0]?.downloads === true;
  useEffect(() => {
    if (!browser?.downloads || sessionKey === null || !keeps) { setFiles([]); return; }
    let alive = true;
    const load = () => { void browser.downloads!(sessionKey).then((r) => { if (alive) setFiles(r.files); }).catch(() => undefined); };
    load();
    const timer = window.setInterval(load, 2000);
    return () => { alive = false; window.clearInterval(timer); };
  }, [browser, sessionKey, keeps]);
  useEffect(() => {
    if (pollMs <= 0) return;
    const timer = window.setInterval(() => { void refresh().catch(() => undefined); }, pollMs);
    return () => window.clearInterval(timer);
  }, [pollMs, refresh]);

  const sessionId = session?.id ?? null;
  useEffect(() => {
    if (!browser || sessionId === null) return;
    setLink({ phase: "connecting" });
    stopSound(); setSound("off");
    let askedVideo = false;
    let gone = false; // the Stack said the capture is gone: only a new capture (restart or a picture) brings the page back
    const drawFrame = (frame: VideoFrame) => {
      const target = canvas.current; if (!target) return;
      const began = performance.now();
      if (target.width !== frame.displayWidth || target.height !== frame.displayHeight) { target.width = frame.displayWidth; target.height = frame.displayHeight; }
      target.getContext("2d")?.drawImage(frame, 0, 0);
      stats.current.drawn(performance.now() - began);
    };
    const opened = browser.openStream(sessionId, (event) => {
      const startVideo = () => { if (videoSupported()) { video.current = createBrowserVideoPlayer(drawFrame, () => stream.current?.send({ t: "keyframe" }), clock.current, stats.current, { now: () => master.current.nowMs() }); if (video.current) stream.current?.send({ t: "video", on: true }); } };
      const revived = event.t === "video_frame" || (event.t === "video" && event.state === "restart");
      if (gone && revived) { gone = false; if (video.current === null) startVideo(); } // the Stack's capture is back: reopen the picture, clear the message
      if (!gone) setLink((now) => (now.phase === "open" ? now : { phase: "open" }));
      if (!askedVideo) { // the first message means the socket is open
        askedVideo = true;
        if (wantSound.current && audioSupported()) startSound();
        startVideo();
      }
      if (event.t === "video_frame") { video.current?.push(event); return; }
      if (event.t === "video") {
        if (event.state === "restart") video.current?.reset();
        else if (event.state === "unavailable") { gone = true; video.current?.close(); video.current = null; setLink({ phase: "closed", reason: event.reason?.trim() || "The picture stopped. Try again." }); }
        return;
      }
      if (event.t === "clip") { // the answer to a copy this person asked for; one nobody asked for is ignored
        const waiting = clipAsked.current.get(event.id);
        if (!waiting) return;
        clipAsked.current.delete(event.id);
        if (event.text === "") waiting.fail("empty"); else waiting.settle(event.text);
        return;
      }
      if (event.t === "sound") { clock.current.observe(event.at, master.current.nowMs()); player.current?.push(event.packet, event.at); return; }
      if (event.t === "audio") { if (event.state !== "on") { stopSound(); setSound(event.state === "unavailable" ? "unavailable" : "off"); } return; }
      if (event.t === "state") {
        setLive({ controller: event.controller, address: event.address, title: event.title ?? "", loading: event.loading ?? false, canBack: event.can_back ?? false, canForward: event.can_forward ?? false, error: event.error ?? null });
        const first = typed.current ?? startAddress;
        if (blank(event.address) && event.controller === "person" && first && started.current !== sessionId) { started.current = sessionId; typed.current = null; opened?.send({ t: "nav", url: first }); }
        return;
      }
    }, (why) => { setLive(null); setLink({ phase: "closed", reason: why?.reason?.trim() || "" }); });
    stream.current = opened;
    return () => { opened.close(); stream.current = null; stopSound(); video.current?.close(); video.current = null; };
  }, [browser, sessionId, startAddress, attempt]);

  useEffect(() => {
    const ask = browser?.suggest;
    const text = address.trim();
    if (!ask || !editing || !typedByPerson.current || text === "") { setSuggestions([]); setChosen(-1); return; }
    let alive = true;
    const timer = window.setTimeout(() => { void ask.call(browser, sessionId, text, sessionId === null && profileName.trim() !== "" ? profileName.trim() : undefined).then((r) => { if (alive) { setSuggestions(r.suggestions.slice(0, 8)); setChosen(-1); } }).catch(() => { if (alive) setSuggestions([]); }); }, 120);
    return () => { alive = false; window.clearTimeout(timer); };
  }, [address, editing, browser, sessionId, profileName]);

  // The address bar follows the page until the person starts typing in it.
  useEffect(() => { if (!editing && live && pending === null) setAddress(blank(live.address) ? "" : live.address); }, [live?.address, editing, pending]);
  useEffect(() => {
    if (pending === null || !live) return;
    if (live.loading && !pending.sawLoading) { setPending({ ...pending, sawLoading: true }); return; }
    if (live.error || (!live.loading && (pending.sawLoading || live.address !== pending.from))) setPending(null);
  }, [live?.loading, live?.address, live?.error, pending]);
  useEffect(() => { if (pending === null) return; const timer = window.setTimeout(() => setPending(null), 30_000); return () => window.clearTimeout(timer); }, [pending === null]);

  // Set when the person takes a session over from the assistant, so a session the person started never offers to give itself back.
  const [tookOver, setTookOver] = useState<string | null>(null);
  const controller = live?.controller ?? session?.controller ?? "agent";
  const mine = controller === "person";
  const ready = mine && !locked && link.phase === "open";

  // Paste: the person's clipboard is read only in the browser's own paste event (so no permission prompt and no background read), only while the
  // hosted page is focused and the person holds control. The assistant's turn never gets here: nothing is read and nothing is sent.
  useEffect(() => {
    if (!mine || locked) return;
    const onPaste = (event: ClipboardEvent) => {
      if (!canvas.current || (document.activeElement !== canvas.current && event.target !== canvas.current)) return;
      event.preventDefault();
      const text = event.clipboardData?.getData("text/plain") ?? "";
      if (text === "") return;
      if (text.length > CLIP_MAX_CHARS) { setNotice({ kind: "error", text: i18n._({ id: "ui.That is too much text to paste (the limit is {limit} characters). Copy a shorter piece and try again.", message: "That is too much text to paste (the limit is {limit} characters). Copy a shorter piece and try again.", values: { limit: CLIP_MAX_CHARS.toLocaleString("en-US") } }) }); return; }
      stream.current?.send({ t: "paste", text });
    };
    document.addEventListener("paste", onPaste);
    return () => document.removeEventListener("paste", onPaste);
  }, [mine, locked]);

  // The page's window follows this pane, so the picture is sharp and never stretched (only the person's turn: the agent's window is its own).
  useEffect(() => {
    const target = pane.current;
    if (!target || !mine || link.phase !== "open") return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const send = () => { const box = target.getBoundingClientRect(); if (box.width > 50 && box.height > 50) { pageWidth.current = Math.min(1600, Math.max(320, Math.round(box.width))); stream.current?.send({ t: "resize", width: Math.round(box.width), height: Math.round(box.height), scale: Math.min(2, window.devicePixelRatio || 1) }); }; };
    sendSize.current = () => { clearTimeout(timer); timer = setTimeout(send, 150); };
    const watcher = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => { clearTimeout(timer); timer = setTimeout(send, 250); });
    watcher?.observe(target); send();
    return () => { watcher?.disconnect(); clearTimeout(timer); sendSize.current = () => undefined; };
  }, [mine, link.phase, sessionId]);

  // Full screen on or off, by the button or by Esc: follow the browser, and size the hosted page to the new pane the same way a resize does.
  useEffect(() => {
    const changed = () => { setFs(!!frame.current && document.fullscreenElement === frame.current); sendSize.current(); };
    document.addEventListener("fullscreenchange", changed);
    return () => document.removeEventListener("fullscreenchange", changed);
  }, []);
  const toggleFull = () => {
    if (fs) { void document.exitFullscreen?.(); return; }
    void frame.current?.requestFullscreen().catch(() => setNotice({ kind: "error", text: i18n._({ id: "ui.Your browser did not allow full screen. Allow it for this site, then try again.", message: "Your browser did not allow full screen. Allow it for this site, then try again." }) }));
  };

  // What a new session starts with: the chosen connection, whether to keep downloads, and the saved sign-in named (blank means none).
  const startBody = (egress: string | null = choice, carry?: { profile: string | null; downloads: boolean }) => {
    const profile = carry ? carry.profile : profileName.trim(); const downloads = carry ? carry.downloads : keepDownloads;
    return { id: newId(), ...(egress === null ? {} : { egress }), ...(downloads ? { downloads: true } : {}), ...(profile ? { profile } : {}) };
  };
  const saveFile = async (downloadId: string) => {
    if (!browser?.saveDownload || !session) return;
    try {
      const { name, blob } = await browser.saveDownload(session.id, downloadId);
      const url = URL.createObjectURL(blob); const link = document.createElement("a");
      link.href = url; link.download = name; document.body.appendChild(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch (cause) { fail(cause); }
  };
  const open = (where: string | null) => { if (!browser) return; typed.current = where; void act("start", async () => { const made = await browser.create(startBody()); await browser.handoff(made.id, "A person started this session."); }); };
  useEffect(() => {
    const target = canvas.current; if (!target) return;
    const listener = (event: WheelEvent) => onWheel.current(event);
    target.addEventListener("wheel", listener, { passive: false });
    return () => target.removeEventListener("wheel", listener);
  }, [sessionId]);
  const act = async (kind: "start" | "close" | "other", work: () => Promise<unknown>) => { setBusy(kind); setNotice(null); try { await work(); await refresh(); } catch (cause) { fail(cause); } finally { setBusy(null); } };
  if (!browser) return <NoticeLine notice={{ kind: "error", text: i18n._({ id: "ui.The browser is not available in this app yet.", message: "The browser is not available in this app yet." }) }} />;
  // The first list failed: say why, with a retry, instead of a grey box that never ends.
  if (sessions === null && notice) return (
    <div className="flex flex-col items-start gap-3">
      <NoticeLine notice={notice} />
      <Button variant="outline" onClick={() => { setNotice(null); void refresh().catch(fail); }}>{i18n._({ id: "ui.Try again", message: "Try again" })}</Button>
    </div>
  );
  if (sessions === null) return <Skeleton className="h-64 w-full" />;

  // Where a click or a touch lands on the page: the canvas is letterboxed inside its box, so the picture's own rectangle is worked out here.
  const at = (event: { clientX: number; clientY: number }) => {
    const target = canvas.current; if (!target) return { x: 0, y: 0 };
    const box = target.getBoundingClientRect();
    const scale = Math.min(box.width / Math.max(target.width, 1), box.height / Math.max(target.height, 1)) || 1;
    const left = box.left + (box.width - target.width * scale) / 2; const top = box.top + (box.height - target.height * scale) / 2;
    // The picture can be denser than the page (a sharp frame on a high-density screen): the page's own pixels are what the browser wants.
    const density = pageWidth.current > 0 ? Math.max(1, target.width / pageWidth.current) : 1;
    return { x: (event.clientX - left) / scale / density, y: (event.clientY - top) / scale / density };
  };
  const send = (input: Parameters<StackBrowserStream["send"]>[0]) => {
    if (!mine || locked) return;
    if (input.t === "key" || input.t === "paste" || input.t === "copy" || input.t === "cut" || input.t === "nav" || (input.t === "pointer" && input.type !== "move")) clock.current.touch(master.current.nowMs());
    stream.current?.send(input);
  };
  // Scrolling: wheel turns are added up and sent once per screen frame (a trackpad fires far more than the page can draw), and the page behind never scrolls along.
  onWheel.current = (event) => {
    event.preventDefault();
    if (!mine || locked) return;
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 700 : 1;
    const pending = wheel.current;
    pending.dy += event.deltaY * unit; Object.assign(pending, at(event));
    if (pending.frame === null) pending.frame = requestAnimationFrame(() => { pending.frame = null; const dy = pending.dy; pending.dy = 0; if (dy !== 0) send({ t: "pointer", type: "wheel", dy, x: pending.x, y: pending.y }); });
  };
  const loading = busy !== null || pending !== null || (live?.loading ?? false);
  const go = (text: string) => {
    typedByPerson.current = false; setSuggestions([]); setChosen(-1);
    if (text.trim() === "") return;
    if (!session) { if (busy === null && !locked) { setEditing(false); open(text.trim()); } return; }
    if (ready) { setEditing(false); setAddress(text); setPending({ text, from: live?.address ?? "", sawLoading: false }); send({ t: "nav", url: text }); }
  };
  const secure = (live?.address ?? "").startsWith("https:");
  const tabTitle = busy === "start" ? i18n._({ id: "ui.Starting...", message: "Starting..." }) : busy === "close" ? i18n._({ id: "ui.Closing...", message: "Closing..." }) : !session ? i18n._({ id: "ui.New tab", message: "New tab" }) : pending !== null ? i18n._({ id: "ui.Loading...", message: "Loading..." }) : live?.title || (blank(live?.address ?? "") ? i18n._({ id: "ui.New tab", message: "New tab" }) : live?.address ?? "");
  const tool = "text-muted-foreground hover:text-foreground";
  const automatic = connections?.default.route ?? "";
  const direct = i18n._({ id: "ui.Direct", message: "Direct" });
  const nameOf = (value: string | null) => (value === null || value === "default" ? (automatic === "" || automatic === "direct" ? direct : automatic) : value === "direct" ? direct : value);
  const active = session ? (session.egress ?? null) : choice;
  const stateOf = (name: string) => (name === "direct" ? "up" : connections?.routes.find((route) => route.name === name)?.state ?? "unknown");
  const lit = stateOf(active ?? automatic) === "up" ? "bg-[color:var(--status-ok)]" : stateOf(active ?? automatic) === "down" ? "bg-[color:var(--status-error)]" : "bg-muted-foreground";
  const pick = (value: string) => {
    const next = value === "default" ? null : value;
    if (next === active) return;
    if (!session) { setChoice(next); return; }
    setSwitching(value);
  };
  const confirmSwitch = () => {
    const value = switching; setSwitching(null); if (value === null || !session) return;
    const next = value === "default" ? null : value;
    void act("start", async () => { await browser.close(session.id); setChoice(next); const made = await browser.create(startBody(next, { profile: session.profile ?? null, downloads: session.downloads === true })); if (startAddress || mine) await browser.handoff(made.id, "A person started this session."); });
  };

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col gap-2">
      {notice && <NoticeLine notice={notice} />}
      {locked && <NoticeLine notice={{ kind: "error", text: locked }} />}
      {/* One window, like a browser: a tab strip, a toolbar with the address bar, and the page under it. */}
      <div
        ref={frame}
        className={`relative flex flex-1 flex-col overflow-hidden bg-card ${fs ? "h-full" : "min-h-[30rem] rounded-xl border"}`}
      >
        <div
          className={fs ? "shrink-0 bg-card shadow-md" : "contents"}
        >
        <div className="flex h-10 shrink-0 items-end gap-2 bg-muted px-2 pt-1.5">
          <div className="flex h-8.5 min-w-0 max-w-64 items-center gap-2 rounded-t-lg bg-card px-3 text-sm">
            {loading ? <SpinIcon aria-hidden="true" className="size-3.5 shrink-0 animate-spin text-muted-foreground" /> : <GlobeIcon aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />}
            <span className="min-w-0 truncate">{tabTitle}</span>
            {session && <button type="button" aria-label={i18n._({ id: "ui.Close session", message: "Close session" })} disabled={busy !== null || !!locked} onClick={() => void act("close", () => browser.close(session.id))} className="-me-1 grid size-5 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-50"><StopIcon aria-hidden="true" className="size-3" /></button>}
          </div>
          {!session && !noCreate && <Button variant="ghost" size="icon-xs" aria-label={i18n._({ id: "ui.New tab", message: "New tab" })} disabled={busy !== null || !!locked} onClick={() => void act("start", async () => { const made = await browser.create(startBody()); await browser.handoff(made.id, "A person started this session."); })} className="mb-1"><PlusIcon /></Button>}
          <div className="ms-auto flex items-center gap-2 pb-1.5 text-xs">
            {session && session.resting_hosts.length > 0 && <Pill tone="warn">{i18n._({ id: "ui.Needs you on {sites}", message: "Needs you on {sites}", values: { sites: session.resting_hosts.join(", ") } })}</Pill>}
          </div>
        </div>
        <div className="relative flex h-11 shrink-0 items-center gap-1 border-b px-2">
          <Button variant="ghost" size="icon-sm" className={tool} aria-label={i18n._({ id: "ui.Back", message: "Back" })} disabled={!ready || !live?.canBack} onClick={() => send({ t: "back" })}><BackIcon /></Button>
          <Button variant="ghost" size="icon-sm" className={tool} aria-label={i18n._({ id: "ui.Forward", message: "Forward" })} disabled={!ready || !live?.canForward} onClick={() => send({ t: "forward" })}><ForwardIcon /></Button>
          {live?.loading
            ? <Button variant="ghost" size="icon-sm" className={tool} aria-label={i18n._({ id: "ui.Stop loading", message: "Stop loading" })} disabled={!ready} onClick={() => send({ t: "stop" })}><StopIcon /></Button>
            : <Button variant="ghost" size="icon-sm" className={tool} aria-label={i18n._({ id: "ui.Reload", message: "Reload" })} disabled={!ready} onClick={() => send({ t: "reload" })}><ReloadIcon /></Button>}
          <Button
            variant="ghost" size="icon-sm" className={sound === "on" ? "text-status-ok-ink hover:text-status-ok-ink" : "text-status-warning-ink hover:text-status-warning-ink"}
            aria-label={sound === "on" ? i18n._({ id: "ui.Mute sound", message: "Mute sound" }) : i18n._({ id: "ui.Unmute sound", message: "Unmute sound" })}
            aria-pressed={sound === "on"}
            title={sound === "unavailable" || !audioSupported() ? i18n._({ id: "ui.Sound is not available here", message: "Sound is not available here" }) : sound === "on" ? i18n._({ id: "ui.Sound is on", message: "Sound is on" }) : i18n._({ id: "ui.Sound is muted", message: "Sound is muted" })}
            disabled={!session || link.phase !== "open" || sound === "unavailable" || !audioSupported()}
            onClick={() => {
              if (sound === "on") { wantSound.current = false; stopSound(); setSound("off"); stream.current?.send({ t: "audio", on: false }); return; }
              wantSound.current = true;
              if (!startSound()) setSound("unavailable"); // started inside the click: a browser only lets sound start after one
            }}
          >{sound === "on" ? <SoundOnIcon /> : <SoundOffIcon />}</Button>
          {mine && session && tookOver === session.id && <Button variant="outline" size="sm" disabled={busy !== null || !!locked} onClick={() => void act("other", async () => { await browser.resume(session.id); setTookOver(null); })}>{i18n._({ id: "ui.Give back", message: "Give back" })}</Button>}
          {fullscreenOk && <Button variant="ghost" size="icon-sm" className={tool} aria-label={fs ? i18n._({ id: "ui.Exit full screen", message: "Exit full screen" }) : i18n._({ id: "ui.Full screen", message: "Full screen" })} title={fs ? i18n._({ id: "ui.Exit full screen", message: "Exit full screen" }) : i18n._({ id: "ui.Full screen", message: "Full screen" })} onClick={toggleFull}>{fs ? <ExitFullIcon /> : <FullIcon />}</Button>}
          <form className="flex min-w-20 flex-1 items-center gap-2 rounded-full bg-muted px-3 transition-colors focus-within:bg-accent" onSubmit={(event) => { event.preventDefault(); go(address); }}>
            {editing || !secure ? <SearchIcon aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" /> : <LockIcon aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />}
            <Input
              aria-label={i18n._({ id: "ui.Address", message: "Address" })} value={address} disabled={(!!session && !mine) || !!locked || busy === "start"}
              placeholder={mine || !session ? i18n._({ id: "ui.Search or type an address", message: "Search or type an address" }) : ""}
              onFocus={(event) => { setEditing(true); event.currentTarget.select(); }} onBlur={() => setEditing(false)}
              role={suggestions.length > 0 ? "combobox" : undefined} aria-expanded={suggestions.length > 0} aria-autocomplete="list" autoComplete="off"
              onChange={(event) => { typedByPerson.current = true; setAddress(event.target.value); }}
              onKeyDown={(event) => {
                if (suggestions.length === 0) return;
                if (event.key === "ArrowDown") { event.preventDefault(); setChosen((n) => (n + 1) % suggestions.length); }
                else if (event.key === "ArrowUp") { event.preventDefault(); setChosen((n) => (n <= 0 ? suggestions.length - 1 : n - 1)); }
                else if (event.key === "Escape") { event.preventDefault(); setSuggestions([]); setChosen(-1); }
                else if (event.key === "Enter" && chosen >= 0) { event.preventDefault(); go(suggestions[chosen]!.address); }
              }}
              className="h-8 min-w-0 flex-1 border-0 bg-transparent px-0 text-sm shadow-none focus-visible:border-0 focus-visible:ring-0"
            />
            <button type="submit" className="sr-only" disabled={session ? !ready : busy !== null || !!locked}>{i18n._({ id: "ui.Go", message: "Go" })}</button>
          </form>
          {suggestions.length > 0 && (
            <Command shouldFilter={false} value={suggestions[chosen]?.address ?? ""} className="absolute inset-x-2 top-full z-30 h-auto w-auto rounded-b-lg border bg-popover shadow-md" onMouseDown={(event) => event.preventDefault()}>
              <CommandList aria-label={i18n._({ id: "ui.Address suggestions", message: "Address suggestions" })}>
                {suggestions.map((row) => (
                  <CommandItem key={row.address} value={row.address} onSelect={() => go(row.address)} className="gap-2 data-[selected=true]:bg-primary/20 data-[selected=true]:text-foreground">
                    {row.kind === "visited" ? <HistoryIcon aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" /> : <GlobeIcon aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />}
                    <span className="min-w-0 flex-1 truncate">{row.title ? `${row.title} ` : ""}<span className="text-muted-foreground">{row.address}</span></span>
                  </CommandItem>
                ))}
              </CommandList>
            </Command>
          )}
          {connections && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" aria-label={i18n._({ id: "ui.Connection: {name}", message: "Connection: {name}", values: { name: nameOf(active) } })} disabled={busy !== null || !!locked || noCreate} className="max-w-40 shrink-0 gap-1.5">
                  <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${lit}`} />
                  <ShieldIcon aria-hidden="true" className="max-sm:hidden" />
                  <span className="min-w-0 truncate max-sm:sr-only">{nameOf(active)}</span>
                  <ChevronIcon aria-hidden="true" className="size-3 max-sm:hidden" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-56">
                <DropdownMenuLabel>{i18n._({ id: "ui.Connection", message: "Connection" })}</DropdownMenuLabel>
                <DropdownMenuRadioGroup value={active === null ? "default" : active} onValueChange={pick}>
                  <DropdownMenuRadioItem value="default">{i18n._({ id: "ui.Automatic ({name})", message: "Automatic ({name})", values: { name: nameOf(null) } })}</DropdownMenuRadioItem>
                  <DropdownMenuSeparator />
                  {connections.routes.map((route) => (
                    <DropdownMenuRadioItem key={route.name} value={route.name} disabled={route.paused}>
                      <span className="flex min-w-0 flex-col"><span className="truncate">{route.name}{route.exit_hint ? ` · ${route.exit_hint}` : ""}</span><span className="text-xs text-muted-foreground">{route.paused ? i18n._({ id: "ui.Paused", message: "Paused" }) : route.state === "up" ? i18n._({ id: "ui.Working", message: "Working" }) : route.state === "down" ? i18n._({ id: "ui.Not answering", message: "Not answering" }) : i18n._({ id: "ui.Not tested yet", message: "Not tested yet" })}</span></span>
                    </DropdownMenuRadioItem>
                  ))}
                  <DropdownMenuSeparator />
                  <DropdownMenuRadioItem value="direct">{i18n._({ id: "ui.Direct (no VPN)", message: "Direct (no VPN)" })}</DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
          <Progress aria-label={i18n._({ id: "ui.Loading", message: "Loading" })} className={loading ? "absolute inset-x-0 -bottom-px h-0.5 rounded-none" : "absolute inset-x-0 -bottom-px h-0.5 rounded-none opacity-0"} value={loading ? 65 : 0} />
        </div>
        </div>
        <div ref={pane} className="relative min-h-0 flex-1 bg-background">
          {session ? (
            <>
              <canvas
                ref={canvas} tabIndex={0} role="img"
                aria-label={i18n._({ id: "ui.The hosted browser's page", message: "The hosted browser's page" })}
                className="absolute inset-0 size-full object-contain outline-none"
                onPointerMove={(event) => { const now = performance.now(); if (now - lastMove.current < 33) return; lastMove.current = now; send({ t: "pointer", type: "move", ...at(event) }); }}
                onPointerDown={(event) => { event.currentTarget.focus(); send({ t: "pointer", type: "down", button: event.button === 2 ? "right" : "left", ...at(event) }); }}
                onPointerUp={(event) => send({ t: "pointer", type: "up", button: event.button === 2 ? "right" : "left", ...at(event) })}
                onContextMenu={(event) => event.preventDefault()}
                onKeyDown={(event) => {
                  if (!mine) return;
                  const chord = (event.metaKey || event.ctrlKey) && !event.altKey; const letter = event.key.toLowerCase();
                  if (chord && letter === "v") return; // left alone: the browser then raises its paste event, which carries the person's clipboard (see below)
                  if (chord && (letter === "c" || letter === "x")) { // the page's selection comes back as a `clip` event and goes to the person's clipboard
                    event.preventDefault();
                    askClip(letter === "x" ? "cut" : "copy");
                    return;
                  }
                  event.preventDefault();
                  for (const message of keyMessages(event, isMac(typeof navigator === "undefined" ? "" : navigator.platform))) send(message);
                }}
              />
              <div className={`pointer-events-none absolute inset-x-0 flex flex-col items-center gap-2 px-3 top-2`}>
                {!mine && !locked && link.phase === "open" && (
                  <div className="pointer-events-auto flex flex-wrap items-center gap-2 rounded-xl border bg-card p-3 shadow-sm">
                    <p className="me-auto text-sm">{i18n._({ id: "ui.The assistant is using this browser.", message: "The assistant is using this browser." })}</p>
                    <Button size="sm" disabled={busy !== null} onClick={() => void act("other", async () => { await browser.handoff(session.id, "A person took over."); setTookOver(session.id); })}>{i18n._({ id: "ui.Take over", message: "Take over" })}</Button>
                  </div>
                )}
                {session.state === "waiting_for_you" && typeof session.reason === "string" && session.reason.trim() !== "" && (
                  <p className="pointer-events-auto max-w-xl rounded-lg border bg-card px-3 py-2 text-sm shadow-sm">
                    {session.reason === "This site wants you to prove you are a person"
                      ? i18n._({ id: "ui.This site wants you to prove you are a person", message: "This site wants you to prove you are a person" })
                      : session.reason}
                  </p>
                )}
                {mine && copyOffer !== null && (
                  <div className="pointer-events-auto flex flex-wrap items-center gap-2 rounded-xl border bg-card p-3 shadow-sm">
                    <p className="me-auto text-sm">{i18n._({ id: "ui.Your browser needs one more click to copy this text.", message: "Your browser needs one more click to copy this text." })}</p>
                    <Button size="sm" onClick={() => void copyOfferClick()}>{i18n._({ id: "ui.Copy", message: "Copy" })}</Button>
                    <Button size="sm" variant="outline" onClick={() => setCopyOffer(null)}>{i18n._({ id: "ui.Dismiss", message: "Dismiss" })}</Button>
                  </div>
                )}
                {live?.error && <div className="pointer-events-auto max-w-xl"><NoticeLine notice={{ kind: "error", text: live.error }} /></div>}
                {switching !== null && (
                  <div className="pointer-events-auto flex flex-wrap items-center gap-2 rounded-xl border bg-card p-3 shadow-sm">
                    <p className="me-auto text-sm">{i18n._({ id: "ui.Switching to {name} restarts the browser and closes this page.", message: "Switching to {name} restarts the browser and closes this page.", values: { name: nameOf(switching) } })}</p>
                    <Button size="sm" onClick={confirmSwitch}>{i18n._({ id: "ui.Switch", message: "Switch" })}</Button>
                    <Button size="sm" variant="outline" onClick={() => setSwitching(null)}>{i18n._({ id: "ui.Cancel", message: "Cancel" })}</Button>
                  </div>
                )}
                {session.held && (
                  <div className="pointer-events-auto flex flex-wrap items-center gap-2 rounded-xl border bg-card p-3 shadow-sm">
                    <p className="me-auto text-sm">{i18n._({ id: "ui.The agent wants to {action}. Approve it?", message: "The agent wants to {action}. Approve it?", values: { action: heldWords(session.held.action) } })}</p>
                    <Button size="sm" disabled={busy !== null || !!locked} onClick={() => void act("other", () => browser.answerHeld(session.id, true))}>{i18n._({ id: "ui.Approve", message: "Approve" })}</Button>
                    <Button size="sm" variant="outline" disabled={busy !== null || !!locked} onClick={() => void act("other", () => browser.answerHeld(session.id, false))}>{i18n._({ id: "ui.Refuse", message: "Refuse" })}</Button>
                  </div>
                )}
              </div>
              {link.phase !== "open" && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-background p-4 text-center" role="status">
                  {link.phase === "connecting"
                    ? <><SpinIcon aria-hidden="true" className="size-5 animate-spin text-muted-foreground" /><p className="text-sm text-muted-foreground">{i18n._({ id: "ui.Connecting to the browser...", message: "Connecting to the browser..." })}</p></>
                    : (
                      <>
                        <p className="text-sm text-muted-foreground">{link.reason || i18n._({ id: "ui.The live picture stopped. Check your connection, then reconnect.", message: "The live picture stopped. Check your connection, then reconnect." })}</p>
                        <Button variant="outline" onClick={() => setAttempt((n) => n + 1)}>{i18n._({ id: "ui.Reconnect", message: "Reconnect" })}</Button>
                      </>
                    )}
                </div>
              )}
            </>
          ) : (
            <div className="absolute inset-0 flex flex-col items-center overflow-auto p-6 text-center"><div className="m-auto flex flex-col items-center gap-5">
              {busy === "start" ? <SpinIcon aria-hidden="true" className="size-8 animate-spin text-muted-foreground" /> : <GlobeIcon aria-hidden="true" className="size-8 text-muted-foreground" />}
              <div className="flex max-w-md flex-col gap-1">
                <h2 className="text-base font-medium">{busy === "start" ? i18n._({ id: "ui.Starting the browser...", message: "Starting the browser..." }) : i18n._({ id: "ui.Your private browser", message: "Your private browser" })}</h2>
                <p className="text-sm text-muted-foreground">{busy === "start" ? i18n._({ id: "ui.Starting the browser. This can take up to a minute the first time.", message: "Starting the browser. This can take up to a minute the first time." }) : i18n._({ id: "ui.It runs on your own computer, so sites see your home connection, not the network you are on. Type an address above.", message: "It runs on your own computer, so sites see your home connection, not the network you are on. Type an address above." })}</p>
              </div>
              {busy !== "start" && (
                <ul className="flex max-w-md flex-col gap-1.5 text-start text-sm text-muted-foreground">
                  <li>{i18n._({ id: "ui.On school or work Wi-Fi that blocks sites? Open them from home instead.", message: "On school or work Wi-Fi that blocks sites? Open them from home instead." })}</li>
                  <li>{i18n._({ id: "ui.Pick a VPN to browse from another country.", message: "Pick a VPN to browse from another country." })}</li>
                  <li>{i18n._({ id: "ui.Sign in yourself, then let the assistant use the page. It never sees your password.", message: "Sign in yourself, then let the assistant use the page. It never sees your password." })}</li>
                </ul>
              )}
              {busy !== "start" && (browser.profiles || browser.downloads) && (
                <div className="flex w-full max-w-md flex-col gap-2 text-start">
                  {browser.profiles && (
                    <div className="flex flex-col gap-1.5">
                      <label className="text-sm font-medium" htmlFor="browser-signin-name">{i18n._({ id: "ui.Saved sign-in (optional)", message: "Saved sign-in (optional)" })}</label>
                      <Input id="browser-signin-name" value={profileName} maxLength={40} placeholder={i18n._({ id: "ui.A name, like home-accounts", message: "A name, like home-accounts" })} disabled={busy !== null || !!locked} onChange={(event) => setProfileName(event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))} />
                      <p className="text-xs text-muted-foreground">{i18n._({ id: "ui.Keeps your sign-ins for next time, stored encrypted on this computer. Sites may ask you to sign in again sooner than in your own browser.", message: "Keeps your sign-ins for next time, stored encrypted on this computer. Sites may ask you to sign in again sooner than in your own browser." })}</p>
                      {profiles.length > 0 && (
                        <ul className="flex flex-wrap gap-1.5">
                          {profiles.map((p) => (
                            <li key={p.name} className="flex items-center gap-1 rounded-full border bg-card ps-2.5 pe-1 text-sm">
                              <button type="button" className="py-0.5" disabled={busy !== null || !!locked || p.in_use} aria-pressed={profileName === p.name} onClick={() => setProfileName(p.name)}>{p.name}</button>
                              {browser.deleteProfile && <button type="button" aria-label={i18n._({ id: "ui.Forget the saved sign-in {name}", message: "Forget the saved sign-in {name}", values: { name: p.name } })} className="grid size-5 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-50" disabled={busy !== null || !!locked || p.in_use} onClick={() => void act("other", async () => { await browser.deleteProfile!(p.name); if (profileName === p.name) setProfileName(""); const r = await browser.profiles!(); setProfiles(r.profiles); })}><StopIcon aria-hidden="true" className="size-3" /></button>}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                  {browser.downloads && (
                    <label className="flex items-start gap-2 text-sm">
                      <Checkbox checked={keepDownloads} disabled={busy !== null || !!locked} onCheckedChange={(on) => setKeepDownloads(on === true)} />
                      <span>{i18n._({ id: "ui.Keep downloads. Files wait in a locked folder, are never opened, and are removed when you close the browser. Take over to save one.", message: "Keep downloads. Files wait in a locked folder, are never opened, and are removed when you close the browser. Take over to save one." })}</span>
                    </label>
                  )}
                </div>
              )}
              <Button variant="outline" disabled={busy !== null || !!locked} onClick={() => open(null)}>
                {i18n._({ id: "ui.Open a blank tab", message: "Open a blank tab" })}
              </Button>
              </div>
            </div>
          )}
        </div>
        {session && files.length > 0 && (
          <ul className="flex shrink-0 flex-col gap-1 border-t bg-card p-2 text-sm" aria-label={i18n._({ id: "ui.Downloads", message: "Downloads" })}>
            {files.map((f) => (
              <li key={f.id} className="flex flex-wrap items-center gap-2">
                <span className="min-w-0 flex-1 truncate">{f.untrusted_content.name}</span>
                <span className="text-xs text-muted-foreground">{f.state === "ready" ? (f.bytes < 1048576 ? `${Math.max(1, Math.round(f.bytes / 1024))} KB` : `${(f.bytes / 1048576).toFixed(1)} MB`) : f.state === "downloading" ? i18n._({ id: "ui.Downloading...", message: "Downloading..." }) : f.reason}</span>
                {f.state === "ready" && <Button size="sm" variant="outline" disabled={!mine || !!locked || !browser.saveDownload} title={mine ? undefined : i18n._({ id: "ui.Take over to save a file.", message: "Take over to save a file." })} onClick={() => void saveFile(f.id)}>{i18n._({ id: "ui.Save", message: "Save" })}</Button>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
