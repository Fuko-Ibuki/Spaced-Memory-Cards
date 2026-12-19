import test from 'node:test';
import assert from 'node:assert/strict';
import { mergeDeckRegistry } from '../../src/domain/deck/registry.js';

test('deck registry merge preserves stable order, merges fields, and keeps latest usage time', () => {
  const existing = [{id:'a',title:'Old',lastUsed:5},{id:'b',title:'Second',lastUsed:2},{id:'a',title:'Duplicate',lastUsed:1}];
  const incoming = [{id:'a',title:'New',lastUsed:3,source:'import'},{id:'c',title:'Third',lastUsed:7},{title:'invalid'}];
  assert.deepEqual(mergeDeckRegistry(existing,incoming),[
    {id:'a',title:'New',lastUsed:5,source:'import'},
    {id:'b',title:'Second',lastUsed:2},
    {id:'c',title:'Third',lastUsed:7},
  ]);
  assert.deepEqual(existing[0],{id:'a',title:'Old',lastUsed:5});
});

test('deck registry merge normalizes IDs and discards malformed timestamps and fields', () => {
  assert.deepEqual(mergeDeckRegistry([
    { id: ' deck-a ', title: 'A'.repeat(600), lastUsed: NaN, totalQuestions: -1, injected: 'ignored' },
    { id: 'bad', lastUsed: Infinity }, { id: { value: 'bad' }, title: 'invalid' },
  ], [
    { id: 'deck-a', lastUsed: 12.5, totalQuestions: 2.8, source: 'import' },
  ]), [
    { id: 'deck-a', title: 'A'.repeat(500), lastUsed: 12.5, source: 'import', totalQuestions: 2 },
    { id: 'bad', lastUsed: 0 },
  ]);
});
