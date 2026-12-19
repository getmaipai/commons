import { describe, expect, test } from "bun:test";
import { shellWrites, gitWrite } from "../extensions/guards.mjs";

describe("shell file write guard", () => {
  for (const command of ["cp a b", "mv a b", "patch -p1", "rsync a b", "install a b", "ln a b", "truncate file", "sed -i s/a/b/ file", "perl -i -pe x file", "tee file", "dd if=a of=b", "echo x > file", "python -c 'Path(\"x\").write_text(\"x\")'"]) {
    test(`blocks ${command}`, () => expect(shellWrites(command)).toBe(true));
  }
  for (const command of ["cat file", "cp a /tmp/b", "mv a /dev/null", "bun test", "echo x > /tmp/x", "python -c 'print(1)'"]) {
    test(`allows ${command}`, () => expect(shellWrites(command)).toBe(false));
  }
});

describe("git write guard", () => {
  for (const command of ["git commit", "git add x", "git push", "git reset", "git checkout x", "git pull", "git branch -D x"]) {
    test(`blocks ${command}`, () => expect(gitWrite(command)).toBe(true));
  }
  for (const command of ["git status", "git diff", "git log", "git show", "git commit", "git add x"]) {
    test(`allows reads or opted-in local write ${command}`, () => expect(gitWrite(command, true)).toBe(false));
  }
});

test("third identical call is terminating", async () => {
  const { default: setup } = await import("../extensions/guards.mjs");
  const hooks = {}; setup({ on: (event, fn) => hooks[event] = fn });
  const event = { toolName: "read", input: { path: "x" } };
  await hooks.tool_call(event, {}); await hooks.tool_call(event, {});
  const result = await hooks.tool_call(event, {});
  expect(result).toMatchObject({ block: true, terminate: true });
});

test("step budget terminates once exceeded", async () => {
  process.env.MAIPAI_GUARD_MAX_STEPS = "1";
  const { default: setup } = await import(`../extensions/guards.mjs?budget=${Date.now()}`);
  const hooks = {}; setup({ on: (event, fn) => hooks[event] = fn });
  await hooks.tool_call({ toolName: "read", input: {} }, {});
  expect(await hooks.tool_call({ toolName: "read", input: {} }, {})).toMatchObject({ block: true, terminate: true });
  delete process.env.MAIPAI_GUARD_MAX_STEPS;
});
