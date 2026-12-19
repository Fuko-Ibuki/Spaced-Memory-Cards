export function defaultProgress() {
  return { streak: { current: 0, longest: 0, lastDate: null }, sessions: [], deletedSessionIds: [], totals: { totalSessions: 0, totalQuestionsAnswered: 0, totalScorePoints: 0, totalMaxPoints: 0, totalTimeMs: 0 }, reviewBook: {}, wrongBook: {}, questionStats: {}, cardAnnotations: {} };
}

export function normalizeProgressIdList(value) {
  const safeKey = (candidate) => {
    if (typeof candidate !== 'string' && typeof candidate !== 'number') return '';
    const key = String(candidate).trim();
    return key && !['__proto__', 'constructor', 'prototype'].includes(key) ? key : '';
  };
  return Array.isArray(value) ? [...new Set(value.map(safeKey).filter(Boolean))] : [];
}

export function getQuestionStats(questionStats, deckId) {
  if (typeof deckId !== 'string' && typeof deckId !== 'number') return {};
  const key = String(deckId).trim();
  if (!key || ['__proto__', 'constructor', 'prototype'].includes(key)
    || !questionStats || typeof questionStats !== 'object' || Array.isArray(questionStats)
    || !Object.hasOwn(questionStats, key)) return {};
  const stats = questionStats[key];
  return stats && typeof stats === 'object' && !Array.isArray(stats) ? stats : {};
}

export function addSessionTotals(totals, record) {
  const output = totals && typeof totals === 'object' && !Array.isArray(totals)
    ? { ...totals } : defaultProgress().totals;
  if (!record || typeof record !== 'object' || Array.isArray(record)) return output;
  const finiteOrZero = (value) => Number.isFinite(Number(value)) ? Number(value) : 0;
  return {
    totalSessions: finiteOrZero(output.totalSessions) + 1,
    totalQuestionsAnswered: finiteOrZero(output.totalQuestionsAnswered) + finiteOrZero(record.totalQuestions),
    totalScorePoints: finiteOrZero(output.totalScorePoints) + finiteOrZero(record.score),
    totalMaxPoints: finiteOrZero(output.totalMaxPoints) + finiteOrZero(record.maxScore),
    totalTimeMs: finiteOrZero(output.totalTimeMs) + finiteOrZero(record.durationMs)
  };
}

export function recordQuestionAttempts(questionStats, record) {
  const output = questionStats && typeof questionStats === 'object' && !Array.isArray(questionStats)
    ? questionStats : {};
  if (!record || typeof record !== 'object' || Array.isArray(record)) return output;
  const safeKey = (value) => {
    if (typeof value !== 'string' && typeof value !== 'number') return '';
    const key = String(value).trim();
    return key && !['__proto__', 'constructor', 'prototype'].includes(key) ? key : '';
  };
  const deckId = safeKey(record.deckId);
  if (!deckId) return output;
  let stats = Object.hasOwn(output, deckId) && output[deckId] && typeof output[deckId] === 'object' && !Array.isArray(output[deckId])
    ? output[deckId] : {};
  if (!Object.hasOwn(output, deckId)) Object.defineProperty(output, deckId, { value: stats, enumerable: true, configurable: true, writable: true });
  for (const detail of Array.isArray(record.details) ? record.details : []) {
    if (!detail || typeof detail !== 'object' || Array.isArray(detail)) continue;
    const uid = safeKey(detail.uid);
    if (!uid) continue;
    const current = Object.hasOwn(stats, uid) && stats[uid] && typeof stats[uid] === 'object' && !Array.isArray(stats[uid])
      ? stats[uid] : { attempts:0, correct:0, wrong:0, mid:0 };
    const count = (value) => Number.isFinite(Number(value)) && Number(value) >= 0 ? Number(value) : 0;
    current.attempts = count(current.attempts) + 1;
    if (detail.status === 'ok') current.correct = count(current.correct) + 1;
    else if (detail.status === 'mid' || detail.status === 'good') current.mid = count(current.mid) + 1;
    else current.wrong = count(current.wrong) + 1;
    current.lastStatus = typeof detail.status === 'string' ? detail.status : 'no';
    current.lastAt = Number.isFinite(Number(record.endedAt)) ? Number(record.endedAt) : 0;
    Object.defineProperty(stats, uid, { value:current, enumerable:true, configurable:true, writable:true });
  }
  return output;
}

export function getCardAnnotation(annotations, deckId, uid) {
  const safeKey = (value) => {
    if (typeof value !== 'string' && typeof value !== 'number') return '';
    const key = String(value).trim();
    return key && !['__proto__', 'constructor', 'prototype'].includes(key) ? key : '';
  };
  const deckKey = safeKey(deckId), questionKey = safeKey(uid);
  if (!deckKey || !questionKey || !annotations || typeof annotations !== 'object' || Array.isArray(annotations)) return '';
  const notes = Object.hasOwn(annotations, deckKey) ? annotations[deckKey] : null;
  if (!notes || typeof notes !== 'object' || Array.isArray(notes) || !Object.hasOwn(notes, questionKey)) return '';
  return typeof notes[questionKey] === 'string' ? notes[questionKey] : '';
}

export function setCardAnnotation(annotations, deckId, uid, value) {
  const safeKey = (candidate) => {
    if (typeof candidate !== 'string' && typeof candidate !== 'number') return '';
    const key = String(candidate).trim();
    return key && !['__proto__', 'constructor', 'prototype'].includes(key) ? key : '';
  };
  const deckKey = safeKey(deckId), questionKey = safeKey(uid);
  const output = annotations && typeof annotations === 'object' && !Array.isArray(annotations) ? annotations : {};
  if (!deckKey || !questionKey) return output;
  const notes = Object.hasOwn(output, deckKey) && output[deckKey] && typeof output[deckKey] === 'object' && !Array.isArray(output[deckKey])
    ? output[deckKey] : {};
  if (!Object.hasOwn(output, deckKey)) Object.defineProperty(output, deckKey, { value:notes, enumerable:true, configurable:true, writable:true });
  const text = typeof value === 'string' ? value.trim().slice(0, 10000) : String(value || '').trim().slice(0, 10000);
  if (text) Object.defineProperty(notes, questionKey, { value:text, enumerable:true, configurable:true, writable:true });
  else {
    delete notes[questionKey];
    if (Object.keys(notes).length === 0) delete output[deckKey];
  }
  return output;
}

export function updateNotebook(book, deckId, uid, action = 'add') {
  const safeKey = (candidate) => {
    if (typeof candidate !== 'string' && typeof candidate !== 'number') return '';
    const key = String(candidate).trim();
    return key && !['__proto__', 'constructor', 'prototype'].includes(key) ? key : '';
  };
  const deckKey = safeKey(deckId), questionKey = safeKey(uid);
  const output = book && typeof book === 'object' && !Array.isArray(book) ? book : {};
  if (!deckKey || !questionKey || !['add', 'remove'].includes(action)) return output;
  const existing = Object.hasOwn(output, deckKey) && Array.isArray(output[deckKey]) ? output[deckKey] : [];
  const ids = [...new Set(existing.map(safeKey).filter(Boolean))];
  const next = action === 'add'
    ? ids.includes(questionKey) ? ids : [...ids, questionKey]
    : ids.filter((id) => id !== questionKey);
  if (next.length) Object.defineProperty(output, deckKey, { value:next, enumerable:true, configurable:true, writable:true });
  else delete output[deckKey];
  return output;
}

export function hasNotebookEntry(book, deckId, uid) {
  const safeKey = (candidate) => {
    if (typeof candidate !== 'string' && typeof candidate !== 'number') return '';
    const key = String(candidate).trim();
    return key && !['__proto__', 'constructor', 'prototype'].includes(key) ? key : '';
  };
  const deckKey = safeKey(deckId), questionKey = safeKey(uid);
  return Boolean(deckKey && questionKey && book && typeof book === 'object' && !Array.isArray(book)
    && Object.hasOwn(book, deckKey) && Array.isArray(book[deckKey]) && book[deckKey].some((id) => safeKey(id) === questionKey));
}

export function getNotebookEntries(book, deckId) {
  const safeKey = (candidate) => {
    if (typeof candidate !== 'string' && typeof candidate !== 'number') return '';
    const key = String(candidate).trim();
    return key && !['__proto__', 'constructor', 'prototype'].includes(key) ? key : '';
  };
  const deckKey = safeKey(deckId);
  if (!deckKey || !book || typeof book !== 'object' || Array.isArray(book) || !Object.hasOwn(book, deckKey) || !Array.isArray(book[deckKey])) return [];
  return [...new Set(book[deckKey].map(safeKey).filter(Boolean))];
}

export function updateWrongBookFromRecord(book, record) {
  if (!record || typeof record !== 'object' || Array.isArray(record)) return book && typeof book === 'object' && !Array.isArray(book) ? book : {};
  const deckId = record.deckId;
  let output = book && typeof book === 'object' && !Array.isArray(book) ? book : {};
  for (const detail of Array.isArray(record.details) ? record.details : []) {
    if (!detail || typeof detail !== 'object' || Array.isArray(detail)) continue;
    if (detail.status === 'no') output = updateNotebook(output, deckId, detail.uid, 'add');
    if (record.sourceScope === 'wrong' && detail.status === 'ok') output = updateNotebook(output, deckId, detail.uid, 'remove');
  }
  return output;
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
  const normalizeStatsMap = (value) => {
    const out = {};
    for (const [rawDeckId, rawStats] of Object.entries(objectOrEmpty(value))) {
      const deckId = safeKey(rawDeckId);
      if (deckId === null) continue;
      const stats = {};
      for (const [rawUid, rawEntry] of Object.entries(objectOrEmpty(rawStats))) {
        const uid = safeKey(rawUid);
        if (uid === null) continue;
        const entry = objectOrEmpty(rawEntry);
        const numberOrZero = (candidate) => Number.isFinite(Number(candidate)) && Number(candidate) >= 0 ? Number(candidate) : 0;
        Object.defineProperty(stats, uid, {
          value: {
            attempts: numberOrZero(entry.attempts), correct: numberOrZero(entry.correct),
            wrong: numberOrZero(entry.wrong), mid: numberOrZero(entry.mid),
            ...(typeof entry.lastStatus === 'string' ? { lastStatus: entry.lastStatus } : {}),
            ...(Number.isFinite(Number(entry.lastAt)) ? { lastAt: Number(entry.lastAt) } : {})
          }, enumerable: true, configurable: true, writable: true
        });
      }
      Object.defineProperty(out, deckId, { value: stats, enumerable: true, configurable: true, writable: true });
    }
    return out;
  };
  const normalizeAnnotations = (value) => {
    const out = {};
    for (const [rawDeckId, rawNotes] of Object.entries(objectOrEmpty(value))) {
      const deckId = safeKey(rawDeckId);
      if (deckId === null) continue;
      const notes = {};
      for (const [rawUid, rawText] of Object.entries(objectOrEmpty(rawNotes))) {
        const uid = safeKey(rawUid);
        if (uid === null || typeof rawText !== 'string') continue;
        Object.defineProperty(notes, uid, { value: rawText.slice(0, 10000), enumerable: true, configurable: true, writable: true });
      }
      Object.defineProperty(out, deckId, { value: notes, enumerable: true, configurable: true, writable: true });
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
    questionStats: normalizeStatsMap(saved.questionStats), cardAnnotations: normalizeAnnotations(saved.cardAnnotations)
  };
}
