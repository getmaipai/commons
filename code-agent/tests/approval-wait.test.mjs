import { afterEach, expect, test } from "bun:test";
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import setup from "../extensions/approval.mjs";

const saved = { ...process.env };
const dirs = [];
let server;
afterEach(() => {
  server?.stop(true); server = undefined;
  for (const key of ["MAIPAI_APPROVAL", "MAIPAI_GATEWAY_URL", "MAIPAI_KEY"]) { if (saved[key] === undefined) delete process.env[key]; else process.env[key] = saved[key]; }
  while (dirs.length) rmSync(dirs.pop(), { recursive: true, force: true });
});
function harness(replies) {
  const asked = [];
  server = Bun.serve({ port: 0, async fetch(req) {
    asked.push({ path: new URL(req.url).pathname, auth: req.headers.get("authorization"), body: await req.json() });
    const next = replies.length > 1 ? replies.shift() : replies[0];
    return new Response(JSON.stringify(next.body ?? next), { status: next.status ?? 200 });
  } });
  process.env.MAIPAI_GATEWAY_URL = `http://127.0.0.1:${server.port}/code/v1`;
  process.env.MAIPAI_KEY = "test-key";
  process.env.MAIPAI_APPROVAL = JSON.stringify({ mode: "ask", wait: true, allowWrites: false, allowCommands: false, grants: [] });
  const hooks = {}; setup({ on: (event, fn) => { hooks[event] = fn; }, registerTool: () => {} });
  return { call: hooks.tool_call, asked };
}
const work = () => { const dir = mkdtempSync(path.join(tmpdir(), "approval-")); dirs.push(dir); return dir; };
const run = (command) => ({ toolName: "bash", toolCallId: "c1", input: { command } });

test("waits through pending replies and lets the same call through", async () => {
  const { call, asked } = harness([{ state: "pending" }, { state: "answered", answer: "allow" }]);
  expect(await call(run("make build"), { cwd: "/workspace" })).toBeUndefined();
  expect(asked.map((a) => a.path)).toEqual(["/code/v1/approvals", "/code/v1/approvals"]);
  expect(asked[0].auth).toBe("Bearer test-key");
  expect(asked[0].body).toMatchObject({ tool: "bash", command: "make build" });
  expect(asked[1].body.id).toBe(asked[0].body.id);
});

test("a no blocks without ending the run and carries the person's words", async () => {
  const { call } = harness([{ state: "answered", answer: "deny", instead: "use bun instead" }]);
  const result = await call(run("npm i"), { cwd: "/workspace" });
  expect(result.block).toBe(true);
  expect(result.terminate).toBeUndefined();
  expect(result.reason).toContain("use bun instead");
});

test("when Home cannot be asked the old blocked marker comes back", async () => {
  const { call } = harness([{ status: 409, body: {} }]);
  const result = await call(run("make"), { cwd: "/workspace" });
  expect(result).toMatchObject({ block: true, terminate: true });
  expect(result.reason).toStartWith("MAIPAI_NEEDS_APPROVAL ");
});

test("an edit sends old and new text", async () => {
  const dir = work(); writeFileSync(path.join(dir, "a.txt"), "one\ntwo\n");
  const { call, asked } = harness([{ state: "answered", answer: "allow" }]);
  await call({ toolName: "edit", toolCallId: "e", input: { path: "a.txt", edits: [{ oldText: "two", newText: "three" }] } }, { cwd: dir });
  expect(asked[0].body.change).toEqual({ kind: "edit", complete: true, edits: [{ before: "two", after: "three" }] });
});

test("an overwrite sends the old and the new file, a text too long is not whole", async () => {
  const dir = work(); writeFileSync(path.join(dir, "a.txt"), "old");
  const { call, asked } = harness([{ state: "answered", answer: "allow" }]);
  await call({ toolName: "write", input: { path: "a.txt", content: "new" } }, { cwd: dir });
  expect(asked[0].body.change).toEqual({ kind: "write", complete: true, edits: [{ before: "old", after: "new" }] });
  await call({ toolName: "write", input: { path: "b.txt", content: "x".repeat(40_000) } }, { cwd: dir });
  expect(asked[1].body.change.complete).toBe(false);
});

test("a delete sends the file count and the unsaved files", async () => {
  const dir = work();
  const git = (...args) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.com", ...args], { cwd: dir });
  git("init", "-q"); mkdirSync(path.join(dir, "d"));
  writeFileSync(path.join(dir, "d", "saved.txt"), "s"); git("add", "."); git("commit", "-qm", "c");
  writeFileSync(path.join(dir, "d", "new.txt"), "n");
  const { call, asked } = harness([{ state: "answered", answer: "allow" }]);
  await call(run("rm -rf d"), { cwd: dir });
  expect(asked[0].body.change).toEqual({ kind: "delete", complete: true, count: 2, unsaved: ["d/new.txt"] });
});

test("a delete that cannot be listed is not whole", async () => {
  const { call, asked } = harness([{ state: "answered", answer: "deny" }]);
  for (const command of ["rm -rf $DIR", "find . -delete", "ls | xargs rm", "git clean -fdx", "cd x && rm a"]) await call(run(command), { cwd: work() });
  expect(asked.map((a) => a.body.change)).toEqual(Array(5).fill({ kind: "delete", complete: false }));
});
