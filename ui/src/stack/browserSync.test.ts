import { describe, expect, test } from "bun:test";
import { INTERACTIVE_DELAY_MS, INTERACTIVE_HOLD_MS, KeyAsker, MasterClock, MediaClock, MediaStats, VideoQueue } from "./browserSync";
import { AudioSchedule } from "./browserAudio";

describe("MediaClock while a person is controlling the page", () => {
  const settle = (clock: MediaClock) => { for (let i = 0; i < 40; i += 1) clock.observe(i * 33, 10_000 + i * 33 + 5); };
  test("pictures wait the whole playout delay while the person only watches", () => {
    const clock = new MediaClock(160); settle(clock);
    expect(clock.videoDue(1000, 11_000)).toBe(1000 + 10_005 + 160);
  });
  test("after a key press or click the pictures wait only the short interactive delay, sound keeps its own", () => {
    const clock = new MediaClock(160); settle(clock);
    clock.touch(11_000);
    expect(clock.videoDue(1000, 11_000)).toBe(1000 + 10_005 + INTERACTIVE_DELAY_MS);
    expect(clock.due(1000)).toBe(1000 + 10_005 + 160);
  });
  test("when the person stops, the delay grows back slowly (a slower picture, never a freeze)", () => {
    const clock = new MediaClock(160); settle(clock);
    clock.touch(11_000);
    clock.videoDue(1000, 11_000);
    const after = 11_000 + INTERACTIVE_HOLD_MS + 1;
    clock.videoDue(2000, after - 2);
    const first = clock.videoDue(2000, after); const later = clock.videoDue(2000, after + 500);
    expect(first - (2000 + 10_005)).toBeLessThan(160);
    expect(later).toBeGreaterThan(first);
    expect(later - (2000 + 10_005)).toBeLessThanOrEqual(160);
    expect(clock.videoDue(2000, after + 5000) - (2000 + 10_005)).toBe(160);
  });
  test("the interactive delay is never longer than the delay the page would use anyway", () => {
    const clock = new MediaClock(0); settle(clock);
    clock.touch(11_000);
    expect(clock.videoDue(1000, 11_000)).toBeLessThanOrEqual(clock.due(1000));
  });
});

describe("MediaClock start-up", () => {
  test("the burst of the first seconds does not widen the buffer", () => {
    const clock = new MediaClock(60);
    for (let i = 0; i < 40; i += 1) clock.observe(i * 33, 10_000 + i * 33 + (i < 10 ? 2500 : 5)); // the first frames come 2.5 s late
    for (let i = 40; i < 400; i += 1) clock.observe(i * 33, 10_000 + i * 33 + 5);
    expect(clock.totalDelayMs).toBe(60);
  });
  test("later lateness still widens it", () => {
    const clock = new MediaClock(60);
    for (let i = 0; i < 400; i += 1) clock.observe(i * 33, 10_000 + i * 33 + (i > 300 && i % 20 === 0 ? 300 : 5));
    expect(clock.totalDelayMs).toBeGreaterThan(200);
  });
});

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
  test("shows the oldest picture that is due, one per call, and none before its time", () => {
    const dropped: string[] = [];
    const queue = new VideoQueue<string>((item) => dropped.push(item));
    queue.push(100, "a"); queue.push(133, "b"); queue.push(166, "c"); queue.push(199, "d");
    expect(queue.take(90)).toBeNull();
    expect(queue.take(140)).toBe("a");
    expect(queue.take(141)).toBe("b");
    expect(queue.take(150)).toBeNull(); // c is not due yet
    expect(queue.take(170)).toBe("c");
    expect(queue.take(400)).toBe("d");
    expect(dropped).toEqual([]);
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

describe("MasterClock", () => {
  test("is the wall clock until an audio context is attached and running", () => {
    let wall = 1000;
    const clock = new MasterClock(() => wall);
    expect(clock.nowMs()).toBe(1000);
    wall = 1500;
    expect(clock.nowMs()).toBe(1500);
    clock.attach({ currentTime: 3, state: "suspended" });
    wall = 1600;
    expect(clock.nowMs()).toBe(1600); // a context that is not running is not a clock
  });
  test("follows the audio context while it runs, without a jump when it takes over", () => {
    let wall = 10_000;
    const ctx = { currentTime: 50, state: "running" };
    const clock = new MasterClock(() => wall);
    expect(clock.nowMs()).toBe(10_000);
    clock.attach(ctx);
    expect(clock.nowMs()).toBe(10_000); // continuous at the moment of the switch
    wall += 1000; ctx.currentTime += 1.003; // the sound card runs 3 ms fast over that second
    expect(clock.nowMs()).toBeCloseTo(11_003, 6); // the audio clock decides, not the wall clock
  });
  test("stays continuous when the sound stops and the wall clock takes over again", () => {
    let wall = 0;
    const ctx = { currentTime: 0, state: "running" };
    const clock = new MasterClock(() => wall);
    clock.attach(ctx);
    wall += 2000; ctx.currentTime += 2.01;
    const before = clock.nowMs();
    expect(before).toBeCloseTo(2010, 6);
    clock.detach();
    expect(clock.nowMs()).toBeCloseTo(before, 6);
    wall += 500;
    expect(clock.nowMs()).toBeCloseTo(before + 500, 6);
  });
  test("a context that pauses and resumes does not make time run backwards", () => {
    let wall = 0;
    const ctx = { currentTime: 0, state: "running" };
    const clock = new MasterClock(() => wall);
    clock.attach(ctx);
    wall += 1000; ctx.currentTime += 1;
    const a = clock.nowMs();
    ctx.state = "suspended"; wall += 3000; // the wall clock carries on while the context is paused (counted from the next call that notices)
    const b = clock.nowMs();
    expect(b).toBeGreaterThanOrEqual(a);
    ctx.state = "running"; ctx.currentTime += 0.1; wall += 100;
    expect(clock.nowMs()).toBeGreaterThanOrEqual(b);
  });
});

describe("VideoQueue trimTo", () => {
  test("keeps only the newest and hands the older ones to the callback", () => {
    const dropped: number[] = [];
    const q = new VideoQueue<number>((n) => dropped.push(n * 100));
    q.push(1, 1); q.push(2, 2); q.push(3, 3);
    const quiet: number[] = [];
    q.trimTo(1, (n) => quiet.push(n));
    expect(quiet).toEqual([1, 2]);
    expect(dropped).toEqual([]);
    expect(q.size).toBe(1);
    expect(q.take(10)).toBe(3);
  });
});

describe("jitter buffer (BROWSER-21)", () => {
  test("a burst that is all due at once is shown one picture per paint, in order, and none is dropped", () => {
    const dropped: string[] = [];
    const queue = new VideoQueue<string>((item) => dropped.push(item));
    for (const [i, name] of ["a", "b", "c", "d", "e"].entries()) queue.push(1000 + i * 33, name);
    const shown = [1, 2, 3, 4, 5].map((i) => queue.take(1200 + i * 16));
    expect(shown).toEqual(["a", "b", "c", "d", "e"]);
    expect(dropped).toEqual([]);
  });
  test("far behind (more than the catch-up limit), the oldest pictures are dropped until it is within the limit", () => {
    const dropped: string[] = [];
    const queue = new VideoQueue<string>((item) => dropped.push(item), 60, 250);
    for (let i = 0; i < 20; i += 1) queue.push(1000 + i * 33, String(i)); // due 1000 .. 1627
    expect(queue.take(1700)).toBe("14"); // picture 14 was due at 1462: 238 ms late, the first one within the limit
    expect(dropped.length).toBe(14);
  });
  test("a backlog of a second is kept, not cut to twelve", () => {
    const dropped: number[] = [];
    const queue = new VideoQueue<number>((n) => dropped.push(n));
    for (let i = 0; i < 40; i += 1) queue.push(1000 + i * 33, i);
    expect(dropped).toEqual([]);
  });
  test("the delay grows to cover a spike of lateness and stays up after it", () => {
    const clock = new MediaClock(100);
    for (let i = 0; i < 300; i += 1) clock.observe(i * 33, 5000 + i * 33 + (i % 3) * 10); // calm: up to 20 ms late
    const calm = clock.due(10_000) - 10_000 - 5000;
    expect(calm).toBeLessThan(160);
    for (let i = 300; i < 330; i += 1) clock.observe(i * 33, 5000 + i * 33 + 500); // half a second late for a second
    for (let i = 330; i < 600; i += 1) clock.observe(i * 33, 5000 + i * 33);
    const after = clock.due(20_000) - 20_000 - 5000;
    expect(after).toBeGreaterThanOrEqual(500); // a picture that is half a second late is still not late
    expect(after).toBeLessThanOrEqual(700);
  });
  test("the delay never falls below the floor and is capped", () => {
    const clock = new MediaClock(160);
    for (let i = 0; i < 300; i += 1) clock.observe(i * 33, 5000 + i * 33 + (i % 50 === 0 ? 5000 : 0));
    const total = clock.due(10_000) - 10_000 - 5000;
    expect(total).toBeGreaterThanOrEqual(160);
    expect(total).toBeLessThanOrEqual(700);
  });
  test("the paint rate and gap are counted", () => {
    const stats = new MediaStats();
    for (let i = 0; i < 60; i += 1) stats.painted(i * 33.3 + (i % 10 === 9 ? 40 : 0));
    const out = stats.interval(2000);
    expect(out.paintGapP95Ms).toBeGreaterThan(60);
    expect(out.paintGapP95Ms).toBeLessThan(90);
  });
});
