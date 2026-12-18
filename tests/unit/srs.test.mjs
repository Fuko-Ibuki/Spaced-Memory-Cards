import test from 'node:test';
import assert from 'node:assert/strict';
import { applySrsRating, dueCount, streakForDate } from '../../src/domain/srs/schedule.js';

test('SRS rating computes interval progression deterministically', () => {
  assert.deepEqual(applySrsRating({ level: 1, reviewCount: 3 }, 'good', 1000), { level: 2, dueAt: 172801000, reviewCount: 4, lastRating: 'good', requeue: false, intervalDays: 2 });
  assert.equal(applySrsRating({ level: 5 }, 'again', 1000).dueAt, 1000);
});

test('due count and streak accept injected time', () => {
  assert.equal(dueCount({ questions: [{ uid: 'a' }, { uid: 'b' }] }, { a: { dueAt: 200 } }, 100), 1);
  const toDate = (ts) => ts < 1000 ? '2026-12-17' : '2026-12-18';
  assert.deepEqual(streakForDate({ current: 2, longest: 4, lastDate: '2026-12-17' }, 1000, toDate), { state: { current: 3, longest: 4, lastDate: '2026-12-18' }, bumped: true });
});
