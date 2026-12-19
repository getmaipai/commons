import { expect, test } from "bun:test";
import { readFile } from "node:fs/promises";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
const manifest = JSON.parse(await readFile(new URL("../manifest.json", import.meta.url)));
test("each feature declares only available tools and existing extension files", async () => {
  const available = new Set(manifest.baseTools);
  for (const [feature, config] of Object.entries(manifest.features)) {
    for (const tool of config.tools) expect(["read", "bash", "edit", "write", "grep", "ls", "todo", "subagent"].includes(tool), `${feature}:${tool}`).toBe(true);
    if (config.extension) await expect(readFile(new URL(`../${config.extension}`, import.meta.url))).resolves.toBeTruthy();
    for (const tool of config.tools) available.add(tool);
  }
  expect(manifest.pi).toBe("1.6.0");
});
test("all extensions load in the pinned Pi offline", async () => {
  const dir = await mkdtemp(join(tmpdir(), "pi-code-agent-"));
  try {
    const extensions = ["guards", "approval", "todo", "subagent"].map((name) => new URL(`../extensions/${name}.mjs`, import.meta.url).pathname);
    const pi = new URL("../node_modules/.bin/pi", import.meta.url).pathname;
    const r = spawnSync(pi, ["--no-extensions", ...extensions.flatMap((x) => ["-e", x]), "--list-models"], { encoding: "utf8", env: { ...process.env, PI_OFFLINE: "1", PI_CODING_AGENT_DIR: dir } });
    expect(r.status, r.stderr).toBe(0);
    expect(r.stderr).not.toMatch(/error loading extension|failed to load extension/i);
  } finally { await rm(dir, { recursive: true, force: true }); }
});
