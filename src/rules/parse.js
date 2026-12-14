/**
 * Parser for the subset of uBlock Origin filter syntax used by AAK-Continued.
 *
 * The parser is deliberately strict: anything it does not understand is
 * returned as `kind: "unknown"` so the validator can reject it instead of
 * silently generating a broken list.
 */

const COSMETIC_SEPARATORS = [
  '#@?#', '#@$#', '#@%#', '#@#',
  '#?#', '#$?#', '#$#', '#%#', '##',
];

const COSMETIC_RE = new RegExp(
  `^(?<domains>[^#]*)(?<separator>${COSMETIC_SEPARATORS.map(escapeRegExp).join('|')})(?<body>.*)$`,
);

const NETWORK_OPTION_RE = /^[a-z0-9_.,~=|-]+$/i;

const SCRIPTLET_RE = /^\+js\((?<name>[a-zA-Z0-9-]+)(?<args>,[^)]*)?\)$/;

/**
 * Options documented for uBlock Origin. Unknown options are reported as
 * warnings rather than errors so a newer uBO feature does not break CI.
 */
export const KNOWN_OPTIONS = new Set([
  '1p', '3p', 'all', 'badfilter', 'cname', 'css', 'denyallow', 'doc', 'domain',
  'ehide', 'empty', 'elemhide', 'from', 'frame', 'generichide', 'ghide',
  'header', 'image', 'inline-font', 'inline-script', 'match-case', 'media',
  'method', 'mp4', 'object', 'other', 'permissions', 'ping', 'popup',
  'popunder', 'queryprune', 'redirect', 'redirect-rule', 'removeparam',
  'replace', 'script', 'shide', 'specifichide', 'strict1p', 'strict3p',
  'subdocument', 'to', 'urlskip', 'webrtc', 'websocket', 'xmlhttprequest',
  'xhr', 'important', 'first-party', 'third-party', 'document', 'font',
]);

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * @param {string} raw
 * @returns {object} parsed rule
 */
export function parseRule(raw) {
  const line = String(raw ?? '').trim();
  const base = { raw: line, kind: 'unknown', exception: false };

  if (line === '') return { ...base, reason: 'empty line' };
  if (line.startsWith('!')) return { ...base, kind: 'comment' };
  if (line.startsWith('[')) return { ...base, kind: 'header' };

  const cosmetic = line.match(COSMETIC_RE);
  if (cosmetic?.groups) {
    const { domains, separator, body } = cosmetic.groups;
    const parsed = {
      ...base,
      kind: separator.startsWith('#@') ? 'cosmetic-exception' : 'cosmetic',
      exception: separator.startsWith('#@'),
      separator,
      domains: parseDomains(domains),
      body,
    };
    if (separator.includes('$')) {
      parsed.kind = separator.startsWith('#@') ? 'cosmetic-style-exception' : 'cosmetic-style';
    } else if (separator.includes('%')) {
      parsed.kind = 'js-injection';
      parsed.unsafe = true;
    } else if (separator.includes('?')) {
      parsed.procedural = true;
    }
    const scriptlet = body.match(SCRIPTLET_RE);
    if (scriptlet?.groups) {
      parsed.scriptlet = {
        name: scriptlet.groups.name,
        args: (scriptlet.groups.args ?? '')
          .split(',')
          .slice(1)
          .map((arg) => arg.trim())
          .filter((arg) => arg !== ''),
      };
      parsed.kind = parsed.exception ? 'scriptlet-exception' : 'scriptlet';
    }
    if (body.trim() === '') parsed.reason = 'empty cosmetic body';
    return parsed;
  }

  const exception = line.startsWith('@@');
  const rest = exception ? line.slice(2) : line;
  const { pattern, optionsText } = splitOptions(rest);
  const options = optionsText ? parseOptions(optionsText) : [];

  return {
    ...base,
    kind: exception ? 'network-exception' : 'network',
    exception,
    pattern,
    options,
    regex: isRegexPattern(pattern),
    hostAnchored: pattern.startsWith('||'),
    optionsText: optionsText ?? '',
  };
}

function splitOptions(value) {
  // A `$` inside a regex pattern is part of the pattern, not an option fence.
  if (value.startsWith('/')) {
    const closing = value.lastIndexOf('/');
    if (closing > 0) {
      const tail = value.slice(closing + 1);
      if (tail.startsWith('$')) {
        return { pattern: value.slice(0, closing + 1), optionsText: tail.slice(1) };
      }
      return { pattern: value, optionsText: '' };
    }
  }
  const index = value.lastIndexOf('$');
  if (index === -1) return { pattern: value, optionsText: '' };
  const candidate = value.slice(index + 1);
  if (!NETWORK_OPTION_RE.test(candidate)) return { pattern: value, optionsText: '' };
  return { pattern: value.slice(0, index), optionsText: candidate };
}

function parseOptions(text) {
  return text.split(',').filter(Boolean).map((raw) => {
    const negated = raw.startsWith('~');
    const body = negated ? raw.slice(1) : raw;
    const [name, value] = body.split('=', 2);
    return { raw, name: name.toLowerCase(), negated, value: value ?? null };
  });
}

function parseDomains(text) {
  if (text.trim() === '') return [];
  return text.split(',').map((entry) => {
    const trimmed = entry.trim().toLowerCase();
    const include = !trimmed.startsWith('~');
    return { domain: include ? trimmed : trimmed.slice(1), include };
  });
}

export function isRegexPattern(pattern) {
  return pattern.length > 2 && pattern.startsWith('/') && pattern.endsWith('/');
}

/** Normalize a rule for duplicate comparison. */
export function normalizeRule(parsed) {
  if (parsed.kind === 'comment' || parsed.kind === 'header') return parsed.raw;
  if (parsed.domains) {
    const domains = parsed.domains
      .map((entry) => `${entry.include ? '' : '~'}${entry.domain}`)
      .sort()
      .join(',');
    const body = parsed.scriptlet
      ? `+js(${parsed.scriptlet.name}${parsed.scriptlet.args.map((arg) => `, ${arg}`).join('')})`
      : parsed.body.trim();
    return `${domains}${parsed.separator}${body}`;
  }
  const options = parsed.options
    .map((option) => option.raw.toLowerCase())
    .sort()
    .join(',');
  return `${parsed.exception ? '@@' : ''}${parsed.pattern}${options ? `$${options}` : ''}`;
}
