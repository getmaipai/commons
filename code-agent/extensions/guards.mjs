import fs from "node:fs";

// Shell commands that write files: the edit and write tools are the only way to change files.
const SHELL_WRITE_MSG = "Do not change files from the shell (sed -i, perl -i, tee, dd, cp, mv, patch, rsync, install, > or >> redirects, heredocs, or a script in /tmp that writes). Use the edit or write tool so the checks run (this includes python, node or bun one-liners that write files). Writing under /tmp is fine.";
const INTERP = /\b(python3?|node|bun|deno|ruby)\b/;
const INTERP_WRITE = /(write_text|write_bytes|open\([^)]*['"][wax]\+?['"]|writeFile|appendFile|Bun\.write|fs\.(write|append|rm|unlink|rename|copy)|shutil\.(copy|move|rmtree)|os\.(remove|rename|unlink)|File\.write)/;
const COPY_CMDS = new Set(["cp", "mv", "patch", "rsync", "install", "ln", "truncate"]);
const ALWAYS_WRITE = new Set(["rm", "rmdir", "unlink", "touch", "mkdir", "chmod", "chown"]);
const SCRIPT_RUN = /^(?:(?:bash|sh|zsh|python3?|node|bun|deno|ruby|perl)\s+)?(\/tmp\/[^\s"'<>|;&]+)/;
function segmentWrites(seg, readFile) {
  const toks = seg.trim().split(/\s+/).filter(Boolean);
  while (toks.length && /^[A-Za-z_][A-Za-z0-9_]*=/.test(toks[0])) toks.shift();
  if (!toks.length) return false;
  if (["sudo", "command", "env"].includes(toks[0])) toks.shift();
  const head = toks[0].replace(/^.*\//, "");
  if (ALWAYS_WRITE.has(head)) return true;
  if (head === "find" && toks.some((t) => t === "-delete" || t === "-exec" || t === "-execdir" || t === "-ok")) return true;
  if (head === "xargs" && toks.slice(1).some((t) => ALWAYS_WRITE.has(t) || COPY_CMDS.has(t))) return true;
  if (COPY_CMDS.has(head) && toks[0] === head) {
    const args = toks.slice(1).filter((t) => !t.startsWith("-") && !/^[<>]/.test(t));
    if (head === "patch" || head === "truncate") return true;
    const last = args[args.length - 1] || "";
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
export function shellWrites(cmd, readFile = (f) => fs.readFileSync(f, "utf8").slice(0, 200000)) {
  const raw = String(cmd);
  const flat = raw.replace(/"(?:[^"\\]|\\.)*"|'[^']*'/g, '""');
  for (const seg of flat.split(/&&|\|\||;|\||\n/)) if (segmentWrites(seg, readFile)) return true;
  if (INTERP.test(String(cmd)) && INTERP_WRITE.test(String(cmd)) && !/^\s*(bun|node)\s+(test|run|x)\b/.test(String(cmd))) return true;
  const c = String(cmd).replace(/"(?:[^"\\]|\\.)*"|'[^']*'/g, '""').replace(/\d?>&\d/g, "").replace(/\d?>>?\s*\/dev\/null/g, "");
  if (/\bsed\s+(-[a-zA-Z]*i|--in-place)/.test(c) || /\bperl\s+-[a-zA-Z]*i/.test(c) || /(^|[|;&\s])tee\b/.test(c) || /\bdd\b[^|;]*\bof=/.test(c)) return true;
  const m = /(?:^|\s)\d?>>?\s*([^\s&|;>]+)/.exec(c);
  return !!(m && !m[1].startsWith("/tmp/") && !m[1].startsWith("/dev/") && m[1] !== '""');
}

// Git writes are blocked; status, diff and log remain readable. Opt in only to local commit/add.
// Global options git accepts before the subcommand (-c k=v, -C p, --git-dir=x, --no-pager, ...).
const GIT_OPTS = String.raw`(?:(?:-C|-c|--git-dir|--work-tree|--namespace)(?:\s+|=)\S+\s+|--[a-z][a-z-]*\s+)*`;
const GIT_WRITE_SUB = String.raw`(?:push|reset|checkout|restore|stash|rebase|merge|rm|mv|tag|clean|cherry-pick|am|apply|pull|fetch|remote|config|worktree|update-index|branch\s+-[dDmM]|switch|revert)\b`;
const GIT_WRITE = new RegExp(String.raw`\bgit\s+${GIT_OPTS}(?:commit\b|add\b|${GIT_WRITE_SUB.slice(3)}`);
const GIT_COMMIT = new RegExp(String.raw`\bgit\s+${GIT_OPTS}(?:commit|add)\b`);
const GIT_OTHER = new RegExp(String.raw`\bgit\s+${GIT_OPTS}${GIT_WRITE_SUB}`);
export function gitWrite(cmd, allowCommit = false) {
  const raw = String(cmd);
  if (!GIT_WRITE.test(raw)) return false;
  return !(allowCommit && GIT_COMMIT.test(raw) && !GIT_OTHER.test(raw));
}
export { SHELL_WRITE_MSG };
export default function (pi) {
  let steps = 0;
  const calls = new Map();
  const max = process.env.MAIPAI_GUARD_MAX_STEPS === undefined ? 0 : Number(process.env.MAIPAI_GUARD_MAX_STEPS);
  pi.on("tool_call", async (event) => {
    steps++;
    if (Number.isFinite(max) && max > 0 && steps > max) return { block: true, terminate: true, reason: `Step budget of ${max} exceeded.` };
    // Only refused calls count: running the same test command again is normal work.
    const refuse = (reason) => {
      const key = `${event.toolName}|${JSON.stringify(event.input || {})}`;
      const count = (calls.get(key) || 0) + 1;
      calls.set(key, count);
      return count >= 3 ? { block: true, terminate: true, reason: `${reason} This same call has now been refused 3 times. Stop and report it.` } : { block: true, reason };
    };
    if (event.toolName !== "bash") return undefined;
    const cmd = String(event.input?.command || "");
    if (shellWrites(cmd)) return refuse(SHELL_WRITE_MSG);
    if (gitWrite(cmd, process.env.MAIPAI_GUARD_ALLOW_COMMIT === "1")) return refuse("Git writes are not allowed in this run. Leave changes in the working tree; the dispatcher commits.");
    return undefined;
  });
}
