#!/usr/bin/env node
/**
 * Report registry rules that already exist in upstream filter lists.
 *
 *   node scripts/check-overlap.js [--fail-on-overlap] <list.txt> [more lists...]
 *
 * Use it before promoting a rule to stable, or during maintenance to find rules
 * that uBO's own filters (uAssets) or EasyList already cover.
 */

import { readFile } from 'node:fs/promises';
import { basename } from 'node:path';
import { parseRule, normalizeRule } from '../src/rules/parse.js';
import { loadRegistry } from './shared.js';

const args = process.argv.slice(2).filter((arg) => !arg.startsWith('--'));
const failOnOverlap = process.argv.includes('--fail-on-overlap');

if (args.length === 0) {
  console.error('usage: node scripts/check-overlap.js [--fail-on-overlap] <list.txt> [more lists...]');
  process.exit(2);
}

const registry = await loadRegistry();
const byNormalized = new Map();
for (const entry of registry) {
  const parsed = parseRule(entry.rule);
  if (parsed.kind === 'unknown' || parsed.kind === 'comment' || parsed.kind === 'header') continue;
  byNormalized.set(normalizeRule(parsed), entry);
}

let overlapCount = 0;
for (const file of args) {
  const content = await readFile(file, 'utf8');
  const hits = new Map();
  for (const line of content.split('\n')) {
    const parsed = parseRule(line);
    if (parsed.kind === 'unknown' || parsed.kind === 'comment' || parsed.kind === 'header') continue;
    const entry = byNormalized.get(normalizeRule(parsed));
    if (!entry) continue;
    const group = hits.get(entry.id) ?? { entry, upstream: new Set() };
    group.upstream.add(line.trim());
    hits.set(entry.id, group);
  }
  if (hits.size === 0) continue;
  console.log(`\n${basename(file)}:`);
  for (const { entry, upstream } of hits.values()) {
    overlapCount += 1;
    console.log(`  ${entry.id} (${entry.status}) already upstream as: ${[...upstream].join(' | ')}`);
  }
}

console.log(`\n${overlapCount} registry rule(s) already covered upstream`);
if (failOnOverlap && overlapCount > 0) process.exitCode = 1;
