// Builds content/docs and content/release.json from the repo's own files, so the site never holds a second copy.
// Run: bun scripts/sync-docs.ts [--require-gate]
//
// 1. Publish rule: a file under <repo>/docs is a page only if its front matter has `type:` and `audience:`.
//    No front matter means a log, plan or note: skipped, never published. Half a front matter fails the sync.
// 2. Docs gate: calls the org standards core's docs gate (std-v0.4.0) before anything is written.
// 3. Release highlights: the newest released CHANGELOG.md section becomes content/release.json for the landing page.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const STD_TAG = 'std-v0.4.0';
const repoRoot = resolve('../..'); // <repo>/docs/site -> <repo>
const docsRoot = join(repoRoot, 'docs');
const out = resolve('content');
const requireGate = process.argv.includes('--require-gate');

// --- docs gate -------------------------------------------------------------------------------
// TODO(std-v0.4.0): the tag is being cut by the org standards session. Once it exists, confirm the
// gate entry point below (assumed: standards/bin/docs-gate.sh <repo>) and drop the soft fallback.
function runDocsGate() {
  const stdRepo = resolve(process.env.MAIPAI_STANDARDS_DIR ?? join(repoRoot, '..', '.github'));
  const ensure = join(stdRepo, 'standards/bin/ensure-tag.sh');
  const tagged = existsSync(ensure) ? spawnSync('bash', [ensure, STD_TAG], { encoding: 'utf8' }) : null;
  const dir = tagged && tagged.status === 0 ? tagged.stdout.trim().split('\n').pop()! : '';
  const gate = dir ? join(dir, 'standards/bin/docs-gate.sh') : '';
  if (gate && existsSync(gate)) {
    const r = spawnSync('bash', [gate, repoRoot], { stdio: 'inherit' });
    if (r.status !== 0) { console.error('docs gate failed: fix the pages above, then run the sync again.'); process.exit(1); }
    return;
  }
  const msg = `docs gate not wired: ${STD_TAG} (standards/bin/docs-gate.sh) is not available in ${stdRepo}.`;
  if (requireGate) { console.error(`${msg} --require-gate is set, so the sync stops.`); process.exit(1); }
  console.warn(`WARNING: ${msg} Local build continues; publishing needs the gate.`);
}
runDocsGate();

// --- pages -----------------------------------------------------------------------------------
type Doc = { file: string; slug: string; audience: string; type: string; body: string };
const SKIP_DIRS = new Set(['site', 'node_modules', 'images', 'design', 'plans', 'reports', 'archive']);

function front(text: string): Record<string, string> | null {
  const m = text.match(/^---\n([\s\S]*?)\n---\n/);
  if (!m) return null;
  const fm: Record<string, string> = {};
  for (const line of m[1]!.split('\n')) {
    const kv = line.match(/^([a-z_-]+):\s*(.*)$/);
    if (kv) fm[kv[1]!] = kv[2]!.replace(/^["']|["']$/g, '');
  }
  return fm;
}

const docs: Doc[] = [];
let skipped = 0;
const walk = (d: string) => {
  for (const name of readdirSync(d).sort()) {
    const p = join(d, name);
    if (statSync(p).isDirectory()) { if (!SKIP_DIRS.has(name)) walk(p); continue; }
    if (!name.endsWith('.md')) continue;
    const text = readFileSync(p, 'utf8');
    const fm = front(text);
    if (!fm || (!fm.type && !fm.audience)) { skipped++; continue; }
    if (!fm.type || !fm.audience) {
      console.error(`${relative(repoRoot, p)}: front matter needs both type and audience; fix it or remove it.`);
      process.exit(1);
    }
    const rel = relative(docsRoot, p).replace(/\.md$/, '');
    const section = fm.audience === 'developer' ? 'developers' : 'user';
    const base = rel.split('/').pop()!;
    docs.push({ file: rel, slug: `${section}/${base}`, audience: fm.audience, type: fm.type, body: text.replace(/^---\n[\s\S]*?\n---\n+/, '') });
  }
};
walk(docsRoot);

const clean = (s: string) => s.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[`*_]/g, '').replace(/\s+/g, ' ').trim();
rmSync(out, { recursive: true, force: true });
const pagesOf: Record<string, string[]> = { user: [], developers: [] };
for (const d of docs) {
  const h1 = d.body.match(/^# (.+)$/m);
  const title = h1 ? clean(h1[1]!) : d.slug;
  const body = d.body.replace(/^# .+\n+/m, '');
  const para = body.split(/\n\s*\n/).map((x) => x.trim()).find((x) => x && !/^(#|<|[-*>|]|\d+\.|```)/.test(x)) ?? '';
  let description = clean(para);
  if (description.length > 160) description = description.slice(0, 157).replace(/\s+\S*$/, '') + '...';
  const file = join(out, 'docs', `${d.slug}.md`);
  mkdirSync(join(file, '..'), { recursive: true });
  writeFileSync(file, `---\ntitle: ${JSON.stringify(title)}\ndescription: ${JSON.stringify(description)}\n---\n\n${body}`);
  pagesOf[d.slug.split('/')[0]!]!.push(d.slug.split('/')[1]!);
}
for (const [dir, title] of [['user', 'User guide'], ['developers', 'Developer guide']] as const) {
  if (!pagesOf[dir]!.length) continue;
  writeFileSync(join(out, 'docs', dir, 'meta.json'), JSON.stringify({ title, pages: pagesOf[dir] }, null, 2) + '\n');
}
mkdirSync(join(out, 'docs'), { recursive: true });
writeFileSync(join(out, 'docs', 'meta.json'), JSON.stringify({ pages: ['index', 'user', 'developers'] }, null, 2) + '\n');
const feat = JSON.parse(readFileSync(resolve('features.json'), 'utf8')) as { hero: { lead: string } };
writeFileSync(join(out, 'docs', 'index.md'), `---\ntitle: Documentation\ndescription: ${JSON.stringify(feat.hero.lead)}\n---\n\nStart with the user guide. The developer guide is for people who build on or work on the project.\n`);

// --- release highlights ------------------------------------------------------------------------
const release = { version: '', date: '', bullets: [] as string[] };
const changelog = join(repoRoot, 'CHANGELOG.md');
if (existsSync(changelog)) {
  const lines = readFileSync(changelog, 'utf8').split('\n');
  const start = lines.findIndex((l) => /^## /.test(l) && !/unreleased/i.test(l));
  if (start >= 0) {
    const head = lines[start]!.replace(/^## /, '');
    release.version = (head.match(/\[?v?(\d+\.\d+\.\d+[^\]\s]*)\]?/) ?? [])[1] ?? head;
    release.date = (head.match(/\d{4}-\d{2}-\d{2}/) ?? [''])[0];
    for (const l of lines.slice(start + 1)) {
      if (/^## /.test(l)) break;
      const b = l.match(/^[-*] (.+)$/);
      if (b && release.bullets.length < 5) release.bullets.push(clean(b[1]!));
    }
  }
}
writeFileSync(join(out, 'release.json'), JSON.stringify(release, null, 2) + '\n');
console.log(`Wrote ${docs.length} doc pages (${skipped} files without front matter skipped), release ${release.version || 'none'}.`);
