# Security

## Reporting a vulnerability

Please report security issues privately via GitHub Security Advisories
("Report a vulnerability" on the repository's Security tab) or by email to the
maintainers listed in the repository profile. Do not open a public issue for a
vulnerability.

Include:

- affected version/commit,
- a minimal reproduction (fixture or page),
- impact assessment (what data or functionality is at risk).

We aim to acknowledge within 7 days and to publish a fix or advisory within 90
days. Credit is given unless you ask to stay anonymous.

## Supported versions

| Version | Supported |
| --- | --- |
| latest release | yes |
| older releases | best effort |

## Security design of this project

- No telemetry, analytics, advertising or tracking.
- The userscript grants only `GM_getValue`, `GM_setValue` and
  `GM_registerMenuCommand` (settings and a menu entry), with a `localStorage`
  fallback. It has no `@require`, no `GM_xmlhttpRequest`, no `unsafeWindow`, and
  executes no remote code.
- The userscript never reads or transmits browsing history, credentials or page
  content.
- It removes only elements matching narrow anti-adblock signatures and refuses
  to remove authentication, payment, consent or privacy UI.
- Filter lists are declarative; they do not inject JavaScript (JS injection
  `#%#` rules are rejected outside the experimental list, and none ship).
- Build dependencies are optional, minimal and audited by the maintainers;
  `npm audit` and Dependabot alerts are enabled on the repository.
- Release workflows use least-privilege permissions and never echo secrets.

## Scope

In scope: code execution, data exfiltration, permission abuse, dangerous
filter rules, supply-chain issues in build tooling.

Out of scope: circumventing paywalls/DRM (not a goal), site-side anti-adblock
detection itself, and issues in browsers or uBlock Origin (report those
upstream).
