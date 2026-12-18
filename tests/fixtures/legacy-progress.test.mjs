import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { defaultProgress, normalizeProgress } from '../../src/core/progress.js';

test('legacy progress loading delegates to core normalization', () => {
  const source = readFileSync(new URL('../../app.js', import.meta.url), 'utf8');
  assert.match(source, /SMC_CORE\?\.normalizeProgress/);
  assert.deepEqual(normalizeProgress(null), defaultProgress());
});
