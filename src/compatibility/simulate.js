/**
 * Rule simulation against fixture descriptions.
 *
 * This is NOT uBlock Origin. It evaluates the subset of uBO semantics this
 * project uses so regressions are caught in CI without a browser. Real browser
 * tests are separate and are never replaced by these results.
 */

import { parseRule, isRegexPattern } from '../rules/parse.js';
import { matchesSelector } from './selector.js';
import { matchDomain } from './domain.js';

const TYPE_OPTIONS = new Map([
  ['script', 'script'],
  ['image', 'image'],
  ['xmlhttprequest', 'xmlhttprequest'],
  ['xhr', 'xmlhttprequest'],
  ['subdocument', 'subdocument'],
  ['frame', 'subdocument'],
  ['media', 'media'],
  ['font', 'font'],
  ['stylesheet', 'stylesheet'],
  ['css', 'stylesheet'],
  ['object', 'object'],
  ['ping', 'ping'],
  ['websocket', 'websocket'],
  ['popup', 'popup'],
  ['document', 'document'],
  ['doc', 'document'],
  ['other', 'other'],
]);

function hostOf(url) {
  try {
    return new URL(url).hostname;
  } catch {
    return '';
  }
}

/** Cosmetic rule applies to this document host? */
export function cosmeticAppliesTo(parsed, hostname) {
  if (!parsed.domains || parsed.domains.length === 0) return true;
  const patterns = parsed.domains.map((entry) => (entry.include ? entry.domain : `~${entry.domain}`));
  return matchDomain(hostname, patterns);
}

/**
 * @param {object[]} entries registry entries (already filtered)
 * @param {object} fixture sidecar
 */
export function simulateCosmetic(entries, fixture) {
  const hostname = hostOf(fixture.url);
  const results = [];
  for (const entry of entries) {
    const parsed = parseRule(entry.rule);
    if (!parsed.domains || !parsed.body) continue;
    if (['scriptlet', 'scriptlet-exception', 'js-injection'].includes(parsed.kind)) continue;
    if (!cosmeticAppliesTo(parsed, hostname)) continue;
    for (const element of fixture.elements ?? []) {
      const matched = matchesSelector(element, parsed.body);
      if (matched === null) {
        results.push({ entryId: entry.id, elementId: element.id ?? null, selector: parsed.body, matched: false, supported: false });
        continue;
      }
      if (matched) {
        results.push({ entryId: entry.id, elementId: element.id ?? null, selector: parsed.body, matched: true, supported: true });
      }
    }
  }
  return results;
}

/** Match one network pattern. Returns null when unsupported. */
export function matchNetworkPattern(pattern, url) {
  if (isRegexPattern(pattern)) return null;
  if (pattern === '') return false;

  if (pattern.startsWith('||')) {
    const rest = pattern.slice(2);
    const hostPart = rest.split(/[\^/]/)[0];
    let parsed;
    try {
      parsed = new URL(url);
    } catch {
      return false;
    }
    if (parsed.hostname !== hostPart && !parsed.hostname.endsWith(`.${hostPart}`)) return false;
    if (rest.includes('^')) return true;
    const tail = rest.slice(hostPart.length);
    return tail === '' || `${parsed.pathname}${parsed.search}`.startsWith(tail);
  }

  if (pattern.startsWith('|')) {
    const needle = pattern.slice(1).replace(/\*/g, '');
    return url.startsWith(needle.split('^')[0]);
  }

  return url.includes(pattern);
}

/**
 * @returns {boolean | null} null when an option cannot be simulated
 */
export function matchNetworkOptions(options, request, documentUrl) {
  const documentHost = hostOf(documentUrl);
  for (const option of options) {
    let hit;
    if (option.name === 'third-party' || option.name === '3p') hit = request.thirdParty === true;
    else if (option.name === 'first-party' || option.name === '1p') hit = request.thirdParty === false;
    else if (option.name === 'domain') {
      const patterns = (option.value ?? '').split('|').filter(Boolean);
      hit = matchDomain(documentHost, patterns);
    } else if (TYPE_OPTIONS.has(option.name)) hit = request.type === TYPE_OPTIONS.get(option.name);
    else if (['redirect', 'redirect-rule', 'important'].includes(option.name)) hit = true;
    else return null;

    if (option.negated ? hit : !hit) return false;
  }
  return true;
}

export function matchNetworkRule(parsed, request, documentUrl) {
  if (parsed.kind !== 'network' && parsed.kind !== 'network-exception') return null;
  const pattern = matchNetworkPattern(parsed.pattern, request.url);
  if (pattern === null) return null;
  if (!pattern) return false;
  const options = matchNetworkOptions(parsed.options, request, documentUrl);
  if (options === null) return null;
  return options;
}

/**
 * Evaluate every request of a fixture. Exceptions cancel blocks.
 */
export function simulateNetwork(entries, fixture) {
  const requests = fixture.requests ?? [];
  return requests.map((request) => {
    const blockedBy = [];
    const exceptedBy = [];
    const unsupported = [];
    for (const entry of entries) {
      if (entry.type !== 'network' && entry.type !== 'exception') continue;
      const parsed = parseRule(entry.rule);
      const matched = matchNetworkRule(parsed, request, fixture.url);
      if (matched === null) {
        unsupported.push(entry.id);
        continue;
      }
      if (!matched) continue;
      if (parsed.exception) exceptedBy.push(entry.id);
      else blockedBy.push(entry.id);
    }
    return {
      url: request.url,
      blocked: blockedBy.length > 0 && exceptedBy.length === 0,
      blockedBy,
      exceptedBy,
      unsupported,
    };
  });
}
