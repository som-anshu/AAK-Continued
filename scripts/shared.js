import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fixtureNames, readJson } from '../src/utilities/fsx.js';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

export function today() {
  return process.env.AAK_TODAY ?? new Date().toISOString().slice(0, 10);
}

export async function loadPackage() {
  return readJson(join(ROOT, 'package.json'));
}

export async function loadRegistry() {
  return readJson(join(ROOT, 'registry', 'rules.json'));
}

export async function loadFixtureNames() {
  return fixtureNames(join(ROOT, 'tests', 'fixtures'));
}

export async function loadFixtures() {
  const names = await loadFixtureNames();
  const fixtures = [];
  for (const name of [...names].sort()) {
    fixtures.push(await readJson(join(ROOT, 'tests', 'fixtures', `${name}.json`)));
  }
  return fixtures;
}

/**
 * All JS under src/, keyed by posix path relative to src/ (e.g.
 * "userscript/main.js"). The bundler entry is "userscript/main.js" and only
 * reachable modules end up in the output.
 */
export async function loadBundlerSources() {
  const { readdir } = await import('node:fs/promises');
  const base = join(ROOT, 'src');
  const files = await readdir(base, { recursive: true });
  const sources = new Map();
  for (const file of files) {
    if (!file.endsWith('.js')) continue;
    const id = file.split('\\').join('/');
    sources.set(id, await readFile(join(base, file), 'utf8'));
  }
  return sources;
}

export function listMeta(pkg) {
  return {
    version: pkg.version,
    homepage: 'https://github.com/AAK-Continued/AAK-Continued',
    license: 'GPL-3.0-only (code) / CC BY-SA 4.0 (adapted filter rules)',
  };
}
