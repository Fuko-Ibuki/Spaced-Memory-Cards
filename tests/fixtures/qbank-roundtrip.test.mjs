import test from 'node:test';
import assert from 'node:assert/strict';
import { tsvToJson, applyPatch } from '../../Claude_前端重构与设计规范/qbank/qbank.mjs';

test('qbank reference engine parses canonical rows and assigns stable sequential IDs', () => {
  const { bank, report } = tsvToJson('type\tchapter\tstem\toptions\tanswer\nsingle\tBasics\t1+1?\t1 | 2\tB\n');
  assert.equal(report.errors.length, 0);
  assert.equal(bank.questions[0].id, 'q1');
  assert.equal(bank.questions[0].answer, 'B');
});

test('qbank patch addition does not overwrite existing IDs', () => {
  const bank = { assets: {}, passages: {}, questions: [{ id: 'q1', type: 'short', stem: 'existing', answer: 'x' }] };
  const result = applyPatch(bank, { questions: [{ type: 'short', stem: 'new', answer: 'y' }] });
  assert.deepEqual(result, { added: 1, replaced: 0, deleted: 0 });
  assert.deepEqual(bank.questions.map(q => q.id), ['q1', 'q2']);
});
