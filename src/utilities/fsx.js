import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';

export async function readJson(path) {
  return JSON.parse(await readFile(path, 'utf8'));
}

export async function writeIfChanged(path, content) {
  let current = null;
  try {
    current = await readFile(path, 'utf8');
  } catch {
    // file does not exist yet
  }
  if (current === content) return false;
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, content, 'utf8');
  return true;
}

export async function fixtureNames(directory) {
  const files = await readdir(directory);
  return new Set(
    files
      .filter((file) => file.endsWith('.html'))
      .map((file) => file.slice(0, -'.html'.length)),
  );
}

export function repoPath(root, ...parts) {
  return join(root, ...parts);
}
