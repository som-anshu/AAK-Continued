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

/**
 * Fallback for walls with no vendor-specific class names. A container is only
 * considered when its own text carries a strong anti-adblock imperative, and
 * the protected-dialog guard still runs before removal.
 */
export const TEXT_CONTAINER_SELECTORS = [
  '[role="dialog"]',
  '[aria-modal="true"]',
  '.modal',
  '.overlay',
  '.interstitial',
  '.wall',
];

export const TEXT_SIGNATURE = /(?:disable|turn off|remove|deactivate|whitelist)[^.]{0,60}ad ?block|ad ?block(?:er)? (?:was |is )?detected|adblock(?:ing)? (?:is )?not allowed/i;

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

  for (const selector of TEXT_CONTAINER_SELECTORS) {
    let elements = [];
    try {
      elements = document.querySelectorAll(selector);
    } catch {
      continue;
    }
    for (const element of elements) {
      if (seen.has(element)) continue;
      const tag = String(element.tagName ?? '').toLowerCase();
      if (tag === 'body' || tag === 'html') continue;
      const text = element.textContent ?? '';
      if (!TEXT_SIGNATURE.test(text)) continue;
      seen.add(element);
      found.push({ element, selector: `text:${selector}` });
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
