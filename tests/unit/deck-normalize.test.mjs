import test from 'node:test';
import assert from 'node:assert/strict';
import { deckFingerprint, normalizeDeck } from '../../src/domain/deck/normalize.js';

const types = { singleChoice: { objective: true }, trueFalse: { objective: true }, shortAnswer: { objective: false } };
const resolve = (options, answer) => typeof answer === 'number' ? answer : options.findIndex((option) => option.text === answer || option === answer);
const normalize = (raw) => normalizeDeck(raw, { typeOrder: ['singleChoice', 'trueFalse', 'shortAnswer'], questionTypes: types, resolveChoice: resolve, hash: () => 'hash-id', filename: 'sample.json', now: () => 42 });

test('deck normalizer builds by-type indexes, validates answers, and preserves order', () => {
  const deck = normalize({ meta: { id: 'deck-id', title: 'Demo' }, singleChoice: [
    { id: '1', question: 'Pick', options: ['no', 'yes'], answer: 1, _sourceOrder: 1 }
  ], trueFalse: [{ id: '2', question: 'Fact', answer: true, _sourceOrder: 0 }] });
  assert.equal(deck.id, 'deck-id');
  assert.deepEqual(deck.questions.map((q) => q.rawId), ['2', '1']);
  assert.equal(deck.byType.singleChoice[0].options[1].correct, true);
  assert.equal(deck.loadedAt, 42);
});

test('deck normalizer returns precise skipped details and stable fingerprint', () => {
  assert.throws(() => normalize({ trueFalse: [{ id: 1, question: 'invalid', answer: 'yes' }] }), /answer 不是布尔值/);
  const meta = { title: 'T', version: '1' }; const questions = [{ type: 'trueFalse', rawId: 1, chapter: '', question: 'Q', answer: true }];
  assert.equal(deckFingerprint(meta, questions), deckFingerprint(meta, questions));
});

test('deck normalizer skips malformed rows and prevents stable UID collisions', () => {
  const deck = normalize({ singleChoice: [
    { id: 'same', question: 'First', options: ['A', 'B'], answer: 0 },
    null,
    { id: ' same ', question: 'Duplicate', options: ['A', 'B'], answer: 0 },
    { id: {}, question: 'Malformed ID', options: ['A', 'B'], answer: 0 },
    { id: 'last', question: 'Last', options: ['A', 'B'], answer: 1 },
  ] });
  assert.deepEqual(deck.questions.map((question) => question.uid), ['singleChoice-same', 'singleChoice-last']);
  assert.equal(deck.skipped.length, 3);
  assert.match(deck.skipped[0], /格式无效/);
  assert.match(deck.skipped[1], /ID 重复/);
  assert.match(deck.skipped[2], /ID 格式无效/);
});
