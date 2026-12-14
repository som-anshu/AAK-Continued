import { parseRule } from './parse.js';

/**
 * Detect exceptions that may cancel a blocking rule over the same scope.
 *
 * This is a warning-level check, not an error: a narrow exception is a normal
 * design choice. It only reports when the exception scope fully covers the
 * blocking rule.
 *
 * @param {object[]} entries
 * @returns {{block: string, exception: string, rule: string}[]}
 */
export function findConflicts(entries) {
  const parsed = entries.map((entry) => ({ entry, rule: parseRule(entry.rule) }));
  const blocks = parsed.filter(({ rule }) => !rule.exception && rule.kind !== 'unknown');
  const exceptions = parsed.filter(({ rule }) => rule.exception);
  const conflicts = [];

  for (const { entry: exceptionEntry, rule: exception } of exceptions) {
    for (const { entry: blockEntry, rule: block } of blocks) {
      if (!sameTarget(block, exception)) continue;
      if (!covers(exception, block)) continue;
      conflicts.push({ block: blockEntry.id, exception: exceptionEntry.id, rule: blockEntry.rule });
    }
  }
  return conflicts;
}

function sameTarget(a, b) {
  if (a.domains && b.domains) return a.body === b.body;
  if (a.pattern && b.pattern) return a.pattern === b.pattern;
  return false;
}

function covers(exception, block) {
  if (block.domains) {
    const blockScope = block.domains.map((d) => `${d.include ? '' : '~'}${d.domain}`).sort();
    const exceptionScope = exception.domains.map((d) => `${d.include ? '' : '~'}${d.domain}`).sort();
    if (blockScope.length === 0) return exceptionScope.length === 0;
    return exceptionScope.length === 0 || blockScope.every((scope) => exceptionScope.includes(scope));
  }

  const conditions = (rule) => new Set(rule.options.map((option) => option.raw.toLowerCase()));
  const blockConditions = conditions(block);
  const exceptionConditions = conditions(exception);
  for (const condition of exceptionConditions) {
    if (!blockConditions.has(condition)) return false;
  }
  return true;
}
