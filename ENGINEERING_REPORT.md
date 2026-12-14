# Engineering report - AAK-Continued 0.1.0

Date: 2026-12-14

## What was implemented

A complete, registry-driven repository at `~/Desktop/AAK-Continued`:

- **Rule registry** (`registry/rules.json`, 24 entries): provenance, risk,
  status, list, fixture and verification date per rule. Metadata summary in
  `registry/metadata.json`.
- **Rule engine** (`src/rules/`): uBO syntax parser, schema/validator (including
  duplicate, type mismatch, future-date, provenance and experimental-leak
  checks), deduplicator, conflict detector, deterministic list generator and
  metadata generator.
- **Seven independently subscribable lists** (`filters/`): core, anti-adblock,
  anti-adblock-overlays, anti-adblock-popups, video-player, cosmetic,
  experimental. Headers are uBO-compatible `!` comments.
- **Optional userscript** (`src/userscript/`, built to
  `userscripts/aak-continued.user.js`): modular overlay, popup and video
  handlers with domain matching, detection, mitigation, cleanup, contained
  errors, protected-dialog guard, scroll unlock, kill switch, debug controls,
  debounced MutationObserver scan and a pass limit. Grants only
  `GM_getValue`, `GM_setValue` and `GM_registerMenuCommand` (settings/menu),
  with a localStorage fallback and no remote code.
- **Settings UX**: a shadow-DOM settings panel reachable from the userscript
  menu, `Alt+Shift+A` or `?aak_settings=1`, with enabled/handler/debug toggles.
- **One-click install page** (`site/index.html`, published at the Pages root):
  click-to-subscribe links, per-list copy buttons, a setup URL box, and
  preferences stored locally only.
- **Tooling** (`scripts/`): build (with `--check` for CI), validate, deduplicate,
  metadata, overlap check against upstream lists, DNS domain audit, release
  packaging with checksums and notes, optional live-site probe.
- **Tests**: unit, simulation/integration and regression suites (88 tests total:
  87 pass, 1 skipped because Playwright is not installed). An end-to-end test
  executes the built userscript artifact in a DOM-like VM context.
- **CI/CD** (`.github/workflows/`): pull-request validation, scheduled
  maintenance (source availability + upstream overlap report), tag release with
  Pages deployment. Issue/PR templates and Dependabot config included.
- **Documentation**: README, CONTRIBUTING, RULES, TESTING, SECURITY, CHANGELOG,
  CODE_OF_CONDUCT, research records and this report.

### Improvements over the suggested architecture

- The registry is the single source of truth instead of rules being spread
  across hand-edited text files.
- Zero runtime and zero required dev dependencies; the userscript bundler is a
  small, tested ESM→IIFE tool that rejects syntax it does not understand.
- Simulation is explicitly separated from real browser testing in code and
  documentation.
- Deterministic generation (no timestamps) makes `build --check` a reliable CI
  gate.
- Extra maintenance checks: exception-conflict detection, DNS domain audit and
  upstream overlap report.

## Historical rules preserved

Three AAK rules, all `legacy-unverified` in the experimental list, attributed
CC BY-SA 4.0 in `filters/NOTICE`:

- `###adbuddy-overlay` (AAK line 75)
- `###adbuddy-no-adb-container` (AAK line 74)
- `##.deadblocker-header-bar` (AAK line 109)

## Rules rejected and why

- Ad-network/content-locker whitelists (e.g.
  `@@||adworkmedia.com/gLoader.php?GID=$script,third-party`) - they serve ads,
  not anti-adblock mitigation.
- 2015-era script blocks (e.g. `/anti-ad-buster.js$script`) - no reproducible
  target.
- Broad substring selectors (e.g. `div[class*="ad"]`) - hide legitimate layout.
- Body/html detection flags - would hide the whole page.
- Wholesale historical lists and their 790 exceptions - mostly obsolete or
  counterproductive.

Details: `research/RULE_PROVENANCE.md`.

## Which websites were actually tested

**None.** No Firefox/uBlock Origin is installed in this environment and no live
website was verified. The optional live probe was run and both curated test
pages were unreachable (`fetch failed`), so they are reported `BLOCKED`, not
`PASS`. No compatibility claim is made for any website.

## Test results

Command: `node --test tests/unit tests/integration tests/regression`

- 88 tests, 87 pass, 0 fail, 1 skipped.
- Skipped: Playwright Firefox browser test (Playwright not installed).
- Also run successfully:
  - `node scripts/build.js --check` - all generated files up to date.
  - `node scripts/validate.js` - 24 entries, 0 errors, 0 warnings.
  - `node scripts/deduplicate.js --strict` - no duplicates.
  - `node scripts/check-overlap.js` against uAssets, EasyList annoyances and
    EasyPrivacy - 0 exact overlaps.
  - `node scripts/release.js` - dist artifacts + SHA256SUMS produced.
  - `node scripts/audit-domains.js` - blockadblock.com resolves.

These results validate syntax, metadata, simulation and the userscript against a
fake DOM. They do **not** validate uBlock Origin behavior in a real browser.

## Known false positives

- None observed in the suite. The false-positive fixtures (modal, auth,
  consent) are untouched by both rules and userscript.
- The userscript intentionally prefers false negatives: it skips any dialog
  whose id/class/role looks like auth, payment, consent or privacy UI. A genuine
  anti-adblock overlay named e.g. `subscribe-modal` would be skipped.

## Known limitations

- No live-site verification, and no real uBO extension test in CI.
- Simulation supports only the uBO subset used here (compound cosmetic
  selectors, host/substring network patterns, common options; no regex,
  procedural selectors or redirect semantics).
- Scriptlets are experimental-only; one experimental scriptlet
  (`set-constant, canRunAds, true`) ships in the experimental list.
- The bait-element check itself is not prevented, only the resulting overlay is
  mitigated.
- Exact-rule overlap checking does not detect semantic duplicates.
- The subscription URLs and install page require the project to be published to
  GitHub Pages first (the page depends on JavaScript for the interactive list
  builder; the filter URLs are still printed in the page source).

## Remaining work

1. Run the Playwright Firefox suite (`npm i -D playwright`,
   `npx playwright install firefox`, `npm run test:browser`).
2. Manually verify the demo pages and real sites in Firefox + uBO; update
   `tests/live/sites.json` only with real results.
3. Investigate loading uBO into a real Firefox profile for extension-level tests
   (e.g. `web-ext` + manual harness) and document the outcome.
4. Promote `.adblock-banner` and the bait scriptlet only after live evidence.
5. Add domain-specific rules for verified anti-adblock sites, each with a
   fixture.
6. Periodically run the overlap report and retire rules superseded upstream.

## Steps to publish and maintain

1. Review the tree, then create the public repository and push (`main`).
2. Enable GitHub Pages with the "GitHub Actions" source.
3. Tag `v0.1.0` and push the tag - the release workflow builds, validates,
   publishes the GitHub release with `dist/**`, and deploys the Pages artifact.
4. Subscribe in uBO via the URLs in `README.md`.
5. Maintenance: weekly CI validates and reports upstream overlap; Dependabot
   watches actions; new rules go through fixture + registry + review as
   documented in `CONTRIBUTING.md`.

## Project status

Not production ready. It is a working, tested v0.1.0 foundation whose rules are
fixture-verified only. The quality bar ("small, well-tested") is met for the
rules that ship; the coverage bar ("works on real sites") still requires live
browser verification.
