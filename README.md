# AAK-Continued

AAK-Continued is a local set of uBlock Origin-compatible filter lists plus an
optional userscript, aimed at anti-adblock interference on Firefox. It is a
continuation of ideas from the historical
[Anti-Adblock Killer](https://github.com/reek/anti-adblock-killer) project; it
is not affiliated with it.

## What it does

- **Filter lists** (`filters/`): hide anti-adblock overlays, blocking pages,
  repeated popups, warning banners and video-player interruption messages.
- **Optional userscript** (`userscripts/aak-continued.user.js`): removes
  matching overlay elements and restores a locked page scroll when declarative
  cosmetic filtering is not enough. It refuses to remove dialogs that look like
  authentication, payment, cookie-consent or privacy UI. It has a small settings
  panel (userscript menu, `Alt+Shift+A`, or `?aak_settings=1`) with per-handler
  toggles and a debug switch, including an opt-in, experimental handler that
  keeps known bait elements measurable.
- It does **not** bypass paywalls, DRM, authentication, subscriptions or access
  controls. It does not block general ads itself; use it alongside your normal
  ad blocker.
- It collects no data, sends no telemetry and loads no remote code.

## What is modified

Compared with the historical Anti-Adblock Killer list:

- **Kept:** three historical cosmetic rules, preserved with provenance in the
  experimental list only:
  `###adbuddy-overlay`, `###adbuddy-no-adb-container` and
  `##.deadblocker-header-bar`.
- **Rejected:** ad-network/content-locker whitelists (the original list is
  roughly 40% `@@` exceptions), 2015-era script URL blocks with no reproducible
  target, broad substring selectors such as `div[class*="ad"]`, and rules that
  hide `html`/`body` detection flags.
- **Reorganized:** every managed rule is an entry in `registry/rules.json` with
  source, status, risk, fixture and reason. Filter files are generated from it,
  never hand-edited.
- **Separated:** stable rules and unverified/experimental rules live in
  different lists and are never mixed.
- **Scoped:** selectors target purpose-named anti-adblock elements; network
  rules are limited to a documented library/path with an exception test.
- **Not copied:** no historical repository was imported wholesale. Details are
  in `research/RULE_PROVENANCE.md`.

## Installation

The click-and-add helper page is `site/index.html`. Open it directly, or use
the existing deployment at
https://som-anshu.github.io/AAK-Continued/ (it only builds URLs; hosting is
optional). The files can also be used from disk:

### uBlock Origin

1. Open the uBO dashboard → **Filter lists**.
2. Use **Import from file** for the lists you want (`filters/*.txt`), or paste a
   list's contents into **My filters**.
3. Do not enable `filters/experimental.txt` unless you are testing.

### Userscript (optional)

1. Install Violentmonkey (or Tampermonkey).
2. Open `userscripts/aak-continued.user.js` from disk and install it, or drag
   the file into the browser.
3. Open its menu → **AAK-Continued settings** (or press `Alt+Shift+A`).

The helper page is convenient but not required: subscribing to the raw list
URLs or importing the files both work.

## Repository layout

```
filters/          generated uBO lists
registry/         rules.json (source of truth) + metadata.json
src/rules/        parser, validator, deduplicator, conflict check, generator
src/compatibility/domain + selector matching, rule simulation
src/userscript/   modular userscript source (bundled at build time)
src/utilities/    ESM-to-IIFE bundler and filesystem helpers
scripts/          build, validate, dedupe, metadata, overlap, domain audit,
                  release packaging, optional live probe
tests/            unit, integration, regression, fixtures, live-site config
research/         historical research and rule provenance
site/             optional static install helper page
```

## Development

Requires Node.js >= 20. There are no runtime or required dev dependencies.

```sh
node scripts/build.js            # regenerate filters, userscript, metadata
node scripts/build.js --check    # fail if generated files are stale
node scripts/validate.js        # registry + syntax + stable/experimental checks
node scripts/deduplicate.js      # duplicate report
node --test tests/unit/*.test.js tests/integration/*.test.js tests/regression/*.test.js
```

Optional browser tests (userscript only): install Playwright and Firefox, then
`npm run test:browser`. Optional live probe: `node scripts/live-sites.js --check`.

## Verification status

- 92 tests: 91 pass, 0 fail, 1 skipped (the Playwright Firefox test, because
  Playwright is not installed).
- Rules are verified against controlled HTML fixtures, not live websites.
- uBlock Origin is not loaded in the automated tests; filter behavior is
  covered by syntax validation and a documented simulation harness.
- No website compatibility is claimed.

## Known limitations

- Bait-based detection is only neutralized when the opt-in bait handler is
  enabled, and only for known bait selectors; the resulting overlay is mitigated
  by default. See `research/DETECTION_METHODS.md` for what is and is not solvable.
- Scriptlet rules are experimental only.
- The userscript may skip a genuine anti-adblock dialog whose name looks like
  auth/payment/consent UI (a deliberate false negative).
- Simulation supports only the uBO subset this project uses.
- Overlap checks with upstream lists compare exact rules, not semantic
  equivalence.

## License and attribution

- Code and tooling: GPL-3.0-only (see `LICENSE`).
- Filter lists: CC BY-SA 4.0 (see `filters/NOTICE`), matching the original AAK
  license. Adapted historical rules keep attribution.
- Historical sources and their licenses are documented in `research/SOURCES.md`.
