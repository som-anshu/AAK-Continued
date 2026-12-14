#!/usr/bin/env node
/**
 * Report registry domains that no longer resolve in DNS.
 *
 *   node scripts/audit-domains.js [--json] [--fail-on-dead]
 *
 * Report-only by default: a dead domain is evidence for review, never an
 * automatic deletion. Network access is required, so this is not part of CI.
 */

import { lookup } from 'node:dns/promises';
import { parseRule } from '../src/rules/parse.js';
import { loadRegistry } from './shared.js';

const registry = await loadRegistry();
const domains = new Set();
for (const entry of registry) {
  if (entry.domain && entry.domain !== '*') domains.add(entry.domain);
  const parsed = parseRule(entry.rule);
  for (const item of parsed.domains ?? []) {
    if (item.include && item.domain !== '*') domains.add(item.domain);
  }
}

async function resolves(domain) {
  try {
    await Promise.race([
      lookup(domain),
      new Promise((resolve, reject) => setTimeout(() => reject(new Error('timeout')), 5000)),
    ]);
    return true;
  } catch {
    return false;
  }
}

const results = [];
for (const domain of [...domains].sort()) {
  results.push({ domain, alive: await resolves(domain) });
}

if (process.argv.includes('--json')) {
  console.log(JSON.stringify(results, null, 2));
} else if (results.length === 0) {
  console.log('no domain-specific rules to audit (all rules are generic)');
} else {
  for (const result of results) console.log(`${result.alive ? 'alive' : 'DEAD '} ${result.domain}`);
}

const dead = results.filter((result) => !result.alive);
if (dead.length > 0) console.log(`\n${dead.length} unresolved domain(s) - review, do not delete automatically`);
if (process.argv.includes('--fail-on-dead') && dead.length > 0) process.exitCode = 1;
