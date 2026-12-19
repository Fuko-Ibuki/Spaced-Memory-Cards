import { finiteNumberOrZero, nonNegativeFiniteNumberOrZero, safeProgressMapKey } from './values.js';

const isRecord = (value) => value && typeof value === 'object' && !Array.isArray(value);
const define = (object, key, value) => Object.defineProperty(object, key, {
  value, enumerable: true, configurable: true, writable: true
});

export function addSessionTotals(totals, record) {
  const output = isRecord(totals)
    ? { ...totals }
    : { totalSessions:0, totalQuestionsAnswered:0, totalScorePoints:0, totalMaxPoints:0, totalTimeMs:0 };
  if (!isRecord(record)) return output;
  return {
    totalSessions: finiteNumberOrZero(output.totalSessions) + 1,
    totalQuestionsAnswered: finiteNumberOrZero(output.totalQuestionsAnswered) + finiteNumberOrZero(record.totalQuestions),
    totalScorePoints: finiteNumberOrZero(output.totalScorePoints) + finiteNumberOrZero(record.score),
    totalMaxPoints: finiteNumberOrZero(output.totalMaxPoints) + finiteNumberOrZero(record.maxScore),
    totalTimeMs: finiteNumberOrZero(output.totalTimeMs) + finiteNumberOrZero(record.durationMs)
  };
}

export function recordQuestionAttempts(questionStats, record) {
  const output = isRecord(questionStats) ? questionStats : {};
  if (!isRecord(record)) return output;
  const deckId = safeProgressMapKey(record.deckId);
  if (!deckId) return output;
  const stats = Object.hasOwn(output, deckId) && isRecord(output[deckId]) ? output[deckId] : {};
  if (!Object.hasOwn(output, deckId)) define(output, deckId, stats);
  for (const detail of Array.isArray(record.details) ? record.details : []) {
    if (!isRecord(detail)) continue;
    const uid = safeProgressMapKey(detail.uid);
    if (!uid) continue;
    const current = Object.hasOwn(stats, uid) && isRecord(stats[uid])
      ? stats[uid]
      : { attempts:0, correct:0, wrong:0, mid:0 };
    current.attempts = nonNegativeFiniteNumberOrZero(current.attempts) + 1;
    if (detail.status === 'ok') current.correct = nonNegativeFiniteNumberOrZero(current.correct) + 1;
    else if (detail.status === 'mid' || detail.status === 'good') current.mid = nonNegativeFiniteNumberOrZero(current.mid) + 1;
    else current.wrong = nonNegativeFiniteNumberOrZero(current.wrong) + 1;
    current.lastStatus = typeof detail.status === 'string' ? detail.status : 'no';
    current.lastAt = finiteNumberOrZero(record.endedAt);
    define(stats, uid, current);
  }
  return output;
}
