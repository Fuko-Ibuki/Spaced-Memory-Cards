import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mergeNoteArticles } from '../../src/domain/notes/identity.js';

test('legacy note import delegates to extracted identity merge', () => {
  const source = readFileSync(new URL('../../app.js', import.meta.url), 'utf8');
  assert.match(source, /SMC_NOTES\.mergeNoteArticles\(/);
  assert.doesNotMatch(source, /mergeNotesPackageLegacy/);
  assert.match(source, /SMC_NOTES\.noteArticleMatchesQuestion\(article,q\)/);
  const result = mergeNoteArticles(null, { sourceName: 'n.html', sections: [{ articles: [{ id: 'a', title: 'A', body: 'x' }] }], importedAt: 1 });
  assert.equal(result.added, 1);
});
