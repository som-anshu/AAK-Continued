import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { join } from 'node:path';
import { ROOT, loadRegistry } from '../../scripts/shared.js';
import { LISTS } from '../../src/rules/generate.js';

const html = await readFile(join(ROOT, 'site', 'index.html'), 'utf8');
const registry = await loadRegistry();

test('install page offers every list that ships stable rules', () => {
  const stableLists = new Set(registry.filter((entry) => entry.status === 'stable').map((entry) => entry.list));
  for (const name of stableLists) {
    assert.ok(html.includes(LISTS[name].file), `missing subscription for ${name}`);
  }
  assert.ok(html.includes(LISTS.experimental.file), 'experimental list should be offered with a warning');
});

test('every filter file referenced by the page exists', async () => {
  const files = new Set(html.match(/filters\/[a-z-]+\.txt/g) ?? []);
  assert.ok(files.size >= 5);
  for (const file of files) {
    await access(join(ROOT, file));
  }
});

test('install page uses local abp: subscribe links, not a remote subscribe host', () => {
  assert.ok(html.includes('abp:subscribe?location='));
  assert.ok(html.includes("encodeURIComponent(urlFor(list))"));
  assert.ok(!html.includes('subscribe.adblockplus.org'));
});

test('install page has no remote scripts, styles or network calls', () => {
  assert.doesNotMatch(html, /<script[^>]+src=/i);
  assert.doesNotMatch(html, /<link[^>]+href="https?:/i);
  assert.doesNotMatch(html, /@import/i);
  assert.doesNotMatch(html, /\bfetch\(|XMLHttpRequest/);
});

test('install page exposes the settings controls and local-only storage', () => {
  for (const id of ['opt-experimental', 'opt-userscript', 'opt-remember', 'setup-urls', 'copy-all']) {
    assert.ok(html.includes(`id="${id}"`), `missing #${id}`);
  }
  assert.ok(html.includes('aak-install:settings'));
  assert.ok(html.includes('localStorage'));
});

test('experimental list is labelled as not recommended', () => {
  assert.match(html, /experimental[\s\S]{0,160}not recommended/i);
});

test('userscript install link points at the published raw file', () => {
  assert.ok(html.includes('https://raw.githubusercontent.com/som-anshu/AAK-Continued/main/userscripts/aak-continued.user.js'));
});
