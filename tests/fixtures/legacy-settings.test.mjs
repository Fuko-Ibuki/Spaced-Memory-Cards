import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { defaultSettings, normalizeSettings } from '../../src/core/settings.js';

test('legacy settings functions delegate to tested core implementation', () => {
  const source = readFileSync(new URL('../../app.js', import.meta.url), 'utf8');
  assert.match(source, /SMC_CORE\?\.normalizeSettings/);
  const expected = normalizeSettings({ mode: 'learn', timeLimitMinutes: 30 });
  assert.equal(expected.mode, 'learn');
  assert.equal(defaultSettings().mode, 'test');
});
