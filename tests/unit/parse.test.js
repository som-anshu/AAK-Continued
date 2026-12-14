import test from 'node:test';
import assert from 'node:assert/strict';
import { parseRule, normalizeRule } from '../../src/rules/parse.js';

test('parses a network rule with options', () => {
  const rule = parseRule('||blockadblock.com^$third-party,script');
  assert.equal(rule.kind, 'network');
  assert.equal(rule.pattern, '||blockadblock.com^');
  assert.deepEqual(rule.options.map((option) => option.name), ['third-party', 'script']);
  assert.equal(rule.exception, false);
});

test('parses a network exception', () => {
  const rule = parseRule('@@||blockadblock.com^$script,domain=blockadblock.com');
  assert.equal(rule.kind, 'network-exception');
  assert.equal(rule.exception, true);
  assert.equal(rule.options.find((option) => option.name === 'domain').value, 'blockadblock.com');
});

test('keeps a $ anchor inside a regex pattern', () => {
  const rule = parseRule('/ads$/$script');
  assert.equal(rule.pattern, '/ads$/');
  assert.equal(rule.options[0].name, 'script');
});

test('parses cosmetic rules with a domain list', () => {
  const rule = parseRule('example.com,~shop.example.com##.adblock-overlay');
  assert.equal(rule.kind, 'cosmetic');
  assert.deepEqual(rule.domains, [
    { domain: 'example.com', include: true },
    { domain: 'shop.example.com', include: false },
  ]);
  assert.equal(rule.body, '.adblock-overlay');
});

test('parses cosmetic exceptions', () => {
  const rule = parseRule('example.com#@#.adblock-overlay');
  assert.equal(rule.kind, 'cosmetic-exception');
  assert.equal(rule.exception, true);
});

test('parses scriptlet rules', () => {
  const rule = parseRule('example.com##+js(set-constant, canRunAds, true)');
  assert.equal(rule.kind, 'scriptlet');
  assert.deepEqual(rule.scriptlet, { name: 'set-constant', args: ['canRunAds', 'true'] });
});

test('flags js injection as unsafe', () => {
  const rule = parseRule('example.com#%#window.foo = 1');
  assert.equal(rule.kind, 'js-injection');
  assert.equal(rule.unsafe, true);
});

test('recognizes comments and headers', () => {
  assert.equal(parseRule('! a comment').kind, 'comment');
  assert.equal(parseRule('[Adblock Plus 2.0]').kind, 'header');
});

test('rejects empty lines', () => {
  assert.equal(parseRule('   ').kind, 'unknown');
});

test('normalization sorts cosmetic domains and lowercases options', () => {
  const a = parseRule('b.com,~a.com##.x');
  const b = parseRule('~a.com,b.com##.x');
  assert.equal(normalizeRule(a), normalizeRule(b));
});
