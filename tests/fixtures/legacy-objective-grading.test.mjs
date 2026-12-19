import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('legacy app delegates objective scoring to the grading domain', () => {
  const source = readFileSync(new URL('../../app.js', import.meta.url), 'utf8');
  assert.match(source, /SMC_GRADING\.gradeObjectiveAnswer\(card,userInput/);
  assert.match(source, /SMC_GRADING\.gradeFillBlankParts\(userInput,acceptedAnswers,blankTotal\)/);
});
