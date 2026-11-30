import { describe, expect, test } from "bun:test";
import { VIDEO_MARKER, VideoGate, avcCodecString } from "./browserVideo";
import { decodeBrowserStreamMessage } from "./browserAudio";

const message = (seq: number, key: boolean, at: number, unit: number[]): ArrayBuffer => {
  const bytes = new Uint8Array(14 + unit.length);
  bytes[0] = VIDEO_MARKER; bytes[1] = key ? 1 : 0;
  const view = new DataView(bytes.buffer);
  view.setUint32(2, seq); view.setFloat64(6, at);
  bytes.set(unit, 14);
  return bytes.buffer;
};

describe("decodeBrowserStreamMessage video", () => {
  test("a video frame carries key flag, sequence, time and the unit; a video state is JSON", () => {
    const event = decodeBrowserStreamMessage(message(5, true, 99.5, [0, 0, 0, 1, 9]));
    expect(event).toMatchObject({ t: "video_frame", key: true, seq: 5, at: 99.5 });
    expect(event && event.t === "video_frame" ? [...event.data] : []).toEqual([0, 0, 0, 1, 9]);
    expect(decodeBrowserStreamMessage('{"t":"video","state":"on"}')).toEqual({ t: "video", state: "on" });
  });
});

describe("avcCodecString", () => {
  test("reads profile, constraints and level from the SPS in a key unit", () => {
    const unit = new Uint8Array([0, 0, 0, 1, 0x09, 0xf0, 0, 0, 0, 1, 0x67, 0x64, 0x00, 0x1f, 0xac, 0, 0, 0, 1, 0x65]);
    expect(avcCodecString(unit)).toBe("avc1.64001f");
  });
  test("no SPS means no codec", () => {
    expect(avcCodecString(new Uint8Array([0, 0, 0, 1, 0x65, 1, 2]))).toBeNull();
  });
});

describe("VideoGate", () => {
  test("waits for a key frame, then passes frames in order", () => {
    const gate = new VideoGate();
    expect(gate.accept(0, false)).toBe("skip");
    expect(gate.accept(1, true)).toBe("decode");
    expect(gate.accept(2, false)).toBe("decode");
  });
  test("a gap in the sequence skips deltas until the next key frame and asks for one, once", () => {
    const gate = new VideoGate();
    gate.accept(0, true);
    expect(gate.accept(2, false)).toBe("lost");
    expect(gate.accept(3, false)).toBe("skip");
    expect(gate.accept(4, true)).toBe("decode");
    expect(gate.accept(5, false)).toBe("decode");
  });
  test("a key frame is taken even after a gap, and the first frame needs no history", () => {
    const gate = new VideoGate();
    expect(gate.accept(40, true)).toBe("decode");
    expect(gate.accept(45, true)).toBe("decode");
  });
  test("a restart of the numbering (new encoder) with a key frame is fine", () => {
    const gate = new VideoGate();
    gate.accept(10, true); gate.accept(11, false);
    expect(gate.accept(0, true)).toBe("decode");
  });
});
