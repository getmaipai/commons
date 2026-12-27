import fs from "node:fs";
import path from "node:path";

// Shell commands that write files: the edit and write tools are the only way to change files.
const SHELL_WRITE_MSG = "Do not change files from the shell (sed -i, perl -i, tee, dd, patch, rsync, install, > or >> redirects, heredocs, or a script in /tmp that writes). Use the edit or write tool so the checks run (this includes python, node or bun one-liners that write files). cp and mv are allowed inside the workspace only, one per command, with plain unquoted paths, no .. and nothing under .git; a recursive copy uses -R and needs a target that does not exist yet. Writing under /tmp is fine.";
const INTERP = /\b(python3?|node|bun|deno|ruby)\b/;
const INTERP_WRITE = /(write_text|write_bytes|open\([^)]*['"][wax]\+?['"]|writeFile|appendFile|Bun\.write|fs\.(write|append|rm|unlink|rename|copy)|shutil\.(copy|move|rmtree)|os\.(remove|rename|unlink)|File\.write)/;
const COPY_CMDS = new Set(["cp", "mv", "patch", "rsync", "install", "ln", "truncate"]);
const SCRIPT_RUN = /^(?:(?:bash|sh|zsh|python3?|node|bun|deno|ruby|perl)\s+)?(\/tmp\/[^\s"'<>|;&]+)/;
// The one command shape that may change the workspace from the shell: a single plain cp or mv.
// Anything the guard cannot read exactly as the shell will (quotes, globs, variables, chaining) is refused.
const PLAIN_TOKEN = /^[A-Za-z0-9_.\/@%+=:,-]+$/;
const PLAIN_FLAGS = { cp: /^-[Rfpavn]+$/, mv: /^-[fnv]+$/ };

// The path with every symlink followed, for a path that may not exist yet; null when it cannot be known.
function realTarget(abs) {
  try { return fs.realpathSync(abs); } catch (e) { if (e.code !== "ENOENT") return null; }
  try { fs.lstatSync(abs); return null; } catch (e) { if (e.code !== "ENOENT") return null; }
  const parent = path.dirname(abs);
  if (parent === abs) return null;
  const real = realTarget(parent);
  return real && path.join(real, path.basename(abs));
}

function workspaceCopy(cmd, workspace) {
  if (!workspace || /[\n\r]/.test(cmd)) return false;
  const [head, ...rest] = cmd.trim().split(/[ \t]+/);
  if (!Object.hasOwn(PLAIN_FLAGS, head) || !rest.every((t) => PLAIN_TOKEN.test(t))) return false;
  const operands = [];
  let flags = "", options = true;
  for (const t of rest) {
    if (options && t === "--") options = false;
    else if (options && t.startsWith("-")) { if (!PLAIN_FLAGS[head].test(t)) return false; flags += t; }
    else operands.push(t);
  }
  if (operands.length < 2) return false;
  let root;
  try { root = fs.realpathSync(workspace); } catch { return false; }
  if (root === path.parse(root).root) return false;
  const inside = (p, allowRoot = false) => {
    if (p.split("/").includes("..")) return false;
    const real = realTarget(path.resolve(root, p));
    if (!real || (real === root ? !allowRoot : !real.startsWith(root + path.sep))) return false;
    return !path.relative(root, real).toLowerCase().split(path.sep).includes(".git");
  };
  const dest = operands.pop();
  if (!operands.every((p) => inside(p)) || !inside(dest, true)) return false;
  const stat = fs.statSync(path.resolve(root, dest), { throwIfNoEntry: false });
  // A recursive copy into an existing folder writes through whatever links already sit in it.
  if (/[Ra]/.test(flags)) return operands.length === 1 && !stat;
  if (!stat?.isDirectory()) return operands.length === 1;
  return operands.every((p) => inside(path.join(dest, path.basename(p))));
}

// Outside the workspace allowance, a cp or mv passes only into /tmp or /dev, with arguments the guard can read.
function scratchCopy(head, toks) {
  const rest = toks.join(" ").replace(/(^| )\d?>>? ?\/dev\/null(?= |$)/g, "").split(" ").filter(Boolean);
  if (rest.some((t) => /^--target/.test(t) || /^-[a-zA-Z]*t/.test(t))) return false;
  const args = rest.filter((t) => !t.startsWith("-"));
  if (args.length < 2 || !args.every((a) => PLAIN_TOKEN.test(a) && !a.split("/").includes(".."))) return false;
  const dest = args.pop();
  // Moving removes the source, so it may not name anything elsewhere on the machine.
  if (head === "mv" && args.some((a) => a.startsWith("/") && !a.startsWith("/tmp/") && !a.startsWith("/dev/"))) return false;
  if (!dest.startsWith("/tmp/") && !dest.startsWith("/dev/")) return false;
  // A link already under /tmp must not carry the write somewhere else.
  const scratch = (p) => { const real = realTarget(p); return !!real && [realTarget("/tmp") + "/", "/dev/"].some((d) => real.startsWith(d)); };
  if (!scratch(dest)) return dest === "/tmp/";
  if (!fs.statSync(dest, { throwIfNoEntry: false })?.isDirectory()) return true;
  return args.every((a) => scratch(path.join(dest, path.basename(a))));
}

// With commands allowed and writes not, approval.mjs would pass a cp or mv unasked, so it stays refused.
function writesNeedAsking() {
  const value = process.env.MAIPAI_APPROVAL;
  if (value === undefined) return false;
  try { const c = JSON.parse(value); return c.allowCommands === true && c.allowWrites !== true; } catch { return true; }
}

function segmentWrites(seg, readFile) {
  const toks = seg.trim().split(/\s+/).filter(Boolean);
  while (toks.length && /^[A-Za-z_][A-Za-z0-9_]*=/.test(toks[0])) toks.shift();
  if (!toks.length) return false;
  if (["sudo", "command", "env"].includes(toks[0])) toks.shift();
  const head = toks[0].replace(/^.*\//, "");
  if (COPY_CMDS.has(head) && (toks[0] === head || /^(\/usr)?(\/local)?\/s?bin\//.test(toks[0]))) {
    const args = toks.slice(1).filter((t) => !t.startsWith("-") && !/^[<>]/.test(t));
    if (head === "patch" || head === "truncate") return true;
    const last = args[args.length - 1] || "";
    if (head === "cp" || head === "mv") return !scratchCopy(head, toks.slice(1));
    if (args.some((a) => a.split("/").includes("..")) || (head !== "rsync" && toks.some((t) => t.startsWith("--target") || /^-[a-zA-Z]*t/.test(t)))) return true;
    return !(last.startsWith("/tmp/") || last.startsWith("/dev/"));
  }
  const m = SCRIPT_RUN.exec(seg.trim());
  if (m) {
    let text;
    try { text = readFile(m[1]); } catch { return true; }
    return INTERP_WRITE.test(text) || shellWrites(text, readFile);
  }
  return false;
}
export function shellWrites(cmd, readFile = (f) => fs.readFileSync(f, "utf8").slice(0, 200000), workspace) {
  const raw = String(cmd);
  if (workspaceCopy(raw, workspace)) return false;
  const flat = raw.replace(/"(?:[^"\\]|\\.)*"|'[^']*'/g, '""');
  for (const seg of flat.split(/&&|\|\||;|\||\n/)) if (segmentWrites(seg, readFile)) return true;
  if (INTERP.test(String(cmd)) && INTERP_WRITE.test(String(cmd)) && !/^\s*(bun|node)\s+(test|run|x)\b/.test(String(cmd))) return true;
  const c = String(cmd).replace(/"(?:[^"\\]|\\.)*"|'[^']*'/g, '""').replace(/\d?>&\d/g, "").replace(/\d?>>?\s*\/dev\/null/g, "");
  if (/\bsed\s+(-[a-zA-Z]*i|--in-place)/.test(c) || /\bperl\s+-[a-zA-Z]*i/.test(c) || /(^|[|;&\s])tee\b/.test(c) || /\bdd\b[^|;]*\bof=/.test(c)) return true;
  const m = /(?:^|\s)\d?>>?\s*([^\s&|;>]+)/.exec(c);
  return !!(m && !m[1].startsWith("/tmp/") && !m[1].startsWith("/dev/") && m[1] !== '""');
}

// Git writes are blocked; status, diff and log remain readable. Opt in only to local commit/add.
const GIT_WRITE = /\bgit\s+(-C\s+\S+\s+)?(commit|add|push|reset|checkout|restore|stash|rebase|merge|rm|mv|tag|clean|cherry-pick|am|apply|pull|fetch|remote|config|worktree|update-index|branch\s+-[dDmM]|switch|revert)\b/;
export function gitWrite(cmd, allowCommit = false) {
  const raw = String(cmd);
  if (!GIT_WRITE.test(raw)) return false;
  return !(allowCommit && /\bgit\s+(?:-C\s+\S+\s+)?(?:commit|add)\b/.test(raw) && !/\bgit\s+(?:-C\s+\S+\s+)?(?:push|reset|checkout|restore|stash|rebase|merge|rm|mv|tag|clean|cherry-pick|am|apply|pull|fetch|remote|config|worktree|update-index|branch\s+-[dDmM]|switch|revert)\b/.test(raw));
}
export { SHELL_WRITE_MSG };
// One turn's limits. A long coding task stays well under the budget; a loop does not.
const MAX_STEPS = 200;
// The same call this many times in a row, with nothing else between, is a loop. Edit and test cycles reset it.
const MAX_REPEATS = 6;

export default function (pi) {
  let steps = 0, last = "", repeats = 0, stopped = "", copying = "";
  const refused = new Map();
  const set = process.env.MAIPAI_GUARD_MAX_STEPS;
  // 0 turns the budget off; an unset or unreadable value keeps the default.
  const max = set && Number.isFinite(Number(set)) ? Number(set) : MAX_STEPS;
  // Pi ends a run only when every call in a batch asks it to, so once stopped every later call is refused too.
  const stop = (reason) => ({ block: true, terminate: true, reason: (stopped = reason) });
  // A new message from the person starts a new turn, including one queued while the agent was working.
  pi.on("message_start", async (event) => {
    if (event.message?.role !== "user") return;
    steps = 0; last = ""; repeats = 0; stopped = ""; refused.clear(); copying = "";
  });
  pi.on("tool_execution_end", async (event) => { if (event.toolCallId === copying) copying = ""; });
  pi.on("tool_call", async (event, ctx) => {
    if (stopped) return stop(stopped);
    steps++;
    if (max > 0 && steps > max) return stop(`Step budget of ${max} exceeded. Stop and report what is left.`);
    const key = `${event.toolName}|${JSON.stringify(event.input || {})}`;
    repeats = key === last ? repeats + 1 : 1;
    last = key;
    if (repeats >= MAX_REPEATS) return stop(`The same call was made ${MAX_REPEATS} times in a row. Stop and report it.`);
    const refuse = (reason) => {
      const count = (refused.get(key) || 0) + 1;
      refused.set(key, count);
      return count >= 3 ? stop(`${reason} This same call has now been refused 3 times. Stop and report it.`) : { block: true, reason };
    };
    if (event.toolName !== "bash") return undefined;
    const cmd = String(event.input?.command || "");
    const workspace = writesNeedAsking() ? undefined : ctx?.cwd || process.cwd();
    if (shellWrites(cmd, undefined, workspace)) return refuse(SHELL_WRITE_MSG);
    if (gitWrite(cmd, process.env.MAIPAI_GUARD_ALLOW_COMMIT === "1")) return refuse("Git writes are not allowed in this run. Leave changes in the working tree; the dispatcher commits.");
    // Calls in one batch are all checked before any runs, so a second copy would be checked against stale files.
    if (workspaceCopy(cmd, workspace)) {
      if (copying) return { block: true, reason: "One cp or mv at a time. Send this one after the other has finished." };
      copying = event.toolCallId || key;
    }
    return undefined;
  });
}
