import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createStorage } from '../../src/core/storage.js';

test('legacy app delegates Store API to extracted browser storage module', () => {
  const source = readFileSync(new URL('../../app.js', import.meta.url), 'utf8');
  assert.match(source, /globalThis\.SMC_STORAGE\?\.createStorage/);
  const storage = createStorage({ localStorage: { getItem: () => 'v', setItem() {}, removeItem() {} } });
  assert.equal(storage.backend(), 'local');
});
