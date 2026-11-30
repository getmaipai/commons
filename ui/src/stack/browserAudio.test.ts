import { describe, expect, test } from "bun:test";
import { AudioSchedule, AUDIO_MARKER, decodeBrowserStreamMessage } from "./browserAudio";

const audioMessage = (at: number, packet: number[]): ArrayBuffer => {
  const bytes = new Uint8Array(9 + packet.length);
  bytes[0] = AUDIO_MARKER;
  new DataView(bytes.buffer).setFloat64(1, at);
  bytes.set(packet, 9);
  return bytes.buffer;
};

describe("decodeBrowserStreamMessage", () => {
  test("text is a JSON event, a sound frame carries its time and packet, anything else is a picture", () => {
    expect(decodeBrowserStreamMessage('{"t":"audio","state":"on"}')).toEqual({ t: "audio", state: "on" });
    expect(decodeBrowserStreamMessage("not json")).toBeNull();
    const sound = decodeBrowserStreamMessage(audioMessage(1234.5, [1, 2, 3]));
    expect(sound).toMatchObject({ t: "sound", at: 1234.5 });
    expect(sound && sound.t === "sound" ? [...sound.packet] : []).toEqual([1, 2, 3]);
    expect(decodeBrowserStreamMessage(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]).buffer)).toBeNull(); // a JPEG picture is not sent any more: unknown binary is dropped
  });
});

describe("AudioSchedule", () => {
  test("the first packet starts after the lead, the next ones follow without a gap", () => {
    const schedule = new AudioSchedule(0.12);
    expect(schedule.place(10, 0.02)).toBeCloseTo(10.12);
    expect(schedule.place(10.005, 0.02)).toBeCloseTo(10.14);
    expect(schedule.place(10.01, 0.02)).toBeCloseTo(10.16);
  });
  test("after an underrun it starts over with the lead, so sound never lags further and further behind", () => {
    const schedule = new AudioSchedule(0.12);
    schedule.place(10, 0.02);
    expect(schedule.place(11, 0.02)).toBeCloseTo(11.12);
  });
  test("a backlog longer than the cap is dropped and playback restarts at the lead", () => {
    const schedule = new AudioSchedule(0.12, 0.5);
    for (let i = 0; i < 40; i += 1) schedule.place(10, 0.02);
    expect(schedule.place(10, 0.02)).toBeCloseTo(10.12);
  });
});
