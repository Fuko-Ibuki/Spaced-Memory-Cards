import test from 'node:test';
import assert from 'node:assert/strict';
import { adaptDeckV2, contentPrompt, parseDeckJson, plainAnswer } from '../../src/domain/deck/adapter.js';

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
