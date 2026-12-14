import { removeElement } from '../core.js';

export const meta = {
  id: 'video',
  domains: ['*'],
  description: 'Removes anti-adblock player overlays without touching the player.',
};

export const VIDEO_SELECTORS = [
  '.video-adblock-overlay',
  '.player-adblock-warning',
];

export function detect(env) {
  const document = env?.document;
  if (!document?.querySelectorAll) return [];
  const seen = new Set();
  const found = [];
  for (const selector of VIDEO_SELECTORS) {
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

export function mitigate(found) {
  const actions = [];
  for (const { element, selector } of found) {
    // Only the overlay/warning is ever removed; the player and video stay.
    if (removeElement(element)) actions.push({ action: 'remove', selector });
  }
  return actions;
}

export function cleanup(state) {
  return state ?? null;
}
