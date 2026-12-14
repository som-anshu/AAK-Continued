import test from 'node:test';
import assert from 'node:assert/strict';
import { findDuplicates, dedupeEntries } from '../../src/rules/dedupe.js';

test('finds duplicates after normalization', () => {
  const duplicates = findDuplicates([
    { id: 'a-001', rule: 'b.com,a.com##.x' },
    { id: 'b-001', rule: 'a.com,b.com##.x' },
    { id: 'c-001', rule: '##.other' },
  ]);
  assert.equal(duplicates.length, 1);
  assert.deepEqual(duplicates[0].ids, ['a-001', 'b-001']);
});

test('ignores comments', () => {
  assert.deepEqual(findDuplicates([{ id: 'a', rule: '! same' }, { id: 'b', rule: '! same' }]), []);
});

test('dedupeEntries keeps the first occurrence', () => {
  const { kept, removed } = dedupeEntries([
    { id: 'a', rule: '##.x' },
    { id: 'b', rule: '##.x' },
    { id: 'c', rule: '##.y' },
  ]);
  assert.deepEqual(kept.map((entry) => entry.id), ['a', 'c']);
  assert.deepEqual(removed.map((entry) => entry.id), ['b']);
});
