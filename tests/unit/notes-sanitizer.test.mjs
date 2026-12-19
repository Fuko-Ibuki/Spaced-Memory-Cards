import test from 'node:test';
import assert from 'node:assert/strict';
import { safeNoteUrl } from '../../src/domain/notes/sanitizer.js';

test('note images allow local paths and constrained raster data URLs only', () => {
  assert.equal(safeNoteUrl('../img/diagram.webp','img'),'../img/diagram.webp');
  assert.equal(safeNoteUrl('data:image/png;base64,AAAA','img'),'data:image/png;base64,AAAA');
  assert.equal(safeNoteUrl('data:image/svg+xml;base64,PHN2Zz4=','img'),'');
  assert.equal(safeNoteUrl('data:image/png;base64,AAAA\nonerror','img'),'');
  assert.equal(safeNoteUrl('//example.test/image.png','img',{allowRemoteImages:true,allowedHosts:['example.test']}),'');
  assert.equal(safeNoteUrl('\\example.test\image.png','img'),'');
});

test('remote note images require explicit opt-in and an exact host match', () => {
  const options={allowRemoteImages:true,allowedHosts:['media.example.test']};
  assert.equal(safeNoteUrl('https://media.example.test/image.webp','img',options),'https://media.example.test/image.webp');
  assert.equal(safeNoteUrl('https://evil.example.test/image.webp','img',options),'');
  assert.equal(safeNoteUrl('http://media.example.test/image.webp','img',options),'');
  assert.equal(safeNoteUrl('https://media.example.test.evil/image.webp','img',options),'');
  assert.equal(safeNoteUrl('https://media.example.test/image.webp','img',{allowRemoteImages:true,allowedHosts:'media.example.test'}),'');
  assert.equal(safeNoteUrl('https://media.example.test/image.webp','img',{allowRemoteImages:true,allowedHosts:[null, '', 'MEDIA.EXAMPLE.TEST']}),'https://media.example.test/image.webp');
});

test('note links allow https and mailto but reject executable protocols and controls', () => {
  assert.equal(safeNoteUrl('https://example.test/notes','a'),'https://example.test/notes');
  assert.equal(safeNoteUrl('mailto:notes@example.test','a'),'mailto:notes@example.test');
  assert.equal(safeNoteUrl('javascript:alert(1)','a'),'');
  assert.equal(safeNoteUrl('java\nscript:alert(1)','a'),'');
  assert.equal(safeNoteUrl('data:text/html,hi','a'),'');
});
