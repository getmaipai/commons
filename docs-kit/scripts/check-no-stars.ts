// Fails when a site source has a star count, a star button or a stargazer lookup (org rule, 2026-12-08).
// Usage: bun scripts/check-no-stars.ts <dir>...   (exit 1 on a hit)
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

export const STAR_PATTERNS: [string, RegExp][] = [
  ['stargazer lookup', /stargazers?(_count)?/i],
  ['star lookup helper', /\bgetStars\b|\bSTAR_THRESHOLD\b/],
  ['star button', /btn[ -]star|class(Name)?=["'`][^"'`]*\bstar\b/],
  ['star glyph', /★|⭐/],
  ['star history', /star-history/i],
  ['star badge or widget', /shields\.io\/(github\/)?stars|buttons\.github\.io|data-show-count|github-button/i],
];

const SKIP = new Set(['node_modules', '.next', 'out', '.git', 'content']);
const EXT = /\.(tsx?|jsx?|mjs|css|json|html|md|mdx)$/;

export function findStars(dir: string): { file: string; line: number; rule: string }[] {
  const hits: { file: string; line: number; rule: string }[] = [];
  const walk = (d: string) => {
    for (const name of readdirSync(d)) {
      if (SKIP.has(name)) continue;
      const p = join(d, name);
      if (statSync(p).isDirectory()) walk(p);
      else if (EXT.test(name) && !/^check-no-stars\./.test(name) && !p.endsWith('bun.lock')) {
        readFileSync(p, 'utf8').split('\n').forEach((text, i) => {
          for (const [rule, re] of STAR_PATTERNS) if (re.test(text)) hits.push({ file: p, line: i + 1, rule });
        });
      }
    }
  };
  walk(dir);
  return hits;
}

if (import.meta.main) {
  const dirs = process.argv.slice(2);
  if (!dirs.length) { console.error('usage: check-no-stars.ts <dir>...'); process.exit(2); }
  const hits = dirs.flatMap(findStars);
  for (const h of hits) console.error(`${h.file}:${h.line}: ${h.rule}. Sites show no star counts or star buttons; link "View on GitHub" instead.`);
  if (hits.length) process.exit(1);
  console.log('no star counts or star buttons');
}
