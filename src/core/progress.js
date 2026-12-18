export function defaultProgress() {
  return { streak: { current: 0, longest: 0, lastDate: null }, sessions: [], totals: { totalSessions: 0, totalQuestionsAnswered: 0, totalScorePoints: 0, totalMaxPoints: 0, totalTimeMs: 0 }, reviewBook: {}, wrongBook: {}, questionStats: {}, cardAnnotations: {} };
}

export function normalizeProgress(saved) {
  const base = defaultProgress();
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return base;
  const objectOrEmpty = (value) => value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  return {
    ...base, ...saved,
    streak: { ...base.streak, ...objectOrEmpty(saved.streak) },
    totals: { ...base.totals, ...objectOrEmpty(saved.totals) },
    sessions: Array.isArray(saved.sessions) ? saved.sessions : [],
    reviewBook: objectOrEmpty(saved.reviewBook), wrongBook: objectOrEmpty(saved.wrongBook),
    questionStats: objectOrEmpty(saved.questionStats), cardAnnotations: objectOrEmpty(saved.cardAnnotations)
  };
}
