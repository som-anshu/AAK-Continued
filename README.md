# AAK-Continued

A maintained, tested successor to [Anti-Adblock Killer](https://github.com/reek/anti-adblock-killer),
built for **uBlock Origin on Firefox** and friends (Firefox ESR, Floorp,
LibreWolf, Waterfox where feasible).

AAK-Continued is two things:

1. **A set of independently subscribable uBlock Origin filter lists** (the
   primary deliverable), generated from a machine-readable registry.
2. **An optional userscript** for anti-adblock cases that declarative cosmetic
   or network filtering cannot handle (for example restoring a locked body
   scroll).

It does not bypass paywalls, DRM, authentication or subscriptions. It mitigates
anti-adblock interference only.

> **Status:** v0.1.0. Every stable rule is verified against a controlled fixture
> in the test suite. No live website has been verified in this environment yet,
> and uBlock Origin itself is not loaded in CI. See
> [Known limitations](#known-limitations). Do not treat this as production
> ready.

## Design principles

- **Registry first.** `registry/rules.json` is the source of truth. Filter lists
  are generated; never edit them by hand.
- **Small and proven beats large and inherited.** A rule without a reproducible
  fixture is not promoted to a stable list.
- **Narrow selectors.** No `div[class*="ad"]`, no blanket modal hiding.
- **Protected UI is sacred.** The userscript never removes dialogs that look like
  authentication, payment, consent or privacy UI.
- **Stable and experimental never mix.** The experimental list is separate and
  is excluded from stable subscriptions.
- **No telemetry, no remote code, no tracking.** The userscript has `@grant none`
  and loads nothing from the network.

## Installation

### Easiest: the one-click install page

Once published, open **https://som-anshu.github.io/AAK-Continued/** (source:
`site/index.html`). Tick the lists you want, click **Add to uBO**, and optionally
install the userscript. The page has no analytics and stores your choices
locally only.

### Manual: uBlock Origin filter lists

In uBlock Origin: **Dashboard → Filter lists → Import…**, paste the subscription
URLs you want, then **Apply changes**.

Stable lists (once the project is published to GitHub Pages):

| List | Subscription URL |
| --- | --- |
| Anti-Adblock (recommended) | `https://som-anshu.github.io/AAK-Continued/filters/anti-adblock.txt` |
| Anti-Adblock Overlays | `https://som-anshu.github.io/AAK-Continued/filters/anti-adblock-overlays.txt` |
| Anti-Adblock Popups | `https://som-anshu.github.io/AAK-Continued/filters/anti-adblock-popups.txt` |
| Video Player | `https://som-anshu.github.io/AAK-Continued/filters/video-player.txt` |
| Core | `https://som-anshu.github.io/AAK-Continued/filters/core.txt` |
| Cosmetic hardening | `https://som-anshu.github.io/AAK-Continued/filters/cosmetic.txt` |

Experimental (never subscribe unless you are testing):

`https://som-anshu.github.io/AAK-Continued/filters/experimental.txt`

Until the project is hosted, import the files from `filters/` directly with
uBlock Origin's **Import from file** feature.

### 2. Optional userscript

1. Install [Violentmonkey](https://addons.mozilla.org/firefox/addon/violentmonkey/)
   (or Tampermonkey).
2. Open `userscripts/aak-continued.user.js` and install it.

The userscript is **optional**: the filter lists work without it.

After installing it, open **AAK-Continued settings** from the userscript menu or
press **Alt+Shift+A** to toggle the enabled state, individual handlers (overlay,
popup, video) and debug logging. Settings are stored via the userscript
manager's `GM_getValue`/`GM_setValue` (falling back to `localStorage`). Only
these three grants are used: no network access, no `unsafeWindow`.

### Kill switch and debugging

- Disable: in the page console run
  `localStorage.setItem('aak-continued:disabled', '1')` (or set
  `window.__AAK_CONTINUED_DISABLED__ = true` before the script runs).
- Debug: `localStorage.setItem('aak-continued:debug', '1')`, or add
  `?aak_debug=1` to the URL.

## Supported browsers and extensions

- Primary: Firefox Stable with uBlock Origin (full version).
- Best effort: Firefox ESR, Floorp, LibreWolf, Waterfox.
- uBlock Origin Lite is **not** a target.
- Userscript hosts: Violentmonkey (primary), Tampermonkey where supported.

## Repository layout

```
filters/          generated uBO lists (do not edit)
registry/         rules.json (source of truth) + metadata.json
src/rules/        parser, validator, deduplicator, generator, provenance
src/compatibility/domain + selector matching, rule simulation
src/userscript/   modular userscript source (bundled at build time)
src/utilities/    bundler and filesystem helpers
scripts/          build, validate, dedupe, metadata, overlap, release, live tests
tests/            unit, integration, regression, fixtures, live-site config
research/         historical research and rule provenance
```

## Development

Requires Node.js >= 20. There are no runtime or required dev dependencies.

```sh
node scripts/build.js            # regenerate filters, userscript, metadata
node scripts/build.js --check    # fail if generated files are stale (CI)
node scripts/validate.js        # registry + syntax + stable/experimental checks
node scripts/deduplicate.js      # duplicate report
node --test tests/unit tests/integration tests/regression
```

Optional: `npm i -D playwright && npx playwright install firefox` then
`npm run test:browser` for real Firefox tests of the userscript. Live-site
probing is `node scripts/live-sites.js --check`.

## Known limitations

- Rules are verified against synthetic fixtures, not live websites. Real-world
  coverage is unproven until sites are tested in a browser.
- uBlock Origin cannot be reliably loaded into Playwright Firefox, so browser
  tests exercise the userscript only; filter behavior is validated by syntax
  checks and simulation.
- The bait-element check is not prevented; only the resulting overlay is
  mitigated.
- Scriptlet rules are experimental only: they change page globals and need
  per-site verification.
- Overlap with uBO's own `uAssets` lists is measured by exact rule match, not
  semantic equivalence.

## Troubleshooting

- **A site is broken:** disable the list first, then report the domain and what
  broke. The userscript skips protected dialogs by design, but a filter rule can
  still be too broad.
- **Filters do not update:** uBO refreshes subscriptions periodically; use
  "Update now" in the dashboard.
- **Userscript does nothing:** check the kill switch flags above; the handler
  only acts on known anti-adblock signatures.

## Contributing and security

See [CONTRIBUTING.md](CONTRIBUTING.md), [RULES.md](RULES.md),
[TESTING.md](TESTING.md) and [SECURITY.md](SECURITY.md).

## License and attribution

- Code: GPL-3.0-only (see `LICENSE`).
- Filter lists: CC BY-SA 4.0 (see `filters/NOTICE`), matching the original AAK
  license. Adapted rules keep attribution in `research/RULE_PROVENANCE.md`.
- AAK-Continued is an independent project, not affiliated with the original
  authors of Anti-Adblock Killer, uBlock Origin or any listed site.
