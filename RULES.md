# Rules

Every managed rule lives in `registry/rules.json` and is generated into a
filter list. This document explains the rule model, provenance, promotion and
removal.

## Categories

| Category | Meaning | Typical list |
| --- | --- | --- |
| `anti-adblock-core` | Detection scripts, blocking pages, root elements | `anti-adblock` |
| `anti-adblock-overlay` | Full-screen/modal overlays and backdrops | `anti-adblock-overlays` |
| `anti-adblock-popup` | Repeating prompts, banners, notices | `anti-adblock-popups` |
| `video-player` | Player overlays and playback interruption warnings | `video-player` |
| `cosmetic-hardening` | Narrow cosmetic rules that do not fit another category | `cosmetic` |
| `network-hardening` | Network rules with a documented, reproducible reason | `anti-adblock` or `core` |

Types: `cosmetic`, `network`, `scriptlet`, `exception`.

Statuses:

- `stable` - verified by fixture, allowed in a stable list.
- `experimental` - candidate, only in the experimental list.
- `legacy-unverified` - historical rule preserved with provenance, never
  promoted without a fixture.
- `deprecated` - no longer emitted; kept for history.
- `rejected` - deliberately not emitted; kept as a documented decision.

## Metadata fields

```json
{
  "id": "overlay-generic-001",
  "domain": "*",
  "category": "anti-adblock-overlay",
  "type": "cosmetic",
  "rule": "##.adblock-overlay",
  "source": "independent-research",
  "status": "stable",
  "list": "anti-adblock-overlays",
  "risk": "low",
  "last_verified": "2026-12-14",
  "test_fixture": "basic-overlay",
  "reason": "why the rule exists and why it is safe"
}
```

- `id` is unique and stable forever (`<topic>-<slug>-NNN`).
- `domain` is `*` for generic rules or the host the rule is scoped to.
- `source` must exist in `src/rules/provenance.js`.
- `last_verified` is the last time the rule was checked against its fixture or
  source, not the last time a site was visited.
- `test_fixture` is required for `stable` and `experimental`.

## Adding a rule

1. Reproduce the anti-adblock mechanism in a fixture under `tests/fixtures/`
   (HTML + JSON sidecar). Describe the DOM, requests, and what must be
   mitigated versus preserved.
2. Write the narrowest rule that mitigates the obstruction. Prefer an exact
   class/id or a compound selector over a substring; prefer cosmetic over
   network; prefer a documented exception over breaking a page.
3. Add a registry entry with provenance, risk, fixture and reason.
4. Run `node scripts/build.js` and `node scripts/validate.js`.
5. Run the full test suite. Every stable rule must be exercised by a fixture.
6. Check overlap: `node scripts/check-overlap.js <uBO or EasyList files>`.

## Promoting experimental to stable

A rule may be promoted only when:

- It has a reproducible fixture with a "with" and "without" behavior.
- False-positive fixtures (modal, auth, consent) remain untouched.
- The selector is simulatable or has a real browser test.
- Network rules have a documented reason and an allowed-request test.
- No exact duplicate exists in uBO's `uAssets` lists or EasyList.

## Removing or deprecating a rule

- Never delete silently: set `status` to `deprecated` and explain in `notes`
  and the changelog.
- Do not delete a rule merely because it was not recently triggered; rare
  mechanisms are still valid. Delete when the mechanism is provably obsolete,
  the rule is unsafe, or it duplicates a maintained upstream rule.
- Remove the associated fixture only when no other rule references it.

## Exceptions

Use an exception (`@@…`, `#@#…`, `#@$#…`) when a rule is correct in general but
harmful in a specific context. Exceptions must be as narrow as possible, e.g.
`@@||blockadblock.com^$script,domain=blockadblock.com` rather than a global
whitelist.

The userscript protects authentication, payment, consent and privacy dialogs by
name before removing anything. Filter rules should be narrow enough not to need
that protection, and false-positive fixtures enforce it.

## Rejected patterns (do not resubmit without new evidence)

- Substring class matches such as `div[class*="ad"]`.
- Hiding `html`/`body` detection flags.
- Whitelisting ad networks or content lockers.
- Blocking general-purpose libraries, analytics or CDNs.
- Rules that bypass paywalls, DRM, logins or subscriptions.
- Site-specific script URL blocks from 2015 without a live, reproducible source.

## Provenance

Every imported historical rule must remain traceable to its repository,
license and original line. `research/RULE_PROVENANCE.md` is the ledger;
`filters/NOTICE` carries the attribution required by CC BY-SA 4.0.
