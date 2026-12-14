import test from 'node:test';
import assert from 'node:assert/strict';
import { generateLists, LISTS } from '../../src/rules/generate.js';

const meta = { version: '9.9.9', homepage: 'https://example.test', license: 'GPL-3.0-only' };

const entries = [
  { id: 'a-001', rule: '##.b', status: 'stable', list: 'anti-adblock-overlays' },
  { id: 'a-002', rule: '##.a', status: 'stable', list: 'anti-adblock-overlays' },
  { id: 'a-003', rule: '##.exp', status: 'experimental', list: 'experimental' },
  { id: 'a-004', rule: '##.rejected', status: 'rejected', list: 'experimental' },
  { id: 'a-005', rule: '##.legacy', status: 'legacy-unverified', list: 'experimental' },
];

test('excludes rejected rules and sorts deterministically', () => {
  const lists = generateLists(entries, meta);
  const overlays = lists.get(LISTS['anti-adblock-overlays'].file);
  assert.match(overlays, /##\.a\n##\.b/);
  assert.doesNotMatch(overlays, /rejected/);
});

test('experimental rules only appear in the experimental list', () => {
  const lists = generateLists(entries, meta);
  const experimental = lists.get(LISTS.experimental.file);
  assert.match(experimental, /##\.exp/);
  assert.match(experimental, /##\.legacy/);
  assert.doesNotMatch(experimental, /##\.rejected/);
  for (const [file, content] of lists) {
    if (file === LISTS.experimental.file) continue;
    assert.doesNotMatch(content, /##\.exp/, `${file} leaked an experimental rule`);
  }
});

test('every generated line is a comment or a filter', () => {
  const lists = generateLists(entries, meta);
  for (const [file, content] of lists) {
    for (const line of content.split('\n')) {
      if (line === '') continue;
      assert.ok(line.startsWith('!') || /##|#@#|\$|^[@|/]/.test(line), `${file}: ${line}`);
    }
  }
});

test('header includes the version and a subscription expiry', () => {
  const content = generateLists(entries, meta).get(LISTS.core.file);
  assert.match(content, /! Version: 9\.9\.9/);
  assert.match(content, /! Expires: 4 days/);
});
