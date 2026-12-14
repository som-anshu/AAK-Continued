import { isProtectedElement, removeElement, unlockScroll } from '../core.js';

export const meta = {
  id: 'overlay',
  domains: ['*'],
  description: 'Removes anti-adblock overlays and restores page scrolling.',
};

export const OVERLAY_SELECTORS = [
  '.adblock-overlay',
  '.adblocker-overlay',
  '.adblock-modal',
  '#adblock-modal',
  '.blockadblock',
  '#blockadblock',
];

export function detect(env) {
  const document = env?.document;
  if (!document?.querySelectorAll) return [];
  const seen = new Set();
  const found = [];
  for (const selector of OVERLAY_SELECTORS) {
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
    if (isProtectedElement(element)) {
      actions.push({ action: 'skip-protected', selector });
      continue;
    }
    if (removeElement(element)) {
      removed += 1;
      actions.push({ action: 'remove', selector });
    }
  }
  if (removed > 0 && unlockScroll(env?.document?.body, env)) {
    actions.push({ action: 'unlock-scroll' });
  }
  return actions;
}

export function cleanup(state) {
  return state ?? null;
}
