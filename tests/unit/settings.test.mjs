import test from 'node:test';
import assert from 'node:assert/strict';
import { cloneModeSettings, defaultSettings, normalizeSettings } from '../../src/core/settings.js';

test('settings defaults create independent profiles and point map', () => {
  const settings = defaultSettings();
  assert.equal(settings.mode, 'test');
  assert.equal(settings.points.multipleChoice, 3);
  assert.notEqual(settings.modeSettings.test.includeTypes, settings.modeSettings.learn.includeTypes);
});

test('settings normalization repairs unknown modes, types, font, and clamps time', () => {
  const settings = normalizeSettings({ mode: 'unknown', timeLimitMinutes: 999, uiFontFamily: 'invalid', includeTypes: { singleChoice: false } });
  assert.equal(settings.mode, 'test');
  assert.equal(settings.timeLimitMinutes, 240);
  assert.equal(settings.uiFontFamily, 'default');
  assert.equal(settings.includeTypes.singleChoice, false);
  assert.equal(cloneModeSettings({ timeLimitMinutes: 0 }).timeLimitMinutes, 15);
});
