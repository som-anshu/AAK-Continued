import test from 'node:test';
import assert from 'node:assert/strict';
import { matchesSelector, parseSelector } from '../../src/compatibility/selector.js';

const element = {
  tag: 'div',
  id: 'adblock-modal',
  class: ['adblock-modal', 'dark'],
  attrs: { role: 'dialog', 'data-state': 'open' },
};

test('matches tag, class, id and attributes', () => {
  assert.equal(matchesSelector(element, 'div'), true);
  assert.equal(matchesSelector(element, '.adblock-modal'), true);
  assert.equal(matchesSelector(element, 'div#adblock-modal.dark'), true);
  assert.equal(matchesSelector(element, '[role="dialog"]'), true);
  assert.equal(matchesSelector(element, '[data-state^="op"]'), true);
  assert.equal(matchesSelector(element, '[data-state$="en"]'), true);
  assert.equal(matchesSelector(element, '[data-state*="pen"]'), true);
});

test('rejects non-matching compounds', () => {
  assert.equal(matchesSelector(element, '.adblock-overlay'), false);
  assert.equal(matchesSelector(element, 'span'), false);
  assert.equal(matchesSelector(element, '#other'), false);
});

test('supports :not()', () => {
  assert.equal(matchesSelector(element, 'div:not(.light)'), true);
  assert.equal(matchesSelector(element, 'div:not(.dark)'), false);
});

test('supports :has-text() with plain text and regex', () => {
  const snackbar = {
    tag: 'div',
    class: ['snackbarViewModelEngagementBarWrapper'],
    text: 'Experiencing interruptions? Find out why',
  };
  assert.equal(matchesSelector(snackbar, '.snackbarViewModelEngagementBarWrapper:has-text(Experiencing interruptions)'), true);
  assert.equal(matchesSelector(snackbar, '.snackbarViewModelEngagementBarWrapper:has-text(/experiencing interruptions\\?/i)'), true);
  assert.equal(matchesSelector(snackbar, '.snackbarViewModelEngagementBarWrapper:has-text(Added to playlist)'), false);
});

test('strips uBO action pseudo-classes', () => {
  const parsed = parseSelector('.adblock-overlay:style(display: block !important)');
  assert.deepEqual(parsed.actions, ['style']);
  assert.equal(matchesSelector({ tag: 'div', class: ['adblock-overlay'] }, '.adblock-overlay:style(display: block !important)'), true);
});

test('returns null for selectors it cannot simulate', () => {
  assert.equal(parseSelector('body > .adblock-overlay'), null);
  assert.equal(parseSelector('.a .b'), null);
  assert.equal(matchesSelector(element, '.a .b'), null);
  assert.equal(parseSelector(':has(.adblock)'), null);
  assert.equal(parseSelector(':has-text(/unterminated)'), null);
});
