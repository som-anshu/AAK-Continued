import test from 'node:test';
import assert from 'node:assert/strict';
import { validateRegistry } from '../../src/rules/validate.js';

let counter = 0;
function entry(overrides = {}) {
  counter += 1;
  return {
    id: `test-rule-${String(counter).padStart(3, '0')}`,
    domain: '*',
    category: 'anti-adblock-overlay',
    type: 'cosmetic',
    rule: `##.adblock-overlay-${counter}`,
    source: 'independent-research',
    status: 'stable',
    list: 'anti-adblock-overlays',
    last_verified: '2026-12-14',
    test_fixture: 'basic-overlay',
    reason: 'unit test',
    ...overrides,
  };
}

const context = { today: '2026-12-14', fixtureNames: new Set(['basic-overlay']) };

test('accepts a valid registry', () => {
  const { errors } = validateRegistry([entry()], context);
  assert.deepEqual(errors, []);
});

test('rejects duplicate ids', () => {
  const rule = entry({ id: 'dup-001' });
  const second = { ...entry(), id: 'dup-001', rule: '##.other' };
  const { errors } = validateRegistry([rule, second], context);
  assert.ok(errors.some((error) => error.includes('duplicate id')));
});

test('rejects duplicate rules after normalization', () => {
  const first = entry({ rule: 'b.com,a.com##.x' });
  const second = entry({ rule: 'a.com,b.com##.x' });
  const { errors } = validateRegistry([first, second], context);
  assert.ok(errors.some((error) => error.includes('duplicate of')));
});

test('rejects type/syntax mismatch', () => {
  const { errors } = validateRegistry([entry({ type: 'network' })], context);
  assert.ok(errors.some((error) => error.includes('does not match parsed kind')));
});

test('rejects experimental rules in a stable list', () => {
  const { errors } = validateRegistry([entry({ status: 'experimental' })], context);
  assert.ok(errors.some((error) => error.includes('experimental rules must live in the experimental list')));
});

test('rejects a missing fixture reference', () => {
  const { errors } = validateRegistry([entry({ test_fixture: 'nope' })], context);
  assert.ok(errors.some((error) => error.includes('does not exist')));
});

test('rejects unknown provenance', () => {
  const { errors } = validateRegistry([entry({ source: 'some-blog' })], context);
  assert.ok(errors.some((error) => error.includes('unknown source id')));
});

test('rejects a network rule without reason', () => {
  const { errors } = validateRegistry(
    [entry({ type: 'network', rule: '||example.com^$script', reason: '' })],
    context,
  );
  assert.ok(errors.some((error) => error.includes('missing required field: reason')));
});

test('rejects a future verification date', () => {
  const { errors } = validateRegistry([entry({ last_verified: '2099-01-01' })], context);
  assert.ok(errors.some((error) => error.includes('in the future')));
});

test('rejects JS injection outside experimental', () => {
  const { errors } = validateRegistry([entry({ rule: 'example.com#%#window.x=1' })], context);
  assert.ok(errors.some((error) => error.includes('JS injection')));
});

test('warns about unknown uBO options', () => {
  const { warnings } = validateRegistry([entry({ type: 'network', rule: '||example.com^$madeupoption' })], context);
  assert.ok(warnings.some((warning) => warning.includes('unrecognized uBO option')));
});

test('rejects comments in the registry', () => {
  const { errors } = validateRegistry([entry({ rule: '! not a filter' })], context);
  assert.ok(errors.some((error) => error.includes('must be filters')));
});
