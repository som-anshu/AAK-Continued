#!/usr/bin/env node
/**
 * Regenerate registry/metadata.json from the registry.
 */

import { join } from 'node:path';
import { generateMetadata } from '../src/rules/metadata.js';
import { writeIfChanged } from '../src/utilities/fsx.js';
import { ROOT, loadPackage, loadRegistry } from './shared.js';

const [pkg, registry] = await Promise.all([loadPackage(), loadRegistry()]);
const metadata = generateMetadata(registry, { version: pkg.version });
const changed = await writeIfChanged(
  join(ROOT, 'registry', 'metadata.json'),
  `${JSON.stringify(metadata, null, 2)}\n`,
);
console.log(`${changed ? 'wrote' : 'unchanged'} registry/metadata.json`);
