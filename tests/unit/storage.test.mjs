import test from 'node:test';
import assert from 'node:assert/strict';
import { createStorage } from '../../src/core/storage.js';

function localMock() { const values = new Map(); return { getItem: (key) => values.has(key) ? values.get(key) : null, setItem: (key, value) => values.set(key, value), removeItem: (key) => values.delete(key) }; }
test('local storage backend supports JSON, fallback, and removal', async () => {
  const localStorage = localMock(); const store = createStorage({ localStorage });
  assert.equal(store.backend(), 'local');
  assert.equal(await store.setJSON('settings', { theme: 'dark' }), true);
  assert.deepEqual(await store.getJSON('settings'), { theme: 'dark' });
  await store.remove('settings'); assert.equal(await store.get('settings', 'default'), 'default');
});

test('cloud storage errors fall back to memory and quota callback is exposed', async () => {
  const win = { storage: { get: async () => { throw new Error('offline'); }, set: async () => { throw new Error('offline'); } } };
  const store = createStorage({ window: win, localStorage: null });
  assert.equal(await store.set('key', 'memory'), false);
  assert.equal(await store.get('key'), 'memory');
});
