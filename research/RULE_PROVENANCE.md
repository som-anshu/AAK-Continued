# Rule provenance

Every rule in `registry/rules.json` cites a `source` id defined in
`src/rules/provenance.js`. This document records how historical rules were
classified and why most were not imported.

No historical repository was copied wholesale. Rules were read line by line,
classified, and only individually justified rules were kept.

## Method

1. Fetch the historical list and userscript.
2. Parse active lines (exclude comments and headers) and count by form.
3. Classify each candidate as useful, obsolete, broken, unsafe or uncertain.
4. Re-express useful ideas in modern uBO syntax, never by blind copy.
5. Require a fixture before promotion to a stable list.
6. Record the decision for rejected rules here.

## Original AAK inventory (2026-12-14)

| Metric | Count |
| --- | --- |
| Active rules | 1,963 |
| `@@` exceptions | 790 |
| Blocking network rules | 348 |
| Cosmetic rules | 825 |
| `#@#` cosmetic exceptions | 367 |
| Distinct cosmetic domains | 594 |

The largest single category is exceptions: roughly 40% of all active lines
whitelist requests. Many of those whitelist ad networks and content lockers,
which serves ads rather than mitigating anti-adblock interference. They are not
compatible with this project's purpose.

## Preserved historical rules

All three are `legacy-unverified`, live only in `filters/experimental.txt`, and
are never promoted without a reproducible fixture.

| Registry id | Rule | Original AAK line | License |
| --- | --- | --- | --- |
| `legacy-adbuddy-001` | `###adbuddy-overlay` | line 75 | CC BY-SA 4.0 |
| `legacy-adbuddy-002` | `###adbuddy-no-adb-container` | line 74 | CC BY-SA 4.0 |
| `legacy-deadblocker-001` | `##.deadblocker-header-bar` | line 109 | CC BY-SA 4.0 |

Why preserve: they are purpose-named anti-adblock UI, low blast radius, and
document the continuity of the project. Why not promote: the upstream mechanism
has not existed in a testable form since AAK went dormant in 2016.

## Rejected examples

| Rule | Origin | Reason |
| --- | --- | --- |
| `@@||adworkmedia.com/gLoader.php?GID=$script,third-party` | AAK line 28 | Whitelists a content-locker ad network; defeats the user's blocking. |
| `/anti-ad-buster.js$script` | AAK line 47 | 2015-era script target, no reproducible source or live site. |
| `##div[class*="ad"]` | considered independently | Substring match hides legitimate layout (`header`, `shadow`, `download`, `badge`). |

Other rejected classes, not carried into the registry:

- Site-specific script URL blocks (hundreds of lines) whose targets no longer
  resolve.
- Broad `A[href*="..."]` affiliate rules that match unrelated links.
- Rules that hide `html`/`body` detection flags.
- Rules that whitelist analytics, ad networks or tracking endpoints.
- Rules already covered by uBO's built-in lists (checked exactly; see below).

## Uncertain rules

Rules whose mechanism could not be reproduced are neither imported nor called
obsolete. They stay in this document as leads. A future contributor with a
reproducible fixture can revive one through the normal registry process.

## Modern sources reviewed

- uBlock Origin `uAssets` filter lists (GPL-3.0): exact-rule overlap check found
  0 matches with our registry.
- EasyList annoyances and EasyPrivacy: 0 exact matches.
- Fuck Fuckadblock (MIT): its scriptlet/redirect approach was studied, but none
  of its rules were imported (scriptlets are experimental-only here).

Overlap was measured with `scripts/check-overlap.js`, which compares normalized
rules exactly and therefore does not detect semantically equivalent rules with
different domains or options. That limitation is intentional and documented.

## License handling

- Adapted AAK content remains CC BY-SA 4.0; attribution is in `filters/NOTICE`.
- MIT content (FFA) would be attributed per-rule if imported; none is imported.
- GPL-3.0 repositories (NanoCore, AAK-Cont) were consulted for architecture and
  userscript ideas; no source code or rule text was copied.
