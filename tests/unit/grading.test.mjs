import test from 'node:test';
import assert from 'node:assert/strict';
import { gradeChoiceAnswer, gradeTextAnswer, normalizeAnswerText } from '../../src/domain/grading/answers.js';

test('text answer normalization handles NFKC and whitespace while keeping slash literal', () => {
  assert.equal(normalizeAnswerText(' ＴＣＰ／ＩＰ '), 'tcp/ip');
  assert.equal(gradeTextAnswer(' TCP/IP ', ['TCP/IP', 'TCP']), true);
  assert.equal(gradeTextAnswer('', ['x']), false);
});

test('choice grading requires exact set match for multiple answers', () => {
  assert.equal(gradeChoiceAnswer([0, 2], [2, 0], true), true);
  assert.equal(gradeChoiceAnswer([0], [0, 2], true), false);
  assert.equal(gradeChoiceAnswer(1, 1), true);
});
