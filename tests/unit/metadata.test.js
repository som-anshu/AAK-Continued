import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMetadata } from '../../src/rules/metadata.js';

test('counts entries by status and list', () => {
  const metadata = generateMetadata(
    [
      { status: 'stable', list: 'core', category: 'anti-adblock-core', type: 'cosmetic', source: 'independent-research', risk: 'low', last_verified: '2026-01-01' },
      { status: 'stable', list: 'core', category: 'anti-adblock-core', type: 'network', source: 'ffa', risk: 'low', last_verified: '2026-02-01' },
      { status: 'experimental', list: 'experimental', category: 'anti-adblock-overlay', type: 'cosmetic', source: 'aak-original', last_verified: '2025-12-01' },
    ],
    { version: '1.2.3' },
  );
  assert.equal(metadata.version, '1.2.3');
  assert.equal(metadata.total, 3);
  assert.equal(metadata.emitted, 3);
  assert.deepEqual(metadata.byStatus, { experimental: 1, stable: 2 });
  assert.deepEqual(metadata.byList, { core: 2, experimental: 1 });
  assert.equal(metadata.oldestLastVerified, '2025-12-01');
  assert.equal(metadata.newestLastVerified, '2026-02-01');
});
