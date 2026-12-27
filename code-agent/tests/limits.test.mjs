import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import setup, { shellWrites } from "../extensions/guards.mjs";

function load(env = {}) {
  const saved = process.env.MAIPAI_GUARD_MAX_STEPS;
  delete process.env.MAIPAI_GUARD_MAX_STEPS;
  Object.assign(process.env, env);
  const hooks = {};
  setup({ on: (name, fn) => { hooks[name] = fn; } });
  if (saved === undefined) delete process.env.MAIPAI_GUARD_MAX_STEPS; else process.env.MAIPAI_GUARD_MAX_STEPS = saved;
  return {
    call: (command, cwd) => hooks.tool_call({ toolName: "bash", input: { command } }, { cwd }),
    read: (path) => hooks.tool_call({ toolName: "read", input: { path } }, {}),
    newTurn: () => hooks.message_start?.({ message: { role: "user" } }, {}),
    reply: () => hooks.message_start?.({ message: { role: "assistant" } }, {}),
    done: (toolCallId) => hooks.tool_execution_end?.({ toolCallId }, {}),
    copy: (toolCallId, command, cwd) => hooks.tool_call({ toolCallId, toolName: "bash", input: { command } }, { cwd }),
  };
}

describe("step budget", () => {
  test("a turn has a budget without any setting", async () => {
    const g = load();
    for (let i = 0; i < 200; i++) expect(await g.read(`f${i}`)).toBeUndefined();
    expect(await g.read("one-more")).toMatchObject({ block: true, terminate: true });
  });
  test("each turn gets a fresh budget", async () => {
    const g = load({ MAIPAI_GUARD_MAX_STEPS: "2" });
    await g.read("a"); await g.read("b");
    expect((await g.read("c")).terminate).toBe(true);
    await g.newTurn();
    expect(await g.read("d")).toBeUndefined();
  });
  test("an unreadable setting keeps the default budget", async () => {
    const g = load({ MAIPAI_GUARD_MAX_STEPS: "lots" });
    for (let i = 0; i < 200; i++) await g.read(`f${i}`);
    expect((await g.read("x")).terminate).toBe(true);
  });
});

describe("repeated call", () => {
  test("the sixth identical call in a row ends the run, and nothing runs after it", async () => {
    const g = load();
    for (let i = 0; i < 5; i++) expect(await g.read("same")).toBeUndefined();
    expect(await g.read("same")).toMatchObject({ block: true, terminate: true });
    // Pi ends a run only when every call in the batch says so.
    expect(await g.read("other")).toMatchObject({ block: true, terminate: true });
  });
  test("a different call in between resets the count", async () => {
    const g = load();
    for (let i = 0; i < 20; i++) {
      expect(await g.call("bun test")).toBeUndefined();
      expect(await g.read(`edit${i}`)).toBeUndefined();
    }
  });
  test("a new turn resets the count", async () => {
    const g = load();
    for (let i = 0; i < 5; i++) await g.read("same");
    await g.newTurn();
    expect(await g.read("same")).toBeUndefined();
  });
});

describe("cp and mv inside the workspace", () => {
  let base, ws;
  beforeAll(() => {
    base = mkdtempSync(join(tmpdir(), "guard-"));
    ws = join(base, "ws");
    for (const d of ["ws/src", "ws/dir", "ws/.git/hooks", "ws/linked", "outside"]) mkdirSync(join(base, d), { recursive: true });
    for (const f of ["ws/a", "ws/b", "ws/src/f", "outside/secret"]) writeFileSync(join(base, f), "x");
    symlinkSync(join(base, "outside"), join(ws, "out"));
    symlinkSync(join(base, "outside/secret"), join(ws, "secretlink"));
    symlinkSync(join(base, "outside/missing"), join(ws, "dangling"));
    symlinkSync(join(base, "outside/secret"), join(ws, "linked/a"));
  });
  afterAll(() => rmSync(base, { recursive: true, force: true }));

  const allowed = () => ["cp a c", "mv a c", "cp a b dir", "mv b dir/", "cp -R src copy", "cp -R src/ copy2", "mv src moved", "cp -p -- a c", `cp ${ws}/a ${ws}/c`];
  test("allows plain copies and moves in the workspace", async () => {
    const g = load();
    for (const command of allowed()) {
      await g.newTurn();
      expect([command, await g.call(command, ws)]).toEqual([command, undefined]);
    }
  });

  test("refuses everything that reaches outside or cannot be checked", async () => {
    const refused = [
      "cp a ../outside/x", "mv a ../x", `cp a ${base}/outside/x`, `mv ${base}/outside/secret c`, "cp ../outside/secret c",
      "cp a out/x", "cp a out", "mv out/secret c", "cp secretlink c", "cp a secretlink", "cp a dangling", "cp a linked", "cp a linked/",
      "cp -R src dir/../../outside", "cp -R src dir", "cp -r src copy", "cp -RL src copy", "cp -s a c", "cp -l a c", "cp -t .. a", "cp --target-directory=.. a",
      "cp a ~/x", "cp a $HOME/x", "cp a `pwd`/../x", "cp a {..,dir}/x", "cp * dir", 'cp a "../x"', "cp a\\ b c",
      "cd .. && cp a b", "cp a c && cp a ../x", "cp a c; rm b", "cp a c\ncp a ../x", "sudo cp a c", "env cp a c", "/bin/cp a c",
      "cp a .git/hooks/pre-commit", "mv .git x", "mv . x", `mv ${ws} x`, "cp a", "rsync a c", "ln -s .. up", "install a c", "patch -p1",
      "cp a /tmp/../etc/x", "mv ../outside/secret /tmp/x", "cp -t /etc /tmp/x",
      'cp a /tmp/"../etc/x"', "cp a /tmp/\\.\\./etc/x", 'mv "$HOME/.zshrc" /tmp/x', "mv ~/.ssh/key /tmp/x", "cp a /etc/x > /tmp/log", "cp --target=/etc /tmp/x",
    ];
    for (const command of refused) expect([command, shellWrites(command, undefined, ws)]).toEqual([command, true]);
  });

  test("an agent message does not reset a stopped run", async () => {
    const g = load({ MAIPAI_GUARD_MAX_STEPS: "1" });
    await g.read("a"); await g.read("b");
    await g.reply();
    expect((await g.read("c")).terminate).toBe(true);
  });

  test("a second copy waits until the first has run", async () => {
    const g = load();
    expect(await g.copy("1", "cp a c", ws)).toBeUndefined();
    expect(await g.copy("2", "cp a d", ws)).toMatchObject({ block: true });
    await g.done("1");
    expect(await g.copy("3", "cp a d", ws)).toBeUndefined();
  });

  test("a link moved into /tmp cannot carry a later write outside", () => {
    const link = `/tmp/guard-link-${process.pid}`;
    symlinkSync(join(ws, "a"), link + "-ok"); symlinkSync("/etc/hosts", link);
    try {
      expect(shellWrites(`cp a ${link}`, undefined, ws)).toBe(true);
    } finally { rmSync(link); rmSync(link + "-ok"); }
  });

  test("where commands are allowed but writes are not, no copy is allowed", async () => {
    process.env.MAIPAI_APPROVAL = JSON.stringify({ mode: "ask", allowCommands: true, allowWrites: false, grants: [] });
    try { expect(await load().call("cp a c", ws)).toMatchObject({ block: true }); }
    finally { delete process.env.MAIPAI_APPROVAL; }
  });

  test("no workspace, or the filesystem root as one, allows nothing new", () => {
    expect(shellWrites("cp a c")).toBe(true);
    expect(shellWrites("cp a c", undefined, "/")).toBe(true);
  });
});
