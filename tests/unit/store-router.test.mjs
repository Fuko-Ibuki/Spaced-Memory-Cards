import test from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../../src/core/store.js';
import { createRouter } from '../../src/core/router.js';

test('store notifies only when a selected value changes and supports unsubscribe', () => {
  const store = createStore({ count: 0, label: 'a' });
  const changes = [];
  const stop = store.subscribe((state) => state.count, (next, old) => changes.push([old, next]));
  store.set((state) => ({ ...state, label: 'b' }));
  store.set((state) => ({ ...state, count: 1 }));
  stop(); store.set({ count: 2 });
  assert.deepEqual(changes, [[0, 1]]);
});

test('router tears down old view and removes listener on stop', () => {
  const events = new Map();
  const win = { location: { hash: '#/home' }, addEventListener: (key, fn) => events.set(key, fn), removeEventListener: (key) => events.delete(key) };
  const calls = [];
  const router = createRouter({ window: win, routes: { home: { mount: () => ({ destroy: () => calls.push('destroy') }) }, settings: { mount: () => ({ destroy: () => calls.push('settings destroy') }) } } });
  const stop = router.start();
  win.location.hash = '#/settings'; events.get('hashchange')();
  stop();
  assert.deepEqual(calls, ['destroy', 'settings destroy']);
  assert.equal(events.size, 0);
});

test('state bridge preserves object identity while observing mutable property writes', async () => {
  const { createStateBridge } = await import('../../src/core/store.js');
  const target = { view: 'load' }; const events = [];
  const bridge = createStateBridge(target, (...event) => events.push(event));
  bridge.view = 'setup'; delete bridge.view;
  assert.equal(bridge.view, target.view);
  assert.deepEqual(events.map(([key, value]) => [key, value]), [['view', 'setup'], ['view', undefined]]);
});

test('view registry maps view names with a load fallback', async () => {
  const { renderLegacyView } = await import('../../src/ui/view-runtime.js');
  const calls = [];
  renderLegacyView('settings', {}, { load: () => calls.push('load'), settings: () => calls.push('settings') });
  renderLegacyView('unregistered', {}, { load: () => calls.push('fallback') });
  assert.deepEqual(calls, ['settings', 'fallback']);
});
