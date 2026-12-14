# Changelog

All notable changes to AAK-Continued are documented here. The format follows
Keep a Changelog and the project uses Semantic Versioning.

## [0.1.4] - 2026-12-14

### Fixed

- Subscribe links no longer point at `subscribe.adblockplus.org` (which may be
  unreachable). They now use the local `abp:subscribe` form handled by the ad
  blocker, with the copy/import path as the reliable fallback.

## [0.1.3] - 2026-12-14

### Fixed

- "Add to uBO" now copies the list URL and explains the uBO import steps,
  instead of relying on uBO intercepting subscribe links (which only works in
  some setups). A separate "Subscribe link" remains for right-click use.

## [0.1.2] - 2026-12-14

### Added

- YouTube rules: the enforcement dialog and the text-scoped "Experiencing
  interruptions?" snackbar, each with a fixture containing a look-alike element
  that must survive.
- FuckAdBlock network rule with a request fixture.
- `:has-text()` support in the selector simulator.
- Text-signature fallback in the userscript overlay handler for walls without
  vendor-specific class names.

### Changed

- `research/DETECTION_METHODS.md` expanded with mechanism and library research
  plus sources.

## [0.1.1] - 2026-12-14

### Added

- Opt-in bait-element handler that keeps known bait containers measurable, plus
  `research/DETECTION_METHODS.md` documenting each detection class and its
  mitigation status.
- `@updateURL`/`@downloadURL` in the userscript so Violentmonkey/Tampermonkey can
  auto-update it.

### Changed

- Install helper page recommends enabling uBO's own *uBlock filters -
  Annoyances* as a companion.

## [0.1.0] - 2026-12-14

### Added

- Initial registry (`registry/rules.json`) as the single source of truth for
  managed rules, with provenance, risk, status, fixture and verification date.
- Filter generation for seven separate uBlock Origin lists:
  core, anti-adblock, anti-adblock-overlays, anti-adblock-popups, video-player,
  cosmetic and experimental.
- Validation, deduplication, metadata generation and overlap checking scripts.
- Optional userscript with modular overlay, popup and video handlers, a kill
  switch, debug controls, pass limits and contained error handling.
- Userscript settings panel (menu command, `Alt+Shift+A`, or
  `?aak_settings=1`) with per-handler toggles, debug mode and persisted
  GM/local storage.
- Static install helper page (`site/index.html`) with subscribe links,
  per-list copy buttons, a "your setup" URL box and locally stored preferences.
- Zero-dependency test suite: parser, validator, deduplicator, generator,
  metadata, domain matching, selector simulation, bundler, userscript handlers
  and fixture-driven integration tests.
- Controlled HTML fixtures for basic, delayed, MutationObserver, bait, CSS, JS,
  repeated popup, banner, video, SPA and false-positive (modal, auth, consent)
  scenarios.
- Optional Playwright Firefox integration test (skipped when Playwright is not
  installed) and an optional live-site probe.
- GitHub Actions for pull-request validation, scheduled maintenance and
  releases.

### Preserved from historical AAK

- Three legacy cosmetic rules (`###adbuddy-overlay`,
  `###adbuddy-no-adb-container`, `##.deadblocker-header-bar`) kept in the
  experimental list with CC BY-SA 4.0 provenance and no promotion without a
  reproducible fixture.

### Rejected

- Ad-network whitelist exceptions, 2015-era script URL blocks and broad
  substring selectors. See `research/RULE_PROVENANCE.md`.

### Known limitations

- Rules are verified against controlled fixtures only; no live website has been
  verified in this environment. uBlock Origin itself is not loaded in CI.
