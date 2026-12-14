import { handlers } from './handlers/index.js';
import { createLogger, debounce, isDebug, isDisabled, matchDomain } from './core.js';
import { handlerEnabled, loadSettings } from './settings.js';
import { openSettings } from './ui.js';

/** Hard stop so a pathological page cannot keep the observer busy forever. */
export const MAX_PASSES = 200;

export function createController(env, options = {}) {
  let settings = loadSettings(env);
  const logger = createLogger(options.debug ?? settings.debug ?? isDebug(env));
  const states = new Map();
  let observer = null;
  let passes = 0;
  let stopped = false;

  function refreshSettings() {
    settings = loadSettings(env);
    return settings;
  }

  function scan() {
    if (stopped) return [];
    if (passes >= MAX_PASSES) {
      logger.warn(`pass limit (${MAX_PASSES}) reached, disconnecting`);
      stop();
      return [];
    }
    passes += 1;

    const hostname = env?.location?.hostname ?? '';
    const results = [];
    for (const handler of handlers) {
      try {
        if (!handlerEnabled(settings, handler.meta.id)) continue;
        if (!matchDomain(hostname, handler.meta.domains)) continue;
        const found = handler.detect(env);
        if (!found || found.length === 0) continue;
        const actions = handler.mitigate(found, env);
        const state = handler.cleanup?.(states.get(handler.meta.id), env);
        states.set(handler.meta.id, state);
        results.push({ handler: handler.meta.id, found: found.length, actions });
        logger.debug(handler.meta.id, actions);
      } catch (error) {
        // A failing handler must never break the page or the other handlers.
        logger.error(`handler "${handler.meta.id}" failed`, error);
      }
    }
    return results;
  }

  const schedule = debounce(scan, options.debounceMs ?? 100);

  function start() {
    if (isDisabled(env) || settings.enabled === false) {
      logger.info('disabled by kill switch or settings');
      return false;
    }
    scan();
    const Observer = env?.window?.MutationObserver
      ?? (typeof MutationObserver !== 'undefined' ? MutationObserver : null);
    const root = env?.document?.documentElement;
    if (!Observer || !root) return true;
    observer = new Observer(schedule);
    observer.observe(root, { childList: true, subtree: true });
    return true;
  }

  function stop() {
    stopped = true;
    try {
      observer?.disconnect();
    } catch {
      // non-fatal
    }
    observer = null;
  }

  return {
    scan,
    schedule,
    start,
    stop,
    refreshSettings,
    get passes() {
      return passes;
    },
    get settings() {
      return settings;
    },
  };
}

/**
 * Boot the userscript: controller plus easy settings access (userscript menu
 * command when granted, Alt+Shift+A, or ?aak_settings=1).
 */
export function start(env) {
  try {
    const controller = createController(env);
    controller.start();

    const open = () => openSettings(env, {
      onSave: () => {
        controller.refreshSettings();
        controller.schedule();
      },
    });

    if (typeof window !== 'undefined') window.__AAK_CONTINUED_OPEN_SETTINGS__ = open;
    env?.window?.GM_registerMenuCommand?.('AAK-Continued settings', open);
    env?.document?.addEventListener?.('keydown', (event) => {
      if (event.altKey && event.shiftKey && String(event.key).toLowerCase() === 'a') open();
    });
    if (String(env?.location?.search ?? '').includes('aak_settings=1')) open();

    return true;
  } catch {
    return false;
  }
}

if (typeof window !== 'undefined' && window.document && !window.__AAK_CONTINUED_TEST__) {
  start({ document: window.document, location: window.location, window });
}
