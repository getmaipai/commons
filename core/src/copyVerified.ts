// The verified copy shared by Home's and the Stack's movers: every file is
// read, written, fsynced, and its SHA-256 compared with the copy read back
// from disk. A manifest (relative path, size, sha256, mode, mtime, link type)
// comes out of the copy and can be checked again later against the folder it
// describes. Nothing under `from` is ever deleted or modified; only the
// staging folder is written.
import { createHash } from "node:crypto";
import {
  chmodSync,
  closeSync,
  existsSync,
  fsyncSync,
  linkSync,
  lstatSync,
  mkdirSync,
  openSync,
  readlinkSync,
  readSync,
  readdirSync,
  statSync,
  symlinkSync,
  utimesSync,
  writeSync,
} from "node:fs";
import * as path from "node:path";
import { dirname, join, relative, resolve, sep } from "node:path";

/** One entry per copied path. Paths are forward-slash relative to the root
 * of the copy, so a manifest reads the same on Windows and everywhere else. */
export interface CopyManifestEntry {
  /** Relative path, forward slashes, no leading or trailing separator. */
  path: string;
  kind: "file" | "dir" | "symlink";
  /** Bytes in the file, 0 for a directory or a symlink. */
  size: number;
  /** Hex SHA-256 of the file's bytes, "" for a directory or a symlink. */
  sha256: string;
  /** Permission bits, octal (0o700, 0o600). */
  mode: number;
  /** Modification time in milliseconds since the epoch. */
  mtime: number;
  /** The link target text for a symlink, null otherwise. */
  link: string | null;
}

export interface CopyManifest {
  /** Absolute path the copy was written to. */
  root: string;
  /** Absolute path the copy came from. */
  source: string;
  writtenAt: string;
  entries: CopyManifestEntry[];
}

/** Why one path did not match its manifest entry. */
export type ManifestMismatchReason = "missing" | "extra" | "size" | "hash" | "kind" | "link";

export interface ManifestMismatch {
  path: string;
  reason: ManifestMismatchReason;
  expected?: number;
  found?: number;
  expectedSha256?: string;
  foundSha256?: string;
}

/** Progress after one entry landed. `total` counts every path in the tree,
 * directories included, so a mover can show a percentage that reaches 100. */
export interface CopyProgress {
  path: string;
  done: number;
  total: number;
  bytes: number;
}

export interface CopyVerifiedOptions {
  /** Called after each entry lands, with a running count and byte total. */
  onProgress?: (progress: CopyProgress) => void;
  /** Chunk size for the streaming read/write, default 1 MiB. */
  chunkSize?: number;
  /** Test seam: called before each chunk is written. Throwing fails the copy. */
  beforeWriteChunk?: (bytes: Uint8Array) => void;
  /** Test seam for opening a file to copy; defaults to `openSync(path, "r")`. */
  openFile?: (path: string) => number;
  /** Error codes worth retrying, default EBUSY and EPERM (a locked file on
   * Windows). */
  retryableCodes?: readonly string[];
  /** Attempts per file before giving up, default 3. */
  maxAttempts?: number;
}

const DEFAULT_CHUNK_SIZE = 1024 * 1024;
const DEFAULT_RETRYABLE_CODES = ["EBUSY", "EPERM"] as const;
const DEFAULT_MAX_ATTEMPTS = 3;

/** A path the copy refused: an absolute symlink, a special file, or a
 * staging folder that already holds something. */
export class CopyVerifiedError extends Error {
  readonly code = "copy-verified-refused";
  readonly path: string;
  constructor(message: string, path: string) {
    super(message);
    this.name = "CopyVerifiedError";
    this.path = path;
  }
}

function errnoCode(err: unknown): string | undefined {
  return (err as NodeJS.ErrnoException | undefined)?.code;
}

function sleep(ms: number): Promise<void> {
  return new Promise((done) => setTimeout(done, ms));
}

function toManifestPath(root: string, full: string): string {
  return relative(root, full).split(sep).join("/");
}


/** Opens `path` for reading, retrying a locked file (`retryableCodes`) up to
 * `maxAttempts` times with a short pause between attempts. */
async function openForRead(
  path: string,
  options: CopyVerifiedOptions,
): Promise<number> {
  const open = options.openFile ?? ((p: string) => openSync(p, "r"));
  const retryable = new Set<string>(options.retryableCodes ?? DEFAULT_RETRYABLE_CODES);
  const attempts = Math.max(1, options.maxAttempts ?? DEFAULT_MAX_ATTEMPTS);
  let lastError: unknown;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      return open(path);
    } catch (err) {
      lastError = err;
      if (!retryable.has(errnoCode(err) ?? "") || attempt === attempts) break;
      await sleep(20 * attempt);
    }
  }
  throw lastError instanceof Error ? lastError : new Error(String(lastError));
}

/** Streams `source` into `dest`, returning the bytes written and their hash.
 * Both ends are fsynced: the file first, then its folder, so the copy is
 * either there whole or not there at all. */
async function streamInto(
  source: string,
  dest: string,
  options: CopyVerifiedOptions,
): Promise<{ size: number; sha256: string }> {
  const chunkSize = options.chunkSize ?? DEFAULT_CHUNK_SIZE;
  // One buffer for both ends: the same bytes go out of it and back into it.
  const buffer = Buffer.allocUnsafe(chunkSize);
  const sourceFd = await openForRead(source, options);
  const hasher = createHash("sha256");
  let size = 0;
  let destFd = -1;
  try {
    destFd = openSync(dest, "w");
    for (;;) {
      const read = readSync(sourceFd, buffer, 0, chunkSize, size);
      if (read === 0) break;
      const chunk = buffer.subarray(0, read);
      hasher.update(chunk);
      options.beforeWriteChunk?.(chunk);
      // A single write may take only part of the chunk.
      for (let written = 0; written < chunk.byteLength; ) written += writeSync(destFd, chunk, written);
      size += read;
    }
    fsyncSync(destFd);
  } catch (err) {
    // Close both ends before the error travels on, so a fault part way
    // through leaves no descriptor behind.
    if (destFd >= 0) closeQuietly(destFd);
    closeQuietly(sourceFd);
    throw err;
  }
  closeSync(destFd);
  closeSync(sourceFd);
  syncFolder(dirname(dest));
  return { size, sha256: hasher.digest("hex") };
}

function closeQuietly(fd: number): void {
  try {
    closeSync(fd);
  } catch {
    /* already closed */
  }
}

// Persist a rename or a create. Windows cannot open a folder for sync; there
// the operation is as durable as the OS makes it.
function syncFolder(folder: string): void {
  try {
    const dirFd = openSync(folder, "r");
    try {
      fsyncSync(dirFd);
    } finally {
      closeSync(dirFd);
    }
  } catch {
    /* best effort */
  }
}

/** True when `candidate` is `root` or lives under it. A different drive
 * (relative() answers an absolute path) or a sibling named `..foo` is judged
 * correctly. `pathApi` is a test seam for Windows path rules. */
export function isInsideRoot(root: string, candidate: string, pathApi: typeof path = path): boolean {
  const rel = pathApi.relative(root, candidate);
  if (rel === "") return true;
  if (pathApi.isAbsolute(rel)) return false;
  return rel !== ".." && !rel.startsWith(`..${pathApi.sep}`);
}

function assertStagingUsable(from: string, stagingDir: string): void {
  const sourceRoot = resolve(from);
  const stageRoot = resolve(stagingDir);
  if (isInsideRoot(sourceRoot, stageRoot)) {
    throw new CopyVerifiedError(
      `The staging folder ${stageRoot} is inside ${sourceRoot}. Move it beside the data folder instead, so the copy never lands in its own source.`,
      stageRoot,
    );
  }
  if (existsSync(stageRoot) && readdirSync(stageRoot).length > 0) {
    throw new CopyVerifiedError(`The staging folder ${stageRoot} is not empty. Point at an empty folder, or clear it first.`, stageRoot);
  }
}

/** Copies every path under `from` into `staging`, verifying each file's SHA-256
 * against the copy read back from disk, and returns the manifest. Directory
 * modes and file mtimes are kept. Relative symlinks that stay inside the tree
 * are copied as links and hard links inside the tree stay hard links; an
 * absolute symlink or a special file stops the copy naming the path. */
export async function copyVerified(from: string, staging: string, options: CopyVerifiedOptions = {}): Promise<CopyManifest> {
  const sourceRoot = resolve(from);
  const stageRoot = resolve(staging);
  if (!existsSync(sourceRoot) || !statSync(sourceRoot).isDirectory()) {
    throw new CopyVerifiedError(`There is no data folder at ${sourceRoot}. Check the source path and try again.`, sourceRoot);
  }
  assertStagingUsable(sourceRoot, stageRoot);
  mkdirSync(stageRoot, { recursive: true, mode: 0o700 });

  // Every path first, so progress has a total before the first byte moves.
  const paths: string[] = [];
  const walk = (folder: string): void => {
    for (const name of readdirSync(folder)) {
      const full = join(folder, name);
      paths.push(full);
      const st = lstatSync(full);
      if (st.isDirectory()) walk(full);
    }
  };
  walk(sourceRoot);

  const entries: CopyManifestEntry[] = [];
  // The inode each hard link group was first streamed under, so every later
  // name links to that copy instead of streaming the bytes again.
  const twinsByInode = new Map<string, string>();
  let done = 0;
  let bytes = 0;
  const report = (path: string): void => {
    done += 1;
    options.onProgress?.({ path, done, total: paths.length, bytes });
  };

  // Directories first (parents before children), files and links after in walk
  // order, so a child lands inside its parent and a hard link's twin is always
  // already copied when the second name arrives. Modes are set once at the end,
  // when nothing more will be written into a folder.
  const dirs = paths.filter((p) => lstatSync(p).isDirectory());
  const rest = paths.filter((p) => !lstatSync(p).isDirectory());

  for (const full of dirs) {
    const st = lstatSync(full);
    mkdirSync(join(stageRoot, toManifestPath(sourceRoot, full)), { recursive: true });
    entries.push({
      path: toManifestPath(sourceRoot, full),
      kind: "dir",
      size: 0,
      sha256: "",
      mode: st.mode & 0o7777,
      mtime: st.mtimeMs,
      link: null,
    });
    report(toManifestPath(sourceRoot, full));
  }

  for (const full of rest) {
    const st = lstatSync(full);
    const rel = toManifestPath(sourceRoot, full);
    const dest = join(stageRoot, rel);
    if (st.isSymbolicLink()) {
      const target = readlinkSync(full);
      if (target.startsWith("/") || /^[A-Za-z]:[\\/]/.test(target) || target.startsWith("\\\\")) {
        throw new CopyVerifiedError(
          `${full} is an absolute symlink to ${target}. Replace it with a relative link inside the data folder, then copy again.`,
          full,
        );
      }
      const points = relative(sourceRoot, resolve(dirname(full), target));
      if (points === ".." || points.startsWith(`..${sep}`)) {
        throw new CopyVerifiedError(`${full} is a symlink to ${target}, which leaves the data folder. Remove the link, then copy again.`, full);
      }
      symlinkSync(target, dest);
      entries.push({ path: rel, kind: "symlink", size: 0, sha256: "", mode: st.mode & 0o7777, mtime: st.mtimeMs, link: target });
      report(rel);
      continue;
    }
    if (st.isFile()) {
      // A hard link inside the tree stays a hard link. The first name of an
      // inode is streamed and verified; every later name links to that copy.
      // Only a file with more than one link can have a twin: some drives
      // report the same inode number for unrelated single-link files.
      const inodeKey = `${st.dev}:${st.ino}`;
      const first = st.nlink > 1 ? twinsByInode.get(inodeKey) : undefined;
      if (first !== undefined) {
        linkSync(first, dest);
        chmodSync(dest, st.mode & 0o7777);
        utimesSync(dest, new Date(st.atimeMs), new Date(st.mtimeMs));
        bytes += st.size;
        entries.push({ path: rel, kind: "file", size: st.size, sha256: await sha256OfFile(dest), mode: st.mode & 0o7777, mtime: st.mtimeMs, link: null });
        report(rel);
        continue;
      }
      const readBack = await streamInto(full, dest, options);
      const onDisk = await sha256OfFile(dest);
      if (onDisk !== readBack.sha256) throw new CopyVerifiedError(`${dest} read back differently from ${full}. Copy again, and check the drive if it keeps happening.`, full);
      if (st.nlink > 1) twinsByInode.set(inodeKey, dest);
      bytes += readBack.size;
      chmodSync(dest, st.mode & 0o7777);
      utimesSync(dest, new Date(st.atimeMs), new Date(st.mtimeMs));
      entries.push({ path: rel, kind: "file", size: readBack.size, sha256: readBack.sha256, mode: st.mode & 0o7777, mtime: st.mtimeMs, link: null });
      report(rel);
      continue;
    }
    throw new CopyVerifiedError(
      `${full} is a special file (${describeKind(st)}), which cannot be copied. Remove it or replace it with a regular file, then copy again.`,
      full,
    );
  }

  // The root itself keeps the source's mode once everything is inside it.
  // Modes last: setting a folder's mode before its contents would lock out
  // anything the copy still has to write into it.
  for (const entry of entries) {
    if (entry.kind !== "dir") continue;
    chmodSync(join(stageRoot, entry.path), entry.mode);
    utimesSync(join(stageRoot, entry.path), new Date(), new Date(entry.mtime));
  }

  chmodSync(stageRoot, statSync(sourceRoot).mode & 0o7777);
  syncFolder(stageRoot);

  return { root: stageRoot, source: sourceRoot, writtenAt: new Date().toISOString(), entries };
}

/** SHA-256 of a file on disk, streamed so a big blob costs one pass. */
async function sha256OfFile(path: string): Promise<string> {
  const hasher = createHash("sha256");
  const buffer = Buffer.allocUnsafe(DEFAULT_CHUNK_SIZE);
  const fd = openSync(path, "r");
  try {
    for (;;) {
      const read = readSync(fd, buffer, 0, buffer.byteLength, null);
      if (read === 0) break;
      hasher.update(read === buffer.byteLength ? buffer : buffer.subarray(0, read));
    }
  } finally {
    closeSync(fd);
  }
  return hasher.digest("hex");
}

function describeKind(st: { isFIFO(): boolean; isSocket(): boolean; isCharacterDevice(): boolean; isBlockDevice(): boolean }): string {
  if (st.isFIFO()) return "fifo";
  if (st.isSocket()) return "socket";
  if (st.isCharacterDevice()) return "character device";
  if (st.isBlockDevice()) return "block device";
  return "special file";
}

/** Checks a folder against a manifest and returns every mismatch: a missing
 * path, an extra one, a wrong kind (file, folder or link swapped), a link
 * whose target changed, a size that moved, or a hash that changed. An empty
 * array means the folder matches. */
export async function verifyAgainstManifest(dir: string, manifest: CopyManifest): Promise<ManifestMismatch[]> {
  const root = resolve(dir);
  const mismatches: ManifestMismatch[] = [];
  const seen = new Set<string>();

  for (const entry of manifest.entries) {
    seen.add(entry.path);
    const full = join(root, ...entry.path.split("/"));
    let st: ReturnType<typeof lstatSync>;
    try {
      st = lstatSync(full);
    } catch {
      mismatches.push({ path: entry.path, reason: "missing" });
      continue;
    }
    if (entry.kind === "symlink") {
      if (!st.isSymbolicLink()) {
        mismatches.push({ path: entry.path, reason: "kind", expected: 0, found: st.size });
        continue;
      }
      if (readlinkSync(full) !== entry.link) {
        mismatches.push({ path: entry.path, reason: "link", expectedSha256: entry.sha256, foundSha256: readlinkSync(full) });
      }
      continue;
    }
    if (entry.kind === "dir") {
      if (!st.isDirectory()) mismatches.push({ path: entry.path, reason: "kind", expected: 0, found: st.size });
      continue;
    }
    if (!st.isFile()) {
      mismatches.push({ path: entry.path, reason: "kind", expected: entry.size, found: 0 });
      continue;
    }
    if (st.size !== entry.size) {
      mismatches.push({ path: entry.path, reason: "size", expected: entry.size, found: st.size });
      continue;
    }
    const found = await sha256OfFile(full);
    if (found !== entry.sha256) {
      mismatches.push({ path: entry.path, reason: "hash", expectedSha256: entry.sha256, foundSha256: found });
    }
  }

  // Anything on disk that the manifest never wrote.
  const walk = (folder: string): void => {
    for (const name of readdirSync(folder)) {
      const full = join(folder, name);
      const rel = toManifestPath(root, full);
      if (!seen.has(rel)) mismatches.push({ path: rel, reason: "extra" });
      if (lstatSync(full).isDirectory()) walk(full);
    }
  };
  if (existsSync(root)) walk(root);

  return mismatches;
}
