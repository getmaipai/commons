import { expect, test } from "bun:test";
import setup from "../extensions/approval.mjs";
function harness(value) {
  process.env.MAIPAI_APPROVAL = value;
  const hooks = {}; setup({ on: (event, fn) => hooks[event] = fn, registerTool: () => {} }); return hooks.tool_call;
}
test("grant is single use and resolves paths against ctx.cwd", async () => {
  const call = harness(JSON.stringify({ mode: "ask", allowWrites: false, allowCommands: false, grants: [{ tool: "edit", key: "/workspace/a" }] }));
  const event = { toolName: "edit", input: { path: "a" } };
  expect(await call(event, { cwd: "/workspace" })).toBeUndefined();
  expect(await call(event, { cwd: "/workspace" })).toMatchObject({ block: true, terminate: true });
});
test("bad JSON fails closed", async () => {
  const call = harness("{");
  expect(await call({ toolName: "bash", input: { command: "ls" } }, { cwd: "/" })).toMatchObject({ block: true, terminate: true });
});
test("plan blocks and broad allowances work", async () => {
  const plan = harness(JSON.stringify({ mode: "plan", allowWrites: true, allowCommands: true, grants: [] }));
  expect(await plan({ toolName: "bash", input: { command: "ls" } }, { cwd: "/" })).toMatchObject({ block: true });
  const auto = harness(JSON.stringify({ mode: "auto_edit", allowWrites: true, allowCommands: true, grants: [] }));
  expect(await auto({ toolName: "write", input: { path: "/a" } }, { cwd: "/" })).toBeUndefined();
});
test("interactive asks on screen: yes runs, no blocks, no screen blocks, plan never asks", async () => {
  const call = harness(JSON.stringify({ mode: "ask", interactive: true, allowWrites: false, allowCommands: false, grants: [] }));
  const asked = [];
  const ctx = (answer, hasUI = true) => ({ cwd: "/workspace", hasUI, ui: { confirm: async (title, message) => { asked.push([title, message]); return answer; } } });
  const run = { toolName: "bash", input: { command: "node x.js" } };
  expect(await call(run, ctx(true))).toBeUndefined();
  expect(await call(run, ctx(false))).toMatchObject({ block: true });
  expect(asked).toEqual([["Run this command?", "node x.js"], ["Run this command?", "node x.js"]]);
  expect(await call({ toolName: "write", input: { path: "a" } }, ctx(true, false))).toMatchObject({ block: true });
  const plan = harness(JSON.stringify({ mode: "plan", interactive: true, allowWrites: false, allowCommands: false, grants: [] }));
  expect(await plan(run, ctx(true))).toMatchObject({ block: true });
  expect(asked.length).toBe(2);
});

test("local helper tool emits the Home marker and is absent in plan mode", async () => {
  process.env.MAIPAI_APPROVAL = JSON.stringify({ mode: "ask", allowWrites: false, allowCommands: false, grants: [] });
  let tool;
  setup({ on: () => {}, registerTool: (value) => { if (value.name === "start_local_helper") tool = value; } });
  expect(tool).toBeDefined();
  const result = await tool.execute("call", { brief: "Inspect parser", title: "Parser review" });
  expect(result.content[0].text).toBe(JSON.stringify({ type: "helper_request", marker: "MAIPAI_START_HELPER", brief: "Inspect parser", title: "Parser review" }));

  process.env.MAIPAI_APPROVAL = JSON.stringify({ mode: "plan", allowWrites: false, allowCommands: false, grants: [] });
  let planTool;
  setup({ on: () => {}, registerTool: (value) => { if (value.name === "start_local_helper") planTool = value; } });
  expect(planTool).toBeUndefined();
});
