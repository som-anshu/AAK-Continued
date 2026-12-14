# Testing

The project has four layers. They are deliberately kept separate so a simulated
test is never reported as a real uBlock Origin test.

| Layer | What it proves | Command |
| --- | --- | --- |
| Unit | Parser, validator, dedupe, generator, metadata, domain/selector logic, userscript handlers, bundler | `npm run test:unit` |
| Simulation | Registry rules against fixture DOM/request descriptions | `npm run test:integration` |
| Browser (optional) | Userscript behavior in real Firefox via Playwright | `npm run test:browser` |
| Live (optional, manual) | Reachability/robots of curated sites - never marks PASS | `npm run test:live` |

Full local suite:

```sh
node --test tests/unit tests/integration tests/regression
```

## Unit tests

Cover rule parsing (network options, cosmetic domain lists, scriptlets,
exceptions, regex `$` anchors), registry validation (duplicates, type mismatch,
future dates, unknown provenance, experimental leakage), deduplication,
exception conflicts, deterministic generation, metadata, uBO domain matching,
selector simulation, the ESM bundler, the userscript handlers against a fake
DOM, userscript settings persistence, and the install helper page (all stable
lists, local-only storage, no remote scripts).

## Simulation / integration tests

Each fixture is a pair:

- `tests/fixtures/<name>.html` - a realistic page with the obstruction.
- `tests/fixtures/<name>.json` - a machine-readable description of its DOM,
  network requests, and expected outcome.

The integration suite asserts that:

- every element in a sidecar exists in the HTML;
- stable cosmetic rules only match declared anti-adblock elements;
- false-positive pages (legitimate modals, auth, consent) are never matched;
- network rules block exactly the expected requests and exceptions cancel
  blocks on the allowed site;
- every stable rule is exercised by some fixture;
- experimental rules never leak into stable lists.

`src/compatibility/simulate.js` implements only the uBO subset this project
uses. It is a regression harness, **not** uBlock Origin.

## Browser tests

`tests/integration/browser.firefox.test.js` runs only if Playwright is
installed:

```sh
npm i -D playwright
npx playwright install firefox
npm run test:browser
```

It injects the built userscript into fixture pages and checks that overlays are
removed, scroll is restored, SPA/delayed overlays are handled, and legitimate
dialogs survive.

**Honest limitation:** uBlock Origin cannot be reliably loaded into Playwright
Firefox. The browser tests therefore validate the userscript, not the filter
lists. Filter behavior is covered by syntax validation and simulation only.

## Live tests

`tests/live/sites.json` is a curated list of publicly accessible test pages.
`node scripts/live-sites.js --check` makes one robots.txt and one homepage
request per site, respecting rate limits, and reports `BLOCKED` or
`NOT TESTED`. It never marks `PASS` without a browser verifying that the page is
still usable, and it never writes results back. Update the file manually after a
real verification.

## CI

`.github/workflows/validate.yml` runs on every pull request:

1. `node scripts/build.js --check`
2. `node scripts/validate.js`
3. `node scripts/deduplicate.js --strict`
4. `node --test tests/unit tests/integration tests/regression`

Browser and live tests are excluded from CI.
