import { asProgressObject, nonNegativeFiniteNumberOrZero, normalizeProgressIds, safeProgressMapKey } from './values.js';

const define = (object, key, value) => Object.defineProperty(object, key, {
  value, enumerable: true, configurable: true, writable: true
});

export function defaultProgress() {
  return {
    streak: { current: 0, longest: 0, lastDate: null },
    sessions: [], deletedSessionIds: [],
    totals: { totalSessions: 0, totalQuestionsAnswered: 0, totalScorePoints: 0, totalMaxPoints: 0, totalTimeMs: 0 },
    reviewBook: {}, wrongBook: {}, questionStats: {}, cardAnnotations: {}
  };
}

export function normalizeProgress(saved) {
  const base = defaultProgress();
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return base;
  return {
    ...base, ...saved,
    streak: { ...base.streak, ...asProgressObject(saved.streak) },
    totals: { ...base.totals, ...asProgressObject(saved.totals) },
    sessions: Array.isArray(saved.sessions) ? saved.sessions : [],
    deletedSessionIds: normalizeProgressIds(saved.deletedSessionIds),
    reviewBook: normalizeProgressIdMap(saved.reviewBook), wrongBook: normalizeProgressIdMap(saved.wrongBook),
    questionStats: normalizeQuestionStats(saved.questionStats), cardAnnotations: normalizeCardAnnotations(saved.cardAnnotations)
  };
}

export function getQuestionStats(questionStats, deckId) {
  const key = safeProgressMapKey(deckId);
  const map = asProgressObject(questionStats);
  if (!key || !Object.hasOwn(map, key)) return {};
  return asProgressObject(map[key]);
}

export function normalizeProgressIdMap(value) {
  const output = {};
  for (const [rawKey, entry] of Object.entries(asProgressObject(value))) {
    const key = safeProgressMapKey(rawKey);
    if (key) define(output, key, normalizeProgressIds(entry));
  }
  return output;
}

export function normalizeQuestionStats(value) {
  const output = {};
  for (const [rawDeckId, rawStats] of Object.entries(asProgressObject(value))) {
    const deckId = safeProgressMapKey(rawDeckId);
    if (!deckId) continue;
    const stats = {};
    for (const [rawUid, rawEntry] of Object.entries(asProgressObject(rawStats))) {
      const uid = safeProgressMapKey(rawUid);
      if (!uid) continue;
      const entry = asProgressObject(rawEntry);
      define(stats, uid, {
        attempts: nonNegativeFiniteNumberOrZero(entry.attempts), correct: nonNegativeFiniteNumberOrZero(entry.correct),
        wrong: nonNegativeFiniteNumberOrZero(entry.wrong), mid: nonNegativeFiniteNumberOrZero(entry.mid),
        ...(typeof entry.lastStatus === 'string' ? { lastStatus: entry.lastStatus } : {}),
        ...(Number.isFinite(Number(entry.lastAt)) ? { lastAt: Number(entry.lastAt) } : {})
      });
    }
    define(output, deckId, stats);
  }
  return output;
}

export function normalizeCardAnnotations(value) {
  const output = {};
  for (const [rawDeckId, rawNotes] of Object.entries(asProgressObject(value))) {
    const deckId = safeProgressMapKey(rawDeckId);
    if (!deckId) continue;
    const notes = {};
    for (const [rawUid, rawText] of Object.entries(asProgressObject(rawNotes))) {
      const uid = safeProgressMapKey(rawUid);
      if (uid && typeof rawText === 'string') define(notes, uid, rawText.slice(0, 10000));
    }
    define(output, deckId, notes);
  }
  return output;
}
