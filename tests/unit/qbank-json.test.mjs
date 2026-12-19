import test from 'node:test';
import assert from 'node:assert/strict';
import { adaptQBankToLegacy, validateQBankJson } from '../../src/domain/deck/qbank-json.js';

test('canonical QBank validates IDs and adapts answer types for legacy loader', () => {
  const bank = { format: 'smc-qbank', version: 1, deck: { id: 'demo' }, questions: [
    { id: 'one', type: 'single', chapter: 'Basics', stem: '2+2?', options: ['3', '4'], answer: 'B' },
    { id: 'two', type: 'tf', stem: 'True', answer: true }
  ] };
  const converted = adaptQBankToLegacy(bank);
  assert.deepEqual(converted.questions[0].answer, { keys: ['B'] });
  assert.deepEqual(converted.questions[1].answer, { value: true });
  assert.throws(() => validateQBankJson({ ...bank, questions: [bank.questions[0], bank.questions[0]] }), /ID 重复/);
});

test('canonical QBank rejects ambiguous IDs, invalid answer keys and unsupported runtime types', () => {
  const question = { id: 'one', type: 'single', stem: '2+2?', options: ['3', '4'], answer: 'B' };
  const base = { format: 'smc-qbank', version: 1, questions: [question] };
  assert.throws(() => validateQBankJson({ ...base, questions: [question, { ...question, id: ' one ' }] }), /ID 重复/);
  assert.throws(() => validateQBankJson({ ...base, questions: [{ ...question, answer: 'C' }] }), /有效选项键/);
  assert.throws(() => validateQBankJson({ ...base, questions: [{ ...question, type: 'numeric' }] }), /暂不支持/);
  assert.throws(() => validateQBankJson({ ...base, questions: [{ ...question, type: 'multi', answer: 'AB' }] }), /数组/);
  assert.throws(() => validateQBankJson({ ...base, deck: [] }), /deck 必须是对象/);
  assert.throws(() => validateQBankJson({ ...base, questions: [{ ...question, id: 'x'.repeat(65) }] }), /1–64/);
});
