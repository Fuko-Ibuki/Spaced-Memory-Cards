import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('legacy dispatcher relies on the registered view registry rather than inline fallback chains', () => {
  const source = readFileSync(new URL('../../app.js', import.meta.url), 'utf8');
  assert.match(source, /SMC_VIEWS\.renderView\(viewName,view\)/);
  assert.doesNotMatch(source, /if\(viewName==='load'\).*renderLoadView/);
});
