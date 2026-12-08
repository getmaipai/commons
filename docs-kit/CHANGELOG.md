# Changelog (`@maipai/docs-kit`)

Versions follow semver, tagged `docs-kit-vX.Y.Z`. Everything stays `0.x` until Stack, Home and paddy have adopted it.

## [Unreleased]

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
