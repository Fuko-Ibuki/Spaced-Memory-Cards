import test from 'node:test';
import assert from 'node:assert/strict';
import { crc32, makeStoredZip } from '../../src/core/zip.js';

test('CRC-32 matches the standard check vector', () => {
  assert.equal(crc32(new TextEncoder().encode('123456789')),0xcbf43926);
});

test('stored ZIP writes UTF-8 local headers, directory records and entry counts', async () => {
  const blob = makeStoredZip([{name:'目录/笔记.txt',text:'hello'},{name:'data.bin',data:new Uint8Array([1,2,3])}]);
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const view = new DataView(bytes.buffer);
  assert.equal(blob.type,'application/zip');
  assert.equal(view.getUint32(0,true),0x04034b50);
  assert.equal(view.getUint32(14,true),crc32(new TextEncoder().encode('hello')));
  assert.equal(view.getUint16(6,true),0x0800);
  assert.equal(view.getUint32(bytes.length-22,true),0x06054b50);
  assert.equal(view.getUint16(bytes.length-14,true),2);
  const directoryOffset = view.getUint32(bytes.length-6,true);
  assert.equal(view.getUint32(directoryOffset,true),0x02014b50);
  assert.equal(view.getUint16(directoryOffset+8,true),0x0800);
  assert.equal(view.getUint16(directoryOffset+10,true),0);
});

test('stored ZIP rejects invalid file collections and payloads', () => {
  assert.throws(()=>makeStoredZip({}),/array/);
  assert.throws(()=>makeStoredZip([{name:'bad'}]),/Uint8Array/);
});
