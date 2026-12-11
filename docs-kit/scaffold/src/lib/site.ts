import features from '../../features.json';
import release from '../../content/release.json';
import type { Area, SiteConfig } from '@maipai/docs-kit/types';

export const site: SiteConfig = {
  product: '__PRODUCT__',
  name: '__NAME__',
  repo: { user: '__USER__', repo: '__REPO__' },
  logo: { light: '/brand/logo-light.svg', dark: '/brand/logo-dark.svg' },
  docsHref: '/docs',
  getStartedHref: '/docs',
  sponsorHref: 'https://github.com/sponsors/JesseWebDotCom',
  legalHref: '/legal',
  aboutHref: '/about',
  // Try-it demo (playground, simulator, live demo): uncomment to show a link beside Docs and a hero button.
  // demo: { label: 'Try it', href: '/demo' },
};

export const areas: Area[] = features.areas.map((a) => ({ slug: a.slug, title: a.name, line: a.card, icon: a.icon }));
export const docsAreaBase = '/docs';
export { features, release };
