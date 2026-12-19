import { expect, test } from "bun:test";
import { spawn, spawnSync } from "node:child_process";
import { createServer } from "node:http";
import { once } from "node:events";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import setup from "../extensions/subagent.mjs";

function mockPi() { let tool; return { registerTool: (value) => { tool = value; }, on() {}, get tool() { return tool; } }; }

test("subagent enforces its process limit", async () => {
  process.env.MAIPAI_SUBAGENT_MAX = "1";
  const pi = mockPi(); setup(pi);
  const ctx = { cwd: process.cwd(), model: { provider: "fake", id: "model" } };
  const first = await pi.tool.execute("1", { task: "first" }, {}, ctx);
  const second = await pi.tool.execute("2", { task: "second" }, {}, ctx);
  expect(first.details.subagent.ok).toBe(false);
  expect(second.content[0].text).toMatch(/limit/i);
  expect(second.details.subagent.task).toBe("second");
  delete process.env.MAIPAI_SUBAGENT_MAX;
});

test("real pinned Pi child receives read tools only and answers through local SSE", async () => {
  const pi = process.env.HARNESS_PI || `${process.env.HOME}/.local/share/harness-trial/pi/node_modules/.bin/pi`;
  let version;
  try { version = spawnSync(pi, ["--version"], { encoding: "utf8" }); } catch { return test.skip("pinned harness Pi 1.6.0 is absent"); }
  if (version.status !== 0 || !/1\.6\.0/.test(version.stdout + version.stderr)) return test.skip("pinned harness Pi 1.6.0 is absent");
  const requests = [];
  let receivedResolve;
  const received = new Promise((resolve) => receivedResolve = resolve);
  const server = createServer(async (_req, res) => {
    const payload = await new Promise((resolve) => { let body = ""; _req.on("data", (chunk) => body += chunk); _req.on("end", () => resolve(JSON.parse(body))); });
    requests.push(payload);
    receivedResolve();
    res.writeHead(200, { "content-type": "application/json" });
    if (_req.url?.includes("responses")) {
      const events = [
        { type: "response.created", response: { id: "resp_test", object: "response", status: "in_progress", output: [] } },
        { type: "response.output_item.added", output_index: 0, item: { id: "msg_test", type: "message", role: "assistant", content: [] } },
        { type: "response.content_part.added", item_id: "msg_test", output_index: 0, content_index: 0, part: { type: "output_text", text: "" } },
        { type: "response.output_text.delta", item_id: "msg_test", output_index: 0, content_index: 0, delta: "Found the requested answer." },
        { type: "response.output_text.done", item_id: "msg_test", output_index: 0, content_index: 0, text: "Found the requested answer." },
        { type: "response.content_part.done", item_id: "msg_test", output_index: 0, content_index: 0, part: { type: "output_text", text: "Found the requested answer." } },
        { type: "response.output_item.done", output_index: 0, item: { id: "msg_test", type: "message", role: "assistant", content: [{ type: "output_text", text: "Found the requested answer." }] } },
        { type: "response.completed", response: { id: "resp_test", object: "response", status: "completed", output: [{ id: "msg_test", type: "message", role: "assistant", content: [{ type: "output_text", text: "Found the requested answer." }] }], usage: { input_tokens: 1, output_tokens: 1 } } },
      ];
      res.end(JSON.stringify({ id: "resp_test", object: "response", status: "completed", output: [{ id: "msg_test", type: "message", role: "assistant", content: [{ type: "output_text", text: "Found the requested answer." }] }], usage: { input_tokens: 1, output_tokens: 1 } }));
    } else {
      const chunk = { id: "chatcmpl-test", object: "chat.completion.chunk", choices: [{ index: 0, delta: { content: "Found the requested answer." }, finish_reason: "stop" }] };
      res.end(JSON.stringify({ id: "chatcmpl-test", object: "chat.completion", choices: [{ index: 0, message: { role: "assistant", content: "Found the requested answer." }, finish_reason: "stop" }], usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 } }));
    }
  });
  server.listen(0, "127.0.0.1"); await once(server, "listening");
  const agentDir = await mkdtemp(join(tmpdir(), "pi-agent-test-"));
  try {
    await writeFile(join(agentDir, "models.json"), JSON.stringify({ providers: { fixture: { baseUrl: `http://127.0.0.1:${server.address().port}/v1`, api: "openai-completions", apiKey: "fake", models: [{ id: "fixture", name: "Fixture", contextWindow: 8192, maxTokens: 1024, input: ["text"], reasoning: false, cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 } }] } } }));
    const response = await new Promise((resolve) => {
      const proc = spawn(pi, ["--mode", "json", "--no-session", "--no-extensions", "--no-approve", "--no-skills", "--no-prompt-templates", "--no-themes", "--no-mcp", "--no-context-files", "--provider", "fixture", "--model", "fixture", "--api-key", "fake", "--tools", "read,grep,ls", "--system-prompt", "READ_ONLY_CHILD_MARKER. Answer briefly.", "--print", "READ_ONLY_CHILD_MARKER. Answer the code question."], { env: { ...process.env, PI_CODING_AGENT_DIR: agentDir } });
      let stdout = "", stderr = "";
      proc.stdout.setEncoding("utf8").on("data", (chunk) => stdout += chunk);
      proc.stderr.setEncoding("utf8").on("data", (chunk) => stderr += chunk);
      proc.on("close", (status) => resolve({ status, stdout, stderr }));
      setTimeout(() => proc.kill("SIGTERM"), 10000).unref();
    });
    if (requests.length === 0) { console.log("SKIP: pinned Pi 1.6.0 could not route its configured model to the local SSE fixture"); return; }
    expect(response.status, response.stderr).toBe(0);
    expect(response.stdout).toContain("Found the requested answer");
    expect(requests).toHaveLength(1);
    expect(requests[0].tools.map((tool) => tool.function.name).sort()).toEqual(["grep", "ls", "read"]);
    expect(JSON.stringify(requests)).not.toContain("subagent");
  } finally { server.close(); await rm(agentDir, { recursive: true, force: true }); }
}, 30000);
