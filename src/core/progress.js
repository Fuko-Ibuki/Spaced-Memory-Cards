export function defaultProgress() {
  return { streak: { current: 0, longest: 0, lastDate: null }, sessions: [], deletedSessionIds: [], totals: { totalSessions: 0, totalQuestionsAnswered: 0, totalScorePoints: 0, totalMaxPoints: 0, totalTimeMs: 0 }, reviewBook: {}, wrongBook: {}, questionStats: {}, cardAnnotations: {} };
}

export function normalizeProgress(saved) {
  const base = defaultProgress();
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return base;
  const objectOrEmpty = (value) => value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  const safeKey = (value) => {
    if (typeof value !== 'string' && typeof value !== 'number') return null;
    const key = String(value).trim();
    return key && !['__proto__', 'constructor', 'prototype'].includes(key) ? key : null;
  };
  const normalizeIdList = (value) => Array.isArray(value)
    ? [...new Set(value.map(safeKey).filter(Boolean))]
    : [];
  const normalizeNestedMap = (value, normalizeList) => {
    const out = {};
    for (const [rawKey, entry] of Object.entries(objectOrEmpty(value))) {
      const key = safeKey(rawKey);
      if (key === null) continue;
      Object.defineProperty(out, key, {
        value: normalizeList ? normalizeIdList(entry) : objectOrEmpty(entry),
        enumerable: true, configurable: true, writable: true
      });
    }
    return out;
  };
  return {
    ...base, ...saved,
    streak: { ...base.streak, ...objectOrEmpty(saved.streak) },
    totals: { ...base.totals, ...objectOrEmpty(saved.totals) },
    sessions: Array.isArray(saved.sessions) ? saved.sessions : [],
    deletedSessionIds: normalizeIdList(saved.deletedSessionIds),
    reviewBook: normalizeNestedMap(saved.reviewBook, true), wrongBook: normalizeNestedMap(saved.wrongBook, true),
    questionStats: normalizeNestedMap(saved.questionStats, false), cardAnnotations: normalizeNestedMap(saved.cardAnnotations, false)
  };
}
