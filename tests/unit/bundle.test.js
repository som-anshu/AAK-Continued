import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { bundle } from '../../src/utilities/bundle.js';

test('bundles relative ESM imports into a runnable IIFE', () => {
  const sources = new Map([
    ['main.js', `import { add } from './lib/math.js';\nglobalThis.__result = add(2, 3);`],
    ['lib/math.js', `export function add(a, b) { return a + b; }`],
  ]);
  const code = bundle({ entry: 'main.js', sources });
  const sandbox = { globalThis: {} };
  vm.runInNewContext(code, sandbox);
  assert.equal(sandbox.globalThis.__result, 5);
});

test('supports aliased named imports', () => {
  const sources = new Map([
    ['main.js', `import { add as sum } from './math.js';\nglobalThis.__sum = sum(2, 3);`],
    ['math.js', `export function add(a, b) { return a + b; }`],
  ]);
  const sandbox = { globalThis: {} };
  vm.runInNewContext(bundle({ entry: 'main.js', sources }), sandbox);
  assert.equal(sandbox.globalThis.__sum, 5);
});

test('supports export lists', () => {
  const sources = new Map([
    ['main.js', `const x = 1;\nexport { x };\nglobalThis.__x = x;`],
  ]);
  const sandbox = { globalThis: {} };
  vm.runInNewContext(bundle({ entry: 'main.js', sources }), sandbox);
  assert.equal(sandbox.globalThis.__x, 1);
});

test('rejects unsupported syntax instead of guessing', () => {
  const sources = new Map([
    ['main.js', `import thing from './thing.js';`],
    ['thing.js', `export default 1;`],
  ]);
  assert.throws(() => bundle({ entry: 'main.js', sources }), /unsupported import\/export syntax/);
});

test('rejects non-relative imports', () => {
  const sources = new Map([['main.js', `import { x } from 'lodash';`]]);
  assert.throws(() => bundle({ entry: 'main.js', sources }), /only relative imports/);
});

test('rejects missing modules', () => {
  const sources = new Map([['main.js', `import { x } from './nope.js';`]]);
  assert.throws(() => bundle({ entry: 'main.js', sources }), /cannot resolve module/);
});
