# Detection methods and mitigation status

Research note, 2026-12-14. Mechanisms summarized from the AdLock article
"How to Bypass Ad Blocker Detection: Methods That Still Work"
(https://adlock.com/blog/how-to-stop-ad-blocker-detection-on-websites/) and
uBlock Origin's documented behavior. No article text is copied; the vendor's
product recommendations are not adopted.

The article groups detection into four classes. This is how AAK-Continued
responds to each.

| Mechanism | How it works | What AAK-Continued does | Limits |
| --- | --- | --- | --- |
| **Bait elements** | The page injects fake ad containers (`.adsbox`, `#banner-ad`, ...). If they are missing or have zero size, a blocker is assumed. | Opt-in userscript handler (`bait`) keeps known bait selectors measurable (1x1, off-screen, invisible). An experimental scriptlet `set-constant, canRunAds, true` is in the experimental list. | Only known selectors; a bait element removed entirely is not recreated; touching real ad slots can affect layout, hence opt-in. |
| **Script-loading checks** | The page loads an ad-network file and sees whether it executes. | Targeted BlockAdBlock network rules, with a self-exception test. | No general solution: making arbitrary ad scripts load means serving ads. That is the ad blocker's job, not ours. |
| **Timing / behavioral signals** | Blocked requests leave measurable timing gaps. | Nothing. The userscript's pass limit prevents runaway observer loops. | Filter lists cannot normalize request timing; out of scope. |
| **Browser fingerprinting** | Detects injected content scripts, modified globals, or timing anomalies. | Deliberately no overrides of `fetch`, `XMLHttpRequest`, `appendChild` or `createElement`; minimal userscript grants; small handler surface. | uBO itself is observable from the page. System-level or DNS filtering sits outside the browser but is outside this project's scope. |

## User-level fallbacks (not shipped)

The article also recommends Reader Mode, temporarily disabling JavaScript, and
whitelisting sites. These are browser/user choices; AAK-Continued does not
change them.

## Companion lists

The article recommends keeping uBO's own lists updated, in particular
**uBlock filters - Annoyances**. That list ships with uBO and is complementary;
AAK-Continued does not replace it. An exact-rule overlap check against uAssets
found no duplicates at research time.

## What this means for the project

Declarative filtering plus a small userscript can mitigate DOM/overlay-based
detection. It cannot make a browser extension invisible, and it does not try to
defeat access controls. Claims are limited to what the fixtures prove.
