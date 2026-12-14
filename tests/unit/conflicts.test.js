import test from 'node:test';
import assert from 'node:assert/strict';
import { findConflicts } from '../../src/rules/conflicts.js';

test('reports a generic exception that cancels a generic rule', () => {
  const conflicts = findConflicts([
    { id: 'block-001', rule: '##.adblock-overlay' },
    { id: 'exception-001', rule: '#@#.adblock-overlay' },
  ]);
  assert.equal(conflicts.length, 1);
  assert.deepEqual(conflicts[0], { block: 'block-001', exception: 'exception-001', rule: '##.adblock-overlay' });
});

test('does not report a narrow exception that only covers one domain', () => {
  const conflicts = findConflicts([
    { id: 'block-001', rule: '||blockadblock.com^$third-party,script' },
    { id: 'exception-001', rule: '@@||blockadblock.com^$script,domain=blockadblock.com' },
  ]);
  assert.deepEqual(conflicts, []);
});

test('reports a network exception with identical conditions', () => {
  const conflicts = findConflicts([
    { id: 'block-001', rule: '||ads.example^$script' },
    { id: 'exception-001', rule: '@@||ads.example^$script' },
  ]);
  assert.equal(conflicts.length, 1);
});

test('ignores different targets', () => {
  const conflicts = findConflicts([
    { id: 'block-001', rule: '||ads.example^$script' },
    { id: 'exception-001', rule: '@@||other.example^$script' },
  ]);
  assert.deepEqual(conflicts, []);
});
