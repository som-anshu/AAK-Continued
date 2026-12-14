import test from 'node:test';
import assert from 'node:assert/strict';
import { fakeEnv } from '../helpers/fake-dom.js';
import { DEFAULT_SETTINGS, SETTINGS_KEY, handlerEnabled, loadSettings, saveSettings } from '../../src/userscript/settings.js';

test('defaults when nothing is stored', () => {
  const settings = loadSettings(fakeEnv({}));
  assert.deepEqual(settings, {
    enabled: true,
    debug: false,
    handlers: { overlay: true, popup: true, video: true, bait: false },
  });
});

test('round-trips through storage', () => {
  const storage = {};
  const env = fakeEnv({}, { storage });
  saveSettings(env, { enabled: false, debug: true, handlers: { overlay: true, popup: false, video: true, bait: true } });
  assert.ok(storage[SETTINGS_KEY]);
  const loaded = loadSettings(env);
  assert.equal(loaded.enabled, false);
  assert.equal(loaded.debug, true);
  assert.equal(loaded.handlers.popup, false);
});

test('merges partial saved handler maps with defaults', () => {
  const env = fakeEnv({}, { storage: { [SETTINGS_KEY]: JSON.stringify({ handlers: { video: false } }) } });
  const settings = loadSettings(env);
  assert.deepEqual(settings.handlers, { overlay: true, popup: true, video: false, bait: false });
});

test('honors legacy kill-switch and debug flags', () => {
  const env = fakeEnv({}, { storage: { 'aak-continued:disabled': '1', 'aak-continued:debug': '1' } });
  const settings = loadSettings(env);
  assert.equal(settings.enabled, false);
  assert.equal(settings.debug, true);
});

test('explicit settings win over legacy flags', () => {
  const env = fakeEnv({}, {
    storage: { 'aak-continued:disabled': '1', [SETTINGS_KEY]: JSON.stringify({ enabled: true }) },
  });
  assert.equal(loadSettings(env).enabled, true);
});

test('invalid JSON falls back to defaults', () => {
  const env = fakeEnv({}, { storage: { [SETTINGS_KEY]: '{not json' } });
  assert.deepEqual(loadSettings(env), { ...DEFAULT_SETTINGS, handlers: { ...DEFAULT_SETTINGS.handlers } });
});

test('handlerEnabled respects the global switch and per-handler toggles', () => {
  const settings = { enabled: true, handlers: { overlay: true, popup: false } };
  assert.equal(handlerEnabled(settings, 'overlay'), true);
  assert.equal(handlerEnabled(settings, 'popup'), false);
  assert.equal(handlerEnabled({ ...settings, enabled: false }, 'overlay'), false);
  assert.equal(handlerEnabled(undefined, 'overlay'), true);
});
