import test from 'node:test';
import assert from 'node:assert/strict';
import { advanceSession, appendResult, createSession } from '../../src/domain/session/lifecycle.js';

test('session factory initializes a resumable study state from injected inputs', () => {
  const queue = [{ uid: 'q1', question: 'A' }];
  const session = createSession({ mode: 'test', queue, settings: { timeLimitEnabled: true, timeLimitMinutes: 5 }, srs: { q1: { level: 2 } }, now: () => 100, clone: (v) => structuredClone(v) });
  assert.equal(session.startedAt, 100);
  assert.equal(session.timeLimitMs, 300000);
  assert.deepEqual(session.paperUids, ['q1']);
  assert.notEqual(session.baseSrs, session.queue);
});

test('result recording updates by uid and lifecycle advancement requeues or finishes', () => {
  const session = { mode: 'learn', queue: [{ uid: 'a' }, { uid: 'b' }], results: [], completedUids: [] };
  appendResult(session, { uid: 'a', type: 'singleChoice' }, { isCorrect: false });
  appendResult(session, { uid: 'a', type: 'singleChoice' }, { isCorrect: true });
  assert.equal(session.results.length, 1);
  assert.equal(session.results[0].isCorrect, true);
  const advanced = advanceSession(session, { requeue: true, delay: 1, now: () => 500 });
  assert.equal(advanced.finished, false);
  assert.deepEqual(session.queue.map((q) => q.uid), ['b', 'a']);
  session.queue = [{ uid: 'last' }]; session.mode = 'test';
  assert.equal(advanceSession(session).finished, true);
  assert.equal(session.answeredStack.at(-1).uid, 'last');
});
