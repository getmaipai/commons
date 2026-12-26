import { afterAll, beforeAll, describe, expect, test } from "bun:test"
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

const script = new URL("../../scripts/cut-tag.sh", import.meta.url).pathname
let repo = ""
const sh = (cmd: string[], cwd = repo) => Bun.spawnSync(cmd, { cwd, env: { ...process.env, GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@example.com", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@example.com" } })
const cut = (...args: string[]) => { const r = sh(["bash", script, ...args]); return { code: r.exitCode, err: r.stderr.toString(), out: r.stdout.toString() } }
const setVersion = (v: string) => { writeFileSync(join(repo, "ui/package.json"), `{\n  "name": "@maipai/ui",\n  "version": "${v}"\n}\n`); sh(["git", "add", "-A"]); sh(["git", "commit", "-qm", `v${v}`]) }

beforeAll(() => { repo = mkdtempSync(join(tmpdir(), "cut-tag-")); mkdirSync(join(repo, "ui")); sh(["git", "init", "-q"]); setVersion("0.5.1013") })
afterAll(() => rmSync(repo, { recursive: true, force: true }))

describe("cut-tag.sh", () => {
  test("refuses a tag whose version differs from the package version and creates nothing", () => {
    const r = cut("ui", "ui-v0.5.1014")
    expect(r.code).toBe(1)
    expect(r.err).toContain("0.5.1013")
    expect(sh(["git", "tag", "--list"]).stdout.toString()).toBe("")
  })
  test("cuts the tag when the versions match", () => {
    const r = cut("ui", "ui-v0.5.1013")
    expect(r.code).toBe(0)
    expect(sh(["git", "tag", "--list"]).stdout.toString().trim()).toBe("ui-v0.5.1013")
  })
  test("never moves an existing tag", () => {
    setVersion("0.5.1013")
    const r = cut("ui", "ui-v0.5.1013")
    expect(r.code).toBe(1)
    expect(r.err).toContain("already exists")
  })
  test("a bumped commit can take the next tag, and a malformed tag name is refused", () => {
    setVersion("0.5.1014")
    expect(cut("ui", "ui-v0.5.1014").code).toBe(0)
    expect(cut("ui", "core-v0.5.1014").code).toBe(2)
  })
})
