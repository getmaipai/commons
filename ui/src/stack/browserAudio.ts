// BROWSER-14: the hosted browser's sound in the page. The Stack sends Opus packets on the viewer socket only while sound is on:
// a marker byte, the capture time in milliseconds (float64), the packet. They are decoded with WebCodecs and scheduled on a Web Audio clock.
// Sync with the picture: pictures are drawn on arrival, so sound is held back by a small fixed lead (`LEAD_SECONDS`) that also absorbs jitter,
// and a backlog or an underrun restarts from the lead instead of drifting.
import type { StackBrowserStreamEvent } from "./StackClient";
import { VIDEO_HEADER_BYTES, VIDEO_MARKER } from "./browserVideo";
import type { MasterClock, MediaClock } from "./browserSync";

export const AUDIO_MARKER = 0x41;
export const LEAD_SECONDS = 0.12;
const MAX_BACKLOG_SECONDS = 0.5;

/** One viewer-socket message as an event: text is JSON, a marker-led binary message is sound or video; anything else is not ours and is dropped. */
export function decodeBrowserStreamMessage(data: string | ArrayBuffer): StackBrowserStreamEvent | null {
  if (typeof data === "string") { try { return JSON.parse(data) as StackBrowserStreamEvent; } catch { return null; } }
  const bytes = new Uint8Array(data);
  if (bytes.length > 9 && bytes[0] === AUDIO_MARKER) return { t: "sound", at: new DataView(data).getFloat64(1), packet: bytes.slice(9) };
  if (bytes.length > VIDEO_HEADER_BYTES && bytes[0] === VIDEO_MARKER) { const view = new DataView(data); return { t: "video_frame", key: (bytes[1]! & 1) === 1, seq: view.getUint32(2), at: view.getFloat64(6), data: bytes.slice(VIDEO_HEADER_BYTES) }; }
  return null;
}

/** Where on the audio clock the next packet goes. */
export class AudioSchedule {
  private playhead = 0;
  constructor(private readonly lead = LEAD_SECONDS, private readonly maxBacklog = MAX_BACKLOG_SECONDS) {}
  /**
   * Where on the audio clock a packet goes so it is heard at its due time (`due`, on the audio clock). Packets stay back to back while they
   * are near their due time; a drift of more than 30 ms starts over at the due time. A packet more than 150 ms late is dropped (null).
   */
  placeAt(now: number, duration: number, due: number): number | null {
    if (due < now - 0.15) return null;
    const target = Math.max(due, now);
    if (this.playhead === 0 || Math.abs(this.playhead - target) > 0.03 || this.playhead < now) this.playhead = target;
    const start = this.playhead;
    this.playhead += duration;
    return start;
  }
  place(now: number, duration: number): number {
    if (this.playhead < now || this.playhead - now > this.maxBacklog) this.playhead = now + this.lead;
    const start = this.playhead;
    this.playhead += duration;
    return start;
  }
}

export interface BrowserAudioPlayer {
  push(packet: Uint8Array, at?: number): void;
  close(): void;
  /** False while the browser holds sound back until the person has clicked or pressed a key on the page. */
  running(): boolean;
  /** Asks the browser to let sound play; call it from a click or key press. Resolves to whether sound is now playing. */
  resume(): Promise<boolean>;
}

/** Whether this browser can decode Opus with WebCodecs and play it with Web Audio. */
export const audioSupported = (): boolean => typeof AudioDecoder !== "undefined" && typeof AudioContext !== "undefined";

/** Starts playback. Call it from a click (a browser only lets sound start after one). Returns null where it is not supported. */
export function createBrowserAudioPlayer(clock?: MediaClock, master?: MasterClock): BrowserAudioPlayer | null {
  if (!audioSupported()) return null;
  const context = new AudioContext({ sampleRate: 48_000, latencyHint: "interactive" });
  void context.resume().catch(() => undefined);
  master?.attach(context); // from now on the picture is placed against this context's clock too
  const nowMs = (): number => master?.nowMs() ?? Date.now();
  const schedule = new AudioSchedule();
  let timestamp = 0;
  const dues = new Map<number, number>(); // decoder timestamp (µs) to the local time (ms) the packet is due
  const decoder = new AudioDecoder({
    output: (data) => {
      const buffer = context.createBuffer(data.numberOfChannels, data.numberOfFrames, data.sampleRate);
      for (let channel = 0; channel < data.numberOfChannels; channel += 1) {
        const plane = new Float32Array(data.numberOfFrames);
        data.copyTo(plane, { planeIndex: channel, format: "f32-planar" });
        buffer.copyToChannel(plane, channel);
      }
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.connect(context.destination);
      const dueLocal = dues.get(data.timestamp);
      dues.delete(data.timestamp);
      // The sound is heard `outputLatency` after it is scheduled (speakers, Bluetooth), so it is scheduled that much early to be heard at its due time.
      const start = clock !== undefined && dueLocal !== undefined
        ? schedule.placeAt(context.currentTime, buffer.duration, context.currentTime + (dueLocal - nowMs()) / 1000 - (context.outputLatency || context.baseLatency || 0))
        : schedule.place(context.currentTime, buffer.duration);
      if (start !== null) source.start(start);
      data.close();
    },
    error: () => undefined,
  });
  decoder.configure({ codec: "opus", sampleRate: 48_000, numberOfChannels: 2 });
  return {
    push(packet, at) {
      if (decoder.state !== "configured") return;
      if (clock !== undefined && at !== undefined) dues.set(timestamp, clock.due(at));
      if (dues.size > 200) dues.clear();
      decoder.decode(new EncodedAudioChunk({ type: "key", timestamp, data: packet }));
      timestamp += 20_000;
    },
    running: () => (context.state as string) !== "suspended",
    resume: () => context.resume().then(() => (context.state as string) !== "suspended", () => false),
    close() { master?.detach(); try { decoder.close(); } catch { /* already closed */ } void context.close().catch(() => undefined); },
  };
}
