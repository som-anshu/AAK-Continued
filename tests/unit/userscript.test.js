import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDocument, fakeEnv } from '../helpers/fake-dom.js';
import { detect as detectOverlay, mitigate as mitigateOverlay } from '../../src/userscript/handlers/overlay.js';
import { detect as detectPopup, mitigate as mitigatePopup, MAX_REMOVALS_PER_PASS } from '../../src/userscript/handlers/popup.js';
import { detect as detectVideo, mitigate as mitigateVideo } from '../../src/userscript/handlers/video.js';
import { detect as detectBait, mitigate as mitigateBait } from '../../src/userscript/handlers/bait.js';
import { createController } from '../../src/userscript/main.js';

test('overlay handler removes the overlay, keeps content and unlocks scroll', () => {
  const document = buildDocument([
    { tag: 'div', id: 'adblock-overlay', classes: ['adblock-overlay'] },
    { tag: 'main', id: 'content', classes: ['content'] },
  ]);
  document.body.style.overflow = 'hidden';
  const env = fakeEnv(document);

  const found = detectOverlay(env);
  assert.equal(found.length, 1);
  const actions = mitigateOverlay(found, env);

  assert.equal(document.getElementById('adblock-overlay'), null);
  assert.ok(document.getElementById('content'));
  assert.equal(document.body.style.overflow, 'auto');
  assert.ok(actions.some((action) => action.action === 'unlock-scroll'));
});

test('overlay handler never removes authentication or consent dialogs', () => {
  const document = buildDocument([
    { tag: 'div', id: 'login-adblock-modal', classes: ['adblock-modal', 'login-dialog'] },
    { tag: 'div', id: 'consent-adblock-modal', classes: ['adblock-modal', 'consent-banner'] },
  ]);
  const env = fakeEnv(document);
  const actions = mitigateOverlay(detectOverlay(env), env);

  assert.ok(document.getElementById('login-adblock-modal'));
  assert.ok(document.getElementById('consent-adblock-modal'));
  assert.equal(actions.filter((action) => action.action === 'skip-protected').length, 2);
});

test('popup handler removes popups and respects the per-pass cap', () => {
  const specs = Array.from({ length: MAX_REMOVALS_PER_PASS + 5 }, (_, index) => ({
    tag: 'div',
    id: `popup-${index}`,
    classes: ['adblock-popup'],
  }));
  const document = buildDocument(specs);
  const env = fakeEnv(document);
  const actions = mitigatePopup(detectPopup(env), env);

  const removed = actions.filter((action) => action.action === 'remove').length;
  assert.equal(removed, MAX_REMOVALS_PER_PASS);
  assert.ok(actions.some((action) => action.action === 'cap-reached'));
  assert.ok(document.getElementById('popup-0') === null);
  assert.ok(document.getElementById(`popup-${MAX_REMOVALS_PER_PASS + 4}`));
});

test('video handler removes overlays but never the player or video element', () => {
  const document = buildDocument([
    { tag: 'div', id: 'player', classes: ['player'] },
    { tag: 'video', id: 'video', classes: ['video'] },
    { tag: 'div', id: 'overlay', classes: ['video-adblock-overlay'] },
    { tag: 'div', id: 'warning', classes: ['player-adblock-warning'] },
  ]);
  const env = fakeEnv(document);
  mitigateVideo(detectVideo(env), env);

  assert.equal(document.getElementById('overlay'), null);
  assert.equal(document.getElementById('warning'), null);
  assert.ok(document.getElementById('player'));
  assert.ok(document.getElementById('video'));
});

test('overlay handler detects text-based walls without vendor classes', () => {
  const document = buildDocument([
    { tag: 'div', id: 'wall', classes: ['interstitial'], attrs: { role: 'dialog', 'aria-modal': 'true' }, text: 'Please disable your ad blocker to continue reading.' },
    { tag: 'div', id: 'settings', classes: ['modal'], attrs: { role: 'dialog' }, text: 'Manage your Adblock preferences in browser settings.' },
    { tag: 'main', id: 'content', classes: ['content'] },
  ]);
  document.body.style.overflow = 'hidden';
  const env = fakeEnv(document);

  const found = detectOverlay(env);
  assert.equal(found.length, 1);
  assert.equal(found[0].element.id, 'wall');

  mitigateOverlay(found, env);
  assert.equal(document.getElementById('wall'), null);
  assert.ok(document.getElementById('settings'));
  assert.equal(document.body.style.overflow, 'auto');
});

test('bait handler makes zero-size bait elements measurable', () => {
  const document = buildDocument([{ tag: 'div', id: 'adsbox', classes: ['adsbox'] }]);
  const env = fakeEnv(document);
  const bait = document.getElementById('adsbox');

  assert.equal(bait.offsetHeight, 0);
  const found = detectBait(env);
  assert.equal(found.length, 1);

  mitigateBait(found);
  assert.ok(bait.offsetHeight > 0);
  assert.ok(bait.offsetWidth > 0);
  // A second scan sees a measurable element and leaves it alone.
  assert.equal(detectBait(env).length, 0);
});

test('bait neutralization is opt-in', () => {
  const off = buildDocument([{ tag: 'div', id: 'adsbox', classes: ['adsbox'] }]);
  createController(fakeEnv(off)).start();
  assert.equal(off.getElementById('adsbox').offsetHeight, 0);

  const on = buildDocument([{ tag: 'div', id: 'adsbox', classes: ['adsbox'] }]);
  const env = fakeEnv(on, {
    storage: { 'aak-continued:settings': JSON.stringify({ handlers: { bait: true } }) },
  });
  createController(env).start();
  assert.ok(on.getElementById('adsbox').offsetHeight > 0);
});

test('controller scans once and observes mutations', () => {
  let observed = false;
  let disconnected = false;
  class FakeObserver {
    constructor(callback) {
      this.callback = callback;
    }
    observe() {
      observed = true;
    }
    disconnect() {
      disconnected = true;
    }
  }

  const document = buildDocument([{ tag: 'div', id: 'ov', classes: ['adblock-overlay'] }]);
  const env = fakeEnv(document);
  env.window.MutationObserver = FakeObserver;

  const controller = createController(env);
  assert.equal(controller.start(), true);
  assert.equal(observed, true);
  assert.equal(document.getElementById('ov'), null);
  controller.stop();
  assert.equal(disconnected, true);
});

test('settings can disable one handler without disabling the others', () => {
  const document = buildDocument([
    { tag: 'div', id: 'ov', classes: ['adblock-overlay'] },
    { tag: 'div', id: 'pop', classes: ['adblock-popup'] },
  ]);
  const env = fakeEnv(document, {
    storage: { 'aak-continued:settings': JSON.stringify({ handlers: { popup: false } }) },
  });
  const controller = createController(env);
  controller.start();
  assert.equal(document.getElementById('ov'), null);
  assert.ok(document.getElementById('pop'));
});

test('the enabled setting prevents the controller from starting', () => {
  const document = buildDocument([{ tag: 'div', id: 'ov', classes: ['adblock-overlay'] }]);
  const env = fakeEnv(document, {
    storage: { 'aak-continued:settings': JSON.stringify({ enabled: false }) },
  });
  assert.equal(createController(env).start(), false);
  assert.ok(document.getElementById('ov'));
});

test('kill switch prevents the controller from starting', () => {
  const document = buildDocument([{ tag: 'div', id: 'ov', classes: ['adblock-overlay'] }]);
  const env = fakeEnv(document, { storage: { 'aak-continued:disabled': '1' } });
  const controller = createController(env);
  assert.equal(controller.start(), false);
  assert.ok(document.getElementById('ov'));
});

test('a handler failure is contained and does not break the controller', () => {
  const document = buildDocument([{ tag: 'div', id: 'ov', classes: ['adblock-overlay'] }]);
  // querySelectorAll throwing simulates a hostile page patching the DOM API.
  document.querySelectorAll = () => {
    throw new Error('hostile DOM');
  };
  const env = fakeEnv(document);
  const controller = createController(env);
  assert.doesNotThrow(() => controller.scan());
});
