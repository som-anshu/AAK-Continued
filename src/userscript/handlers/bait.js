/**
 * Bait-element neutralization (opt-in, experimental).
 *
 * Anti-adblock scripts inject fake ad containers (e.g. `.adsbox`) and conclude
 * a blocker is active when the element has zero dimensions. This handler keeps
 * known bait containers measurable without showing anything.
 *
 * It is disabled by default: touching elements that may be real ad slots can
 * affect layout, so the user must enable it in settings.
 */

export const meta = {
  id: 'bait',
  domains: ['*'],
  description: 'Keeps known ad-bait elements measurable so bait-based detection does not fire.',
};

export const BAIT_SELECTORS = [
  '.adsbox',
  '.ad-banner',
  '.ad-container',
  '#ad-container',
  '#banner-ad',
  '.adsbygoogle',
  '[id^="div-gpt-ad"]',
  '.ad-slot',
  '.ad-placeholder',
];

const BAIT_STYLE = {
  display: 'block',
  position: 'absolute',
  left: '-9999px',
  top: '-9999px',
  width: '1px',
  height: '1px',
  'min-width': '1px',
  'min-height': '1px',
  visibility: 'hidden',
  'pointer-events': 'none',
};

function setStyle(element, property, value) {
  if (!element?.style) return false;
  try {
    if (typeof element.style.setProperty === 'function') {
      element.style.setProperty(property, value, 'important');
      return true;
    }
    const key = property.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
    element.style[key] = value;
    return true;
  } catch {
    return false;
  }
}

export function detect(env) {
  const document = env?.document;
  if (!document?.querySelectorAll) return [];
  const seen = new Set();
  const found = [];

  for (const selector of BAIT_SELECTORS) {
    let elements = [];
    try {
      elements = document.querySelectorAll(selector);
    } catch {
      continue;
    }
    for (const element of elements) {
      if (seen.has(element)) continue;
      seen.add(element);
      // Only touch elements that already look blocked/hidden.
      const height = Number(element.offsetHeight ?? 0);
      const width = Number(element.offsetWidth ?? 0);
      if (height > 0 && width > 0) continue;
      found.push({ element, selector });
    }
  }
  return found;
}

export function mitigate(found) {
  const actions = [];
  for (const { element, selector } of found) {
    let changed = false;
    for (const [property, value] of Object.entries(BAIT_STYLE)) {
      changed = setStyle(element, property, value) || changed;
    }
    if (changed) actions.push({ action: 'neutralize-bait', selector });
  }
  return actions;
}

export function cleanup(state) {
  return state ?? null;
}
