/**
 * A deliberately small CSS selector matcher used for rule simulation against
 * fixture descriptions.
 *
 * It is NOT a browser engine. Only the selector forms used by this project are
 * supported; anything else returns `null` from `parseSelector` so callers can
 * report "not simulatable" instead of guessing. Real browser tests remain the
 * ground truth.
 */

const ACTION_RE = /:(style|remove)\((?:[^()]|\([^()]*\))*\)/g;

/**
 * @param {string} selector
 * @returns {{ tokens: object[], actions: string[] } | null}
 */
export function parseSelector(selector) {
  let value = selector.trim();
  if (!value) return null;

  // Strip uBO action pseudo-classes first: their arguments contain spaces.
  const actions = [];
  value = value.replace(ACTION_RE, (match, action) => {
    actions.push(action);
    return '';
  });

  if (hasTopLevelCombinator(value)) return null; // descendant/sibling combinators unsupported

  const tokens = [];
  let rest = value;
  let index = 0;

  while (rest.length > 0) {
    const tag = rest.match(/^[a-zA-Z][a-zA-Z0-9-]*/);
    if (tag && index === 0) {
      tokens.push({ type: 'tag', value: tag[0].toLowerCase() });
      rest = rest.slice(tag[0].length);
      index += 1;
      continue;
    }
    if (rest.startsWith('.')) {
      const cls = rest.slice(1).match(/^[a-zA-Z0-9_-]+/);
      if (!cls) return null;
      tokens.push({ type: 'class', value: cls[0] });
      rest = rest.slice(1 + cls[0].length);
    } else if (rest.startsWith('#')) {
      const id = rest.slice(1).match(/^[a-zA-Z0-9_-]+/);
      if (!id) return null;
      tokens.push({ type: 'id', value: id[0] });
      rest = rest.slice(1 + id[0].length);
    } else if (rest.startsWith('[')) {
      const end = rest.indexOf(']');
      if (end === -1) return null;
      const inner = rest.slice(1, end).trim();
      const attr = inner.match(/^([a-zA-Z0-9:-]+)(?:([~^$*|]?=)"?([^"]*)"?)?$/);
      if (!attr) return null;
      tokens.push({
        type: 'attr',
        name: attr[1].toLowerCase(),
        operator: attr[2] ?? null,
        value: attr[3] ?? null,
      });
      rest = rest.slice(end + 1);
    } else if (rest.startsWith(':not(')) {
      const end = matchParen(rest, 4);
      if (end === -1) return null;
      const inner = parseSelector(rest.slice(5, end));
      if (!inner || inner.tokens.length !== 1) return null;
      tokens.push({ type: 'not', inner: inner.tokens[0] });
      rest = rest.slice(end + 1);
    } else if (rest.startsWith(':has-text(')) {
      const end = matchParen(rest, 9);
      if (end === -1) return null;
      const parsed = parseTextArgument(rest.slice(10, end).trim());
      if (!parsed) return null;
      tokens.push({ type: 'has-text', ...parsed });
      rest = rest.slice(end + 1);
    } else {
      return null;
    }
    index += 1;
  }

  return { tokens, actions };
}

/** Whitespace/>,+,~ outside parentheses means a combinator we cannot simulate. */
function hasTopLevelCombinator(value) {
  let depth = 0;
  for (const character of value) {
    if (character === '(') depth += 1;
    else if (character === ')') depth = Math.max(0, depth - 1);
    else if (depth === 0 && /[\s>+~]/.test(character)) return true;
  }
  return false;
}

function parseTextArgument(argument) {
  if (!argument) return null;
  if (argument.startsWith('/')) {
    const closing = argument.lastIndexOf('/');
    if (closing <= 1) return null;
    const body = argument.slice(1, closing);
    const flags = argument.slice(closing + 1);
    try {
      return { kind: 'regex', value: new RegExp(body, flags) };
    } catch {
      return null;
    }
  }
  return { kind: 'text', value: argument };
}

function matchParen(value, openIndex) {
  let depth = 0;
  for (let i = openIndex; i < value.length; i += 1) {
    if (value[i] === '(') depth += 1;
    if (value[i] === ')') {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return -1;
}

/**
 * @param {{tag?: string, id?: string, class?: string[], attrs?: Record<string,string>}} element
 * @param {string} selector
 * @returns {boolean | null} null when the selector is not simulatable
 */
export function matchesSelector(element, selector) {
  const parsed = parseSelector(selector);
  if (!parsed) return null;

  const state = {
    tag: (element.tag ?? 'div').toLowerCase(),
    id: element.id ?? '',
    text: element.text ?? '',
    class: element.class ?? [],
    attrs: Object.fromEntries(
      Object.entries(element.attrs ?? {}).map(([key, value]) => [key.toLowerCase(), String(value)]),
    ),
  };

  for (const token of parsed.tokens) {
    if (!matchToken(state, token)) return false;
  }
  return true;
}

function matchToken(state, token) {
  switch (token.type) {
    case 'tag':
      return state.tag === token.value;
    case 'class':
      return state.class.includes(token.value);
    case 'id':
      return state.id === token.value;
    case 'attr': {
      const actual = state.attrs[token.name];
      if (actual === undefined) return false;
      if (!token.operator) return true;
      const expected = token.value;
      switch (token.operator) {
        case '=': return actual === expected;
        case '^=': return actual.startsWith(expected);
        case '$=': return actual.endsWith(expected);
        case '*=': return actual.includes(expected);
        case '~=': return actual.split(/\s+/).includes(expected);
        case '|=': return actual === expected || actual.startsWith(`${expected}-`);
        default: return false;
      }
    }
    case 'not':
      return !matchToken(state, token.inner);
    case 'has-text':
      if (token.kind === 'regex') return token.value.test(state.text);
      return state.text.toLowerCase().includes(token.value.toLowerCase());
    default:
      return false;
  }
}
