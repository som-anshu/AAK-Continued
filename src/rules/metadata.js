/**
 * Derive a machine-readable summary from the registry. Deterministic: no
 * timestamps, keys sorted, so `build --check` can prove the file is current.
 */

export function generateMetadata(entries, { version }) {
  const count = (key) => {
    const result = {};
    for (const entry of entries) {
      const value = entry[key] ?? 'unknown';
      result[value] = (result[value] ?? 0) + 1;
    }
    return Object.fromEntries(Object.entries(result).sort(([a], [b]) => a.localeCompare(b)));
  };

  const emitted = entries.filter((entry) => ['stable', 'experimental', 'legacy-unverified'].includes(entry.status));
  const domains = [...new Set(entries.map((entry) => entry.domain).filter((domain) => domain && domain !== '*'))].sort();
  const verifiedDates = entries
    .map((entry) => entry.last_verified)
    .filter((value) => typeof value === 'string')
    .sort();

  return {
    version,
    total: entries.length,
    emitted: emitted.length,
    byStatus: count('status'),
    byList: count('list'),
    byCategory: count('category'),
    byType: count('type'),
    bySource: count('source'),
    byRisk: count('risk'),
    byDomain: count('domain'),
    specificDomains: domains,
    oldestLastVerified: verifiedDates[0] ?? null,
    newestLastVerified: verifiedDates.at(-1) ?? null,
  };
}
