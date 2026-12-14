# Sources

Research date: 2026-12-14. Evidence comes from the GitHub/GitLab APIs, raw
repository files and shallow clones. API rate limits and transient fetch
failures were observed; nothing below is inferred beyond the recorded evidence.

## Primary historical repositories

| Source | URL | License | Status at research time | Last meaningful commit |
| --- | --- | --- | --- | --- |
| Anti-Adblock Killer (original) | https://github.com/reek/anti-adblock-killer | CC BY-SA 4.0 (LICENSE: "License: CC BY-SA", Copyright 2015 Reek) | Not archived, effectively dormant; 6,207 stars, 762 forks, 2,028 open issues | 2016-11-21 ("update redme") |
| Fuck Fuckadblock | https://github.com/bogachenkove/fuckfuckadblock | MIT | **Archived**; 2,141 stars, 80 forks | 2025-03-16 ("fix #467 gplinks.co") |
| NanoCore / Nano Defender | https://github.com/NanoAdblocker/NanoCore | GPL-3.0 | **Archived**; 444 stars, 18 forks | 2020-10-15 ("Update README.MD") |
| AAK-Cont | https://gitlab.com/xuhaiyang1234/AAK-Cont (referenced by forks) | GPL-3.0 | Upstream project not publicly resolvable via the GitLab API at research time; forks remain | Fork activity up to 2023-03-25 |

## Observed details

### Original AAK

- `anti-adblock-killer-filters.txt`: 3,860 lines, 155 KB, 1,963 active rules
  (1,138 network-form lines of which 790 are `@@` exceptions, and 825 cosmetic
  lines of which 367 are `#@#` exceptions), 594 distinct cosmetic domains.
- `anti-adblock-killer.user.js`: 226 KB, 5,776 lines of a monolithic userscript.
- The list is `[Adblock Plus 2.0]` grammar, not uBlock Origin-specific.
- The 790 exceptions include many whitelists for ad networks and content
  lockers (e.g. `@@||adworkmedia.com/gLoader.php?GID=$script,third-party`).

### Fuck Fuckadblock

- `fuckfuckadblock.txt`: 125 active rules (83 cosmetic, 42 network including 11
  exceptions).
- `fuckfuckadblock-mining.txt`: 151 network rules for cryptominers.
- Heavy use of uBO scriptlets (`+js(nowoif)`, `+js(acs, ...)`) and redirect rules.
- MIT licensed, archived in 2025.

### NanoCore

- The repository is the extension core, not a filter list; it documents the
  Nano Defender approach. GPL-3.0, archived 2020.
- Used as a historical reference only; no code copied.

### AAK-Cont

- GitLab search returns many forks named `AAK-Cont` (e.g. `emyhns`, `filippodpva`,
  `zero07643712`, ...), newest activity 2023-03-25, older forks back to 2017.
- The fork README states it is based on **uBlock Protector** by jspenguin2017
  and **Anti-Adblock Killer** by Reek, with GPL-3.0 code.
- Repository files include `src/aak-cont-list-core.txt`,
  `src/aak-cont-list-uboonly.txt`, userscript sources and a CI config.
- The `AAK-Cont` GitLab group endpoint returned no data; the namespace appears to
  no longer exist as a group. Fork activity is not proof of independent
  maintenance (many forks were created and never updated).

## Current maintained ecosystem

| Source | URL | Role |
| --- | --- | --- |
| uBlock Origin | https://github.com/gorhill/uBlock | Engine; GPL-3.0 |
| uAssets (uBO filter lists) | https://github.com/uBlockOrigin/uAssets | Maintained uBO filters, including anti-adblock/annoyance rules |
| EasyList / EasyPrivacy | https://github.com/easylist/easylist | Community lists; EasyPrivacy includes anti-adblock rules |

An exact-rule overlap check against uAssets filters, EasyList annoyances and
EasyPrivacy on 2026-12-14 found **0** matches with the AAK-Continued registry.
The check measures exact normalized rules only, not semantic coverage.

## Licensing notes

- AAK: CC BY-SA 4.0 - share-alike obligations apply to adapted filter content.
- FFA: MIT - permissive with attribution.
- NanoCore and AAK-Cont: GPL-3.0 - consulted, not copied.
- uBO/uAssets: GPL-3.0 - documentation reference only.

See `filters/NOTICE` and `RULE_PROVENANCE.md` for how each source is used.
