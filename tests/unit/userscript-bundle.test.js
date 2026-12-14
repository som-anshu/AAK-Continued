import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import vm from 'node:vm';
import { buildDocument } from '../helpers/fake-dom.js';
import { ROOT } from '../../scripts/shared.js';

test('the built userscript artifact runs end-to-end in a DOM-like context', async () => {
  const code = await readFile(join(ROOT, 'userscripts', 'aak-continued.user.js'), 'utf8');
  const document = buildDocument([
    { tag: 'div', id: 'adblock-overlay', classes: ['adblock-overlay'] },
    { tag: 'main', id: 'content', classes: ['content'] },
  ]);
  document.body.style.overflow = 'hidden';

  const window = {
    document,
    location: { hostname: 'example.test', search: '' },
    localStorage: { getItem: () => null, setItem: () => {} },
  };
  const sandbox = { window, document, console, setTimeout, clearTimeout };
  vm.runInNewContext(code, sandbox);

  assert.equal(document.getElementById('adblock-overlay'), null);
  assert.ok(document.getElementById('content'));
  assert.equal(document.body.style.overflow, 'auto');
});
