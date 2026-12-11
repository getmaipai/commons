# Changelog (`@maipai/docs-kit`)

Versions follow semver, tagged `docs-kit-vX.Y.Z`. Everything stays `0.x` until Stack, Home and paddy have adopted it.

## [Unreleased]

## [docs-kit-v0.2.6] - 2026-12-11

- Sponsor links point to https://github.com/sponsors/JesseWebDotCom until the org Sponsors profile is approved (scaffold default, sponsors.json).

## [docs-kit-v0.2.5] - 2026-12-10

### Changed
- Scaffold pins the org standards core to `std-v0.4.3` (was `std-v0.4.2`), whose `site-home-image` rule reads the landing source for a literal `<img>` with alt text. The scaffold landing now uses one instead of `ProductImage`.

## [docs-kit-v0.2.4] - 2026-12-10

### Added
- The landing config must carry a real picture of the product: `heroImage` or a `screens` entry in `features.json`, with alt text, not a logo. `scripts/check-landing.ts` fails `bun run sync` and the build with a plain message otherwise. `ProductImage` renders it; `Hero` takes an optional `image` (and `switches` and `caption` are now optional).

### Changed
- Scaffold pins the org standards core to `std-v0.4.2` (std-v0.4.3 was not tagged yet).

## [docs-kit-v0.2.3] - 2026-12-09

### Added
- Optional `demo: { label, href }` in `SiteConfig`: a nav link beside Docs and a secondary hero button (`DemoCta`, and `Hero` takes an optional `site`). Nothing renders without it. The scaffold landing page and README cover it.

## [docs-kit-v0.2.2] - 2026-12-08

### Changed
- Scaffold pins the org standards core to `std-v0.4.1` (was `std-v0.4.0`), which fixes the docs link 404.

## [docs-kit-v0.2.1] - 2026-12-08

### Fixed
- Scaffold sync calls the real docs gate (`standards/bin/docs-gate.ts`, std-v0.4.0): the repo, the repo that owns each shared folder, and the publish check on every copied file. The guessed `docs-gate.sh` call is gone.
- Scaffold README passes the gate (it had no H1); it documents the baseline and `--require-gate`.

## [docs-kit-v0.2.0] - 2026-12-08

### Added
- Scaffold docs sync accepts extra page roots through `docs-sources.json` (`from`, `into`), gates them, resolves their relative links and reports clashes.

## [docs-kit-v0.1.0] - 2026-12-08

### Added
- The merged Stack and Home site kit as one package, and the site scaffold with `scripts/new-site.sh`.
- Standard chrome: Docs, Sponsor, View on GitHub in the nav; legal notice and licence line in the footer.
- `scripts/check-no-stars.ts`, run by the scaffold build.

### Removed
- `stars.ts`, the star button and the star count. `extraLinks` and `integrationsHref` (use `footerLinks`).
