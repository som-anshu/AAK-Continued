import { isProtectedElement, removeElement } from '../core.js';

export const meta = {
  id: 'popup',
  domains: ['*'],
  description: 'Removes repeating anti-adblock popups and warning banners.',
};

export const POPUP_SELECTORS = [
  '.adblock-popup',
  '.adblocker-popup',
  '.adblock-warning',
  '.adblock-notice',
];

/** Safety cap per pass so a misbehaving page cannot cause unbounded work. */
export const MAX_REMOVALS_PER_PASS = 20;

export function detect(env) {
  const document = env?.document;
  if (!document?.querySelectorAll) return [];
  const seen = new Set();
  const found = [];
  for (const selector of POPUP_SELECTORS) {
    let elements = [];
    try {
      elements = document.querySelectorAll(selector);
    } catch {
      continue;
    }
    for (const element of elements) {
      if (seen.has(element)) continue;
      seen.add(element);
      found.push({ element, selector });
    }
  }
  return found;
}

export function mitigate(found, env) {
  const actions = [];
  let removed = 0;
  for (const { element, selector } of found) {
    if (removed >= MAX_REMOVALS_PER_PASS) {
      actions.push({ action: 'cap-reached' });
      break;
    }
    if (isProtectedElement(element)) {
      actions.push({ action: 'skip-protected', selector });
      continue;
    }
    if (removeElement(element)) {
      removed += 1;
      actions.push({ action: 'remove', selector });
    }
  }
  return actions;
}

export function cleanup(state) {
  return state ?? null;
}
