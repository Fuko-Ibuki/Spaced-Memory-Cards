import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('legacy SRS interval table and moved pure module remain in parity', async () => {
  const source = readFileSync(new URL('../../app.js', import.meta.url), 'utf8');
  const { SRS_INTERVAL_DAYS } = await import('../../src/domain/srs/schedule.js');
  assert.match(source, /const SRS_INTERVAL_DAYS = \[0,1,2,4,7,14,30,60\]/);
  assert.deepEqual([...SRS_INTERVAL_DAYS], [0, 1, 2, 4, 7, 14, 30, 60]);
});
