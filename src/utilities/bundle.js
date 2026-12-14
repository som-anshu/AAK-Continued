/**
 * Minimal ESM-to-IIFE bundler for the userscript.
 *
 * Supported syntax (enforced, not guessed):
 *   - `import { a, b } from './relative.js'`
 *   - `export function|const|let|var|class name`
 *   - `export { name }`
 *
 * Anything else (default exports, namespace imports, re-exports with `as`,
 * dynamic import) throws, so the source cannot silently drift into syntax the
 * bundler would mishandle.
 */

export function resolveId(fromId, specifier) {
  if (!specifier.startsWith('.')) {
    throw new Error(`only relative imports are supported (from ${fromId}: "${specifier}")`);
  }
  const parts = [...fromId.split('/').slice(0, -1), ...specifier.split('/')];
  const output = [];
  for (const part of parts) {
    if (part === '' || part === '.') continue;
    if (part === '..') {
      if (output.length === 0) throw new Error(`import escapes the module root: ${specifier} from ${fromId}`);
      output.pop();
    } else {
      output.push(part);
    }
  }
  return output.join('/');
}

function transform(id, code) {
  const deps = [];
  const exports = [];
  let output = code;

  output = output.replace(
    /^import\s*\{([^}]*)\}\s*from\s*['"]([^'"]+)['"];?/gm,
    (match, names, specifier) => {
      const dep = resolveId(id, specifier);
      deps.push(dep);
      // ESM `a as b` becomes destructuring `a: b`.
      const bindings = names
        .split(',')
        .map((raw) => raw.trim())
        .filter(Boolean)
        .map((raw) => {
          const [original, alias] = raw.split(/\s+as\s+/);
          return alias ? `${original}: ${alias}` : original;
        })
        .join(', ');
      return `const { ${bindings} } = __require(${JSON.stringify(dep)});`;
    },
  );

  output = output.replace(
    /^export\s+(async\s+)?(function|const|let|var|class)\s+([A-Za-z0-9_$]+)/gm,
    (match, asyncKeyword = '', keyword, name) => {
      exports.push(name);
      return `${asyncKeyword}${keyword} ${name}`;
    },
  );

  output = output.replace(/^export\s*\{([^}]*)\};?/gm, (match, names) => {
    for (const raw of names.split(',')) {
      const name = raw.trim();
      if (name === '') continue;
      if (name.includes(' as ')) throw new Error(`export aliasing is not supported (${id})`);
      exports.push(name);
    }
    return '';
  });

  if (/^\s*(?:import|export)\b/m.test(output)) {
    throw new Error(`unsupported import/export syntax in ${id}`);
  }

  const trailer = exports.map((name) => `exports[${JSON.stringify(name)}] = ${name};`).join('\n  ');
  return { code: `${output}\n  ${trailer}`, exports, deps };
}

/**
 * @param {{ entry: string, sources: Map<string, string>, banner?: string }} input
 * @returns {string}
 */
export function bundle({ entry, sources, banner = '' }) {
  const modules = new Map();
  const order = [];

  function load(id) {
    if (modules.has(id)) return;
    const source = sources.get(id);
    if (source === undefined) throw new Error(`cannot resolve module: ${id}`);
    const transformed = transform(id, source);
    modules.set(id, transformed);
    order.push(id);
    for (const dep of transformed.deps) load(dep);
  }

  load(entry);

  const definitions = order
    .map((id) => {
      const { code } = modules.get(id);
      return `  __defs[${JSON.stringify(id)}] = function (module, exports, __require) {\n  ${code}\n  };`;
    })
    .join('\n\n');

  return `${banner}
(function () {
  'use strict';
  var __defs = {};
  var __cache = {};
  function __require(id) {
    if (Object.prototype.hasOwnProperty.call(__cache, id)) return __cache[id];
    var module = { exports: {} };
    __cache[id] = module.exports;
    __defs[id](module, module.exports, __require);
    return (__cache[id] = module.exports);
  }

${definitions}

  __require(${JSON.stringify(entry)});
})();
`;
}
