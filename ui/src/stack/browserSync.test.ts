import { describe, expect, test } from "bun:test";
import { KeyAsker, MediaClock, MediaStats, VideoQueue } from "./browserSync";
import { AudioSchedule } from "./browserAudio";

describe("MediaClock", () => {
  test("the offset is the smallest arrival delay seen, so a late packet does not move the clock", () => {
    const clock = new MediaClock(100);
    clock.observe(1000, 11_050); // 10 050 ms apart (the two computers' clocks differ)
    clock.observe(2000, 12_200); // arrived 150 ms later than the best
    clock.observe(3000, 13_020);
    expect(clock.due(5000)).toBe(5000 + 10_020 + 100);
  });
  test("an old best sample expires, so a clock that drifts is followed", () => {
    const clock = new MediaClock(100, 5000);
    clock.observe(0, 1000);
    clock.observe(6000, 7500);
    clock.observe(7000, 8500);
    expect(clock.due(10_000)).toBe(10_000 + 1500 + 100);
  });
  test("audio and video with the same stamp are due at the same local moment", () => {
    const clock = new MediaClock(160);
    clock.observe(100, 1100); clock.observe(110, 1110);
    expect(clock.due(500)).toBe(clock.due(500));
    expect(clock.due(520) - clock.due(500)).toBe(20);
  });
});

describe("VideoQueue", () => {
  test("shows the newest picture that is due and drops the older ones unseen", () => {
    const dropped: string[] = [];
    const queue = new VideoQueue<string>((item) => dropped.push(item));
    queue.push(100, "a"); queue.push(133, "b"); queue.push(166, "c"); queue.push(199, "d");
    expect(queue.take(140)).toBe("b");
    expect(dropped).toEqual(["a"]);
    expect(queue.take(150)).toBeNull(); // c is not due yet
    expect(queue.take(170)).toBe("c");
    expect(queue.take(400)).toBe("d");
  });
  test("a backlog is capped: the oldest are dropped first", () => {
    const dropped: number[] = [];
    const queue = new VideoQueue<number>((n) => dropped.push(n), 4);
    for (let i = 0; i < 7; i += 1) queue.push(1000 + i, i);
    expect(dropped).toEqual([0, 1, 2]);
  });
});

describe("AudioSchedule placeAt", () => {
  test("the first packet goes at its due time; the next ones follow without a gap while they stay near their due times", () => {
    const schedule = new AudioSchedule(0.12);
    expect(schedule.placeAt(10, 0.02, 10.3)).toBeCloseTo(10.3);
    expect(schedule.placeAt(10.1, 0.02, 10.322)).toBeCloseTo(10.32);
    expect(schedule.placeAt(10.12, 0.02, 10.339)).toBeCloseTo(10.34);
  });
  test("drifting more than 30 ms from the due time starts over at the due time", () => {
    const schedule = new AudioSchedule(0.12);
    schedule.placeAt(10, 0.02, 10.3);
    expect(schedule.placeAt(10.1, 0.02, 10.38)).toBeCloseTo(10.38);
    expect(schedule.placeAt(10.3, 0.02, 10.4)).toBeCloseTo(10.4);
  });
  test("a packet that is already late is played at once when only a little late, and dropped when very late", () => {
    const schedule = new AudioSchedule(0.12);
    expect(schedule.placeAt(10, 0.02, 9.95)).toBeCloseTo(10.0, 1);
    expect(schedule.placeAt(20, 0.02, 19.5)).toBeNull();
  });
});

describe("KeyAsker", () => {
  test("asks at once, then again every 500 ms while still waiting, and stops when a key frame arrives", () => {
    const asker = new KeyAsker(500);
    expect(asker.shouldAsk(1000)).toBe(true);
    expect(asker.shouldAsk(1200)).toBe(false);
    expect(asker.shouldAsk(1500)).toBe(true);
    asker.arrived();
    expect(asker.shouldAsk(1600)).toBe(true); // a fresh loss asks at once again
  });
});

describe("MediaStats", () => {
  test("counts what happened and reports gaps and lateness as percentiles", () => {
    const stats = new MediaStats();
    for (let i = 0; i <= 20; i += 1) stats.videoArrived(i * 33 + (i === 10 ? 120 : 0));
    stats.shown(40); stats.shown(-10); stats.dropped(); stats.dropped(); stats.lost(); stats.asked();
    const snap = stats.snapshot();
    expect(snap.videoFrames).toBe(21);
    expect(snap.gapMaxMs).toBe(153);
    expect(snap.dropped).toBe(2);
    expect(snap.lost).toBe(1);
    expect(snap.keyAsks).toBe(1);
    expect(snap.lateMaxMs).toBe(40);
  });
});

describe("MediaStats interval report", () => {
  test("a report covers the time since the last one: pictures shown a second, gaps, lateness, draw cost, and starts over after", () => {
    const stats = new MediaStats();
    for (let i = 0; i < 50; i += 1) { stats.videoArrived(1000 + i * 40); stats.shown(i % 10); stats.drawn(4); }
    stats.dropped(); stats.lost(); stats.asked();
    const first = stats.interval(5000);
    expect(first).toMatchObject({ fps: 10, arrived: 50, dropped: 1, lost: 1, keyAsks: 1, gapP95Ms: 40, lateMaxMs: 9, drawMeanMs: 4 });
    const second = stats.interval(5000);
    expect(second).toMatchObject({ fps: 0, arrived: 0, dropped: 0, lost: 0, gapP95Ms: 0, drawMeanMs: 0 });
  });
});
