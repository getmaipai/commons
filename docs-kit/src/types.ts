export type SiteConfig = {
  /** Picks the accent colours: 'home' cyan, 'stack' orange; any other name gets the default cyan. */
  product: string;
  name: string; // "MaiPai Home"
  repo: { user: string; repo: string };
  logo: { light: string; dark: string }; // public paths, no base path
  docsHref: string; // the one Docs link
  featuresHref?: string; // omit when the site has no features index
  getStartedHref: string;
  sponsorHref: string; // https://github.com/sponsors/JesseWebDotCom until the org profile is approved
  legalHref: string; // the Legal notice page
  privacyHref?: string;
  aboutHref?: string; // the AI transparency About page
  /** Optional try-it demo (playground, simulator, live demo). Renders a nav link beside Docs and a secondary hero button. */
  demo?: { label: string; href: string };
  license?: string; // defaults to AGPL-3.0
  /** Extra footer links (a sister product, an integrations list). Never in the nav. */
  footerLinks?: { text: string; href: string }[];
};
export type Area = { slug: string; title: string; line: string; icon: string };
