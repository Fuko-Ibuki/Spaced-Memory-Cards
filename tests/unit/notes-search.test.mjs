import test from 'node:test';
import assert from 'node:assert/strict';
import { buildNotesSearchSnippet, searchNotes } from '../../src/domain/notes/search.js';

const pack = { sections:[
  { id:'s1', title:'第一节', articles:[{id:'a', title:'线性方程', body:'<p>常数变易法</p>'},{id:'b', title:'积分因子', body:'<p>一阶线性方程</p>'}] },
  { id:'s2', title:'第二节', articles:[{id:'c', title:'高阶方程', body:'<p>常数变易法也适用</p>'}] },
] };

test('notes search matches title or stored body and preserves section/article order', () => {
  assert.deepEqual(searchNotes(pack,'  线性方程 ').map(({article,section})=>[section.id,article.id]),[['s1','a'],['s1','b']]);
  assert.deepEqual(searchNotes(pack,'常数变易法',1).map(({article})=>article.id),['a']);
  assert.deepEqual(searchNotes(pack,'   '),[]);
});

test('notes search snippets strip markup and focus around a matching phrase', () => {
  const body=`<p>${'前文'.repeat(40)}目标短语${'后文'.repeat(40)}</p>`;
  const snippet=buildNotesSearchSnippet(body,'目标短语');
  assert.ok(snippet.includes('目标短语'));
  assert.ok(snippet.startsWith('…'));
  assert.equal(snippet.length,122);
  assert.equal(buildNotesSearchSnippet('<p>短内容</p>','短'),'短内容');
});
