import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  AreaCards, Banner, Chips, DemoCta, FamiliarCards, Footer, Hero, InfoCards, Kit, Nav, Section, Sponsors, StackBand, Stats,
} from '../src/blocks';
import { CopyCommand } from '../src/client';
import type { SiteConfig } from '../src/types';

const site: SiteConfig = {
  product: 'stack',
  name: 'MaiPai Stack',
  repo: { user: 'getmaipai', repo: 'stack' },
  logo: { light: '/l.png', dark: '/d.png' },
  docsHref: '/docs',
  featuresHref: '/features',
  getStartedHref: '/docs/user/install',
  sponsorHref: 'https://github.com/sponsors/JesseWebDotCom',
  legalHref: '/legal',
  privacyHref: '/docs/user/privacy',
  aboutHref: '/about',
};
const html = (el: React.ReactElement) => renderToStaticMarkup(el);

describe('hero picture', () => {
  test('Hero renders a product image instead of the switch panel', () => {
    const out = html(<Hero image={{ src: '/screens/o.png', alt: 'The overview screen', caption: 'Overview' }} eyebrow="e" title="T" lead="l" small="s" command="c" ctas={null} badges={null} />);
    expect(out).toContain('alt="The overview screen"');
    expect(out).not.toContain('Turn on what you use');
  });
});

describe('demo link', () => {
  const demo = { label: 'Try it', href: '/play' };
  test('nothing renders without a demo', () => {
    expect(html(<Nav site={site} />)).not.toContain('Try it');
    expect(html(<DemoCta site={site} />)).toBe('');
  });
  test('nav link sits right after Docs, hero button renders', () => {
    const nav = html(<Nav site={{ ...site, demo }} />);
    expect(nav.indexOf('Try it')).toBeGreaterThan(nav.indexOf('>Docs<'));
    expect(nav.indexOf('Try it')).toBeLessThan(nav.indexOf('Sponsor'));
    expect(html(<DemoCta site={{ ...site, demo }} />)).toContain('class="btn"');
    const hero = html(<Hero site={{ ...site, demo }} eyebrow="e" title="T" lead="l" small="s" command="c" ctas={null} badges={null} switches={[]} caption="c" />);
    expect(hero).toContain('Try it');
  });
  test('a full web address is used as is', () => {
    expect(html(<Nav site={{ ...site, demo: { label: 'Live demo', href: 'https://demo.example.com/' } }} />)).toContain('href="https://demo.example.com/"');
  });
});

describe('nav', () => {
  const out = html(<Nav site={site} />);
  test('has one Docs link, a Sponsor link and View on GitHub', () => {
    expect(out.match(/>Docs</g)?.length).toBe(1);
    expect(out).toContain('href="https://github.com/sponsors/JesseWebDotCom"');
    expect(out).toContain('View on GitHub');
    expect(out).toContain('href="https://github.com/getmaipai/stack"');
  });
  test('has no star count or button', () => {
    expect(out).not.toMatch(/\bstars?\b|★/i);
  });
  test('omits Features when the site has none', () => {
    expect(html(<Nav site={{ ...site, featuresHref: undefined }} />)).not.toContain('Features');
  });
});

describe('footer', () => {
  const out = html(<Footer site={site} />);
  test('carries the legal notice link and the licence line', () => {
    expect(out).toContain('href="/legal"');
    expect(out).toContain('Legal notice');
    expect(out).toContain('Code and documentation are licensed under AGPL-3.0.');
  });
  test('uses the site licence name when given', () => {
    expect(html(<Footer site={{ ...site, license: 'MIT' }} />)).toContain('licensed under MIT.');
  });
  test('lists Sponsor, About and Privacy', () => {
    for (const t of ['Sponsor', 'About', 'Privacy', 'GitHub']) expect(out).toContain(`>${t}<`);
  });
});

describe('landing blocks', () => {
  test('Kit sets the product token', () => {
    expect(html(<Kit product="home">x</Kit>)).toContain('data-product="home"');
  });
  test('Banner, Section, Stats, InfoCards, FamiliarCards, Chips render their data', () => {
    expect(html(<Banner>Pre-1.0</Banner>)).toContain('Pre-1.0');
    expect(html(<Section eyebrow="E" title="T" sub="S">c</Section>)).toContain('<h2>T</h2>');
    expect(html(<Stats items={[{ value: '4', label: 'setups' }]} />)).toContain('<b>4</b>');
    expect(html(<InfoCards items={[{ title: 'A', text: 'B', tag: 'C' }]} />)).toContain('<b>A</b>');
    expect(html(<FamiliarCards items={[{ from: 'X', does: 'Y', added: 'Z' }]} />)).toContain('From X');
    expect(html(<Chips items={['one']} />)).toContain('one');
  });
  test('AreaCards link into the base path', () => {
    const out = html(<AreaCards base="/features" product="stack" areas={[{ slug: 'setup', title: 'Setup', line: 'L', icon: '<path d="M0 0"/>' }]} />);
    expect(out).toContain('href="/features/setup"');
    expect(out).toContain('<path d="M0 0"/>');
  });
  test('Hero renders text, command and switches', () => {
    const out = html(<Hero eyebrow="e" title="Title" lead="lead" small="small" command="curl x" ctas={<a href="/x">Go</a>} badges={null} switches={[{ name: 'Chat', note: 'n', on: true }]} caption="cap" />);
    expect(out).toContain('curl x');
    expect(out).toContain('aria-label="On"');
  });
  test('Sponsors always offers Become a sponsor', () => {
    expect(html(<Sponsors />)).toContain('Become a sponsor');
  });
  test('StackBand and CopyCommand render', () => {
    expect(html(<StackBand stackHref="/s" />)).toContain('Built on MaiPai Stack');
    expect(html(<CopyCommand command="echo hi" />)).toContain('echo hi');
  });
});
