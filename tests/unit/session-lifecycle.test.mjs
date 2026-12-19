import test from 'node:test';
import assert from 'node:assert/strict';
import { advanceSession, appendResult, buildSessionRecord, createSession, expireSession, toggleSessionPause } from '../../src/domain/session/lifecycle.js';
import { activeElapsedMs, timeRemainingMs } from '../../src/domain/session/timing.js';

test('session factory initializes a resumable study state from injected inputs', () => {
  const queue = [{ uid: 'q1', question: 'A' }];
  const session = createSession({ mode: 'test', queue, settings: { timeLimitEnabled: true, timeLimitMinutes: 5 }, srs: { q1: { level: 2 } }, now: () => 100, clone: (v) => structuredClone(v) });
  assert.equal(session.startedAt, 100);
  assert.equal(session.timeLimitMs, 300000);
  assert.deepEqual(session.paperUids, ['q1']);
  assert.notEqual(session.baseSrs, session.queue);
});

test('session timing excludes pauses and returns no remaining timer for untimed sessions', () => {
  const session = { startedAt:100, pausedMs:50, paused:true, pausedAt:900, timeLimitEnabled:true, timeLimitMs:1000 };
  assert.equal(activeElapsedMs(session,1000),750);
  assert.equal(timeRemainingMs(session,1000),250);
  assert.equal(timeRemainingMs({startedAt:100},1000),null);
  assert.equal(activeElapsedMs(null,1000),0);
});

test('session pause and timeout transitions update lifecycle state consistently', () => {
  const session = { phase:'quiz', startedAt:0, pausedMs:0, paused:false, queue:[{uid:'q2'}], paperUids:['q1','q2'], results:[{uid:'q1',type:'essay',graded:false,pendingUserText:'draft',reference:'answer'}] };
  assert.equal(toggleSessionPause(session,10), true);
  assert.equal(session.pausedAt,10);
  assert.equal(toggleSessionPause(session,25), true);
  assert.equal(session.pausedMs,15);
  assert.equal(expireSession(session,{timeoutGrade:()=>({scoreEarned:0,maxScore:2})}),true);
  assert.equal(session.timeExpired,true);
  assert.equal(session.results[0].graded,true);
  assert.equal(session.results[0].userAnswerDisplay,'draft');
  assert.equal(session.results[1].uid,'q2');
  assert.deepEqual(session.queue,[]);
  assert.equal(expireSession(session),false);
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

test('session record projection calculates per-type totals and omits pending subjective rows', () => {
  const record = buildSessionRecord({
    mode:'test', startedAt:10, sourceScope:'chapter', chapterFilter:'A', paperUids:['q1'],
    questionSnapshots:[{uid:'q1'}],
    results:[
      {uid:'q1', type:'singleChoice', scoreEarned:2, maxScore:2, pct:100, userAnswerDisplay:'B', correctAnswerDisplay:'B'},
      {uid:'q2', type:'fillInTheBlank', scoreEarned:1, maxScore:2, blankCorrectCount:1, blankTotal:2, userAnswerDisplay:['x'], correctAnswerDisplay:'x / y'},
      {uid:'pending', type:'essay', graded:false}
    ]
  }, { deck:{id:'d1', meta:{title:'D'}}, typeOrder:['singleChoice','fillInTheBlank'], id:'s1', endedAt:30, snapshotQuestion:(q)=>({...q, frozen:true}) });
  assert.equal(record.durationMs, 20);
  assert.equal(record.percentage, 75);
  assert.equal(record.totalQuestions, 2);
  assert.deepEqual(record.byType.singleChoice, {correct:1, mid:0, total:1, score:2, maxScore:2});
  assert.equal(record.details[1].status, 'mid');
  assert.equal(record.details[1].unanswered, false);
  assert.deepEqual(record.questionSnapshots, [{uid:'q1', frozen:true}]);
});
