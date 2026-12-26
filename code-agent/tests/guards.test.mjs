import { describe, expect, test } from "bun:test";
import { shellWrites, gitWrite } from "../extensions/guards.mjs";

describe("shell file write guard", () => {
  for (const command of ["cp a b", "mv a b", "patch -p1", "rsync a b", "install a b", "ln a b", "truncate file", "sed -i s/a/b/ file", "perl -i -pe x file", "tee file", "dd if=a of=b", "echo x > file", "python -c 'Path(\"x\").write_text(\"x\")'", "rm -rf src", "rmdir d", "unlink f", "touch a.ts", "mkdir x", "chmod +x a", "chown me a", "find . -delete", "find . -name a -exec rm {} +", "echo hi | xargs rm", "ls && rm a"]) {
    test(`blocks ${command}`, () => expect(shellWrites(command)).toBe(true));
  }
  for (const command of ["cat file", "cp a /tmp/b", "mv a /dev/null", "bun test", "echo x > /tmp/x", "python -c 'print(1)'", "find . -name a", "ls -la", "git --no-pager log", "git -c a=b status"]) {
    test(`allows ${command}`, () => expect(shellWrites(command)).toBe(false));
  }
});

describe("git write guard", () => {
  for (const command of ["git commit", "git add x", "git push", "git reset", "git checkout x", "git pull", "git branch -D x", "git -c user.name=x commit -m a", "git --no-pager commit -m x", "git --git-dir=.git push", "git --work-tree=. add x", "git -C /p -c a=b push"]) {
    test(`blocks ${command}`, () => expect(gitWrite(command)).toBe(true));
  }
  for (const command of ["git status", "git diff", "git log", "git show", "git commit", "git add x"]) {
    test(`allows reads or opted-in local write ${command}`, () => expect(gitWrite(command, true)).toBe(false));
  }
});

test("step budget terminates once exceeded", async () => {
  process.env.MAIPAI_GUARD_MAX_STEPS = "1";
  const { default: setup } = await import(`../extensions/guards.mjs?budget=${Date.now()}`);
  const hooks = {}; setup({ on: (event, fn) => hooks[event] = fn });
  await hooks.tool_call({ toolName: "read", input: {} }, {});
  expect(await hooks.tool_call({ toolName: "read", input: {} }, {})).toMatchObject({ block: true, terminate: true });
  delete process.env.MAIPAI_GUARD_MAX_STEPS;
});

test("an allowed command can repeat; a refused one ends the run on the third try", async () => {
  const { default: ext } = await import("../extensions/guards.mjs");
  let handler; ext({ on: (_n, h) => { handler = h; } });
  const call = (command) => handler({ toolName: "bash", input: { command } });
  for (let i = 0; i < 5; i++) expect(await call("bun test")).toBeUndefined();
  expect((await call("git push")).terminate).toBeUndefined();
  await call("git push");
  expect((await call("git push")).terminate).toBe(true);
});
