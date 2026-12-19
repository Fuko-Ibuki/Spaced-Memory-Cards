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
const finiteOrZero = (value) => Number.isFinite(Number(value)) ? Number(value) : 0;

/** Aggregate earned and possible points by configured question type. */
export function aggregateByType(sessions, typeOrder) {
  const types = Array.isArray(typeOrder) ? [...new Set(typeOrder.filter((type) => typeof type === 'string' && type))] : [];
  const totals = Object.fromEntries(types.map((type) => [type, { score:0, maxScore:0 }]));
  for (const session of Array.isArray(sessions) ? sessions : []) {
    if (!session || typeof session !== 'object' || Array.isArray(session)) continue;
    for (const type of types) {
      const values = session.byType?.[type];
      if (!values || typeof values !== 'object' || Array.isArray(values)) continue;
      totals[type].score += finiteOrZero(values.score);
      totals[type].maxScore += finiteOrZero(values.maxScore);
    }
  }
  return types.filter((type) => totals[type].maxScore > 0).map((type) => ({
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
    totals.totalQuestionsAnswered += finiteOrZero(session.totalQuestions);
    totals.totalScorePoints += finiteOrZero(session.score);
    totals.totalMaxPoints += finiteOrZero(session.maxScore);
    totals.totalTimeMs += finiteOrZero(session.durationMs);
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
      current.lastAt = Math.max(current.lastAt || 0, finiteOrZero(session.endedAt || session.startedAt));
    }
  }
  return { totals, questionStats };
}
