# Project history

A short, evidence-based timeline of the Anti-Adblock Killer ecosystem. Dates
come from repository metadata queried on 2026-12-14.

## 2015 - Anti-Adblock Killer

Reek publishes Anti-Adblock Killer: a userscript plus a large filter list that
hide "please disable your ad blocker" overlays. The list is written for
Adblock Plus grammar and licensed CC BY-SA 4.0. It grows into one of the most
starred anti-adblock projects (6,207 stars by 2026).

## 2016-11-21 - Dormancy

The last commit on `master` is "update redme". The repository is never archived,
but no meaningful maintenance follows. By 2026 it has 2,028 open issues and
762 forks. Most forks are inactive copies.

## 2017-2020 - Derivatives

- **uBlock Protector** (jspenguin2017) reworks the userscript approach for
  uBlock Origin.
- **AAK-Cont** is created on GitLab, combining uBlock Protector ideas with AAK.
  Its README credits both ancestors and is GPL-3.0.
- **Nano Defender / NanoCore** explores similar compatibility work. NanoCore is
  archived on 2020-10-15.

## 2021-2025 - Fragmentation then archival

- AAK-Cont forks continue on GitLab; the newest fork activity is 2023-03-25, and
  the original namespace is no longer resolvable as a group at research time.
- **Fuck Fuckadblock** (MIT) keeps a smaller, modern uBO-oriented list alive
  with scriptlets and redirects. It is archived on 2025-03-16 after its last fix.
- uBlock Origin itself matures: its `uAssets` lists and scriptlet engine now
  cover much of what the old projects needed a userscript for.

## 2026 - AAK-Continued

This project starts from the research above rather than a copy:

- the ecosystem is effectively unmaintained;
- the original list mixes anti-adblock rules with ad-network whitelists and
  dead 2015-era targets;
- modern uBO can express most mitigations declaratively;
- the remaining value is a small, tested, provenance-tracked list plus an
  optional, narrowly scoped userscript.

AAK-Continued keeps three historical rules in its experimental list, rejects
the unsafe or obsolete ones, and builds a registry-driven, tested continuation.
