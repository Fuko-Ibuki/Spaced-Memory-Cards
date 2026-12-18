import test from 'node:test';
import assert from 'node:assert/strict';
import { safeMediaUrl } from '../../src/domain/deck/media.js';

test('media URL policy allows local paths and supported inline image/audio data', () => {
  assert.equal(safeMediaUrl('./images/a.png','image'),'./images/a.png');
  assert.equal(safeMediaUrl('/assets/a.mp3','audio'),'/assets/a.mp3');
  assert.equal(safeMediaUrl('data:image/png;base64,AAAA','image'),'data:image/png;base64,AAAA');
  assert.equal(safeMediaUrl('data:audio/ogg;base64,AAAA','audio'),'data:audio/ogg;base64,AAAA');
  assert.equal(safeMediaUrl('data:text/html;base64,AAAA','image'),'');
});

test('remote URLs require HTTPS, opt-in, and an exact hostname allowlist', () => {
  const options = { allowRemote:true, allowedHosts:['images.example.test'] };
  assert.equal(safeMediaUrl('https://images.example.test/a.png','image',options),'https://images.example.test/a.png');
  assert.equal(safeMediaUrl('//images.example.test/a.png','image',options),'');
  assert.equal(safeMediaUrl('https://evil.example/a.png','image',options),'');
  assert.equal(safeMediaUrl('https://sub.images.example.test/a.png','image',options),'');
  assert.equal(safeMediaUrl('http://images.example.test/a.png','image',options),'');
  assert.equal(safeMediaUrl('https://images.example.test/a.png','image'),'');
});

test('media URL policy rejects executable schemes and control characters', () => {
  for (const url of ['javascript:alert(1)','file:///etc/passwd','data:text/html,run','https://ok.test/\nscript','\\\\ok.test\\image.png']) {
    assert.equal(safeMediaUrl(url,'image',{allowRemote:true,allowedHosts:['ok.test']}),'');
  }
  assert.equal(safeMediaUrl('data:image/png;base64,@@@','image'),'');
  assert.equal(safeMediaUrl('data:audio/ogg;base64,AAAA?x=1','audio'),'');
  assert.equal(safeMediaUrl('https://ok.test/image.png','video',{allowRemote:true,allowedHosts:['ok.test']}),'');
});
