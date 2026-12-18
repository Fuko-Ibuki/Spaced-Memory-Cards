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
