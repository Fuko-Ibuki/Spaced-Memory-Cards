/** Aggregate earned and possible points by configured question type. */
export function aggregateByType(sessions, typeOrder) {
  const totals = Object.fromEntries(typeOrder.map((type) => [type, { score:0, maxScore:0 }]));
  for (const session of sessions || []) {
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
  for (const session of sessions || []) {
    totals.totalSessions += 1;
    totals.totalQuestionsAnswered += Number(session.totalQuestions) || 0;
    totals.totalScorePoints += Number(session.score) || 0;
    totals.totalMaxPoints += Number(session.maxScore) || 0;
    totals.totalTimeMs += Number(session.durationMs) || 0;
    if (!session.deckId) continue;
    const deckStats = questionStats[session.deckId] || (questionStats[session.deckId] = {});
    for (const detail of session.details || []) {
      if (!detail?.uid) continue;
      const current = deckStats[detail.uid] || (deckStats[detail.uid] = { attempts:0, correct:0, wrong:0, mid:0 });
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

/** Normalize notebook collections without retaining duplicate or empty IDs. */
export function normalizeNotebookMap(book, normalizeUidList = (list) => Array.isArray(list) ? [...new Set(list.filter(Boolean).map(String))] : []) {
  const output = {};
  if (!book || typeof book !== 'object' || Array.isArray(book)) return output;
  for (const deckId of Object.keys(book)) output[deckId] = normalizeUidList(book[deckId]);
  return output;
}

/** Rebuild wrong-book membership in chronological order while honoring wrong-only retries. */
export function deriveWrongBookFromSessions(sessions, baseBook = {}, normalizeUidList) {
  const output = normalizeNotebookMap(baseBook, normalizeUidList);
  const ordered = (Array.isArray(sessions) ? sessions : []).filter((session) => session?.deckId)
    .slice().sort((left, right) => (left.startedAt || left.endedAt || 0) - (right.startedAt || right.endedAt || 0));
  for (const session of ordered) {
    const list = output[session.deckId] || (output[session.deckId] = []);
    for (const detail of session.details || []) {
      if (!detail?.uid) continue;
      if (detail.status === 'no' && !list.includes(detail.uid)) list.push(detail.uid);
      if (session.sourceScope === 'wrong' && detail.status === 'ok') {
        const index = list.indexOf(detail.uid);
        if (index >= 0) list.splice(index, 1);
      }
    }
  }
  return output;
}

/** Produce a clean portable progress snapshot derived from its surviving sessions. */
export function sanitizeProgressForExport(progress, { deepClone, recomputeStreak, normalizeNotebookMap:normalizeBook, deriveWrongBook } = {}) {
  if (typeof deepClone !== 'function' || typeof recomputeStreak !== 'function' || typeof normalizeBook !== 'function' || typeof deriveWrongBook !== 'function') {
    throw new TypeError('Progress export dependencies are required');
  }
  const output = deepClone(progress || {});
  const deletedIds = new Set(output.deletedSessionIds || []);
  output.sessions = (output.sessions || []).filter((session) => session?.id && !deletedIds.has(session.id));
  const derived = deriveProgressTotals(output.sessions);
  output.totals = derived.totals;
  output.streak = recomputeStreak(output.sessions);
  output.questionStats = derived.questionStats;
  output.reviewBook = normalizeBook(output.reviewBook);
  output.wrongBook = deriveWrongBook(output.sessions, output.wrongBook);
  return output;
}

/** Merge imported sessions without resurrecting deleted IDs or duplicating history. */
export function mergeSessionHistory(existingSessions, incomingSessions, deletedSessionIds = [], incomingDeletedIds = [], limit = 300) {
  const deletedIds = new Set([...(deletedSessionIds || []), ...(incomingDeletedIds || [])]);
  const existing = Array.isArray(existingSessions) ? existingSessions : [];
  const incoming = Array.isArray(incomingSessions) ? incomingSessions : [];
  const existingIds = new Set(existing.map((session) => session?.id).filter(Boolean));
  const added = incoming.filter((session) => session?.id && !deletedIds.has(session.id) && !existingIds.has(session.id));
  const sessions = existing.filter((session) => session?.id && !deletedIds.has(session.id))
    .concat(added).sort((left, right) => (right.startedAt || 0) - (left.startedAt || 0)).slice(0, Math.max(0, limit));
  return { sessions, deletedSessionIds:[...deletedIds], addedCount:added.length };
}

/** Merge notebook IDs per deck while preserving local-before-imported order. */
export function mergeNotebookMaps(existingBooks, incomingBooks, normalizeUidList = (list) => Array.isArray(list) ? [...new Set(list.filter(Boolean).map(String))] : []) {
  const output = {};
  const kinds = new Set([...Object.keys(existingBooks || {}), ...Object.keys(incomingBooks || {})]);
  for (const kind of kinds) {
    const existing = existingBooks?.[kind] || {};
    const incoming = incomingBooks?.[kind] || {};
    output[kind] = {};
    for (const deckId of new Set([...Object.keys(existing), ...Object.keys(incoming)])) {
      output[kind][deckId] = [...new Set(normalizeUidList(existing[deckId]).concat(normalizeUidList(incoming[deckId])))];
    }
  }
  return output;
}

/** Shallow-merge imported card annotations without mutating either input. */
export function mergeCardAnnotations(existingAnnotations, incomingAnnotations) {
  const output = {};
  for (const deckId of new Set([...Object.keys(existingAnnotations || {}), ...Object.keys(incomingAnnotations || {})])) {
    const existing = existingAnnotations?.[deckId];
    const incoming = incomingAnnotations?.[deckId];
    output[deckId] = { ...(existing && typeof existing === 'object' && !Array.isArray(existing) ? existing : {}),
      ...(incoming && typeof incoming === 'object' && !Array.isArray(incoming) ? incoming : {}) };
  }
  return output;
}
