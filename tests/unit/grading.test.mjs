import test from 'node:test';
import assert from 'node:assert/strict';
import { gradeChoiceAnswer, gradeTextAnswer, normalizeAnswerText } from '../../src/domain/grading/answers.js';
import { gradeObjectiveAnswer } from '../../src/domain/grading/fill-blanks.js';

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

test('objective grading derives exact choice, boolean, and partial blank scores in domain', () => {
  const multiple = gradeObjectiveAnswer({ type:'multipleChoice', options:[{text:'A',correct:true},{text:'B',correct:false},{text:'C',correct:true}] }, [0, 2], { points:3 });
  assert.deepEqual(multiple, { isCorrect:true, scoreEarned:3, maxScore:3, userAnswerDisplay:'A、C', correctAnswerDisplay:'A、C' });
  const falseAnswer = gradeObjectiveAnswer({ type:'trueFalse', answer:false }, false, { points:2 });
  assert.equal(falseAnswer.isCorrect, true);
  const blanks = gradeObjectiveAnswer({ type:'fillInTheBlank', answers:[['x','ex'], ['y']], question:'___ and ___' }, ['ex','wrong'], {
    points:5, fillBlankCount:() => 2, fillAnswerDisplay:(value) => value.join(' / ')
  });
  assert.deepEqual([blanks.blankCorrectCount, blanks.blankTotal, blanks.pct, blanks.scoreEarned], [1, 2, 50, 2.5]);
});
