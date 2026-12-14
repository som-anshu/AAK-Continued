import test from 'node:test';
import assert from 'node:assert/strict';
import { matchDomain } from '../../src/compatibility/domain.js';

test('exact domain also matches subdomains', () => {
  assert.equal(matchDomain('example.com', ['example.com']), true);
  assert.equal(matchDomain('www.example.com', ['example.com']), true);
  assert.equal(matchDomain('notexample.com', ['example.com']), false);
});

test('wildcard subdomain does not match the apex', () => {
  assert.equal(matchDomain('www.example.com', ['*.example.com']), true);
  assert.equal(matchDomain('example.com', ['*.example.com']), false);
});

test('exclusions win over inclusions', () => {
  assert.equal(matchDomain('shop.example.com', ['example.com', '~shop.example.com']), false);
  assert.equal(matchDomain('www.example.com', ['example.com', '~shop.example.com']), true);
});

test('only exclusions means everything else', () => {
  assert.equal(matchDomain('other.test', ['~example.com']), true);
  assert.equal(matchDomain('example.com', ['~example.com']), false);
});

test('star matches everything', () => {
  assert.equal(matchDomain('anything.test', ['*']), true);
});

test('empty input never matches', () => {
  assert.equal(matchDomain('', ['*']), false);
  assert.equal(matchDomain('example.com', []), false);
});
