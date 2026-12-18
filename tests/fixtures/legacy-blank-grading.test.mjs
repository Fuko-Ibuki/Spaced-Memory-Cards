import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gradeFillBlankParts } from '../../src/domain/grading/fill-blanks.js';

test('legacy blank grader delegates to extracted implementation', () => {
  const source = readFileSync(new URL('../../app.js', import.meta.url), 'utf8');
  assert.match(source, /globalThis\.SMC_GRADING\?\.gradeFillBlankParts/);
  assert.deepEqual(gradeFillBlankParts('TCP/IP', [['TCP/IP']]), { correct: 1, total: 1, pct: 100, isCorrect: true });
});
