import Link from 'next/link';
import { DemoCta, Footer, InfoCards, Kit, Nav, Section, Sponsors, withBase } from '@maipai/docs-kit';
import { features, release, site } from '@/lib/site';

export const metadata = { title: site.name, description: features.hero.lead };

// The landing page is built from data: features.json (hero and feature cards) and
// content/release.json (the newest CHANGELOG section, written by scripts/sync-docs.ts).
export default function Page() {
  const h = features.hero;
  // The build (scripts/check-landing.ts) has already refused a config with no real picture of the product.
  const shot = [features.heroImage, ...features.screens].find((i) => i && !/todo|logo|icon|brand/i.test(i.src))!;
  return (
    <Kit product={site.product}>
      <Nav site={site} />
      <div className="herobg">
        <div className="wrap h2c">
          <div>
            <div className="eyebrow">{h.eyebrow}</div>
            <h1>{h.title.before}<span className="hl">{h.title.hl}</span>{h.title.after}</h1>
            <p className="lead">{h.lead}</p>
            <p className="small">{h.small}</p>
            <div className="cta">
              <Link className="btn pri" href={features.cta.href}>{features.cta.label}</Link>
              <a className="btn" href={`https://github.com/${site.repo.user}/${site.repo.repo}/releases`}>Releases</a>
              <DemoCta site={site} />
            </div>
          </div>
          {/* A literal <img> with alt text: the docs gate (site-home-image) reads this file for a real product picture. */}
          <figure className="shot" style={{ margin: 0 }}>
            <img src={withBase(shot.src)} alt={shot.alt} style={{ display: 'block', width: '100%', height: 'auto' }} />
          </figure>
        </div>
      </div>
      <Section alt eyebrow="What it does" title={`What ${site.name} takes care of.`}>
        <InfoCards items={features.areas.map((a) => ({ title: a.name, text: a.card, tag: '' }))} />
      </Section>
      {release.bullets.length > 0 && (
        <Section eyebrow={`Latest release ${release.version}`} title="What is new." sub={release.date}>
          <ul className="sq">
            {release.bullets.map((b) => <li key={b}><span>{b}</span></li>)}
          </ul>
        </Section>
      )}
      <Sponsors />
      <Footer site={site} />
    </Kit>
  );
}
