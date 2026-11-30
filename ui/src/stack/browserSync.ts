// BROWSER-17: one clock for the hosted browser's sound and picture. Both carry the Stack's capture time (ms). The page works out how far its own
// clock is from the Stack's (the smallest arrival delay seen lately, so a slow packet does not move it), and presents everything at its capture time
// plus one fixed playout delay: a small jitter buffer that sound and picture share, so they stay together however the network jitters.

/**
 * The clock the page plays by (BROWSER-19). While sound plays it is the audio context's own clock, so picture and sound are placed against one thing; the page's
 * wall clock only fills in when there is no sound (and drifts a little against the sound card, which is why it is not used while sound plays). The value is in
 * milliseconds on the wall clock's scale, continuous across a switch between the two: sound starting or stopping never makes time jump.
 */
export interface AudioTimeSource { readonly currentTime: number; readonly state: string }
export class MasterClock {
  private ctx: AudioTimeSource | null = null;
  private mode = false; // true while the audio context is the source
  private base: number;
  private ref: number;
  constructor(private readonly wall: () => number = Date.now) { this.base = wall(); this.ref = this.base; }

  /** Sound starts: from this moment the context's clock is the source (time does not jump). */
  attach(ctx: AudioTimeSource): void { this.nowMs(); this.ctx = ctx; this.nowMs(); }
  /** Sound stops: the wall clock takes over again from where the context left off. */
  detach(): void { const now = this.nowMs(); this.ctx = null; this.mode = false; this.base = now; this.ref = this.wall(); }

  private source(running: boolean): number { return running ? (this.ctx?.currentTime ?? 0) * 1000 : this.wall(); }

  /** Noticed when asked: a context that stopped or restarted is taken into account at the next call, which the page makes every frame and every packet. */
  nowMs(): number {
    const running = this.ctx !== null && this.ctx.state === "running";
    if (running !== this.mode) { const now = this.base + (this.source(this.mode) - this.ref); this.mode = running; this.base = now; this.ref = this.source(running); }
    return this.base + (this.source(running) - this.ref);
  }
}

export class MediaClock {
  private samples: Array<{ at: number; delta: number }> = [];
  constructor(public delayMs = 160, private readonly windowMs = 10_000) {}

  /** `at` is the Stack's capture time, `localNow` this computer's time when the message arrived. */
  observe(at: number, localNow: number): void {
    this.samples.push({ at: localNow, delta: localNow - at });
    const keepFrom = localNow - this.windowMs;
    while (this.samples.length > 0 && this.samples[0]!.at < keepFrom) this.samples.shift();
  }

  private offset(): number { return this.samples.reduce((least, s) => Math.min(least, s.delta), Infinity); }

  /** When, on this computer's clock (ms), the thing captured at `at` should be seen or heard. */
  due(at: number): number {
    const offset = this.offset();
    return at + (Number.isFinite(offset) ? offset : 0) + this.delayMs;
  }
}

/** Decoded pictures waiting for their moment: the newest one that is due is shown, older ones are dropped unseen. */
export class VideoQueue<T> {
  private items: Array<{ due: number; item: T }> = [];
  constructor(private readonly drop: (item: T) => void, private readonly max = 12) {}

  push(due: number, item: T): void {
    this.items.push({ due, item });
    while (this.items.length > this.max) this.drop(this.items.shift()!.item);
  }

  take(now: number): T | null {
    let last = -1;
    for (let i = 0; i < this.items.length; i += 1) if (this.items[i]!.due <= now) last = i;
    if (last < 0) return null;
    for (let i = 0; i < last; i += 1) this.drop(this.items[i]!.item);
    const shown = this.items[last]!.item;
    this.items = this.items.slice(last + 1);
    return shown;
  }

  clear(): void { for (const entry of this.items) this.drop(entry.item); this.items = []; }

  /** Keeps only the newest `n` (a hidden page paints nothing, so older pictures are only closed). */
  trimTo(n: number, drop: (item: T) => void = this.drop): void { while (this.items.length > n) drop(this.items.shift()!.item); }

  get size(): number { return this.items.length; }
}

/** Asks for a key frame at once, and again every `everyMs` while none has come (a request can be swallowed on the way). */
export class KeyAsker {
  private last = -Infinity;
  constructor(private readonly everyMs = 500) {}
  shouldAsk(now: number): boolean { if (now - this.last < this.everyMs) return false; this.last = now; return true; }
  arrived(): void { this.last = -Infinity; }
}

/** What the page saw, for finding out why a picture is choppy: arrival gaps, how late pictures were shown against their due time, drops, losses. */
export class MediaStats {
  private lastArrival = -1;
  private gaps: number[] = [];
  private late: number[] = [];
  private drawMs: number[] = [];
  private shownCount = 0;
  private intervalGaps: number[] = [];
  private intervalLate: number[] = [];
  private intervalArrived = 0;
  private intervalDropped = 0; private intervalLost = 0; private intervalAsks = 0;
  videoFrames = 0; private droppedCount = 0; private lostCount = 0; private asks = 0;
  videoArrived(now: number): void { if (this.lastArrival >= 0) { this.gaps.push(now - this.lastArrival); this.intervalGaps.push(now - this.lastArrival); } this.intervalArrived += 1; this.lastArrival = now; this.videoFrames += 1; if (this.gaps.length > 600) this.gaps.shift(); }
  shown(lateMs: number): void { this.shownCount += 1; this.intervalLate.push(lateMs); this.late.push(lateMs); if (this.late.length > 600) this.late.shift(); }
  dropped(): void { this.droppedCount += 1; this.intervalDropped += 1; }
  drawn(ms: number): void { this.drawMs.push(ms); }
  lost(): void { this.lostCount += 1; this.intervalLost += 1; }
  asked(): void { this.asks += 1; this.intervalAsks += 1; }
  snapshot(): { videoFrames: number; gapP95Ms: number; gapMaxMs: number; lateP95Ms: number; lateMaxMs: number; dropped: number; lost: number; keyAsks: number } {
    const pct = (xs: number[], q: number): number => { if (xs.length === 0) return 0; const s = [...xs].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(s.length * q))]!; };
    return { videoFrames: this.videoFrames, gapP95Ms: pct(this.gaps, 0.95), gapMaxMs: this.gaps.length ? Math.max(...this.gaps) : 0, lateP95Ms: pct(this.late, 0.95), lateMaxMs: this.late.length ? Math.max(...this.late) : 0, dropped: this.droppedCount, lost: this.lostCount, keyAsks: this.asks };
  }

  /** What happened since the last call, which covered `elapsedMs`. Starts the next interval. */
  interval(elapsedMs: number): { fps: number; arrived: number; gapP95Ms: number; gapMaxMs: number; lateP95Ms: number; lateMaxMs: number; dropped: number; lost: number; keyAsks: number; drawMeanMs: number } {
    const pct = (xs: number[], q: number): number => { if (xs.length === 0) return 0; const s = [...xs].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(s.length * q))]!; };
    const out = {
      fps: Math.round((this.shownCount / (elapsedMs / 1000)) * 10) / 10, arrived: this.intervalArrived,
      gapP95Ms: pct(this.intervalGaps, 0.95), gapMaxMs: this.intervalGaps.length ? Math.max(...this.intervalGaps) : 0,
      lateP95Ms: pct(this.intervalLate, 0.95), lateMaxMs: this.intervalLate.length ? Math.max(...this.intervalLate) : 0,
      dropped: this.intervalDropped, lost: this.intervalLost, keyAsks: this.intervalAsks,
      drawMeanMs: this.drawMs.length ? Math.round((this.drawMs.reduce((a, b) => a + b, 0) / this.drawMs.length) * 10) / 10 : 0,
    };
    this.shownCount = 0; this.intervalGaps = []; this.intervalLate = []; this.intervalArrived = 0; this.intervalDropped = 0; this.intervalLost = 0; this.intervalAsks = 0; this.drawMs = [];
    return out;
  }
}
