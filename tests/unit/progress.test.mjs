import test from 'node:test';
import assert from 'node:assert/strict';
import { defaultProgress, normalizeProgress } from '../../src/core/progress.js';

test('progress defaults initialize streak, records, totals, and books', () => {
  const p = defaultProgress();
  assert.deepEqual(p.streak, { current: 0, longest: 0, lastDate: null });
  assert.deepEqual(p.sessions, []);
  assert.equal(p.totals.totalSessions, 0);
});

test('progress migration merges old partial state and sanitizes malformed collections', () => {
  const p = normalizeProgress({ streak: { current: 3 }, totals: { totalSessions: 7 }, sessions: 'bad', wrongBook: ['bad'], reviewBook: { d: ['q'] } });
  assert.deepEqual(p.streak, { current: 3, longest: 0, lastDate: null });
  assert.equal(p.totals.totalQuestionsAnswered, 0);
  assert.deepEqual(p.sessions, []);
  assert.deepEqual(p.wrongBook, {});
  assert.deepEqual(p.reviewBook, { d: ['q'] });
});
