import test from 'node:test';
import assert from 'node:assert/strict';
import { mergeNoteArticles, noteArticleMatchesQuestion } from '../../src/domain/notes/identity.js';

test('note link matches stable question and raw IDs', () => {
  assert.equal(noteArticleMatchesQuestion({ questionId: 'q1' }, { uid: 'singleChoice-q1' , rawId: 'q1' }), true);
  assert.equal(noteArticleMatchesQuestion({ id: 'n1', title: 'Topic' }, { uid: 'x', rawId: 'x', question: 'Topic' }), true);
  assert.equal(noteArticleMatchesQuestion({}, {}), false);
  assert.equal(noteArticleMatchesQuestion({ id: '' }, { uid: '' }), false);
});

test('note merge deduplicates exact article identity and preserves source metadata', () => {
  const article = { id: 'n1', title: 'T', body: '<p>A</p>' };
  const existing = { subject: 'Math', sourceName: 'old.html', importedAt: 1, sections: [{ title: 'One', articles: [article] }], totalArticles: 1 };
  const incoming = { subject: 'Math', sourceName: 'new.html', sourceKey: 'subject:Math', sourceLabel: 'Math', importedAt: 2, sections: [{ title: 'Two', articles: [article, { id: 'n2', title: 'U', body: 'B' }] }], totalArticles: 2 };
  const result = mergeNoteArticles(existing, incoming);
  assert.equal(result.added, 1);
  assert.equal(result.package.totalArticles, 2);
  assert.deepEqual(result.package.sourceNames, ['old.html', 'new.html']);
});

test('note merge tolerates malformed section and article collections', () => {
  const result = mergeNoteArticles(
    { sections: 'broken', totalArticles: 4 },
    { sourceName: 'incoming.html', sections: [null, { articles: [null, [], { id: 'ok', body: 'body' }] }] }
  );
  assert.equal(result.added, 1);
  assert.equal(result.package.totalArticles, 5);
  assert.deepEqual(result.package.sections.map((section) => section.articles.map((article) => article.id)), [['ok']]);
  assert.deepEqual(mergeNoteArticles({}, null), { package: {}, added: 0 });
});
