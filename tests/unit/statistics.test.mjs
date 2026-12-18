import test from 'node:test';
import assert from 'node:assert/strict';
import { aggregateByType } from '../../src/domain/progress/statistics.js';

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
