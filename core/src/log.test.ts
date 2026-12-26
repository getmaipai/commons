import { afterEach, describe, expect, spyOn, test } from "bun:test";
import * as fs from "node:fs";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createLogger } from "./log";

let dir: string;
afterEach(() => {
  if (dir && existsSync(dir)) rmSync(dir, { recursive: true, force: true });
});

describe("createLogger", () => {
  test("appends lines to <dir>/<name>.log, creating the dir if missing", () => {
    dir = join(mkdtempSync(join(tmpdir(), "maipai-core-log-")), "nested", "logs");
    const logger = createLogger(dir, "app");
    logger.appendLine("hello");
    expect(readFileSync(join(dir, "app.log"), "utf8")).toContain("hello");
  });

  test("redacts every registered secret from a line before it's written", () => {
    dir = mkdtempSync(join(tmpdir(), "maipai-core-log-"));
    const logger = createLogger(dir, "app");
    logger.registerSecret("mps_secrettoken");
    logger.appendLine("key=mps_secrettoken");
    const written = readFileSync(join(dir, "app.log"), "utf8");
    expect(written).not.toContain("mps_secrettoken");
    expect(written).toContain("[REDACTED]");
  });

  test("rotates the file once it grows past maxBytes, pruning nothing yet within maxAgeDays", () => {
    dir = mkdtempSync(join(tmpdir(), "maipai-core-log-"));
    const logger = createLogger(dir, "app", { maxBytes: 100 });
    logger.appendLine("x".repeat(200));
    logger.appendLine("after rotation");
    const entries = readdirSync(dir);
    expect(entries.some((entry) => entry.startsWith("app.log."))).toBe(true);
    expect(readFileSync(join(dir, "app.log"), "utf8")).toContain("after rotation");
  });

  test("rotates the live file when it was last written on a previous UTC day", () => {
    dir = mkdtempSync(join(tmpdir(), "maipai-core-log-"));
    const logger = createLogger(dir, "app");
    logger.appendLine("before day boundary");
    const previousDay = new Date(Date.now() - 24 * 60 * 60_000);
    utimesSync(join(dir, "app.log"), previousDay, previousDay);

    logger.appendLine("after day boundary");

    const entries = readdirSync(dir);
    expect(entries.filter((entry) => entry.startsWith("app.log.")).length).toBe(1);
    expect(readFileSync(join(dir, "app.log"), "utf8")).toContain("after day boundary");
  });

  test("prunes rotated files after seven days when the logger first opens the file", () => {
    dir = mkdtempSync(join(tmpdir(), "maipai-core-log-"));
    const staleRotation = join(dir, "app.log.stale");
    const recentRotation = join(dir, "app.log.recent");
    writeFileSync(staleRotation, "stale");
    writeFileSync(recentRotation, "recent");
    const staleDate = new Date(Date.now() - 8 * 24 * 60 * 60_000);
    const recentDate = new Date(Date.now() - 2 * 24 * 60 * 60_000);
    utimesSync(staleRotation, staleDate, staleDate);
    utimesSync(recentRotation, recentDate, recentDate);

    createLogger(dir, "app").appendLine("current");

    expect(existsSync(staleRotation)).toBe(false);
    expect(existsSync(recentRotation)).toBe(true);
  });

  test("scans the log folder at most once for 100 appends with no rotation", () => {
    dir = mkdtempSync(join(tmpdir(), "maipai-core-log-"));
    const logger = createLogger(dir, "app");
    const spy = spyOn(fs, "readdirSync");
    try {
      for (let i = 0; i < 100; i++) logger.appendLine(`line ${i}`);
      expect(spy.mock.calls.length).toBeLessThanOrEqual(1);
    } finally {
      spy.mockRestore();
    }
    expect(readFileSync(join(dir, "app.log"), "utf8").split("\n").length).toBe(101);
  });

  test("a write failure is swallowed, never thrown", () => {
    dir = mkdtempSync(join(tmpdir(), "maipai-core-log-"));
    // A file where the log's own directory should be forces every fs
    // call inside appendLine to fail.
    const blockedDir = join(dir, "blocked");
    writeFileSync(blockedDir, "not a directory");
    const logger = createLogger(blockedDir, "app");
    expect(() => logger.appendLine("never written")).not.toThrow();
  });

  test("installConsoleMirror is idempotent per logger name (survives being called twice, e.g. a hot reload)", () => {
    dir = mkdtempSync(join(tmpdir(), "maipai-core-log-"));
    const logger = createLogger(dir, `mirror-${Date.now()}`);
    const originalLog = console.log;
    try {
      logger.installConsoleMirror();
      logger.installConsoleMirror();
      console.log("after reload");
      const written = readFileSync(join(dir, readdirSync(dir).find((e) => e.endsWith(".log"))!), "utf8");
      expect(written).toContain("after reload");
    } finally {
      console.log = originalLog;
    }
  });

  test("a fatal handler whose shutdown throws exits once and never re-enters", async () => {
    dir = mkdtempSync(join(tmpdir(), "maipai-core-log-"));
    const logger = createLogger(dir, "fatal-throw");
    const realExit = process.exit;
    const before = { u: process.listeners("uncaughtException"), r: process.listeners("unhandledRejection") };
    const exits: unknown[] = [];
    process.exit = ((code?: number) => {
      exits.push(code);
    }) as typeof process.exit;
    try {
      logger.installFatalErrorHandlers(async () => {
        throw new Error("shutdown failed");
      });
      process.emit("uncaughtException", new Error("boom"), "uncaughtException");
      await new Promise((resolve) => setTimeout(resolve, 100));
      expect(exits).toEqual([1]);
      expect(readFileSync(join(dir, "fatal-throw.log"), "utf8").match(/exiting/g)?.length).toBe(1);
    } finally {
      process.exit = realExit;
      for (const l of process.listeners("uncaughtException")) if (!before.u.includes(l)) process.off("uncaughtException", l);
      for (const l of process.listeners("unhandledRejection")) if (!before.r.includes(l)) process.off("unhandledRejection", l);
    }
  });

  test("a fatal handler whose shutdown hangs still exits after the timeout", async () => {
    dir = mkdtempSync(join(tmpdir(), "maipai-core-log-"));
    const logger = createLogger(dir, "fatal-hang");
    const realExit = process.exit;
    const before = { u: process.listeners("uncaughtException"), r: process.listeners("unhandledRejection") };
    const exits: unknown[] = [];
    process.exit = ((code?: number) => {
      exits.push(code);
    }) as typeof process.exit;
    try {
      logger.installFatalErrorHandlers(() => new Promise<void>(() => {}), 50);
      process.emit("uncaughtException", new Error("boom"), "uncaughtException");
      await new Promise((resolve) => setTimeout(resolve, 200));
      expect(exits).toEqual([1]);
    } finally {
      process.exit = realExit;
      for (const l of process.listeners("uncaughtException")) if (!before.u.includes(l)) process.off("uncaughtException", l);
      for (const l of process.listeners("unhandledRejection")) if (!before.r.includes(l)) process.off("unhandledRejection", l);
    }
  });
});
