import { describe, expect, test } from 'bun:test';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { findStars } from '../scripts/check-no-stars';

const dirWith = (files: Record<string, string>) => {
  const d = mkdtempSync(join(tmpdir(), 'stars-'));
  for (const [name, text] of Object.entries(files)) {
    mkdirSync(join(d, name, '..'), { recursive: true });
    writeFileSync(join(d, name), text);
  }
  return d;
};

describe('check-no-stars', () => {
  test('kit source is clean', () => {
    expect(findStars(join(import.meta.dir, '../src'))).toEqual([]);
  });
  test('scaffold is clean', () => {
    expect(findStars(join(import.meta.dir, '../scaffold'))).toEqual([]);
  });
  test.each([
    ['stargazer lookup', 'const n = json.stargazers_count;'],
    ['star lookup helper', "import { getStars } from '@/kit/stars';"],
    ['star button', '<a className="btn star" href={gh}>GitHub</a>'],
    ['star glyph', '<span>★ 120</span>'],
    ['star history', '<img src="https://api.star-history.com/svg?repos=a/b">'],
    ['star badge or widget', '<a data-show-count="true" class="github-button">Star</a>'],
  ])('fails on a %s', (rule, line) => {
    const hits = findStars(dirWith({ 'src/x.tsx': line }));
    expect(hits.map((h) => h.rule)).toContain(rule);
  });
  test('does not trip on words that contain "star"', () => {
    expect(findStars(dirWith({ 'a.md': 'Start here. Starting the starter kit.' }))).toEqual([]);
  });
});
