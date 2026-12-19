import { expect, test } from "bun:test";
import { existsSync } from "node:fs";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import setup from "../extensions/subagent.mjs";

const PI = process.env.HARNESS_PI || `${process.env.HOME}/.local/share/harness-trial/pi/node_modules/.bin/pi`;
const EXTENSION = join(import.meta.dir, "../extensions/subagent.mjs");

/** A fake model: the parent (offered `subagent`) makes the calls in turn, a child answers in words. */
function fakeModel(calls) {
  const requests = []; let n = 0;
  const server = Bun.serve({ hostname: "127.0.0.1", port: 0, async fetch(req) {
    const body = await req.json(); const tools = (body.tools ?? []).map((t) => t.function.name); requests.push(tools);
    const call = tools.includes("subagent") ? calls[n++] : null;
    const delta = call ? { role: "assistant", tool_calls: [{ index: 0, id: `call-${n}`, type: "function", function: { name: "subagent", arguments: JSON.stringify(call) } }] } : { role: "assistant", content: tools.includes("subagent") ? "Done." : "Helper answer" };
    const chunk = (d, finish) => `data: ${JSON.stringify({ id: "c", object: "chat.completion.chunk", created: 1, model: "fixture", choices: [{ index: 0, delta: d, finish_reason: finish }], ...(finish ? { usage: { prompt_tokens: 7, completion_tokens: 2, total_tokens: 9 } } : {}) })}\n\n`;
    return new Response(chunk(delta, null) + chunk({}, call ? "tool_calls" : "stop") + "data: [DONE]\n\n", { headers: { "content-type": "text/event-stream" } });
  } });
  return { server, requests };
}

async function runParent(calls, env = {}) {
  const dir = await mkdtemp(join(tmpdir(), "pi-subagent-"));
  const { server, requests } = fakeModel(calls);
  try {
    await writeFile(join(dir, "models.json"), JSON.stringify({ providers: { fixture: { baseUrl: `http://127.0.0.1:${server.port}/v1`, api: "openai-completions", apiKey: "fake", models: [{ id: "fixture", name: "Fixture", contextWindow: 8192, maxTokens: 1024 }] } } }));
    const proc = Bun.spawn([PI, "--mode", "json", "--no-session", "--no-extensions", "--no-skills", "--no-mcp", "--no-context-files", "-e", EXTENSION, "--provider", "fixture", "--model", "fixture", "--tools", "read,grep,ls,subagent", "--", "go"], { cwd: dir, env: { ...process.env, PI_CODING_AGENT_DIR: dir, PI_OFFLINE: "1", ...env }, stdin: "ignore", stdout: "pipe", stderr: "pipe" });
    const stdout = await new Response(proc.stdout).text(); await proc.exited;
    const results = stdout.split("\n").flatMap((line) => { try { const e = JSON.parse(line); return e.type === "tool_execution_end" ? [e.result] : []; } catch { return []; } });
    return { results, requests };
  } finally { server.stop(true); await rm(dir, { recursive: true, force: true }); }
}

test.skipIf(!existsSync(PI))("in real Pi the child gets read, grep and ls only and its answer comes back", async () => {
  const { results, requests } = await runParent([{ task: "Find the entry point" }]);
  expect(results[0].content[0].text).toBe("Helper answer");
  expect(results[0].details.subagent).toMatchObject({ task: "Find the entry point", ok: true, tokens: { input: 7, output: 2 } });
  expect(requests.filter((tools) => !tools.includes("subagent")).map((tools) => [...tools].sort())).toEqual([["grep", "ls", "read"]]);
}, 30000);

test.skipIf(!existsSync(PI))("in real Pi the limit stops further helpers", async () => {
  const { results } = await runParent([{ task: "one" }, { task: "two" }], { MAIPAI_SUBAGENT_MAX: "1" });
  expect(results[0].details.subagent.ok).toBe(true);
  expect(results[1].content[0].text).toMatch(/limit/i);
}, 30000);

test("with the limit at zero no child is started", async () => {
  process.env.MAIPAI_SUBAGENT_MAX = "0";
  let tool; setup({ registerTool: (value) => { tool = value; } });
  const answer = await tool.execute("1", { task: "x" }, undefined, undefined, { cwd: process.cwd(), model: { provider: "p", id: "m" } });
  delete process.env.MAIPAI_SUBAGENT_MAX;
  expect(answer.content[0].text).toMatch(/limit/i);
});
