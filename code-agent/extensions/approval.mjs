import path from "node:path";
import { execFileSync } from "node:child_process";
import { closeSync, fstatSync, lstatSync, openSync, readdirSync, readFileSync, realpathSync, constants } from "node:fs";

// What the person is shown of one change. Anything that does not fit these limits is reported as not whole (`complete: false`), and Home then offers no Allow.
const TEXT_LIMIT = 20_000;
const FILE_LIMIT = 2_000;
const UNSAVED_LIMIT = 100;

/** The text a write would replace; "" for a new file, null when it cannot be shown (not a plain text file, or too long). */
function currentText(file) {
  let fd;
  try { fd = openSync(file, constants.O_RDONLY | constants.O_NONBLOCK); }
  catch (error) { return error?.code === "ENOENT" ? "" : null; }
  try {
    const stat = fstatSync(fd);
    if (!stat.isFile() || stat.size > TEXT_LIMIT * 4) return null;
    const text = readFileSync(fd, "utf8");
    return text.includes("\u0000") || text.includes("\uFFFD") ? null : text;
  } catch { return null; } finally { closeSync(fd); }
}
const whole = (kind, edits) => edits.reduce((n, e) => n + e.before.length + e.after.length, 0) <= TEXT_LIMIT ? { kind, complete: true, edits } : { kind, complete: false };
function fileChange(toolName, input, file) {
  if (toolName === "write") {
    const before = currentText(file);
    return before === null || typeof input.content !== "string" ? { kind: "write", complete: false } : whole("write", [{ before, after: input.content }]);
  }
  const list = Array.isArray(input.edits) ? input.edits : [input];
  return list.length && list.every((e) => typeof e?.oldText === "string" && typeof e?.newText === "string")
    ? whole("edit", list.map((e) => ({ before: e.oldText, after: e.newText }))) : { kind: "edit", complete: false };
}

const DELETES = /(^|[\s;&|(`'"/\\])(rm|rmdir|unlink|shred)($|[\s;&|)`'"])|\s-delete($|\s)|\bgit\b[^;&|]*\sclean($|\s)/;
/** The words of one plain command, or null when the shell could make something else of it (variables, pipes, several commands, escapes). */
function plainWords(command) {
  const words = []; let word = null; let quote = null; let glob = false;
  const push = () => { if (word !== null) words.push({ text: word, glob }); word = null; glob = false; };
  for (const ch of command.trim()) {
    if (quote) {
      if (ch === quote) quote = null;
      else if (quote === '"' && "$`\\".includes(ch)) return null;
      else word += ch;
    } else if (ch === '"' || ch === "'") { quote = ch; word ??= ""; }
    else if (ch === " " || ch === "\t") push();
    else if (";&|<>()$`\\{}\n\r#~".includes(ch)) return null;
    else { if ("*?[".includes(ch)) glob = true; word = (word ?? "") + ch; }
  }
  if (quote) return null;
  push();
  return words;
}
/** The names a pattern stands for, the way the shell reads it: only the last part may hold * or ?, and a leading dot is never matched by them. */
function expand(cwd, word) {
  if (!word.glob) return [path.resolve(cwd, word.text)];
  const dir = path.dirname(word.text); const base = path.basename(word.text);
  if (/[*?[]/.test(dir) || base.includes("[")) return null;
  const match = new RegExp(`^${base.replace(/[.+^${}()|\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".")}$`, "s");
  return readdirSync(path.resolve(cwd, dir)).filter((name) => (base.startsWith(".") || !name.startsWith(".")) && match.test(name)).map((name) => path.resolve(cwd, dir, name));
}
function filesUnder(target, out) {
  let stat;
  try { stat = lstatSync(target); } catch (error) { if (error?.code === "ENOENT") return true; throw error; }
  if (!stat.isDirectory()) { out.add(target); return out.size <= FILE_LIMIT; }
  // A repository folder holds saved history too, which a file list does not show.
  if (path.basename(target) === ".git") return false;
  return readdirSync(target).every((name) => filesUnder(path.join(target, name), out));
}
/** The files git holds exactly as they are on disk; everything else under `dir` is unsaved. Outside a repository nothing is saved. */
function savedFiles(dir) {
  const git = (...args) => execFileSync("git", ["-c", "core.fsmonitor=false", "-c", "core.quotePath=false", ...args], { cwd: dir, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: 10_000, maxBuffer: 16 * 1024 * 1024 });
  try {
    const root = git("rev-parse", "--show-toplevel").trim();
    const listed = (...args) => git("-C", root, ...args).split("\0").filter(Boolean).map((name) => path.join(root, name));
    const dirty = new Set([...listed("diff", "--name-only", "-z", "--no-renames", "--no-ext-diff", "--no-textconv", "HEAD"), ...listed("diff", "--name-only", "-z", "--cached", "--no-renames", "--no-ext-diff", "--no-textconv")]);
    return new Set(listed("ls-files", "-z").filter((file) => !dirty.has(file)));
  } catch { return new Set(); }
}
/** For a command that deletes: how many files go and which of them are unsaved. Undefined for a command that deletes nothing. */
function deleteChange(command, cwd) {
  if (!DELETES.test(command)) return undefined;
  const partial = { kind: "delete", complete: false };
  const words = plainWords(command);
  if (!words || !["rm", "rmdir", "unlink"].includes(words[0]?.text)) return partial;
  try {
    const targets = []; let options = true;
    for (const word of words.slice(1)) {
      if (options && word.text === "--") { options = false; continue; }
      if (options && word.text.startsWith("-") && word.text.length > 1) continue;
      const found = expand(cwd, word);
      if (!found) return partial;
      targets.push(...found);
    }
    const files = new Set();
    if (!targets.every((target) => filesUnder(target, files))) return partial;
    const real = [...files];
    const saved = new Map();
    const unsaved = real.filter((file) => {
      const dir = path.dirname(file);
      if (!saved.has(dir)) saved.set(dir, savedFiles(dir));
      return !saved.get(dir).has(path.join(realpathSync(dir), path.basename(file)));
    }).map((file) => path.relative(cwd, file) || file).sort();
    return unsaved.length > UNSAVED_LIMIT ? partial : { kind: "delete", complete: true, count: real.length, unsaved };
  } catch { return partial; }
}

const refused = (instead) => ({ block: true, reason: instead ? `The person did not allow that action. They asked you to do this instead: ${instead}` : "The person did not allow that action. Do not try it again." });

/** Holds this very call while Home asks the person. Undefined lets it run; null means Home could not be asked, so the older blocked-and-rerun way is used. */
async function waitForHome(ask, ctx) {
  const url = process.env.MAIPAI_GATEWAY_URL; const key = process.env.MAIPAI_KEY;
  if (!url || !key) return null;
  let failures = 0;
  while (!ctx.signal?.aborted) {
    // A silent command stream can be closed under us while a person thinks, so say that we are still here.
    process.stderr.write("maipai: waiting for an answer\n");
    try {
      const response = await fetch(`${url}/approvals`, { method: "POST", headers: { authorization: `Bearer ${key}`, "content-type": "application/json" }, body: JSON.stringify(ask), signal: AbortSignal.any([AbortSignal.timeout(60_000), ...(ctx.signal ? [ctx.signal] : [])]) });
      if (response.status >= 400 && response.status < 500) return null;
      if (!response.ok) throw new Error("not ok");
      const reply = await response.json();
      failures = 0;
      if (reply.state === "answered") return reply.answer === "allow" ? undefined : refused(typeof reply.instead === "string" ? reply.instead : "");
    } catch {
      if (++failures > 5) return null;
      await new Promise((resolve) => setTimeout(resolve, 1_000));
    }
  }
  return refused("");
}

function parseConfig() {
  const value = process.env.MAIPAI_APPROVAL;
  if (value === undefined) return { disabled: true };
  try {
    const config = JSON.parse(value);
    if (!config || !["ask", "auto_edit", "plan"].includes(config.mode) || typeof config.allowWrites !== "boolean" || typeof config.allowCommands !== "boolean" || !Array.isArray(config.grants)) throw new Error("invalid approval configuration");
    for (const grant of config.grants) {
      if (!grant || !["bash", "write", "edit"].includes(grant.tool) || typeof grant.key !== "string") throw new Error("invalid approval grant");
    }
    return config;
  } catch { return { invalid: true }; }
}
export default function (pi) {
  const config = parseConfig();
  if (config.disabled) return;
  if (config.mode !== "plan") pi.registerTool({
    name: "start_local_helper",
    label: "Start local helper",
    description: "Ask Home to start a separate local coding helper for a focused task, then wait for its answer.",
    parameters: { type: "object", properties: { brief: { type: "string", minLength: 1, maxLength: 20000 }, title: { type: "string", minLength: 1, maxLength: 120 } }, required: ["brief"], additionalProperties: false },
    execute: async (_id, input) => ({ content: [{ type: "text", text: JSON.stringify({ type: "helper_request", marker: "MAIPAI_START_HELPER", brief: input.brief.trim(), ...(input.title?.trim() ? { title: input.title.trim() } : {}) }) }] }),
  });
  const grants = [...(config.grants || [])];
  pi.on("tool_call", async (event, ctx) => {
    if (!["bash", "write", "edit"].includes(event.toolName)) return undefined;
    const input = event.input || {};
    const action = event.toolName === "bash"
      ? { tool: "bash", command: String(input.command || "") }
      : { tool: event.toolName, path: path.resolve(ctx.cwd, String(input.path || "")) };
    const block = (reason) => ({ block: true, terminate: true, reason });
    if (config.invalid) return block("Invalid MAIPAI_APPROVAL configuration. All actions are blocked.");
    if (config.mode === "plan") return block("Plan mode blocks commands and writes.");
    if (action.tool === "bash" && config.allowCommands) return undefined;
    if (action.tool !== "bash" && config.allowWrites) return undefined;
    const index = grants.findIndex((grant) => grant.tool === action.tool && grant.key === (action.command ?? action.path));
    if (index >= 0) { grants.splice(index, 1); return undefined; }
    // A person at the screen (the agent's own terminal interface) answers there; with no screen to ask on, the action stays blocked.
    if (config.interactive) {
      if (ctx.hasUI && await ctx.ui.confirm(action.tool === "bash" ? "Run this command?" : "Change this file?", action.command ?? action.path)) return undefined;
      return { block: true, reason: "The person did not allow that action. Do not try it again." };
    }
    const payload = action.tool === "bash" ? { tool: action.tool, command: action.command } : { tool: action.tool, path: action.path };
    if (config.wait) {
      const change = action.tool === "bash" ? deleteChange(action.command, ctx.cwd) : fileChange(event.toolName, input, action.path);
      const answer = await waitForHome({ id: `${event.toolCallId ?? "call"}-${Math.random().toString(36).slice(2, 10)}`, ...payload, ...(change ? { change } : {}) }, ctx);
      if (answer !== null) return answer;
    }
    return block("MAIPAI_NEEDS_APPROVAL " + JSON.stringify(payload));
  });
}
