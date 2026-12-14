#!/usr/bin/env node
/**
 * Report duplicate rules in the registry after normalization.
 *   node scripts/deduplicate.js [--json] [--strict]
 */

import { findDuplicates } from '../src/rules/dedupe.js';
import { loadRegistry } from './shared.js';

const registry = await loadRegistry();
const duplicates = findDuplicates(registry);

if (process.argv.includes('--json')) {
  console.log(JSON.stringify(duplicates, null, 2));
} else if (duplicates.length === 0) {
  console.log('no duplicate rules');
} else {
  for (const group of duplicates) {
    console.log(`duplicate: ${group.key}`);
    for (const id of group.ids) console.log(`  - ${id}`);
  }
}

if (process.argv.includes('--strict') && duplicates.length > 0) process.exitCode = 1;
