import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialAppState } from '../../src/core/app-state.js';

test('initial application state reflects viewport and allocates independent mutable state', () => {
  const mobile = createInitialAppState({matchMedia:()=>({matches:true})});
  const desktop = createInitialAppState({matchMedia:()=>({matches:false})});
  assert.equal(mobile.notesTocCollapsed,true);
  assert.equal(desktop.notesTocCollapsed,false);
  assert.notEqual(mobile.notesBookmarks,desktop.notesBookmarks);
  assert.notEqual(mobile.notesFilter,desktop.notesFilter);
  assert.equal(mobile.view,'load');
});
