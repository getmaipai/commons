import { describe, expect, test } from 'bun:test';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const root = join(import.meta.dir, '../..');
const read = (p: string) => readFileSync(p, 'utf8');

describe('new-site.sh', () => {
  test('refuses a non-empty target', () => {
    const d = mkdtempSync(join(tmpdir(), 'ns-'));
    writeFileSync(join(d, 'keep.txt'), 'x');
    const r = Bun.spawnSync(['bash', join(root, 'scripts/new-site.sh'), d, '--name', 'N', '--repo', 'o/r']);
    expect(r.exitCode).toBe(1);
    expect(r.stderr.toString()).toContain('not empty');
  });
  test('leaves no placeholder behind', () => {
    const d = join(mkdtempSync(join(tmpdir(), 'ns-')), 'site');
    const r = Bun.spawnSync(['bash', join(root, 'scripts/new-site.sh'), d, '--name', 'MaiPai Bot', '--repo', 'getmaipai/bot']);
    expect(r.exitCode).toBe(0);
    const left = Bun.spawnSync(['grep', '-rl', '__[A-Z_]*__', d]).stdout.toString();
    expect(left).toBe('');
    expect(read(join(d, 'src/lib/site.ts'))).toContain("name: 'MaiPai Bot'");
  });
});

// Full local build in a throwaway fake repo: install, docs sync, star check, next build. No CI, no network publish.
// Skip with SKIP_SCAFFOLD_BUILD=1 (the install needs the package registry).
describe.skipIf(!!process.env.SKIP_SCAFFOLD_BUILD)('scaffold build', () => {
  const work = mkdtempSync(join(tmpdir(), 'sb-'));
  mkdirSync(work, { recursive: true });
  const r = Bun.spawnSync(['bash', join(root, 'scripts/build-scaffold.sh'), work], { timeout: 280_000 });
  const out = join(work, 'docs/site/out');

  test('builds', () => {
    if (r.exitCode !== 0) console.error(r.stdout.toString().slice(-3000), r.stderr.toString().slice(-3000));
    expect(r.exitCode).toBe(0);
    expect(existsSync(join(out, 'index.html'))).toBe(true);
  }, 300_000);
  test('landing has the standard chrome and the latest release', () => {
    const html = read(join(out, 'index.html'));
    for (const t of ['View on GitHub', 'Sponsor', 'Legal notice', 'Code and documentation are licensed under AGPL-3.0.', '0.2.0', 'Adds the first sample feature']) {
      expect(html).toContain(t);
    }
    expect(html).not.toMatch(/\bstars?\b|★/i);
  });
  test('includes a page shared from another source root, with its link resolved', () => {
    const f = join(out, 'docs/user/shared/privacy.html');
    expect(existsSync(f)).toBe(true);
    expect(read(f)).toContain('href="/docs/user/shared/words"');
  });
  test('the docs gate refuses a bad page and the build fails', () => {
    const bad = mkdtempSync(join(tmpdir(), 'sbbad-'));
    const rb = Bun.spawnSync(['bash', join(root, 'scripts/build-scaffold.sh'), bad], { env: { ...process.env, BAD_PAGE: '1' }, timeout: 280_000 });
    expect(rb.exitCode).not.toBe(0);
    const log = rb.stdout.toString() + rb.stderr.toString();
    expect(log).toContain('docs gate failed');
    expect(log).toContain('docs/user/bad.md');
    expect(existsSync(join(bad, 'docs/site/out/index.html'))).toBe(false);
  }, 300_000);
  test('a landing with no real product picture fails the build with a plain message', () => {
    const np = mkdtempSync(join(tmpdir(), 'sbnp-'));
    const rb = Bun.spawnSync(['bash', join(root, 'scripts/build-scaffold.sh'), np], { env: { ...process.env, NO_PICTURE: '1' }, timeout: 280_000 });
    expect(rb.exitCode).not.toBe(0);
    expect(rb.stdout.toString() + rb.stderr.toString()).toContain('needs at least one real picture of the product');
    expect(existsSync(join(np, 'docs/site/out/index.html'))).toBe(false);
  }, 300_000);
  test('landing shows the product picture', () => {
    expect(read(join(out, 'index.html'))).toContain('overview.svg');
  });
  test('has About, Legal and a docs page; an unfronted plan is not published', () => {
    expect(existsSync(join(out, 'about.html')) || existsSync(join(out, 'about/index.html'))).toBe(true);
    expect(read(join(out, existsSync(join(out, 'legal.html')) ? 'legal.html' : 'legal/index.html'))).toContain('not affiliated with');
    expect(existsSync(join(out, 'docs/user/start.html')) || existsSync(join(out, 'docs/user/start/index.html'))).toBe(true);
    expect(Bun.spawnSync(['grep', '-rl', 'Never published', out]).stdout.toString()).toBe('');
  });
});
