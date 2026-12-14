# Contributing

Thanks for helping keep anti-adblock mitigation alive and maintainable.

## Ground rules

- Never edit `filters/` or `userscripts/` by hand; they are generated.
- One logical change per pull request.
- Include a fixture and registry metadata with every rule change.
- Be respectful. See `CODE_OF_CONDUCT.md`.

## Rule contribution process

1. **Reproduce it.** Create `tests/fixtures/<name>.html` and
   `tests/fixtures/<name>.json` describing the obstruction, the DOM, requests,
   and what must be mitigated versus preserved. False-positive pages go in the
   same format with `"antiAdblock": false`.
2. **Write the rule.** Prefer the narrowest cosmetic selector. Network rules
   need a documented reason and a request-level test. Scriptlets are
   experimental-only until verified.
3. **Register it.** Add an entry to `registry/rules.json` (see `RULES.md` for
   fields). Use a unique id, real provenance and a risk level.
4. **Generate and validate.**
   ```sh
   node scripts/build.js
   node scripts/validate.js
   node scripts/deduplicate.js --strict
   node --test tests/unit tests/integration tests/regression
   ```
5. **Report the effect.** In the PR, state what was mitigated, what was
   preserved, and which layers were actually run (unit/simulation/browser/live).

## Required test cases

Every rule PR must keep these passing:

- The anti-adblock element is mitigated.
- Unrelated content on the same page is untouched.
- Legitimate modal, authentication and consent fixtures remain untouched.
- The rule is exercised by the fixture (no dead registry entries).
- Generated files are up to date (`node scripts/build.js --check`).

## Metadata requirements

- `source` must be a known provenance id.
- `last_verified` is the date you verified the fixture, not the date you wrote
  the rule.
- `test_fixture` must exist.
- `reason` explains both the purpose and why the rule is safe.
- Imported historical rules keep their original source and license.

## Review requirements

A rule change is reviewed for:

- narrowness of the selector/pattern;
- false-positive risk (especially auth, payment, consent);
- provenance and licensing;
- fixture quality (a fixture must represent the mechanism, not just the rule);
- overlap with uBO `uAssets` / EasyList.

## Coding standards

- Modern JavaScript, ES modules, Node.js >= 20.
- No new runtime dependencies; no required dev dependencies.
- Small pure functions; side effects at the edges.
- The userscript must stay dependency-free, use `@grant none`, and never load
  remote code.
- Every handler has domain matching, detection, mitigation, cleanup, error
  handling and tests.

## Commit messages

```
<type>(<scope>): <summary>

Intent: <why>
Expected: <what should happen>
Actual: <what was verified>
```

`type` is one of `feat`, `fix`, `docs`, `test`, `build`, `ci`, `chore`, `refactor`.
