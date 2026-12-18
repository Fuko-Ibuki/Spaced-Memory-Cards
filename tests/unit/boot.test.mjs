import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const source = readFileSync(new URL('../../boot.js', import.meta.url), 'utf8');
const index = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');

test('index loads external boot policy before styles and has no inline scripts or style blocks', () => {
  const bootAt=index.indexOf('boot.js');
  assert.ok(bootAt>=0 && bootAt<index.indexOf('design/tokens.css'));
  assert.doesNotMatch(index,/<script\b(?![^>]*\bsrc=)[^>]*>/i);
  assert.doesNotMatch(index,/<style\b/i);
});

function runBoot(savedSettings = {}) {
  const listeners = {};
  let timeout;
  let clearedTimer = false;
  const panel = { hidden:true, querySelector:()=>({ addEventListener(){} }) };
  const root = { dataset:{}, classList:{ removed:[], remove(value){ this.removed.push(value); } } };
  const meta = {};
  const document = {
    documentElement:root,
    head:{ insertBefore(node){ Object.assign(meta,node); } },
    currentScript:{ nextSibling:null },
    createElement:()=>({ click(){} }),
    addEventListener(name,handler){ listeners[name]=handler; },
    getElementById:()=>panel,
  };
  const window = {
    matchMedia:()=>({matches:true}),
    setTimeout(handler){ timeout=handler; return 42; },
    clearTimeout(id){ clearedTimer=id===42; },
  };
  const localStorage = { getItem(key){
    if (key==='settings') return JSON.stringify(savedSettings);
    if (key==='smc-typography') return null;
    return null;
  }, length:0 };
  runInNewContext(source,{document,window,localStorage,URL,Blob,Date,JSON,String,Array,Promise});
  listeners.DOMContentLoaded();
  return { listeners,timeout,get clearedTimer(){return clearedTimer;},panel,root,meta };
}

test('boot applies CSP before page assets and only adds opted-in HTTPS allowlist hosts', () => {
  const state=runBoot({allowRemoteMedia:true,remoteMediaHosts:['images.example.test','https://evil.example','bad host'],themeMode:'dark',uiFontFamily:'serif'});
  assert.equal(state.meta.httpEquiv,'Content-Security-Policy');
  assert.match(state.meta.content,/default-src 'none'/);
  assert.match(state.meta.content,/script-src 'self'/);
  assert.doesNotMatch(state.meta.content,/unsafe-eval/);
  assert.match(state.meta.content,/img-src 'self' data: blob: https:\/\/images\.example\.test/);
  assert.match(state.meta.content,/connect-src 'self' https:\/\/images\.example\.test/);
  assert.doesNotMatch(state.meta.content,/evil\.example|bad host/);
  assert.equal(state.root.dataset.theme,'dark');
  assert.equal(state.root.dataset.fontFamily,'serif');
});

test('boot defaults remote sources to closed and reveals the static panel on timeout', () => {
  const state=runBoot({allowRemoteMedia:false,remoteMediaHosts:['images.example.test']});
  assert.match(state.meta.content,/img-src 'self' data: blob:/);
  assert.doesNotMatch(state.meta.content,/images\.example\.test/);
  state.timeout();
  assert.equal(state.panel.hidden,false);
  assert.ok(state.root.classList.removed.includes('app-booting'));
});

test('app ready event cancels timeout and hides the boot error panel', () => {
  const state=runBoot();
  state.panel.hidden=false;
  state.listeners['smc:ready']();
  assert.equal(state.clearedTimer,true);
  assert.equal(state.panel.hidden,true);
  assert.ok(state.root.classList.removed.includes('app-booting'));
});
