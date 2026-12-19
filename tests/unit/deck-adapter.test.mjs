import test from 'node:test';
import assert from 'node:assert/strict';
import { adaptDeckV2, contentPrompt, hasLegacyObjectAnswer, normalizeContent, parseDeckJson, plainAnswer } from '../../src/domain/deck/adapter.js';
import { normalizeDeck } from '../../src/domain/deck/normalize.js';

test('v2 adapter preserves source order, question IDs and answer key mapping', () => {
  const deck = adaptDeckV2({ schemaVersion: '2', deck: { id: 'demo' }, questions: [
    { id: 'q-a', type: 'single_choice', chapter: 'Basics', content: [{ type: 'text', text: '1+1?' }], options: [{ key: 'A', text: '1' }, { key: 'B', text: '2' }], answer: { keys: ['B'] } },
    { id: 'q-b', type: 'true_false', content: [{ type: 'text', text: 'True?' }], answer: { value: true } }
  ] });
  assert.equal(deck.singleChoice[0].id, 'q-a');
  assert.equal(deck.singleChoice[0].answer, 1);
  assert.equal(deck.trueFalse[0].answer, true);
  assert.deepEqual(deck.questions.map((q) => q.id), ['q-a', 'q-b']);
});

test('JSON adapter formats content blocks and rejects executable source text', () => {
  assert.equal(contentPrompt([{ type: 'text', text: 'x=' }, { type: 'math', latex: '2' }, { type: 'lineBreak' }, { type: 'blank' }]), 'x=2\n___');
  assert.equal(plainAnswer({ value: 42 }), '42');
  assert.throws(() => parseDeckJson('module.exports = {}'), /仅支持 JSON/);
});

test('deck content helpers normalize without mutating caller blocks and detect legacy object answers', () => {
  const block = { type: 'text', text: 'x' };
  const normalized = normalizeContent([block, null]);
  assert.deepEqual(normalized, [block]);
  assert.notEqual(normalized[0], block);
  assert.deepEqual(normalizeContent('plain'), [{ type: 'text', text: 'plain' }]);
  assert.equal(hasLegacyObjectAnswer({ questions: [{ reference: '[object Object]' }] }), true);
  assert.equal(hasLegacyObjectAnswer({ questions: [{ reference: 'answer' }] }), false);
  assert.equal(hasLegacyObjectAnswer({ questions: 'broken' }), false);
});

test('canonical SMC-QBank JSON flows through the same tested v2 adapter', () => {
  const deck = adaptDeckV2({
    format: 'smc-qbank', version: 1, deck: { id: 'canonical', title: 'Canonical' },
    questions: [
      { id: 'single-1', type: 'single', chapter: '第一章', stem: '1+1?', options: ['1', '2'], answer: 'B' },
      { id: 'tf-1', type: 'tf', stem: '判断', answer: true },
      { id: 'blank-1', type: 'blank', stem: '填空 ___', answer: [['二', '2']] }
    ]
  });
  assert.equal(deck.meta.id, 'canonical');
  assert.equal(deck.singleChoice[0].id, 'single-1');
  assert.equal(deck.singleChoice[0].answer, 1);
  assert.equal(deck.trueFalse[0].answer, true);
  assert.deepEqual(deck.fillInTheBlank[0].answers, [['二', '2']]);
  assert.deepEqual(deck.questions.map(({ id }) => id), ['single-1', 'tf-1', 'blank-1']);
  const loaded = normalizeDeck({
    format: 'smc-qbank', version: 1, deck: { id: 'canonical' },
    questions: [
      { id: 'single-1', type: 'single', stem: '1+1?', options: ['1', '2'], answer: 'B' },
      { id: 'tf-1', type: 'tf', stem: '判断', answer: true },
      { id: 'blank-1', type: 'blank', stem: '填空 ___', answer: [['二', '2']] }
    ]
  }, { adapt: adaptDeckV2 });
  assert.equal(loaded.totalQuestions, 3);
  assert.equal(loaded.id, 'canonical');
  assert.deepEqual(loaded.byType.singleChoice[0].options.map(({ correct }) => correct), [false, true]);
});
