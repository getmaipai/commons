// BROWSER-16: the hosted browser's picture as H.264 video. The Stack sends marker-led binary frames (marker 0x56, flags with bit 0 = key,
// sequence uint32, capture time float64, one Annex B access unit). They are decoded with WebCodecs and the newest decoded frame is drawn on the
// canvas at its due time on the shared media clock (browserSync.ts). A viewer that cannot decode H.264 never asks for video, and keeps JPEG.
import { KeyAsker, MediaClock, MediaStats, VideoQueue } from "./browserSync";

export const VIDEO_MARKER = 0x56;
export const VIDEO_HEADER_BYTES = 14;

/** The codec string for WebCodecs from the SPS inside a key unit (profile, constraint flags, level), or null when the unit has no SPS. */
export function avcCodecString(unit: Uint8Array): string | null {
  for (let i = 0; i + 7 < unit.length; i += 1) {
    if (unit[i] === 0 && unit[i + 1] === 0 && (unit[i + 2] === 1 || (unit[i + 2] === 0 && unit[i + 3] === 1))) {
      const at = unit[i + 2] === 1 ? i + 3 : i + 4;
      if (at + 3 < unit.length && (unit[at]! & 0x1f) === 7) {
        const hex = (n: number): string => n.toString(16).padStart(2, "0");
        return `avc1.${hex(unit[at + 1]!)}${hex(unit[at + 2]!)}${hex(unit[at + 3]!)}`;
      }
    }
  }
  return null;
}

/** Whether to decode a frame: nothing is decoded before a key frame or after a lost frame until the next key frame. "lost" is a gap just seen: ask the Stack for a key frame. */
export class VideoGate {
  private next: number | null = null;
  private needKey = true;
  accept(seq: number, key: boolean): "decode" | "skip" | "lost" {
    if (key) { this.needKey = false; this.next = seq + 1; return "decode"; }
    if (this.needKey) return "skip";
    if (seq !== this.next) { this.needKey = true; this.next = null; return "lost"; }
    this.next = seq + 1;
    return "decode";
  }
}

/** Whether this browser can decode H.264 with WebCodecs. */
export const videoSupported = (): boolean => typeof VideoDecoder !== "undefined" && typeof EncodedVideoChunk !== "undefined";

export interface BrowserVideoPlayer { push(frame: { key: boolean; seq: number; at: number; data: Uint8Array }): void; close(): void; /** Pictures waiting to be decoded. */ queued(): number; /** The codec string the decoder is configured with, or "" before the first key frame. */ codec(): string }

/**
 * Decodes frames and hands the newest decoded picture to `draw` once per display refresh (older ones are closed unseen, so a slow screen never
 * builds a backlog). `needKey` is called when frames were lost or the decoder failed.
 */
export function createBrowserVideoPlayer(draw: (frame: VideoFrame) => void, requestKey: () => void, clock: MediaClock = new MediaClock(60), stats: MediaStats = new MediaStats()): BrowserVideoPlayer | null {
  if (!videoSupported()) return null;
  const gate = new VideoGate();
  const asker = new KeyAsker(500);
  const needKey = (): void => { if (asker.shouldAsk(Date.now())) { stats.asked(); requestKey(); } };
  let decoder: VideoDecoder | null = null;
  let configured: string | null = null;
  const dues = new Map<number, number>();
  const queue = new VideoQueue<VideoFrame>((f) => { stats.dropped(); f.close(); });
  let raf = 0;
  let closed = false;
  const paint = (): void => {
    raf = 0;
    if (closed) return;
    const now = Date.now();
    const frame = queue.take(now);
    if (frame !== null) { stats.shown(now - (dues.get(frame.timestamp) ?? now)); dues.delete(frame.timestamp); try { draw(frame); } finally { frame.close(); } }
    if (!closed) raf = requestAnimationFrame(paint); // runs while the page is open: a picture may be waiting for its moment
  };
  const make = (codec: string): void => {
    try { decoder?.close(); } catch { /* already closed */ }
    decoder = new VideoDecoder({
      output: (frame) => { const due = clock.due(frame.timestamp / 1000); dues.set(frame.timestamp, due); if (dues.size > 100) dues.clear(); queue.push(due, frame); if (raf === 0) raf = requestAnimationFrame(paint); },
      error: () => { configured = null; decoder = null; needKey(); },
    });
    decoder.configure({ codec, optimizeForLatency: true, hardwareAcceleration: "prefer-hardware" });
    configured = codec;
  };
  return {
    push(frame) {
      if (closed) return;
      clock.observe(frame.at, Date.now());
      stats.videoArrived(Date.now());
      const verdict = gate.accept(frame.seq, frame.key);
      if (verdict === "lost") { stats.lost(); needKey(); return; }
      if (verdict === "skip") { needKey(); return; } // still waiting for a key frame: ask again if the request was swallowed
      if (frame.key) asker.arrived();
      if (frame.key) {
        const codec = avcCodecString(frame.data);
        if (codec !== null && codec !== configured) make(codec);
      }
      if (decoder === null || decoder.state !== "configured") return;
      try { decoder.decode(new EncodedVideoChunk({ type: frame.key ? "key" : "delta", timestamp: Math.round(frame.at * 1000) /* µs: the Stack's capture time travels with the picture */, data: frame.data })); } catch { needKey(); }
    },
    queued: () => decoder?.decodeQueueSize ?? 0,
    codec: () => configured ?? "",
    close() { closed = true; if (raf !== 0) cancelAnimationFrame(raf); queue.clear(); try { decoder?.close(); } catch { /* already closed */ } },
  };
}
