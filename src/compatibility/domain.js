/**
 * uBO-style domain matching used by both the userscript and the tests.
 *
 * Patterns:
 *   "*"              every host
 *   "example.com"    example.com and its subdomains
 *   "*.example.com"  subdomains only
 *   "~example.com"   exclusion
 */

export function matchDomain(hostname, patterns) {
  if (!hostname || !Array.isArray(patterns) || patterns.length === 0) return false;
  const host = hostname.toLowerCase();

  const includes = patterns.filter((pattern) => !pattern.startsWith('~'));
  const excludes = patterns.filter((pattern) => pattern.startsWith('~')).map((p) => p.slice(1));

  const base = includes.length === 0 ? true : includes.some((pattern) => patternMatches(host, pattern));
  if (!base) return false;
  return !excludes.some((pattern) => patternMatches(host, pattern));
}

function patternMatches(host, pattern) {
  const value = pattern.toLowerCase();
  if (value === '*') return true;
  if (value.startsWith('*.')) {
    const suffix = value.slice(2);
    return host.endsWith(`.${suffix}`);
  }
  return host === value || host.endsWith(`.${value}`);
}
