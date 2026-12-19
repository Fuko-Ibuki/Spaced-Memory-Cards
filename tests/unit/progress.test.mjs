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

test('progress migration normalizes deleted IDs and nested collections', () => {
  const p = normalizeProgress({
    deletedSessionIds: ['gone', '__proto__', 7, 'gone', null],
    reviewBook: { deck: ['q', '__proto__', 'q', 3], constructor: ['unsafe'] },
    questionStats: { deck: { q: { correct: 1 } }, prototype: { q: {} } },
    cardAnnotations: ['malformed']
  });
  assert.deepEqual(p.deletedSessionIds, ['gone', '7']);
  assert.deepEqual(p.reviewBook, { deck: ['q', '3'] });
  assert.deepEqual(p.questionStats, { deck: { q: { correct: 1 } } });
  assert.deepEqual(p.cardAnnotations, {});
});
