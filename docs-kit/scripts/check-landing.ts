// Fails when the landing config has no real picture of the product (org rule, 2026-12-10): a screenshot, device photo,
// GIF or diagram, not a logo. features.json needs `heroImage` or a `screens` entry with `src` and `alt`.
// Usage: bun scripts/check-landing.ts [features.json] [public-dir]   (exit 1 with a plain message)
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export type LandingImage = { src?: string; alt?: string; caption?: string };
export type LandingConfig = { heroImage?: LandingImage; screens?: LandingImage[] };

const PICTURE = /\.(png|jpe?g|webp|gif|svg|avif)(\?.*)?$/i;
const LOGO = /(^|[\/_.-])(logo|logos|icon|icons|favicon|brand|wordmark)([\/_.-]|$)/i;

/** Why one entry is not a real product picture, or '' when it is. */
export function imageProblem(img: LandingImage | undefined, publicDir?: string): string {
  if (!img || typeof img.src !== 'string' || !img.src.trim()) return 'it has no image path (src)';
  if (/todo/i.test(img.src)) return `the image path still says TODO (${img.src})`;
  if (!PICTURE.test(img.src)) return `${img.src} is not a picture file (use png, jpg, webp, gif, svg or avif)`;
  if (LOGO.test(img.src)) return `${img.src} looks like a logo or icon; use a screenshot, photo or diagram of the product`;
  if (typeof img.alt !== 'string' || img.alt.trim().length < 8 || /todo/i.test(img.alt)) {
    return `${img.src} has no alt text; describe what the picture shows in a sentence`;
  }
  if (publicDir && img.src.startsWith('/') && !existsSync(join(publicDir, img.src))) {
    return `${img.src} is not in ${publicDir}`;
  }
  return '';
}

/** '' when the landing config passes, else one plain message. */
export function landingImageProblem(cfg: LandingConfig, publicDir?: string): string {
  const entries = [cfg.heroImage, ...(cfg.screens ?? [])].filter((e): e is LandingImage => e !== undefined);
  if (entries.some((e) => imageProblem(e, publicDir) === '')) return '';
  const why = entries.length ? ` Checked: ${entries.map((e) => imageProblem(e, publicDir)).join('; ')}.` : '';
  return 'The landing page needs at least one real picture of the product, not a logo. Set "heroImage" ({ "src", "alt" }) or add a "screens" entry in features.json, with the image in public/.' + why;
}

if (import.meta.main) {
  const file = process.argv[2] ?? 'features.json';
  const pub = process.argv[3] ?? 'public';
  const msg = landingImageProblem(JSON.parse(readFileSync(file, 'utf8')) as LandingConfig, pub);
  if (msg) {
    console.error(msg);
    process.exit(1);
  }
  console.log('Landing picture check passed.');
}
