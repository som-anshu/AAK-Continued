import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDocument, fakeEnv } from '../helpers/fake-dom.js';
import { detect as detectOverlay } from '../../src/userscript/handlers/overlay.js';
import { detect as detectPopup } from '../../src/userscript/handlers/popup.js';
import { detect as detectVideo } from '../../src/userscript/handlers/video.js';
import { simulateCosmetic } from '../../src/compatibility/simulate.js';
import { loadFixtures, loadRegistry } from '../../scripts/shared.js';

const [registry, fixtures] = await Promise.all([loadRegistry(), loadFixtures()]);
const stable = registry.filter((entry) => entry.status === 'stable');
const falsePositives = fixtures.filter((fixture) => fixture.antiAdblock === false);

test('there is a false-positive fixture for modals, auth and consent', () => {
  const names = new Set(falsePositives.map((fixture) => fixture.name));
  assert.ok(names.has('false-positive-modal'));
  assert.ok(names.has('false-positive-auth'));
  assert.ok(names.has('false-positive-consent'));
});

for (const fixture of falsePositives) {
  test(`false positive: ${fixture.name}`, () => {
    const document = buildDocument(fixture.elements ?? []);
    const env = fakeEnv(document, { hostname: new URL(fixture.url).hostname });

    assert.deepEqual(detectOverlay(env), [], `${fixture.name}: overlay handler matched legitimate UI`);
    assert.deepEqual(detectPopup(env), [], `${fixture.name}: popup handler matched legitimate UI`);
    assert.deepEqual(detectVideo(env), [], `${fixture.name}: video handler matched legitimate UI`);

    const matches = simulateCosmetic(stable, fixture).filter((match) => match.matched);
    assert.deepEqual(matches, [], `${fixture.name}: a stable cosmetic rule matched legitimate UI`);
  });
}
