import test from 'node:test';
import assert from 'node:assert/strict';
import { selectQuestions } from '../../src/domain/deck/selection.js';

const deck = { questions: [
  { uid: 'a', type: 'singleChoice', chapter: 'A', _sourceOrder: 1, options: ['a1', 'a2'] },
  { uid: 'b', type: 'trueFalse', chapter: 'B', _sourceOrder: 0 },
  { uid: 'c', type: 'singleChoice', chapter: 'A', _sourceOrder: 2 }
] };
test('selection filters by chapter/type, sorts deterministically, and limits', () => {
  const result = selectQuestions(deck, { sourceScope: 'chapter', chapterFilter: 'A', includeTypes: { singleChoice: true }, questionLimit: 1 });
  assert.deepEqual(result.map((q) => q.uid), ['a']);
});
test('selection injects randomization and shuffles options only on copied question data', () => {
  const result = selectQuestions(deck, { shuffleQuestions: true, shuffleOptions: true, questionLimit: 'all' }, { shuffle: (items) => [...items].reverse() });
  assert.deepEqual(result.map((q) => q.uid), ['c', 'b', 'a']);
  assert.deepEqual(result.at(-1).options, ['a2', 'a1']);
  assert.deepEqual(deck.questions[0].options, ['a1', 'a2']);
});
