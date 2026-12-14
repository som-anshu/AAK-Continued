/**
 * Filter validation: metadata, uBlock Origin syntax, duplicates, provenance,
 * fixtures and list separation.
 */

import { parseRule, KNOWN_OPTIONS } from './parse.js';
import { normalizeRule } from './parse.js';
import { validateEntry, validateCategoryList } from './schema.js';
import { validateSources } from './provenance.js';

const DOMAIN_RE = /^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z0-9*](?:[a-z0-9-]*[a-z0-9])?$/i;

/**
 * @param {object[]} entries registry entries
 * @param {{ today?: string, fixtureNames?: Set<string> }} [context]
 * @returns {{ errors: string[], warnings: string[] }}
 */
export function validateRegistry(entries, { today, fixtureNames = new Set() } = {}) {
  const errors = [];
  const warnings = [];
  const ids = new Set();
  const sources = new Set();
  const seen = new Map();

  entries.forEach((entry, index) => {
    const where = `rules[${index}]${entry?.id ? ` (${entry.id})` : ''}`;

    for (const error of validateEntry(entry, { today })) errors.push(`${where}: ${error}`);
    for (const error of validateCategoryList(entry)) errors.push(`${where}: ${error}`);

    if (entry.id) {
      if (ids.has(entry.id)) errors.push(`${where}: duplicate id`);
      ids.add(entry.id);
    }
    if (entry.source) sources.add(entry.source);

    if (entry.test_fixture && fixtureNames.size > 0 && !fixtureNames.has(entry.test_fixture)) {
      errors.push(`${where}: test_fixture "${entry.test_fixture}" does not exist in tests/fixtures`);
    }

    if (!entry.rule) return;

    const parsed = parseRule(entry.rule);
    if (parsed.kind === 'unknown') {
      errors.push(`${where}: invalid filter syntax "${entry.rule}"${parsed.reason ? ` (${parsed.reason})` : ''}`);
      return;
    }
    if (parsed.kind === 'comment' || parsed.kind === 'header') {
      errors.push(`${where}: registry rules must be filters, not comments/headers`);
      return;
    }

    const typeKind = {
      cosmetic: ['cosmetic', 'cosmetic-style', 'procedural'],
      network: ['network'],
      scriptlet: ['scriptlet'],
      exception: ['network-exception', 'cosmetic-exception', 'scriptlet-exception', 'cosmetic-style-exception'],
    }[entry.type];

    if (typeKind && !typeKind.includes(parsed.kind)) {
      errors.push(`${where}: type "${entry.type}" does not match parsed kind "${parsed.kind}"`);
    }

    if (parsed.kind === 'js-injection' && entry.status !== 'experimental') {
      errors.push(`${where}: JS injection (#%#) is only allowed in experimental rules`);
    }

    if (parsed.domains) {
      for (const { domain } of parsed.domains) {
        if (domain !== '*' && !DOMAIN_RE.test(domain)) {
          errors.push(`${where}: invalid cosmetic domain "${domain}"`);
        }
      }
      const includes = parsed.domains.filter((d) => d.include).map((d) => d.domain);
      if (entry.domain !== '*' && !includes.includes(entry.domain)) {
        errors.push(`${where}: rule domains do not include metadata domain "${entry.domain}"`);
      }
    }

    if (parsed.kind === 'network' || parsed.kind === 'network-exception') {
      for (const option of parsed.options) {
        if (option.name === 'domain' || option.name === 'to' || option.name === 'denyallow') {
          if (!option.value) errors.push(`${where}: option "${option.name}" requires a value`);
        }
        if (!KNOWN_OPTIONS.has(option.name)) {
          warnings.push(`${where}: unrecognized uBO option "${option.name}" (verify against current uBO docs)`);
        }
      }
      if (parsed.pattern === '') errors.push(`${where}: empty network pattern`);
    }

    const normalized = normalizeRule(parsed);
    if (seen.has(normalized)) {
      errors.push(`${where}: duplicate of ${seen.get(normalized)} after normalization`);
    } else {
      seen.set(normalized, where);
    }
  });

  errors.push(...validateSources(sources).map((error) => `registry: ${error}`));

  return { errors, warnings };
}
