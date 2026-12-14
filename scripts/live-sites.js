#!/usr/bin/env node
/**
 * Optional live-site check. Never runs in CI by default.
 *
 *   node scripts/live-sites.js            print the curated list
 *   node scripts/live-sites.js --check    one robots.txt + one homepage request per site
 *   node scripts/live-sites.js --json
 *
 * It never marks a site PASS: without a real browser observing the page, the
 * only honest outcomes are NOT TESTED or BLOCKED. It never updates the file.
 */

import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ROOT } from './shared.js';

const config = JSON.parse(await readFile(join(ROOT, 'tests', 'live', 'sites.json'), 'utf8'));
const check = process.argv.includes('--check');
const asJson = process.argv.includes('--json');

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function robotsDisallowsAll(text) {
  return text
    .split('\n')
    .map((line) => line.replace(/#.*/, '').trim())
    .some((line) => /^disallow:\s*\/\s*$/i.test(line));
}

async function probe(site) {
  const result = { ...site, checkedAt: new Date().toISOString(), http: null, robots: null };
  try {
    const robotsResponse = await fetch(new URL('/robots.txt', site.url), { redirect: 'follow' });
    result.robots = robotsResponse.status;
    if (robotsResponse.ok) {
      const text = await robotsResponse.text();
      if (robotsDisallowsAll(text)) {
        result.status = 'BLOCKED';
        result.limitations = 'robots.txt disallows crawling.';
        return result;
      }
    }
  } catch (error) {
    result.robots = `error: ${error.message}`;
  }

  try {
    const response = await fetch(site.url, { method: 'HEAD', redirect: 'follow' });
    result.http = response.status;
    // Reachable is not PASS: we cannot verify mitigation or usability without a browser.
    result.status = response.ok ? 'NOT TESTED' : 'BLOCKED';
    if (!response.ok) result.limitations = `homepage returned HTTP ${response.status}`;
  } catch (error) {
    result.http = `error: ${error.message}`;
    result.status = 'BLOCKED';
    result.limitations = `homepage unreachable: ${error.message}`;
  }
  return result;
}

const results = [];
for (const site of config.sites) {
  results.push(check ? await probe(site) : { ...site, checkedAt: null });
  if (check) await delay(500);
}

if (asJson) {
  console.log(JSON.stringify({ liveTesting: check ? 'checked' : 'not-run', results }, null, 2));
} else {
  console.log(`live testing: ${check ? 'one harmless request per site' : 'not run (pass --check to probe)'}`);
  for (const result of results) {
    console.log(`- ${result.domain}: ${result.status}${result.http ? ` (HTTP ${result.http})` : ''}`);
    console.log(`    ${result.mechanism}`);
    if (result.limitations) console.log(`    limitation: ${result.limitations}`);
  }
  console.log('\nResults are never written back. Update tests/live/sites.json only after manual verification.');
}
