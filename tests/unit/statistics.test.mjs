import test from 'node:test';
import assert from 'node:assert/strict';
import { aggregateByType, deriveProgressTotals } from '../../src/domain/progress/statistics.js';
import { classifyProgressImport, deleteSessionFromHistory, deriveWrongBookFromSessions, mergeCardAnnotations, mergeNotebookMaps, mergeProgressHistory, mergeSessionHistory, normalizeNotebookMap } from '../../src/domain/progress/history.js';
import { advanceStreak, deriveProgressState, recomputeStreakFromSessions } from '../../src/domain/progress/streak.js';
import { sanitizeProgressForExport } from '../../src/domain/progress/export.js';
import { asProgressObject, normalizeProgressIds, safeProgressMapKey } from '../../src/domain/progress/values.js';

test('statistics aggregate scores by configured type and omit types without possible points', () => {
  const order = ['singleChoice','essay','reading'];
  const sessions = [
    { byType:{ singleChoice:{score:4,maxScore:5}, essay:{score:2,maxScore:4} } },
    { byType:{ singleChoice:{score:3,maxScore:3}, reading:{score:0,maxScore:2} } },
  ];
  assert.deepEqual(aggregateByType(sessions,order),[
    {type:'singleChoice',pct:88},
    {type:'essay',pct:50},
    {type:'reading',pct:0},
  ]);
});

test('statistics tolerate missing or malformed per-type values', () => {
  assert.deepEqual(aggregateByType([{byType:{singleChoice:{score:'2',maxScore:0}}},{}],['singleChoice']),[]);
  assert.deepEqual(aggregateByType([{byType:{singleChoice:{score:Infinity,maxScore:2}}},{byType:{singleChoice:{score:2,maxScore:2}}}],['singleChoice','singleChoice']),[
    {type:'singleChoice',pct:50}
  ]);
  assert.deepEqual(aggregateByType([],null),[]);
});

test('progress domain values share safe map-key, ID-list, and object normalization', () => {
  assert.equal(safeProgressMapKey(' deck '),'deck');
  assert.equal(safeProgressMapKey('__proto__'),'');
  assert.deepEqual(normalizeProgressIds([' q ','q',3,'constructor',null]),['q','3']);
  const object = {ok:true};
  assert.equal(asProgressObject(object),object);
  assert.deepEqual(asProgressObject([]),{});
});

test('derived totals ignore non-finite numeric values without contaminating summaries', () => {
  const result = deriveProgressTotals([{
    totalQuestions:Infinity,score:NaN,maxScore:'bad',durationMs:-Infinity,
    deckId:'d',endedAt:Infinity,details:[{uid:'q',status:'no'}]
  }]);
  assert.deepEqual(result.totals,{totalSessions:1,totalQuestionsAnswered:0,totalScorePoints:0,totalMaxPoints:0,totalTimeMs:0});
  assert.deepEqual(result.questionStats.d.q,{attempts:1,correct:0,wrong:1,mid:0,lastStatus:'no',lastAt:0});
});

test('derived progress totals summarize session and question status history', () => {
  const result = deriveProgressTotals([
    {deckId:'d1',totalQuestions:2,score:1,maxScore:4,durationMs:50,startedAt:10,details:[{uid:'q1',status:'ok'},{uid:'q2',status:'no'}]},
    {deckId:'d1',totalQuestions:1,score:2,maxScore:2,durationMs:25,endedAt:20,details:[{uid:'q1',status:'mid'}]},
  ]);
  assert.deepEqual(result.totals,{totalSessions:2,totalQuestionsAnswered:3,totalScorePoints:3,totalMaxPoints:6,totalTimeMs:75});
  assert.deepEqual(result.questionStats.d1.q1,{attempts:2,correct:1,wrong:0,mid:1,lastStatus:'mid',lastAt:20});
  assert.deepEqual(result.questionStats.d1.q2,{attempts:1,correct:0,wrong:1,mid:0,lastStatus:'no',lastAt:10});
});

test('streak rebuild sorts unique dates and resets only when the last day is stale', () => {
  const sessions = [{startedAt:'2026-12-17'}, {startedAt:'2026-12-15'}, {startedAt:'2026-12-16'}, {startedAt:'2026-12-16'}];
  const dateKey = (value) => value;
  assert.deepEqual(recomputeStreakFromSessions(sessions,{dateKey,today:'2026-12-18',yesterday:'2026-12-17'}),{current:3,longest:3,lastDate:'2026-12-17'});
  assert.deepEqual(recomputeStreakFromSessions(sessions,{dateKey,today:'2026-12-20',yesterday:'2026-12-19'}),{current:0,longest:3,lastDate:'2026-12-17'});
});

test('incremental streak advance is idempotent per day and extends only yesterday', () => {
  const dateKey = (timestamp) => new Date(timestamp).toISOString().slice(0, 10);
  const today = Date.parse('2026-12-19T12:00:00Z');
  assert.deepEqual(advanceStreak({current:2,longest:4,lastDate:'2026-12-18'}, today, {dateKey}), {
    state:{current:3,longest:4,lastDate:'2026-12-19'}, bumped:true
  });
  assert.deepEqual(advanceStreak({current:3,longest:4,lastDate:'2026-12-19'}, today, {dateKey}), {
    state:{current:3,longest:4,lastDate:'2026-12-19'}, bumped:false
  });
  assert.deepEqual(advanceStreak({current:7,longest:7,lastDate:'2026-12-10'}, today, {dateKey}), {
    state:{current:1,longest:7,lastDate:'2026-12-19'}, bumped:true
  });
  assert.deepEqual(advanceStreak({current:'bad',longest:-2,lastDate:12}, today, {dateKey}), {
    state:{current:1,longest:1,lastDate:'2026-12-19'}, bumped:true
  });
});

test('streak rebuild skips malformed sessions and invalid date keys', () => {
  const sessions = [null, [], {startedAt:NaN}, {startedAt:'invalid'}, {startedAt:1}, {endedAt:2}];
  assert.deepEqual(recomputeStreakFromSessions(sessions, {
    dateKey:(timestamp)=>timestamp === 1 ? '2026-12-18' : timestamp === 2 ? 'not-a-day' : 'invalid',
    today:'2026-12-19',yesterday:'2026-12-18'
  }), {current:1,longest:1,lastDate:'2026-12-18'});
});

test('progress overview derives totals, question stats, and streak from one session list', () => {
  const firstDay = Date.parse('2026-12-18T12:00:00Z');
  const secondDay = Date.parse('2026-12-19T12:00:00Z');
  const state = deriveProgressState([
    {totalQuestions:1,score:1,maxScore:2,durationMs:50,endedAt:firstDay,deckId:'d',details:[{uid:'q',status:'ok'}]},
    {totalQuestions:2,score:0,maxScore:2,durationMs:25,endedAt:secondDay,deckId:'d',details:[{uid:'q',status:'no'}]}
  ], {
    dateKey:(value)=>new Date(value).toISOString().slice(0,10),today:'2026-12-19',yesterday:'2026-12-18'
  });
  assert.deepEqual(state.totals,{totalSessions:2,totalQuestionsAnswered:3,totalScorePoints:1,totalMaxPoints:4,totalTimeMs:75});
  assert.deepEqual(state.questionStats.d.q,{attempts:2,correct:1,wrong:1,mid:0,lastStatus:'no',lastAt:secondDay});
  assert.deepEqual(state.streak,{current:2,longest:2,lastDate:'2026-12-19'});
});

test('notebook normalization deduplicates IDs and wrong-book derivation honors retry outcomes', () => {
  assert.deepEqual(normalizeNotebookMap({d:['q1','q1',null,2],broken:null}),{d:['q1','2'],broken:[]});
  const sessions = [
    {deckId:'d',startedAt:1,details:[{uid:'q1',status:'no'},{uid:'q2',status:'no'}]},
    {deckId:'d',startedAt:2,sourceScope:'wrong',details:[{uid:'q1',status:'ok'}]},
  ];
  assert.deepEqual(deriveWrongBookFromSessions(sessions,{}),{d:['q2']});
});

test('progress export removes deleted sessions and rebuilds derived collections', () => {
  const input = {deletedSessionIds:['gone'],sessions:[
    {id:'gone',deckId:'d',totalQuestions:99,details:[{uid:'q0',status:'ok'}]},
    {id:'live',deckId:'d',totalQuestions:1,score:1,maxScore:2,durationMs:7,startedAt:10,details:[{uid:'q1',status:'no'}]},
  ],reviewBook:{d:['q1','q1']},wrongBook:{}};
  const result = sanitizeProgressForExport(input,{
    deepClone:(value)=>structuredClone(value),dateKey:()=> '2026-12-18',today:'2026-12-18',yesterday:'2026-12-17'
  });
  assert.deepEqual(result.sessions.map((session)=>session.id),['live']);
  assert.deepEqual(result.totals,{totalSessions:1,totalQuestionsAnswered:1,totalScorePoints:1,totalMaxPoints:2,totalTimeMs:7});
  assert.deepEqual(result.reviewBook,{d:['q1']});
  assert.deepEqual(result.wrongBook,{d:['q1']});
  assert.deepEqual(result.streak,{current:1,longest:1,lastDate:'2026-12-18'});
  assert.equal(input.sessions.length,2);
});

test('session history merge deduplicates, filters deleted IDs, sorts newest first, and caps rows', () => {
  const existing = [{id:'old',startedAt:1},{id:'deleted',startedAt:4},{id:'shared',startedAt:2}];
  const incoming = [{id:'shared',startedAt:8},{id:'new',startedAt:5},{id:'revived',startedAt:6}];
  const merged = mergeSessionHistory(existing,incoming,['deleted'],['revived'],2);
  assert.deepEqual(merged,{sessions:[{id:'new',startedAt:5},{id:'shared',startedAt:2}],deletedSessionIds:['deleted','revived'],addedCount:1});
});

test('session history merge tolerates malformed collections and deduplicates safe IDs', () => {
  const result = mergeSessionHistory(
    [null, {id:'same',startedAt:1}, {id:'same',startedAt:2}, {id:'__proto__',startedAt:3}],
    {not:'an array'},
    '__proto__',
    {deleted:['x']},
    'invalid'
  );
  assert.deepEqual(result,{sessions:[{id:'same',startedAt:1}],deletedSessionIds:[],addedCount:0});
  assert.deepEqual(mergeSessionHistory([], [{id:'x',startedAt:1},{id:'x',startedAt:2}], [], [], 10).sessions,[{id:'x',startedAt:1}]);
});

test('session deletion removes matching rows and retains a unique tombstone', () => {
  const sessions = [{id:'remove'}, {id:'keep'}, {id:'remove'}];
  const result = deleteSessionFromHistory(sessions, ['existing','existing'], 'remove');
  assert.deepEqual(result, {
    sessions:[{id:'keep'}], deletedSessionIds:['existing','remove'], deleted:true
  });
  assert.deepEqual(sessions, [{id:'remove'}, {id:'keep'}, {id:'remove'}]);
  assert.deepEqual(deleteSessionFromHistory(sessions, [], '__proto__'), {
    sessions, deletedSessionIds:[], deleted:false
  });
  assert.deepEqual(deleteSessionFromHistory(sessions, [], 'missing'), {
    sessions, deletedSessionIds:[], deleted:false
  });
});

test('progress history merge coordinates tombstones, notebooks, and annotation precedence', () => {
  const result = mergeProgressHistory({
    sessions:[{id:'local',startedAt:2}], deletedSessionIds:['gone'],
    reviewBook:{d:['local-review']}, wrongBook:{d:['retry','keep']},
    cardAnnotations:{d:{q:'local note'}}
  }, {
    sessions:[
      {id:'gone',startedAt:8,deckId:'d',details:[{uid:'deleted-question',status:'no'}]},
      {id:'remote',startedAt:3,deckId:'d',details:[{uid:'new-wrong',status:'no'}]}
    ],
    notebooks:{reviewBook:{d:['fallback-review']},wrongBook:{d:['fallback-wrong']}},
    reviewBook:{d:['import-review']},
    wrongBook:{d:['retry']},
    cardAnnotations:{d:{q:'imported note',other:'new note'}}
  }, { normalizeNotebookMap, deriveWrongBook:deriveWrongBookFromSessions });
  assert.deepEqual(result.sessions,[{id:'remote',startedAt:3,deckId:'d',details:[{uid:'new-wrong',status:'no'}]},{id:'local',startedAt:2}]);
  assert.deepEqual(result.deletedSessionIds,['gone']);
  assert.equal(result.addedCount,1);
  assert.deepEqual(result.reviewBook,{d:['local-review','import-review']});
  assert.deepEqual(result.wrongBook,{d:['retry','keep','new-wrong','deleted-question']});
  assert.deepEqual(result.cardAnnotations,{d:{q:'imported note',other:'new note'}});
});

test('progress import classifier preserves supported current and legacy file shapes', () => {
  const smcData = {_type:'smc-data',progress:{sessions:[]}};
  const history = {progress:{sessions:[]}};
  assert.deepEqual(classifyProgressImport(smcData),{kind:'all',payload:smcData});
  assert.deepEqual(classifyProgressImport({_type:'yika-history',progress:{sessions:[]}}),{kind:'history',payload:{sessions:[]}});
  assert.deepEqual(classifyProgressImport(history),{kind:'history',payload:history.progress});
  assert.deepEqual(classifyProgressImport({settings:{},progress:{}}),{kind:'all',payload:{settings:{},progress:{}}});
  assert.equal(classifyProgressImport({_type:'yika-history',progress:{sessions:'bad'}}),null);
  assert.equal(classifyProgressImport([]),null);
});

test('progress merge combines notebooks without duplicates and lets imported annotations win', () => {
  const currentBooks = {reviewBook:{d:['q1','q2']},wrongBook:{d:['q3']}};
  const incomingBooks = {reviewBook:{d:['q2','q4'],other:['q5']},wrongBook:{d:['q3','q6']}};
  assert.deepEqual(mergeNotebookMaps(currentBooks,incomingBooks),{
    reviewBook:{d:['q1','q2','q4'],other:['q5']},wrongBook:{d:['q3','q6']},
  });
  const currentAnnotations={d:{q1:'local',q2:'keep'}};
  const incomingAnnotations={d:{q1:'imported'},other:{q9:'new'},invalid:['ignored']};
  assert.deepEqual(mergeCardAnnotations(currentAnnotations,incomingAnnotations),{d:{q1:'imported',q2:'keep'},other:{q9:'new'},invalid:{}});
  assert.deepEqual(currentBooks.reviewBook.d,['q1','q2']);
});

test('progress maps ignore prototype-reserved IDs and tolerate malformed session details', () => {
  const hostile = JSON.parse('{"__proto__":{"polluted":true},"constructor":["constructor","q1"],"safe":["__proto__","q2"]}');
  assert.deepEqual(normalizeNotebookMap(hostile), { safe:['q2'] });
  const totals = deriveProgressTotals([
    null,
    { deckId:'__proto__', details:[{uid:'q1',status:'no'}] },
    { deckId:'safe', details:{uid:'broken'} },
    { deckId:'safe', details:[{uid:'constructor',status:'no'},{uid:'q2',status:'ok'}] },
  ]);
  assert.deepEqual(Object.keys(totals.questionStats), ['safe']);
  assert.deepEqual(totals.questionStats.safe.q2,{attempts:1,correct:1,wrong:0,mid:0,lastStatus:'ok',lastAt:0});
  assert.equal(Object.prototype.polluted, undefined);
  assert.deepEqual(deriveWrongBookFromSessions([{deckId:'__proto__',details:[{uid:'q1',status:'no'}]},{deckId:'safe',details:{}}]),{safe:[]});
  assert.deepEqual(mergeNotebookMaps({reviewBook:hostile},{}),{reviewBook:{safe:['q2']}});
  assert.deepEqual(mergeCardAnnotations(JSON.parse('{"__proto__":{"q":"bad"},"safe":{"__proto__":"bad","q":"ok"}}'),{}),{safe:{q:'ok'}});
});
