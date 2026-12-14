import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { simulateCosmetic, simulateNetwork } from '../../src/compatibility/simulate.js';
import { LISTS } from '../../src/rules/generate.js';
import { ROOT, loadFixtures, loadRegistry } from '../../scripts/shared.js';

const [registry, fixtures] = await Promise.all([loadRegistry(), loadFixtures()]);
const stable = registry.filter((entry) => entry.status === 'stable');

test('every fixture sidecar is represented in its HTML', async () => {
  for (const fixture of fixtures) {
    const html = await readFile(join(ROOT, 'tests', 'fixtures', `${fixture.name}.html`), 'utf8');
    for (const element of fixture.elements ?? []) {
      if (element.id) assert.ok(html.includes(element.id), `${fixture.name}: id "${element.id}" missing from HTML`);
      for (const className of element.class ?? []) {
        assert.ok(html.includes(className), `${fixture.name}: class "${className}" missing from HTML`);
      }
    }
  }
});

test('stable rules only match declared anti-adblock elements', () => {
  for (const fixture of fixtures) {
    const expected = new Set(fixture.expected?.mitigated ?? []);
    const matches = simulateCosmetic(stable, fixture).filter((match) => match.matched);
    for (const match of matches) {
      assert.ok(
        expected.has(match.elementId),
        `${fixture.name}: rule ${match.entryId} matched unrelated element "${match.elementId}"`,
      );
    }
    if (fixture.purpose === 'userscript') {
      // Userscript-only fixtures are exercised by handler tests, not filter rules.
      assert.equal(matches.length, 0, `${fixture.name}: should not be matched by filter rules`);
      continue;
    }
    if (!fixture.antiAdblock) {
      assert.equal(matches.length, 0, `${fixture.name}: false-positive page was matched`);
    } else if (expected.size > 0) {
      assert.ok(matches.length > 0, `${fixture.name}: no rule mitigates the anti-adblock element`);
    }
  }
});

test('cosmetic selectors used by stable rules are simulatable', () => {
  for (const fixture of fixtures) {
    for (const result of simulateCosmetic(stable, fixture)) {
      assert.notEqual(result.supported, false, `${result.entryId}: selector not simulatable: ${result.selector}`);
    }
  }
});

test('network rules block exactly the expected requests and exceptions work', () => {
  for (const fixture of fixtures) {
    const results = simulateNetwork(stable, fixture);
    const blocked = results.filter((result) => result.blocked).map((result) => result.url).sort();
    const expectedBlocked = [...(fixture.expected?.blockedRequests ?? [])].sort();
    assert.deepEqual(blocked, expectedBlocked, `${fixture.name}: blocked request mismatch`);

    for (const url of fixture.expected?.allowedRequests ?? []) {
      assert.ok(!blocked.includes(url), `${fixture.name}: ${url} should be allowed`);
    }
    for (const result of results) {
      assert.deepEqual(result.unsupported, [], `${fixture.name}: unsupported option in rule ${result.unsupported}`);
    }
  }
});

test('every stable rule is exercised by a fixture', () => {
  const exercised = new Set();
  for (const fixture of fixtures) {
    for (const match of simulateCosmetic(stable, fixture)) {
      if (match.matched) exercised.add(match.entryId);
    }
    for (const request of simulateNetwork(stable, fixture)) {
      request.blockedBy.forEach((id) => exercised.add(id));
      request.exceptedBy.forEach((id) => exercised.add(id));
    }
  }
  for (const entry of stable) {
    assert.ok(exercised.has(entry.id), `stable rule ${entry.id} is never exercised by a fixture`);
  }
});

test('every rule fixture is referenced by the registry', () => {
  const referenced = new Set(registry.map((entry) => entry.test_fixture).filter(Boolean));
  for (const fixture of fixtures) {
    if ((fixture.purpose ?? 'rule') !== 'rule') continue;
    assert.ok(referenced.has(fixture.name), `fixture "${fixture.name}" is not referenced`);
  }
});

test('experimental rules stay out of stable lists', async () => {
  const experimental = new Set(
    registry.filter((entry) => entry.status === 'experimental' || entry.status === 'legacy-unverified').map((entry) => entry.rule),
  );
  for (const config of Object.values(LISTS)) {
    if (config.file.endsWith('experimental.txt')) continue;
    const content = await readFile(join(ROOT, config.file), 'utf8');
    for (const rule of experimental) {
      assert.ok(!content.split('\n').includes(rule), `${config.file} contains experimental rule ${rule}`);
    }
  }
});
