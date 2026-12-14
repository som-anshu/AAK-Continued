# Detection methods and mitigation status

Research note, 2026-12-14. Mechanisms are summarized from the sources listed at
the bottom; no article text is copied and no vendor product is recommended.

## Detection primitives

| Class | Concrete signals | What AAK-Continued does | Limits |
| --- | --- | --- | --- |
| **Bait elements** | Injects fake ad containers and checks `offsetHeight`/`offsetWidth`, `getBoundingClientRect()`, `clientHeight`, or computed `display`/`visibility`. Zero size means "blocked". | Opt-in userscript `bait` handler keeps known bait selectors measurable (1x1, off-screen, invisible). Experimental scriptlet `set-constant, canRunAds, true`. | Only known selectors; a bait element removed entirely is not recreated; touching real ad slots can affect layout, hence opt-in. |
| **Script-load checks** | Loads an ad-network file and watches `onerror`, or checks that an ad global (`googletag`, `adsbygoogle`, ...) exists. | Targeted BlockAdBlock and FuckAdBlock network rules with fixtures. | No general fix: making arbitrary ad scripts load means serving ads. That is the ad blocker's job. |
| **CSS detection** | Sibling/`:has()` rules reveal a panel when a bait is hidden; CSS custom-property probes. | Cosmetic rules hide the resulting purpose-named panel. | Novel selectors need per-site rules; generic selectors are not guessed. |
| **Timing / behavioral** | Measures request duration, blocked-resource counts, or DOM-mutation timing. | Nothing beyond the userscript pass limit, which prevents runaway observer loops. | Filter lists cannot normalize request timing. |
| **Fingerprinting** | Looks for injected content scripts, modified globals, or timing anomalies from extension code. | No overrides of `fetch`, `XMLHttpRequest`, `appendChild` or `createElement`; minimal userscript grants; small handler surface. | uBO itself is observable from the page. System-level or DNS filtering sits outside the browser but is outside this project's scope. |
| **Server-side** | Server-side ad insertion (SSAI) and server-side request analysis. | Nothing. | Not solvable client-side; documented as out of scope. |

## Libraries and observed implementations

| Implementation | Signal | Our response |
| --- | --- | --- |
| **BlockAdBlock** | Bait element plus a detection script from `blockadblock.com`. | Cosmetic rules for its root element, third-party script rule, self-exception on its own demo site. |
| **FuckAdBlock** | Bait element plus a detection script. | Filename-scoped script rule (`/fuckadblock.$script`); bait handler covers its containers when enabled. |
| **AdBlock Detector (jQuery plugins)** | Bait/script checks. | Covered by bait and generic overlay handling where the DOM exposes purpose-named elements. |
| **YouTube enforcement** | `ytd-enforcement-message-view-model` dialog ("Ad blockers violate YouTube's Terms of Service"). | Domain-scoped cosmetic rule; player and video are untouched. |
| **YouTube "Experiencing interruptions?"** | Bottom-left snackbar drawn as `snackbar-view-model` inside `.ytSnackbarContainer...`; the old toast selector no longer matches (Brave issue #61977). | Text-scoped cosmetic rule on `.snackbarViewModelEngagementBarWrapper:has-text(/Experiencing interruptions\?/i)` so other snackbars survive. |
| **Consent managers** (Sourcepoint, Admiral, cookie banners) | Consent/privacy dialogs. | Deliberately **not** treated as anti-adblock: the userscript skips protected dialogs and no rule targets them. |

## Selected changes made from this research

- Added `:has-text()` support to the selector simulator, so text-scoped rules
  are testable.
- Added YouTube rules for the enforcement dialog and the interruption snackbar,
  each with a fixture that also contains a look-alike element that must survive.
- Added a FuckAdBlock network rule with a documented request fixture.
- Added a text-signature fallback to the userscript overlay handler: a dialog
  container is only removed when its text carries a strong anti-adblock
  imperative, and the protected-dialog guard still runs first.

## Sources

- AdLock, "How to Bypass Ad Blocker Detection: Methods That Still Work"
  (https://adlock.com/blog/how-to-stop-ad-blocker-detection-on-websites/),
  accessed 2026-12-14.
- bscan.info, "How Websites Detect Your Ad Blocker (and When They're Wrong)"
  (https://bscan.info/markdown/blog/adblock-detection), accessed 2026-12-14.
- M. H. Mughees et al., "A First Look at Ad-block Detection"
  (https://arxiv.org/html/1605.05841v1), accessed 2026-12-14.
- Brave browser issue #61977, "YouTube 'Experiencing interruptions?' popup no
  longer hidden"
  (https://github.com/brave/brave-browser/issues/61977), accessed 2026-12-14.
- uBlock Origin Resources Library
  (https://github.com/gorhill/uBlock/wiki/Resources-Library), for scriptlet
  semantics.
- uBlock Origin uAssets filter lists (https://github.com/uBlockOrigin/uAssets),
  checked for exact-rule overlap only.
