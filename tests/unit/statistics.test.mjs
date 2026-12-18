import test from 'node:test';
import assert from 'node:assert/strict';
import { aggregateByType } from '../../src/domain/progress/statistics.js';
import { recomputeStreakFromSessions } from '../../src/domain/progress/streak.js';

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
});

test('streak rebuild sorts unique dates and resets only when the last day is stale', () => {
  const sessions = [{startedAt:'2026-12-17'}, {startedAt:'2026-12-15'}, {startedAt:'2026-12-16'}, {startedAt:'2026-12-16'}];
  const dateKey = (value) => value;
  assert.deepEqual(recomputeStreakFromSessions(sessions,{dateKey,today:'2026-12-18',yesterday:'2026-12-17'}),{current:3,longest:3,lastDate:'2026-12-17'});
  assert.deepEqual(recomputeStreakFromSessions(sessions,{dateKey,today:'2026-12-20',yesterday:'2026-12-19'}),{current:0,longest:3,lastDate:'2026-12-17'});
});
