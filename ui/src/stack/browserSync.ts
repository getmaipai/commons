// BROWSER-17: one clock for the hosted browser's sound and picture. Both carry the Stack's capture time (ms). The page works out how far its own
// clock is from the Stack's (the smallest arrival delay seen lately, so a slow packet does not move it), and presents everything at its capture time
// plus one fixed playout delay: a small jitter buffer that sound and picture share, so they stay together however the network jitters.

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
}
