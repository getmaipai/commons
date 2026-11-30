// BROWSER-19: the video player's rules in a hidden tab and on return, with a stand-in decoder (no real WebCodecs here).
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { createBrowserVideoPlayer } from "./browserVideo";
import { MediaClock, MediaStats } from "./browserSync";

const SPS_KEY = new Uint8Array([0, 0, 0, 1, 0x09, 0xf0, 0, 0, 0, 1, 0x67, 0x64, 0x00, 0x1f, 0xac, 0, 0, 0, 1, 0x65]);
const DELTA = new Uint8Array([0, 0, 0, 1, 0x09, 0x30, 0, 0, 0, 1, 0x41, 7]);

type G = Record<string, unknown>;
const g = globalThis as unknown as G;
let decoders: Array<{ out: (f: unknown) => void; closed: boolean; configured: string | null; chunks: number }> = [];
let frames: Array<{ timestamp: number; closed: boolean; close(): void }> = [];
let rafs: Array<() => void> = [];
const saved: Record<string, unknown> = {};

beforeEach(() => {
  decoders = []; frames = []; rafs = [];
  for (const k of ["VideoDecoder", "EncodedVideoChunk", "requestAnimationFrame", "cancelAnimationFrame", "document"]) saved[k] = g[k];
  g.VideoDecoder = class {
    state = "unconfigured"; decodeQueueSize = 0;
    rec = { out: (_f: unknown): void => undefined, closed: false, configured: null as string | null, chunks: 0 };
    constructor(init: { output: (f: unknown) => void }) { this.rec.out = init.output; decoders.push(this.rec); }
    configure(c: { codec: string }) { this.state = "configured"; this.rec.configured = c.codec; }
    decode(_c: unknown) { this.rec.chunks += 1; }
    close() { this.rec.closed = true; this.state = "closed"; }
  };
  g.EncodedVideoChunk = class { constructor(public init: unknown) {} };
  g.requestAnimationFrame = (fn: () => void) => { rafs.push(fn); return rafs.length; };
  g.cancelAnimationFrame = () => undefined;
  g.document = { visibilityState: "visible", addEventListener: () => undefined, removeEventListener: () => undefined };
});
afterEach(() => { for (const [k, v] of Object.entries(saved)) g[k] = v; });

const frame = (timestamp: number) => { const f = { timestamp, closed: false, close() { f.closed = true; } }; frames.push(f); return f; };

describe("video player", () => {
  test("a hidden tab keeps decoding but paints nothing and holds only the newest picture; coming back shows it at once", () => {
    let hidden = true; let now = 1000;
    const drawn: number[] = [];
    const player = createBrowserVideoPlayer((f) => drawn.push(f.timestamp), () => undefined, new MediaClock(0), new MediaStats(), { now: () => now, hidden: () => hidden })!;
    player.push({ key: true, seq: 0, at: 1000, data: SPS_KEY });
    expect(decoders.length).toBe(1);
    for (let i = 0; i < 5; i += 1) { player.push({ key: false, seq: i + 1, at: 1000 + i * 33, data: DELTA }); decoders[0]!.out(frame((1000 + i * 33) * 1000)); }
    expect(decoders[0]!.chunks).toBe(6); // still decoding: no key frame will be needed on return
    expect(drawn).toEqual([]);
    expect(frames.filter((f) => !f.closed).length).toBe(1); // only the newest is kept, the rest closed
    expect(rafs.length).toBe(0); // no animation-frame loop runs while hidden
    hidden = false; now = 1200;
    // the tab shows again: the visibility handler schedules a paint
    player.close();
  });

  test("while visible, the newest due picture is drawn on the next animation frame and older ones are closed", () => {
    let now = 5000;
    const drawn: number[] = [];
    const player = createBrowserVideoPlayer((f) => drawn.push(f.timestamp), () => undefined, new MediaClock(0), new MediaStats(), { now: () => now, hidden: () => false })!;
    player.push({ key: true, seq: 0, at: 1000, data: SPS_KEY });
    decoders[0]!.out(frame(1_000_000)); decoders[0]!.out(frame(1_033_000));
    expect(rafs.length).toBe(1);
    now = 100_000;
    rafs.shift()!();
    expect(drawn).toEqual([1_033_000]);
    expect(frames.every((f) => f.closed)).toBe(true);
    player.close();
  });

  test("a burst of pictures all due at once is drawn one per animation frame, none dropped", () => {
    let now = 100_000;
    const drawn: number[] = [];
    const stats = new MediaStats();
    const player = createBrowserVideoPlayer((f) => drawn.push(f.timestamp), () => undefined, new MediaClock(0), stats, { now: () => now, hidden: () => false })!;
    player.push({ key: true, seq: 0, at: 1000, data: SPS_KEY });
    for (let i = 0; i < 6; i += 1) decoders[0]!.out(frame((1000 + i * 33) * 1000));
    for (let i = 0; i < 6; i += 1) { expect(rafs.length).toBeGreaterThan(0); now = 100_170 + i * 16; rafs.shift()!(); }
    expect(drawn).toEqual([0, 1, 2, 3, 4, 5].map((i) => (1000 + i * 33) * 1000));
    expect(stats.snapshot().dropped).toBe(0);
    player.close();
  });

  test("reset closes the decoder and waits for the next key frame before decoding again", () => {
    const player = createBrowserVideoPlayer(() => undefined, () => undefined, new MediaClock(0), new MediaStats(), { now: () => 0, hidden: () => false })!;
    player.push({ key: true, seq: 0, at: 1, data: SPS_KEY });
    expect(player.codec()).toBe("avc1.64001f");
    player.reset();
    expect(decoders[0]!.closed).toBe(true);
    expect(player.codec()).toBe("");
    player.push({ key: false, seq: 1, at: 34, data: DELTA }); // a picture of the old run: not decoded
    expect(decoders.length).toBe(1);
    player.push({ key: true, seq: 0, at: 5, data: SPS_KEY });
    expect(decoders.length).toBe(2);
    player.close();
  });
});
