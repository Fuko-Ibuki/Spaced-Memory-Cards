const RESERVED_MAP_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const safeMapKey = (value) => {
  if (value == null || !['string', 'number'].includes(typeof value)) return '';
  const key = String(value).trim();
  return key && !RESERVED_MAP_KEYS.has(key) ? key : '';
};
const ownOrCreate = (object, key, create) => {
  if (!Object.hasOwn(object, key)) object[key] = create();
  return object[key];
};

/** Aggregate earned and possible points by configured question type. */
export function aggregateByType(sessions, typeOrder) {
  const totals = Object.fromEntries(typeOrder.map((type) => [type, { score:0, maxScore:0 }]));
  for (const session of Array.isArray(sessions) ? sessions : []) {
    if (!session || typeof session !== 'object' || Array.isArray(session)) continue;
    for (const type of typeOrder) {
      const values = session.byType?.[type];
      if (!values) continue;
      totals[type].score += Number(values.score) || 0;
      totals[type].maxScore += Number(values.maxScore) || 0;
    }
  }
  return typeOrder.filter((type) => totals[type].maxScore > 0).map((type) => ({
    type,
    pct:Math.round((totals[type].score / totals[type].maxScore) * 100),
  }));
}

/** Rebuild aggregate totals and per-question attempt summaries from sessions. */
export function deriveProgressTotals(sessions) {
  const totals = { totalSessions:0, totalQuestionsAnswered:0, totalScorePoints:0, totalMaxPoints:0, totalTimeMs:0 };
  const questionStats = {};
  for (const session of Array.isArray(sessions) ? sessions : []) {
    if (!session || typeof session !== 'object' || Array.isArray(session)) continue;
    totals.totalSessions += 1;
    totals.totalQuestionsAnswered += Number(session.totalQuestions) || 0;
    totals.totalScorePoints += Number(session.score) || 0;
    totals.totalMaxPoints += Number(session.maxScore) || 0;
    totals.totalTimeMs += Number(session.durationMs) || 0;
    const deckId = safeMapKey(session.deckId);
    if (!deckId) continue;
    const deckStats = ownOrCreate(questionStats, deckId, () => ({}));
    for (const detail of Array.isArray(session.details) ? session.details : []) {
      const uid = safeMapKey(detail?.uid);
      if (!uid) continue;
      const current = ownOrCreate(deckStats, uid, () => ({ attempts:0, correct:0, wrong:0, mid:0 }));
      current.attempts += 1;
      if (detail.status === 'ok') current.correct += 1;
      else if (detail.status === 'mid' || detail.status === 'good') current.mid += 1;
      else current.wrong += 1;
      current.lastStatus = detail.status;
      current.lastAt = Math.max(current.lastAt || 0, session.endedAt || session.startedAt || 0);
    }
  }
  return { totals, questionStats };
}
