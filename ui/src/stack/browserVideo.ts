// BROWSER-16: the hosted browser's picture as H.264 video. The Stack sends marker-led binary frames (marker 0x56, flags with bit 0 = key,
// sequence uint32, capture time float64, one Annex B access unit). They are decoded with WebCodecs and the newest decoded frame is drawn on the
// canvas. A viewer that cannot decode H.264 never asks for video, and keeps JPEG.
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

export interface BrowserVideoPlayer { push(frame: { key: boolean; seq: number; at: number; data: Uint8Array }): void; close(): void }

/**
 * Decodes frames and hands the newest decoded picture to `draw` once per display refresh (older ones are closed unseen, so a slow screen never
 * builds a backlog). `needKey` is called when frames were lost or the decoder failed.
 */
export function createBrowserVideoPlayer(draw: (frame: VideoFrame) => void, needKey: () => void): BrowserVideoPlayer | null {
  if (!videoSupported()) return null;
  const gate = new VideoGate();
  let decoder: VideoDecoder | null = null;
  let configured: string | null = null;
  let newest: VideoFrame | null = null;
  let raf = 0;
  let closed = false;
  const paint = (): void => {
    raf = 0;
    if (newest === null || closed) return;
    const frame = newest; newest = null;
    try { draw(frame); } finally { frame.close(); }
  };
  const make = (codec: string): void => {
    try { decoder?.close(); } catch { /* already closed */ }
    decoder = new VideoDecoder({
      output: (frame) => { newest?.close(); newest = frame; if (raf === 0) raf = requestAnimationFrame(paint); },
      error: () => { configured = null; decoder = null; needKey(); },
    });
    decoder.configure({ codec, optimizeForLatency: true, hardwareAcceleration: "prefer-hardware" });
    configured = codec;
  };
  return {
    push(frame) {
      if (closed) return;
      const verdict = gate.accept(frame.seq, frame.key);
      if (verdict === "lost") { needKey(); return; }
      if (verdict === "skip") return;
      if (frame.key) {
        const codec = avcCodecString(frame.data);
        if (codec !== null && codec !== configured) make(codec);
      }
      if (decoder === null || decoder.state !== "configured") return;
      try { decoder.decode(new EncodedVideoChunk({ type: frame.key ? "key" : "delta", timestamp: Math.round(frame.at * 1000), data: frame.data })); } catch { needKey(); }
    },
    close() { closed = true; if (raf !== 0) cancelAnimationFrame(raf); newest?.close(); try { decoder?.close(); } catch { /* already closed */ } },
  };
}
