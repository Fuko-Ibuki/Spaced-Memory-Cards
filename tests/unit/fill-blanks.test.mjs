import test from 'node:test';
import assert from 'node:assert/strict';
import { gradeFillBlankParts } from '../../src/domain/grading/fill-blanks.js';

test('blank grading matches any accepted alternative and reports partial credit', () => {
  assert.deepEqual(gradeFillBlankParts(['A', ' TCP/IP '], [['A'], ['TCP/IP', 'TCP']], 2), { correct: 2, total: 2, pct: 100, isCorrect: true });
  assert.deepEqual(gradeFillBlankParts(['A', 'wrong'], [['A'], ['B']], 2), { correct: 1, total: 2, pct: 50, isCorrect: false });
});

test('slash remains part of one answer and empty entries do not earn credit', () => {
  assert.equal(gradeFillBlankParts('TCP/IP', [['TCP/IP']]).isCorrect, true);
  assert.equal(gradeFillBlankParts('', [['TCP/IP']]).isCorrect, false);
});
