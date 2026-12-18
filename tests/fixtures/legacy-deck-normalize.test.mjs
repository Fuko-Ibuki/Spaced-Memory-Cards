import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { normalizeDeck } from '../../src/domain/deck/normalize.js';

test('legacy app delegates normalization to extracted deck domain', () => {
  const source = readFileSync(new URL('../../app.js', import.meta.url), 'utf8');
  assert.match(source, /SMC_DECK\?\.normalizeDeck/);
  const deck = normalizeDeck({ trueFalse: [{ id: 'tf1', question: 'A?', answer: true }] }, { typeOrder: ['trueFalse'], questionTypes: { trueFalse: { objective: true } }, filename: 'minimal', hash: () => 'x' });
  assert.equal(deck.questions[0].answer, true);
});
