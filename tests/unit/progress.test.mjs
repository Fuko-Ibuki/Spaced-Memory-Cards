import test from 'node:test';
import assert from 'node:assert/strict';
import { addSessionTotals, defaultProgress, getQuestionStats, normalizeProgress, normalizeProgressIdList, recordQuestionAttempts } from '../../src/core/progress.js';
import { getCardAnnotation, getNotebookEntries, hasNotebookEntry, setCardAnnotation, updateNotebook, updateWrongBookFromRecord } from '../../src/domain/progress/collections.js';
import { normalizeCardAnnotations, normalizeProgressIdMap, normalizeQuestionStats } from '../../src/domain/progress/normalization.js';

test('progress defaults initialize streak, records, totals, and books', () => {
  const p = defaultProgress();
  assert.deepEqual(p.streak, { current: 0, longest: 0, lastDate: null });
  assert.deepEqual(p.sessions, []);
  assert.equal(p.totals.totalSessions, 0);
});

test('progress migration merges old partial state and sanitizes malformed collections', () => {
  const p = normalizeProgress({ streak: { current: 3 }, totals: { totalSessions: 7 }, sessions: 'bad', wrongBook: ['bad'], reviewBook: { d: ['q'] } });
  assert.deepEqual(p.streak, { current: 3, longest: 0, lastDate: null });
  assert.equal(p.totals.totalQuestionsAnswered, 0);
  assert.deepEqual(p.sessions, []);
  assert.deepEqual(p.wrongBook, {});
  assert.deepEqual(p.reviewBook, { d: ['q'] });
});

test('progress migration normalizes deleted IDs and nested collections', () => {
  const p = normalizeProgress({
    deletedSessionIds: ['gone', '__proto__', 7, 'gone', null],
    reviewBook: { deck: ['q', '__proto__', 'q', 3], constructor: ['unsafe'] },
    questionStats: { deck: { q: { correct: 1, attempts: '2', wrong: -1, lastAt: '42' }, constructor: { correct: 9 } }, prototype: { q: {} } },
    cardAnnotations: { deck: { q: 'note', __proto__: 'unsafe', object: { text: 'not a string' }, long: 'x'.repeat(10001) } }
  });
  assert.deepEqual(p.deletedSessionIds, ['gone', '7']);
  assert.deepEqual(p.reviewBook, { deck: ['q', '3'] });
  assert.deepEqual(p.questionStats, { deck: { q: { attempts: 2, correct: 1, wrong: 0, mid: 0, lastAt: 42 } } });
  assert.equal(p.cardAnnotations.deck.q, 'note');
  assert.equal(p.cardAnnotations.deck.long.length, 10000);
  assert.equal(Object.hasOwn(p.cardAnnotations.deck, 'object'), false);
});

test('question attempts update normalized stats without unsafe IDs or malformed detail rows', () => {
  const stats = { deck: { q: { attempts: 2, correct: 1, wrong: 1, mid: 0 } } };
  const result = recordQuestionAttempts(stats, {
    deckId: 'deck', endedAt: 123,
    details: [
      { uid:'q', status:'ok' }, { uid:'__proto__', status:'no' },
      { uid:'new', status:'good' }, null, { status:'no' }
    ]
  });
  assert.equal(result, stats);
  assert.deepEqual(stats.deck.q, { attempts:3, correct:2, wrong:1, mid:0, lastStatus:'ok', lastAt:123 });
  assert.deepEqual(stats.deck.new, { attempts:1, correct:0, wrong:0, mid:1, lastStatus:'good', lastAt:123 });
  assert.equal(Object.hasOwn(stats.deck, '__proto__'), false);
  assert.deepEqual(recordQuestionAttempts({}, { deckId:'constructor', details:[{uid:'q'}] }), {});
});

test('card annotation helpers read, trim, cap, and remove notes safely', () => {
  const state = {};
  setCardAnnotation(state, 'deck', 'q', '  note  ');
  assert.equal(getCardAnnotation(state, 'deck', 'q'), 'note');
  setCardAnnotation(state, 'deck', 'long', 'x'.repeat(10002));
  assert.equal(getCardAnnotation(state, 'deck', 'long').length, 10000);
  setCardAnnotation(state, 'deck', 'q', '  ');
  assert.equal(getCardAnnotation(state, 'deck', 'q'), '');
  assert.equal(Object.hasOwn(state.deck, 'q'), false);
  setCardAnnotation(state, '__proto__', 'q', 'bad');
  setCardAnnotation(state, 'deck', '__proto__', 'bad');
  assert.equal(getCardAnnotation(state, 'deck', '__proto__'), '');
});

test('notebook updates deduplicate, remove empty deck lists, and reject unsafe IDs', () => {
  const book = { deck:['q','q','__proto__'] };
  updateNotebook(book, 'deck', 'r');
  assert.deepEqual(book.deck, ['q','r']);
  assert.equal(hasNotebookEntry(book, 'deck', 'r'), true);
  updateNotebook(book, 'deck', 'q', 'remove');
  updateNotebook(book, 'deck', 'r', 'remove');
  assert.equal(Object.hasOwn(book, 'deck'), false);
  updateNotebook(book, '__proto__', 'q');
  updateNotebook(book, 'deck', 'constructor');
  assert.equal(hasNotebookEntry(book, '__proto__', 'q'), false);
  assert.deepEqual(book, {});
});

test('notebook reads return normalized copies and ignore malformed collections', () => {
  const book = { deck:['q','q',null,'__proto__',4], constructor:['unsafe'] };
  const entries = getNotebookEntries(book, 'deck');
  assert.deepEqual(entries, ['q','4']);
  entries.push('mutated');
  assert.deepEqual(book.deck, ['q','q',null,'__proto__',4]);
  assert.deepEqual(getNotebookEntries(book, 'constructor'), []);
  assert.deepEqual(getNotebookEntries(['bad'], 'deck'), []);
});

test('wrong-book session updates add failures and clear successful wrong-only retries', () => {
  let book = { deck:['old','retry'] };
  book = updateWrongBookFromRecord(book, {
    deckId:'deck', sourceScope:'wrong', details:[
      {uid:'retry', status:'ok'}, {uid:'new', status:'no'}, {uid:'keep', status:'mid'}, null
    ]
  });
  assert.deepEqual(book, { deck:['old','new'] });
  assert.deepEqual(updateWrongBookFromRecord({}, { deckId:'__proto__', details:[{uid:'bad', status:'no'}] }), {});
});

test('session totals add one record and repair malformed existing counters', () => {
  const previous = { totalSessions:2, totalQuestionsAnswered:5, totalScorePoints:4, totalMaxPoints:8, totalTimeMs:500 };
  assert.deepEqual(addSessionTotals(previous, {
    totalQuestions:3, score:2, maxScore:3, durationMs:250
  }), {
    totalSessions:3, totalQuestionsAnswered:8, totalScorePoints:6, totalMaxPoints:11, totalTimeMs:750
  });
  assert.deepEqual(previous, { totalSessions:2, totalQuestionsAnswered:5, totalScorePoints:4, totalMaxPoints:8, totalTimeMs:500 });
  assert.deepEqual(addSessionTotals({ totalSessions:'bad' }, { totalQuestions:'2', score:NaN }), {
    totalSessions:1, totalQuestionsAnswered:2, totalScorePoints:0, totalMaxPoints:0, totalTimeMs:0
  });
});

test('progress ID list normalization trims, deduplicates, and drops unsafe values', () => {
  assert.deepEqual(normalizeProgressIdList([' q ', 'q', 4, '__proto__', null, {}, '']), ['q','4']);
  assert.deepEqual(normalizeProgressIdList('q'), []);
});

test('progress normalization helpers clean each collection without mutating source data', () => {
  const nested = { deck: [' q ', 'q', '__proto__', 2], constructor: ['unsafe'] };
  const stats = { deck: { q: { attempts: 2, correct: -1, lastAt: '15' }, prototype: { q: {} } } };
  const annotations = { deck: { q: 'note', invalid: 4, long: 'x'.repeat(10001) } };
  assert.deepEqual(normalizeProgressIdMap(nested), { deck: ['q', '2'] });
  assert.deepEqual(normalizeQuestionStats(stats), {
    deck: { q: { attempts: 2, correct: 0, wrong: 0, mid: 0, lastAt: 15 } }
  });
  assert.deepEqual(normalizeCardAnnotations(annotations), {
    deck: { q: 'note', long: 'x'.repeat(10000) }
  });
  assert.deepEqual(nested.deck, [' q ', 'q', '__proto__', 2]);
  assert.equal(stats.deck.q.correct, -1);
  assert.equal(annotations.deck.long.length, 10001);
});

test('question-stat reads are own-property-only and do not mutate malformed maps', () => {
  const stats = { deck:{q:{attempts:2}}, broken:[] };
  assert.equal(getQuestionStats(stats, 'deck'), stats.deck);
  assert.deepEqual(getQuestionStats(stats, 'missing'), {});
  assert.deepEqual(getQuestionStats(stats, 'broken'), {});
  assert.deepEqual(getQuestionStats(stats, '__proto__'), {});
  assert.deepEqual(stats, { deck:{q:{attempts:2}}, broken:[] });
});
