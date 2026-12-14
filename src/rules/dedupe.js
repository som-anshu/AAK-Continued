import { parseRule, normalizeRule } from './parse.js';

/**
 * Find duplicate rules after normalization.
 * @param {{id?: string, rule: string}[]} entries
 * @returns {{ key: string, ids: string[], rules: string[] }[]}
 */
export function findDuplicates(entries) {
  const groups = new Map();

  for (const entry of entries) {
    const parsed = parseRule(entry.rule);
    if (parsed.kind === 'comment' || parsed.kind === 'header' || parsed.kind === 'unknown') continue;
    const key = normalizeRule(parsed);
    const group = groups.get(key) ?? { key, ids: [], rules: [] };
    group.ids.push(entry.id ?? '(anonymous)');
    group.rules.push(entry.rule);
    groups.set(key, group);
  }

  return [...groups.values()].filter((group) => group.ids.length > 1);
}

/**
 * Keep the first entry for every normalized rule.
 * @param {object[]} entries
 */
export function dedupeEntries(entries) {
  const seen = new Set();
  const kept = [];
  const removed = [];
  for (const entry of entries) {
    const parsed = parseRule(entry.rule);
    const key = parsed.kind === 'unknown' ? entry.rule : normalizeRule(parsed);
    if (seen.has(key)) {
      removed.push(entry);
    } else {
      seen.add(key);
      kept.push(entry);
    }
  }
  return { kept, removed };
}
