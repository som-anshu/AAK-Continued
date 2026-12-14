import { matchDomain } from '../compatibility/domain.js';

export { matchDomain };

/**
 * Trailing debounce. Used to collapse MutationObserver bursts into one scan.
 */
export function debounce(fn, wait = 100) {
  let timer = null;
  return function debounced(...args) {
    if (timer !== null) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      fn.apply(this, args);
    }, wait);
  };
}

export function createLogger(debug = false) {
  if (!debug) {
    return {
      debug() {},
      info() {},
      warn() {},
      error: (...args) => console.error('[AAK-Continued]', ...args),
    };
  }
  return {
    debug: (...args) => console.debug('[AAK-Continued]', ...args),
    info: (...args) => console.info('[AAK-Continued]', ...args),
    warn: (...args) => console.warn('[AAK-Continued]', ...args),
    error: (...args) => console.error('[AAK-Continued]', ...args),
  };
}

/** Kill switch: localStorage flag or a global set before the script runs. */
export function isDisabled(env) {
  try {
    if (env?.window?.__AAK_CONTINUED_DISABLED__ === true) return true;
    return env?.window?.localStorage?.getItem('aak-continued:disabled') === '1';
  } catch {
    return false;
  }
}

export function isDebug(env) {
  try {
    if (env?.window?.__AAK_CONTINUED_DEBUG__ === true) return true;
    if (env?.window?.localStorage?.getItem('aak-continued:debug') === '1') return true;
    return String(env?.location?.search ?? '').includes('aak_debug=1');
  } catch {
    return false;
  }
}

const PROTECTED_TOKEN = /(?:^|[-_\s])(auth|login|signin|sign-in|password|2fa|two-factor|otp|captcha|consent|cookie|gdpr|privacy|payment|checkout|purchase|subscribe|subscription|billing|invoice)(?:$|[-_\s])/i;

/**
 * Never remove dialogs that could be authentication, payment or consent UI.
 * Prefer a false negative (anti-adblock left in place) over breaking a login or
 * a checkout.
 */
export function isProtectedElement(element) {
  try {
    const id = element?.id ?? '';
    const className = typeof element?.className === 'string' ? element.className : '';
    const role = element?.getAttribute?.('role') ?? '';
    return PROTECTED_TOKEN.test(`${id} ${className} ${role}`);
  } catch {
    return true;
  }
}

export function removeElement(element) {
  try {
    if (typeof element?.remove === 'function') {
      element.remove();
      return true;
    }
    if (element?.parentNode) {
      element.parentNode.removeChild(element);
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

/** Restore scrolling only when the page has actually locked it. */
export function unlockScroll(body, env) {
  if (!body) return false;
  try {
    const computed = env?.window?.getComputedStyle?.(body);
    const overflow = computed?.overflow ?? body.style?.overflow;
    const position = computed?.position ?? body.style?.position;
    if (overflow !== 'hidden' && position !== 'fixed') return false;
    if (body.style) {
      body.style.overflow = 'auto';
      if (position === 'fixed') body.style.position = 'static';
    }
    return true;
  } catch {
    return false;
  }
}
