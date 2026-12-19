import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('SRS engine imports the extracted interval schedule', async () => {
  const source = readFileSync(new URL('../../app.js', import.meta.url), 'utf8');
  const { SRS_INTERVAL_DAYS, applySrsRating } = await import('../../src/domain/srs/schedule.js');
  assert.match(source, /globalThis\.SMC_SRS\.SRS_INTERVAL_DAYS/);
  assert.deepEqual([...SRS_INTERVAL_DAYS], [0, 1, 2, 4, 7, 14, 30, 60]);
  assert.equal(applySrsRating({}, 'good', 0).intervalDays, 1);
  assert.match(source, /SMC_SRS\.applySrsRating\(cardState,rating,now/);
  assert.match(source, /SMC_SRS\.dueCount\(deck,srs,now/);
});
