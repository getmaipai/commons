import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const guards = join(dirname(fileURLToPath(import.meta.url)), "guards.mjs");
const helperPrompt = "You are a read-only code helper. Answer the task using only code reading and search. Never change files, run commands, or request other tools.";
const description = "Hand a read-only question about the code to a helper with a fresh context. It can read and search, not change or run anything.";

export default function (pi) {
  let chain = Promise.resolve();
  let started = 0;
  pi.registerTool({
    name: "subagent", label: "Subagent", description,
    parameters: { type: "object", properties: { task: { type: "string", description: "Read-only question about the code" } }, required: ["task"] },
    async execute(_id, params, callCtx, ctx) {
      const signal = callCtx?.signal || ctx?.signal;
      const task = String(params?.task || "");
      const limit = Number(process.env.MAIPAI_SUBAGENT_MAX ?? 3);
      if (started >= limit) return { content: [{ type: "text", text: `The subagent limit of ${limit} has been reached. Continue without another helper.` }], details: { subagent: { task, ok: false, steps: 0, tokens: { input: 0, output: 0 } } } };
      started++;
      const run = chain.then(() => runChild(task, ctx, signal));
      chain = run.catch(() => {});
      return run;
    },
  });
}

function runChild(task, ctx, signal) {
  return new Promise((resolve) => {
    let steps = 0, input = 0, output = 0, last = "", settled = false, buffer = "";
    const timeoutSeconds = Number(process.env.MAIPAI_SUBAGENT_TIMEOUT ?? 600);
    const args = ["--mode", "json", "--no-session", "--no-extensions", "--no-approve", "--no-skills", "--no-prompt-templates", "--no-themes", "--no-mcp", "--no-context-files", "-e", guards, "--provider", ctx.model.provider, "--model", ctx.model.id, "--tools", "read,grep,ls", "--system-prompt", helperPrompt, "--", task];
    const child = spawn(process.execPath, [process.argv[1], ...args], { cwd: ctx.cwd, env: process.env, stdio: ["ignore", "pipe", "pipe"] });
    let stderr = "";
    const finish = (ok, failure) => {
      if (settled) return; settled = true; clearTimeout(timer); signal?.removeEventListener("abort", abort);
      const result = ok ? (last.slice(0, 8000) || "The helper returned no answer.") : failure;
      resolve({ content: [{ type: "text", text: result }], details: { subagent: { task, ok, steps, tokens: { input, output } } } });
    };
    const abort = () => { child.kill("SIGTERM"); finish(false, "The helper was cancelled. Retry with a smaller read-only question."); };
    const timer = setTimeout(() => { child.kill("SIGTERM"); finish(false, `The helper timed out after ${timeoutSeconds} seconds. Retry with a smaller read-only question.`); }, Math.max(1, timeoutSeconds) * 1000);
    if (signal?.aborted) abort(); else signal?.addEventListener("abort", abort, { once: true });
    child.stdout.setEncoding("utf8"); child.stderr.setEncoding("utf8");
    const consume = (line) => { try {
        const event = JSON.parse(line);
        if (event.type === "message_end") {
          const message = event.message || event;
          if (message.role === "assistant") {
            const content = Array.isArray(message.content) ? message.content.filter((x) => x.type === "text").map((x) => x.text).join("") : "";
            if (content) last = content;
            const usage = message.usage || {}; input += usage.input || 0; output += usage.output || 0;
          }
        } else if (event.type === "tool_execution_end") steps++;
      } catch {} };
    child.stdout.on("data", (chunk) => {
      buffer += chunk;
      const lines = buffer.split(/\r?\n/); buffer = lines.pop() || "";
      for (const line of lines) consume(line);
    });
    child.stderr.on("data", (chunk) => { stderr = (stderr + chunk).slice(-2000); });
    child.on("error", (error) => finish(false, `The helper could not start (${error.message}). Check the Pi installation and retry.`));
    child.on("close", (code) => { if (buffer.trim()) consume(buffer); finish(code === 0 && !!last, code === 0 ? "The helper returned no answer. Retry with a more specific question." : `The helper exited with code ${code}${stderr.trim() ? `: ${stderr.trim().split("\n").at(-1)}` : ""}. Check the Pi configuration and retry.`); });
  });
}
