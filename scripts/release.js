#!/usr/bin/env node
/**
 * Build release artifacts into dist/:
 *   - filter lists and the userscript, preserving their paths
 *   - SHA256SUMS
 *   - release-notes.md (from the top CHANGELOG section)
 *   - version.json
 *
 * Publishing is left to the release workflow (GitHub Releases / Pages).
 */

import { createHash } from 'node:crypto';
import { copyFile, cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { buildAll, collectOutputs } from './build.js';
import { ROOT, loadPackage } from './shared.js';

const pkg = await loadPackage();
await buildAll({ check: false });

const outputs = await collectOutputs();
const dist = join(ROOT, 'dist');
await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
// The one-click install page is served from the Pages root.
await cp(join(ROOT, 'site'), dist, { recursive: true });

const files = [];
for (const file of outputs.keys()) {
  if (!file.startsWith('filters/') && !file.startsWith('userscripts/')) continue;
  const target = join(dist, file);
  await mkdir(dirname(target), { recursive: true });
  await copyFile(join(ROOT, file), target);
  files.push(file);
}

const sums = [];
for (const file of files.sort()) {
  const hash = createHash('sha256').update(await readFile(join(dist, file))).digest('hex');
  sums.push(`${hash}  ${file}`);
}
await writeFile(join(dist, 'SHA256SUMS'), `${sums.join('\n')}\n`);

const changelog = await readFile(join(ROOT, 'CHANGELOG.md'), 'utf8');
const firstSection = changelog.split(/^## /m)[1] ?? '';
const releaseNotes = `# AAK-Continued v${pkg.version}\n\n## ${firstSection.trim()}\n\nArtifacts are checksummed in SHA256SUMS.\n`;
await writeFile(join(dist, 'release-notes.md'), releaseNotes);
await writeFile(join(dist, 'version.json'), `${JSON.stringify({ version: pkg.version }, null, 2)}\n`);

console.log(`dist/ ready: ${files.length} files, checksums, release notes, version.json`);
