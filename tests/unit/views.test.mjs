import test from 'node:test';
import assert from 'node:assert/strict';
import { listViews, registerView, render, renderView } from '../../src/ui/views.js';

test('view registry supports registration, rendering, fallback, and unregister', () => {
  const calls = []; const container = { innerHTML: '', className: '' };
  const unregister = registerView('load', (node) => { calls.push('load'); node.innerHTML = 'ready'; });
  assert.deepEqual(listViews(), ['load']);
  assert.equal(render('load', container), true);
  assert.equal(container.innerHTML, 'ready');
  assert.equal(render('unknown', container), false);
  renderView('unknown', container);
  assert.match(container.innerHTML, /unknown/);
  unregister(); assert.deepEqual(listViews(), []);
});


test('load view is a standalone module with contextual dependencies', async () => {
  const { renderLoadView } = await import('../../src/ui/load-view.js');
  assert.equal(typeof renderLoadView, 'function');
  const source = await import('node:fs/promises').then((fs) => fs.readFile(new URL('../../src/ui/load-view.js', import.meta.url), 'utf8'));
  assert.match(source, /export function renderLoadView/);
  assert.match(source, /handleFiles\(e\.target\.files\)/);
});
