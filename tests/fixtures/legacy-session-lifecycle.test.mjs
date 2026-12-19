import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { advanceSession, appendResult } from '../../src/domain/session/lifecycle.js';

test('legacy result and card advancement delegate to extracted session module', () => {
  const source = readFileSync(new URL('../../app.js', import.meta.url), 'utf8');
  assert.match(source, /SMC_SESSION\.appendResult/);
  assert.match(source, /SMC_SESSION\.advanceSession/);
  assert.match(source, /SMC_SESSION\.createSession/);
  assert.match(source, /SMC_SESSION\.buildSessionRecord\(sess/);
  assert.match(source, /SMC_SESSION\.resultStatus\(r\)/);
  assert.match(source, /SMC_SESSION\.activeElapsedMs\(sess,now\)/);
  assert.match(source, /SMC_SESSION\.timeRemainingMs\(sess,now\)/);
  assert.match(source, /SMC_SESSION\.expireSession\(sess/);
  assert.match(source, /SMC_SESSION\.toggleSessionPause\(sess,Date\.now\(\)\)/);
  assert.doesNotMatch(source, /queue\.shift\(\).*completedUids/);
  const session = { mode: 'learn', queue: [{ uid: 'a' }], results: [] };
  appendResult(session, { uid: 'a' }, { isCorrect: true });
  assert.equal(advanceSession(session).finished, true);
});
