import Link from 'next/link';
import type { ReactNode } from 'react';
import { CopyCommand, ThemeToggle } from './client';
import { GithubMark, Icon } from './icons';
import { withBase } from './base';
import sponsorFile from './sponsors.json';
import type { Area, SiteConfig } from './types';

/** Wrapper that carries the product token set. Put it around every kit page. */
export function Kit({ product, children }: { product: SiteConfig['product']; children: ReactNode }) {
  return (
    <div className="kit" data-product={product}>
      {children}
    </div>
  );
}

export function Banner({ children }: { children: ReactNode }) {
  return <div className="banner">{children}</div>;
}

/** Internal paths use next/link (it adds the base path); full URLs are plain anchors. */
export function SiteLink({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  if (/^(https?:|mailto:)/.test(href)) return <a className={className} href={href}>{children}</a>;
  return <Link className={className} href={href}>{children}</Link>;
}

export const repoUrl = (site: SiteConfig) => `https://github.com/${site.repo.user}/${site.repo.repo}`;

/**
 * The one nav every MaiPai site has: Features (optional), one Docs link, Sponsor,
 * "View on GitHub", the theme toggle and Get started.
 */
export function Nav({ site }: { site: SiteConfig }) {
  return (
    <nav aria-label="Main">
      <div className="wrap">
        <Link className="brand" href="/" aria-label={site.name}>
          <img className="l-light" src={withBase(site.logo.light)} alt={site.name} />
          <img className="l-dark" src={withBase(site.logo.dark)} alt="" />
        </Link>
        <div className="links">
          {site.featuresHref && <SiteLink className="opt" href={site.featuresHref}>Features</SiteLink>}
          <SiteLink href={site.docsHref}>Docs</SiteLink>
          {site.demo && <SiteLink href={site.demo.href}>{site.demo.label}</SiteLink>}
          <a href={site.sponsorHref}>Sponsor</a>
        </div>
        <span className="sp" />
        <a className="btn" href={repoUrl(site)} title="View the code on GitHub" aria-label="View on GitHub">
          <GithubMark />
          <span className="gh-text">View on GitHub</span>
        </a>
        <ThemeToggle />
        <SiteLink className="btn pri" href={site.getStartedHref}>
          Get started
        </SiteLink>
      </div>
    </nav>
  );
}

/** Footer: links, the legal notice link and the licence line. */
export function Footer({ site }: { site: SiteConfig }) {
  const licence = site.license ?? 'AGPL-3.0';
  return (
    <footer>
      <div className="wrap">
        <span>
          {`${site.name}. Code and documentation are licensed under ${licence}.`}
        </span>
        <span>
          <a href={repoUrl(site)}>GitHub</a> &middot; <SiteLink href={site.docsHref}>Docs</SiteLink> &middot;{' '}
          <a href={site.sponsorHref}>Sponsor</a>
          {site.privacyHref && (
            <>
              {' '}&middot; <SiteLink href={site.privacyHref}>Privacy</SiteLink>
            </>
          )}
          {site.aboutHref && (
            <>
              {' '}&middot; <SiteLink href={site.aboutHref}>About</SiteLink>
            </>
          )}
          {(site.footerLinks ?? []).map((l) => (
            <span key={l.href}>
              {' '}&middot; <SiteLink href={l.href}>{l.text}</SiteLink>
            </span>
          ))}
          {' '}&middot; <SiteLink href={site.legalHref}>Legal notice</SiteLink>
        </span>
      </div>
    </footer>
  );
}

export type Switch = { name: string; note: string; on: boolean };

/** Split hero: text left, an illustrated switch panel right. */
/** A real picture of the product (screenshot, device photo, GIF or diagram) in the kit's frame. Never a logo. */
export function ProductImage({ image }: { image: { src: string; alt: string; caption?: string } }) {
  return (
    <figure className="shot" style={{ margin: 0 }}>
      <img src={withBase(image.src)} alt={image.alt} style={{ display: 'block', width: '100%', height: 'auto' }} />
      {image.caption && <figcaption className="small" style={{ padding: '10px 14px' }}>{image.caption}</figcaption>}
    </figure>
  );
}

/** Secondary hero button for the site's demo. Renders nothing when no demo is set. */
export function DemoCta({ site }: { site: SiteConfig }) {
  return site.demo ? <SiteLink className="btn" href={site.demo.href}>{site.demo.label}</SiteLink> : null;
}

export function Hero({
  site, image, eyebrow, title, lead, small, command, ctas, badges, switches, caption,
}: {
  site?: SiteConfig; image?: { src: string; alt: string; caption?: string }; eyebrow: string; title: ReactNode; lead: string; small: string; command: string;
  ctas: ReactNode; badges: ReactNode; switches?: Switch[]; caption?: string;
}) {
  return (
    <div className="herobg">
      <div className="wrap h2c">
        <div>
          <div className="eyebrow">{eyebrow}</div>
          <h1>{title}</h1>
          <p className="lead">{lead}</p>
          <p className="small">{small}</p>
          <div className="cta">{ctas}{site && <DemoCta site={site} />}</div>
          <CopyCommand command={command} />
          <div className="dl">{badges}</div>
        </div>
        {image ? <ProductImage image={image} /> : (
        <figure className="shot" style={{ margin: 0 }}>
          <div className="bar" aria-hidden><i /><i /><i /></div>
          <div className="tg">
            <h4>Turn on what you use</h4>
            {(switches ?? []).map((s) => (
              <div className="tgr" key={s.name}>
                <div>{s.name}<small>{s.note}</small></div>
                <span className={`sw${s.on ? ' on' : ''}`} role="img" aria-label={s.on ? 'On' : 'Off'} />
              </div>
            ))}
          </div>
          <figcaption className="cap">{caption ?? ''}</figcaption>
        </figure>
        )}
      </div>
    </div>
  );
}

export function Stats({ items }: { items: { value: string; label: string }[] }) {
  return (
    <div className="wrap" style={{ paddingBottom: 8 }}>
      <div className="stats">
        {items.map((s) => (
          <div className="stat" key={s.label}><b>{s.value}</b><small>{s.label}</small></div>
        ))}
      </div>
    </div>
  );
}

export function Section({ eyebrow, title, sub, alt, children }: { eyebrow?: string; title: string; sub?: string; alt?: boolean; children: ReactNode }) {
  return (
    <section className={alt ? 'alt-bg' : undefined}>
      <div className="wrap">
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h2>{title}</h2>
        {sub && <p className="sub">{sub}</p>}
        {children}
      </div>
    </section>
  );
}

export function InfoCards({ items }: { items: { title: string; text: string; tag: string }[] }) {
  return (
    <div className="cards">
      {items.map((c) => (
        <div className="card lift" key={c.title}><b>{c.title}</b><p>{c.text}</p><em className="mut">{c.tag}</em></div>
      ))}
    </div>
  );
}

export function FamiliarCards({ items }: { items: { from: string; does: string; added: string }[] }) {
  return (
    <div className="fam">
      {items.map((c) => (
        <div className="fc" key={c.from}>
          <span className="like">From {c.from}</span>
          <b>{c.does}</b>
          <span className="plus"><i>We added</i> {c.added}</span>
        </div>
      ))}
    </div>
  );
}

export function Chips({ items }: { items: string[] }) {
  return (
    <div className="pills" style={{ marginTop: 26 }}>
      {items.map((t) => (
        <span className="badge b-ok" style={{ padding: '6px 16px', fontSize: '.85rem' }} key={t}>{t}</span>
      ))}
    </div>
  );
}

export function AreaCards({ areas, base }: { areas: Area[]; base: string; product?: string }) {
  return (
    <div className="cards">
      {areas.map((a) => (
        <Link className="card" href={`${base}/${a.slug}`} key={a.slug}>
          <Icon paths={a.icon} />
          <b>{a.title}</b>
          <p>{a.line}</p>
          <em>Read about {a.title} &rarr;</em>
        </Link>
      ))}
    </div>
  );
}

export function Sponsors() {
  const list = sponsorFile.sponsors as { name: string; href: string; logo?: string }[];
  return (
    <section>
      <div className="wrap" style={{ textAlign: 'center' }}>
        <h2>Sponsors</h2>
        <p className="sub" style={{ marginInline: 'auto' }}>MaiPai is free and open source. These people and companies keep it that way.</p>
        <div className="pills">
          {list.map((s) => (
                <a className="badge b-plan" style={{ padding: '10px 24px', fontSize: '.9rem' }} href={s.href} key={s.name}>
                  {s.logo ? <img src={withBase(s.logo)} alt={s.name} height={28} /> : s.name}
                </a>
              ))}
        </div>
        <p style={{ marginTop: 20 }}>
          <a className="btn pri" href={sponsorFile.become}>Become a sponsor</a>
        </p>
      </div>
    </section>
  );
}

export function StackBand({ stackHref }: { stackHref: string }) {
  return (
    <section className="alt-bg">
      <div className="wrap">
        <div className="h2c" style={{ paddingBlock: 0 }}>
          <div>
            <div className="eyebrow">Built on MaiPai Stack</div>
            <h2>A foundation that keeps it running.</h2>
            <p className="sub">
              Home is the household hub. Underneath, Stack runs the engines on your own computer, queues the heavy work, fits everything in memory and tells you plainly when something needs help. It is what lets Home work for two people or twenty.
            </p>
            <a className="btn" href={stackHref}>Learn about Stack &rarr;</a>
          </div>
          <figure className="shot" style={{ margin: 0 }}>
            <div className="bar" aria-hidden><i /><i /><i /></div>
            <div className="health">
              <div className="hrow"><span>Pictures engine stopped</span><span className="btn pri" style={{ padding: '4px 12px' }}>Restart</span></div>
              <div className="hrow"><span>Update available: voice engine</span><span className="btn" style={{ padding: '4px 12px' }}>Update</span></div>
              <div className="hrow"><span>All other checks pass</span><span className="badge b-ok">Healthy</span></div>
            </div>
            <figcaption className="cap">Illustration, not a real screen.</figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}
