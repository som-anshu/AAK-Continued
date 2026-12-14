#!/usr/bin/env node
/**
 * Validate the registry, generated filter syntax and stable/experimental
 * separation. Exit code 1 on any error.
 */

import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parseRule } from '../src/rules/parse.js';
import { findConflicts } from '../src/rules/conflicts.js';
import { validateRegistry } from '../src/rules/validate.js';
import { LISTS, isEmitted } from '../src/rules/generate.js';
import { ROOT, loadFixtureNames, loadRegistry, today } from './shared.js';

const registry = await loadRegistry();
const fixtures = await loadFixtureNames();
const { errors, warnings } = validateRegistry(registry, { today: today(), fixtureNames: fixtures });

for (const conflict of findConflicts(registry)) {
  warnings.push(`exception ${conflict.exception} may cancel ${conflict.block}: ${conflict.rule}`);
}

// Validate every generated line independently of the registry.
for (const config of Object.values(LISTS)) {
  const path = join(ROOT, config.file);
  let content;
  try {
    content = await readFile(path, 'utf8');
  } catch {
    errors.push(`${config.file}: missing (run node scripts/build.js)`);
    continue;
  }
  const lines = content.split('\n');
  lines.forEach((line, index) => {
    if (line.trim() === '') return;
    const parsed = parseRule(line);
    if (parsed.kind === 'unknown') {
      errors.push(`${config.file}:${index + 1}: invalid filter syntax: ${line}`);
    }
    if (!line.startsWith('!') && parsed.kind === 'header') {
      errors.push(`${config.file}:${index + 1}: headers must be comments in generated lists`);
    }
  });
  if (!content.endsWith('\n')) errors.push(`${config.file}: missing trailing newline`);
}

// Stable lists must never contain an experimental or rejected rule.
const byRule = new Map(registry.map((entry) => [entry.rule, entry]));
for (const config of Object.values(LISTS)) {
  if (config.file.endsWith('experimental.txt')) continue;
  let content = '';
  try {
    content = await readFile(join(ROOT, config.file), 'utf8');
  } catch {
    continue;
  }
  for (const line of content.split('\n')) {
    const entry = byRule.get(line);
    if (entry && isEmitted(entry) && entry.list === 'experimental') {
      errors.push(`${config.file}: experimental rule leaked into a stable list: ${line}`);
    }
  }
}

for (const warning of warnings) console.warn(`warning: ${warning}`);
for (const error of errors) console.error(`error: ${error}`);

console.log(`${registry.length} registry entries, ${errors.length} error(s), ${warnings.length} warning(s)`);
if (errors.length > 0) process.exitCode = 1;
