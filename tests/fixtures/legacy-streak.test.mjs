import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { streakForDate } from '../../src/domain/srs/schedule.js';

test('legacy streak calculation delegates to extracted date-injected domain function', () => {
  const source = readFileSync(new URL('../../app.js', import.meta.url), 'utf8');
  assert.match(source, /SMC_SRS\?\.streakForDate/);
  const dates = new Map([[200, '2026-12-17'], [200 - 86_400_000, '2026-12-16']]);
  assert.deepEqual(streakForDate({ current: 1, longest: 1, lastDate: '2026-12-16' }, 200, (value) => dates.get(value)), { state: { current: 2, longest: 2, lastDate: '2026-12-17' }, bumped: true });
});
