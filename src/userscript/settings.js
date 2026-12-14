/**
 * Userscript settings.
 *
 * Uses the userscript manager's global storage when available (GM_getValue /
 * GM_setValue) so settings are shared across sites, and falls back to
 * localStorage so the bundled script also works in plain pages and tests.
 */

export const SETTINGS_KEY = 'aak-continued:settings';

export const DEFAULT_SETTINGS = Object.freeze({
  enabled: true,
  debug: false,
  // Bait neutralization is opt-in: it touches elements that may be real ad slots.
  handlers: Object.freeze({ overlay: true, popup: true, video: true, bait: false }),
});

/* global GM_getValue, GM_setValue */
function hasGmStorage() {
  return typeof GM_getValue !== 'undefined' && typeof GM_setValue !== 'undefined';
}

function storage(env) {
  if (hasGmStorage()) {
    return {
      get: (key, fallback) => GM_getValue(key, fallback),
      set: (key, value) => GM_setValue(key, value),
    };
  }
  const local = env?.window?.localStorage;
  return {
    get: (key, fallback) => {
      try {
        const raw = local?.getItem(key);
        return raw === null || raw === undefined ? fallback : raw;
      } catch {
        return fallback;
      }
    },
    set: (key, value) => {
      try {
        local?.setItem(key, value);
      } catch {
        // storage may be blocked (private mode, quota, sandbox): non-fatal
      }
    },
  };
}

function parse(raw) {
  if (typeof raw !== 'string') return raw ?? {};
  try {
    const value = JSON.parse(raw);
    return value && typeof value === 'object' ? value : {};
  } catch {
    return {};
  }
}

export function loadSettings(env) {
  const store = storage(env);
  const saved = parse(store.get(SETTINGS_KEY, '{}'));

  // Legacy flags written by earlier versions / documented kill switch.
  let legacyDisabled = false;
  let legacyDebug = false;
  try {
    legacyDisabled = env?.window?.localStorage?.getItem('aak-continued:disabled') === '1'
      || env?.window?.__AAK_CONTINUED_DISABLED__ === true;
    legacyDebug = env?.window?.localStorage?.getItem('aak-continued:debug') === '1'
      || String(env?.location?.search ?? '').includes('aak_debug=1');
  } catch {
    // ignore
  }

  return {
    ...DEFAULT_SETTINGS,
    ...saved,
    enabled: saved.enabled ?? !legacyDisabled,
    debug: saved.debug ?? legacyDebug,
    handlers: { ...DEFAULT_SETTINGS.handlers, ...(saved.handlers ?? {}) },
  };
}

export function saveSettings(env, settings) {
  storage(env).set(SETTINGS_KEY, JSON.stringify(settings));
  return settings;
}

export function handlerEnabled(settings, handlerId) {
  return settings?.enabled !== false && settings?.handlers?.[handlerId] !== false;
}
