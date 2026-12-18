import test from 'node:test';
import assert from 'node:assert/strict';
import { APP_VERSION, startLegacyApp } from '../../src/main.js';

test('ESM bootstrap exports a version and is importable in Node', () => {
  assert.equal(APP_VERSION, '0.1.0');
  assert.equal(startLegacyApp(undefined), false);
});
