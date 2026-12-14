/**
 * Metadata schema for registry/rules.json.
 *
 * The registry is the source of truth: filter lists are generated from it and
 * never edited by hand.
 */

export const ENUMS = {
  type: ['cosmetic', 'network', 'scriptlet', 'exception'],
  category: [
    'anti-adblock-core',
    'anti-adblock-overlay',
    'anti-adblock-popup',
    'video-player',
    'cosmetic-hardening',
    'network-hardening',
  ],
  list: [
    'core',
    'anti-adblock',
    'anti-adblock-overlays',
    'anti-adblock-popups',
    'video-player',
    'cosmetic',
    'experimental',
  ],
  status: ['stable', 'experimental', 'legacy-unverified', 'deprecated', 'rejected'],
  risk: ['low', 'medium', 'high'],
};

export const REQUIRED_FIELDS = [
  'id',
  'domain',
  'category',
  'type',
  'rule',
  'source',
  'status',
  'list',
  'last_verified',
  'reason',
];

const ID_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*-\d{3}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * @param {object} entry
 * @param {{ today?: string }} [options]
 * @returns {string[]} errors
 */
export function validateEntry(entry, { today } = {}) {
  const errors = [];

  if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) {
    return ['entry must be an object'];
  }

  for (const field of REQUIRED_FIELDS) {
    if (entry[field] === undefined || entry[field] === null || entry[field] === '') {
      errors.push(`missing required field: ${field}`);
    }
  }

  if (entry.id && !ID_RE.test(entry.id)) {
    errors.push(`invalid id "${entry.id}" (expected e.g. "overlay-generic-001")`);
  }

  for (const [field, allowed] of Object.entries(ENUMS)) {
    if (entry[field] !== undefined && !allowed.includes(entry[field])) {
      errors.push(`invalid ${field} "${entry[field]}" (allowed: ${allowed.join(', ')})`);
    }
  }

  if (entry.risk !== undefined && !ENUMS.risk.includes(entry.risk)) {
    errors.push(`invalid risk "${entry.risk}"`);
  }

  if (entry.last_verified && !DATE_RE.test(entry.last_verified)) {
    errors.push(`last_verified must be YYYY-MM-DD, got "${entry.last_verified}"`);
  } else if (entry.last_verified && today && entry.last_verified > today) {
    errors.push(`last_verified "${entry.last_verified}" is in the future (today ${today})`);
  }

  if (entry.domain !== '*' && typeof entry.domain !== 'string') {
    errors.push('domain must be "*" or a hostname string');
  }

  if (entry.status === 'stable' && entry.list === 'experimental') {
    errors.push('stable rules must not live in the experimental list');
  }
  if (entry.status === 'experimental' && entry.list !== 'experimental') {
    errors.push('experimental rules must live in the experimental list');
  }
  if (entry.status === 'legacy-unverified' && entry.list !== 'experimental') {
    errors.push('legacy-unverified rules must live in the experimental list');
  }
  if (entry.status === 'rejected' && entry.list !== 'experimental') {
    errors.push('rejected rules must live in the experimental list (they are excluded at generation)');
  }

  if (entry.type === 'network' && !entry.reason) {
    errors.push('network rules require a documented reason');
  }
  if ((entry.status === 'stable' || entry.status === 'experimental') && !entry.test_fixture) {
    errors.push('stable and experimental rules require a test_fixture');
  }

  const known = [...REQUIRED_FIELDS, 'test_fixture', 'risk', 'notes', 'exceptions', 'source_rule', 'added'];
  const extra = Object.keys(entry).filter((key) => !known.includes(key));
  if (extra.length > 0) errors.push(`unknown metadata field(s): ${extra.join(', ')}`);

  return errors;
}

/** Category -> lists that may carry it. */
export const CATEGORY_LISTS = {
  'anti-adblock-core': ['anti-adblock', 'core'],
  'anti-adblock-overlay': ['anti-adblock-overlays', 'anti-adblock'],
  'anti-adblock-popup': ['anti-adblock-popups', 'anti-adblock'],
  'video-player': ['video-player'],
  'cosmetic-hardening': ['cosmetic'],
  'network-hardening': ['anti-adblock', 'core'],
};

export function validateCategoryList(entry) {
  const allowed = CATEGORY_LISTS[entry.category];
  if (!allowed) return [];
  if (entry.list === 'experimental') return [];
  if (!allowed.includes(entry.list)) {
    return [`category "${entry.category}" is not allowed in list "${entry.list}" (allowed: ${allowed.join(', ')})`];
  }
  return [];
}
