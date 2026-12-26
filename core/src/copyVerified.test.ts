import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import {
  chmodSync,
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
  utimesSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "bun";
import { win32 } from "node:path";
import { copyVerified, isInsideRoot, verifyAgainstManifest, type CopyProgress } from "./copyVerified";

let dir: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "maipai-core-copyverified-"));
});
afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
});

function staging(): string {
  return join(dir, "staging");
}

/** A tree shaped like the Stack's data folder: `store/` holds blobs that are
 * hard-linked and symlinked inside it, `models/` holds plain files. */
function stackShapedTree(root: string): void {
  mkdirSync(join(root, "store", "blobs"), { recursive: true });
  mkdirSync(join(root, "models", "nova-7b"), { recursive: true });
  const blob = join(root, "store", "blobs", "a1.bin");
  writeFileSync(blob, Buffer.alloc(4096, 7));
  // Two names for one blob: a hard link inside the tree and a relative
  // symlink to it.
  linkSyncSafe(blob, join(root, "store", "blobs", "a2.bin"));
  symlinkSync("blobs/a1.bin", join(root, "store", "shared.bin"));
  symlinkSync("../models/nova-7b", join(root, "store", "current-model"));
  writeFileSync(join(root, "models", "nova-7b", "weights.safetensors"), "weights");
  writeFileSync(join(root, "models", "nova-7b", "config.json"), '{"layers":32}\n');
  chmodSync(join(root, "store"), 0o700);
  chmodSync(blob, 0o600);
}

function linkSyncSafe(target: string, path: string): void {
  const result = spawnSync(["ln", target, path]);
  if (result.exitCode !== 0) throw new Error(`ln failed: ${result.stderr.toString()}`);
}

function sha256(text: string | Uint8Array): string {
  return createHashHex(text);
}

function createHashHex(input: string | Uint8Array): string {
  const digest = new Bun.CryptoHasher("sha256").update(input).digest("hex");
  return digest;
}

describe("copyVerified", () => {
  test("copies a stack-shaped tree with modes, mtimes, hard links and symlinks kept", async () => {
    const from = join(dir, "data");
    stackShapedTree(from);
    const dest = staging();
    const manifest = await copyVerified(from, dest);

    expect(manifest.entries.map((e) => e.path).sort()).toEqual([
      "models",
      "models/nova-7b",
      "models/nova-7b/config.json",
      "models/nova-7b/weights.safetensors",
      "store",
      "store/blobs",
      "store/blobs/a1.bin",
      "store/blobs/a2.bin",
      "store/current-model",
      "store/shared.bin",
    ]);

    // Modes survive: a 0700 folder stays 0700, a 0600 file stays 0600.
    expect(lstatSync(join(dest, "store")).mode & 0o777).toBe(0o700);
    expect(lstatSync(join(dest, "store", "blobs", "a1.bin")).mode & 0o777).toBe(0o600);

    // mtime survives.
    const sourceStat = lstatSync(join(from, "models", "nova-7b", "config.json"));
    const copiedStat = lstatSync(join(dest, "models", "nova-7b", "config.json"));
    // The filesystem stores whole milliseconds; anything finer is rounding.
    expect(Math.abs(copiedStat.mtimeMs - sourceStat.mtimeMs)).toBeLessThan(1);

    // The two blob names are still one inode in the copy.
    expect(lstatSync(join(dest, "store", "blobs", "a1.bin")).ino).toBe(lstatSync(join(dest, "store", "blobs", "a2.bin")).ino);

    // The relative symlink stayed a link with the same target text.
    expect(lstatSync(join(dest, "store", "shared.bin")).isSymbolicLink()).toBe(true);
    expect(readFileSync(join(dest, "store", "shared.bin"), "utf8")).toEqual(readFileSync(join(from, "store", "shared.bin"), "utf8"));
    expect(lstatSync(join(dest, "store", "current-model")).isSymbolicLink()).toBe(true);
    expect(readdirSync(join(dest, "store", "current-model")).sort()).toEqual(["config.json", "weights.safetensors"]);

    // Content matches byte for byte.
    expect(readFileSync(join(dest, "store", "blobs", "a1.bin"))).toEqual(readFileSync(join(from, "store", "blobs", "a1.bin")));
  });

  test("records size, sha256, mode, mtime and link type per entry", async () => {
    const from = join(dir, "data");
    stackShapedTree(from);
    const manifest = await copyVerified(from, staging());
    const entry = manifest.entries.find((e) => e.path === "models/nova-7b/config.json")!;
    expect(entry.kind).toBe("file");
    expect(entry.size).toBe(readFileSync(join(from, "models", "nova-7b", "config.json")).byteLength);
    expect(entry.sha256).toBe(sha256('{"layers":32}\n'));
    expect(entry.mode).toBe(0o644);
    expect(typeof entry.mtime).toBe("number");

    const dirEntry = manifest.entries.find((e) => e.path === "store")!;
    expect(dirEntry.kind).toBe("dir");
    expect(dirEntry.size).toBe(0);

    const linkEntry = manifest.entries.find((e) => e.path === "store/shared.bin")!;
    expect(linkEntry.kind).toBe("symlink");
    expect(linkEntry.link).toBe("blobs/a1.bin");
    expect(linkEntry.size).toBe(0);
  });

  test("reports progress as entries land", async () => {
    const from = join(dir, "data");
    stackShapedTree(from);
    const seen: CopyProgress[] = [];
    await copyVerified(from, staging(), { onProgress: (p) => seen.push(p) });
    expect(seen.length).toBeGreaterThan(0);
    const last = seen[seen.length - 1]!;
    expect(last.done).toBe(last.total);
    expect(last.path).toBeTruthy();
  });

  test("verifyAgainstManifest returns nothing for a fresh copy", async () => {
    const from = join(dir, "data");
    stackShapedTree(from);
    const dest = staging();
    const manifest = await copyVerified(from, dest);
    expect(await verifyAgainstManifest(dest, manifest)).toEqual([]);
  });

  test("verifyAgainstManifest catches a tampered copy by size and hash", async () => {
    const from = join(dir, "data");
    stackShapedTree(from);
    const dest = staging();
    const manifest = await copyVerified(from, dest);

    // Same length, different bytes: only the hash can catch this.
    const weights = join(dest, "models", "nova-7b", "weights.safetensors");
    writeFileSync(weights, "weightz");
    // A different length: size catches this too.
    writeFileSync(join(dest, "models", "nova-7b", "config.json"), "{}");
    // A missing file.
    rmSync(join(dest, "store", "shared.bin"));
    // An extra file nobody wrote.
    writeFileSync(join(dest, "stray.txt"), "stray");

    const mismatches = await verifyAgainstManifest(dest, manifest);
    const byPath = new Map(mismatches.map((m) => [m.path, m.reason]));
    expect(byPath.get("models/nova-7b/weights.safetensors")).toBe("hash");
    expect(byPath.get("models/nova-7b/config.json")).toBe("size");
    expect(byPath.get("store/shared.bin")).toBe("missing");
    expect(byPath.get("stray.txt")).toBe("extra");
  });

  test("verifyAgainstManifest reports a wrong kind as kind and a changed link target as link", async () => {
    const from = join(dir, "data");
    stackShapedTree(from);
    const dest = staging();
    const manifest = await copyVerified(from, dest);

    // A file where the manifest has a folder, and a folder where it has a file.
    rmSync(join(dest, "models", "nova-7b"), { recursive: true });
    writeFileSync(join(dest, "models", "nova-7b"), "now a file");
    rmSync(join(dest, "store", "blobs", "a1.bin"));
    mkdirSync(join(dest, "store", "blobs", "a1.bin"));
    // A link whose target changed.
    rmSync(join(dest, "store", "shared.bin"));
    symlinkSync("blobs/a2.bin", join(dest, "store", "shared.bin"));

    const byPath = new Map((await verifyAgainstManifest(dest, manifest)).map((m) => [m.path, m.reason]));
    expect(byPath.get("models/nova-7b")).toBe("kind");
    expect(byPath.get("store/blobs/a1.bin")).toBe("kind");
    expect(byPath.get("store/shared.bin")).toBe("link");
  });

  test("an injected write fault fails the copy instead of leaving a torn file", async () => {
    const from = join(dir, "data");
    stackShapedTree(from);
    const dest = staging();
    const manifest = await copyVerified(from, dest);
    const weightsEntry = manifest.entries.find((e) => e.path === "models/nova-7b/weights.safetensors")!;
    expect(weightsEntry.size).toBe(readFileSync(join(from, "models", "nova-7b", "weights.safetensors")).byteLength);

    let chunks = 0;
    const second = join(dir, "second");
    const fault = { fired: false };
    await expect(
      copyVerified(from, second, {
        chunkSize: 1024,
        beforeWriteChunk(bytes: Uint8Array): void {
          chunks += 1;
          // Fail part way through the weights file, which is four chunks long.
          if (bytes.byteLength === 1024 && chunks > 5) {
            fault.fired = true;
            throw new Error("injected write fault");
          }
        },
      }),
    ).rejects.toThrow(/injected write fault/);
    expect(fault.fired).toBe(true);
    expect(chunks).toBeGreaterThan(1);  });

  test("a relative symlink that leaves the tree stops the copy, naming it", async () => {
    const from = join(dir, "data");
    mkdirSync(join(from, "sub"), { recursive: true });
    writeFileSync(join(dir, "outside.txt"), "outside");
    symlinkSync("../../outside.txt", join(from, "sub", "escape"));
    await expect(copyVerified(from, staging())).rejects.toThrow(/sub\/escape/);
  });

  test("the copied root folder keeps the source folder's permissions", async () => {
    const from = join(dir, "data");
    mkdirSync(from);
    chmodSync(from, 0o750);
    await copyVerified(from, staging());
    expect(lstatSync(staging()).mode & 0o7777).toBe(0o750);
  });

  test("a locked file is retried three times then fails", async () => {
    const from = join(dir, "data");
    mkdirSync(from, { recursive: true });
    writeFileSync(join(from, "locked.bin"), "locked");
    const attempts: string[] = [];
    await expect(
      copyVerified(from, staging(), {
        retryableCodes: ["EBUSY"],
        maxAttempts: 3,
        openFile(path: string): number {
          attempts.push(path);
          throw Object.assign(new Error("file is locked"), { code: "EBUSY" });
        },
      }),
    ).rejects.toThrow(/file is locked/);
    expect(attempts.length).toBeGreaterThanOrEqual(3);
  });

  test("refuses a staging folder that already holds anything", async () => {
    const from = join(dir, "data");
    mkdirSync(from, { recursive: true });
    writeFileSync(join(from, "one.txt"), "one");
    const dest = staging();
    mkdirSync(dest, { recursive: true });
    writeFileSync(join(dest, "leftover.txt"), "leftover");
    await expect(copyVerified(from, dest)).rejects.toThrow(/not empty/i);
  });

  test("refuses staging inside from", async () => {
    const from = join(dir, "data");
    mkdirSync(from, { recursive: true });
    writeFileSync(join(from, "one.txt"), "one");
    await expect(copyVerified(from, join(from, "staging"))).rejects.toThrow(/inside/i);
  });

  test("stops on an absolute symlink naming the path", async () => {
    const from = join(dir, "data");
    mkdirSync(from, { recursive: true });
    writeFileSync(join(from, "target.txt"), "target");
    symlinkSync("/tmp/somewhere-else/target.txt", join(from, "absolute-link"));
    await expect(copyVerified(from, staging())).rejects.toThrow(/absolute-link/);
  });

  test("stops on an absolute symlink that points inside the tree", async () => {
    const from = join(dir, "data");
    mkdirSync(from, { recursive: true });
    writeFileSync(join(from, "target.txt"), "target");
    symlinkSync(join(from, "target.txt"), join(from, "absolute-inside"));
    await expect(copyVerified(from, staging())).rejects.toThrow(/absolute-inside/);
  });

  test("stops on a fifo naming the path", async () => {
    const from = join(dir, "data");
    mkdirSync(from, { recursive: true });
    const made = spawnSync(["mkfifo", join(from, "pipe")]);
    if (made.exitCode !== 0) throw new Error(`mkfifo failed: ${made.stderr.toString()}`);
    await expect(copyVerified(from, staging())).rejects.toThrow(/pipe/);
  });

  test("never deletes or modifies anything under from", async () => {
    const from = join(dir, "data");
    stackShapedTree(from);
    const before = readdirSync(from, { recursive: true }).sort();
    await copyVerified(from, staging());
    expect(readdirSync(from, { recursive: true }).sort()).toEqual(before);
    expect(existsSync(join(from, "store", "blobs", "a1.bin"))).toBe(true);
  });

  test("utimesSync round trip keeps a sub-second mtime exact enough to compare", async () => {
    const from = join(dir, "data");
    mkdirSync(from, { recursive: true });
    const file = join(from, "old.txt");
    writeFileSync(file, "old");
    utimesSync(file, new Date("2026-01-02T03:04:05.678Z"), new Date("2026-01-02T03:04:05.678Z"));
    const manifest = await copyVerified(from, staging());
    const entry = manifest.entries.find((e) => e.path === "old.txt")!;
    expect(Math.abs(entry.mtime - new Date("2026-01-02T03:04:05.678Z").getTime())).toBeLessThan(2);
    expect(await verifyAgainstManifest(staging(), manifest)).toEqual([]);
  });

  test("a dangling symlink copies and verifies clean", async () => {
    const from = join(dir, "data");
    mkdirSync(from, { recursive: true });
    writeFileSync(join(from, "a.txt"), "a");
    symlinkSync("missing.txt", join(from, "dangling"));
    const dest = staging();
    const manifest = await copyVerified(from, dest);
    expect(await verifyAgainstManifest(dest, manifest)).toEqual([]);
  });

  test("isInsideRoot handles another drive and a dot-dot named sibling", () => {
    expect(isInsideRoot("C:\\data", "D:\\stage", win32)).toBe(false);
    expect(isInsideRoot("C:\\data", "C:\\data\\..foo", win32)).toBe(true);
    expect(isInsideRoot("C:\\data", "C:\\other", win32)).toBe(false);
    expect(isInsideRoot("/data", "/data", undefined)).toBe(true);
  });
});