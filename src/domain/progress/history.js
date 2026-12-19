const RESERVED_MAP_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const safeMapKey = (value) => {
  if (value == null || !['string', 'number'].includes(typeof value)) return '';
  const key = String(value).trim();
  return key && !RESERVED_MAP_KEYS.has(key) ? key : '';
};
const normalizeIdList = (value) => Array.isArray(value)
  ? [...new Set(value.map(safeMapKey).filter(Boolean))]
  : [];
const objectMap = (value) => value && typeof value === 'object' && !Array.isArray(value) ? value : {};

/** Normalize notebook collections without retaining duplicate or empty IDs. */
export function normalizeNotebookMap(book, normalizeUidList = normalizeIdList) {
  const output = {};
  if (!book || typeof book !== 'object' || Array.isArray(book)) return output;
  for (const deckId of Object.keys(book)) {
    if (!safeMapKey(deckId)) continue;
    const ids = normalizeUidList(book[deckId]);
    output[deckId] = Array.isArray(ids) ? [...new Set(ids.map(safeMapKey).filter(Boolean))] : [];
  }
  return output;
}

/** Rebuild wrong-book membership in chronological order while honoring wrong-only retries. */
export function deriveWrongBookFromSessions(sessions, baseBook = {}, normalizeUidList) {
  const output = normalizeNotebookMap(baseBook, normalizeUidList);
  const ordered = (Array.isArray(sessions) ? sessions : []).filter((session) => session && typeof session === 'object' && safeMapKey(session.deckId))
    .slice().sort((left, right) => (Number(left.startedAt || left.endedAt) || 0) - (Number(right.startedAt || right.endedAt) || 0));
  for (const session of ordered) {
    const deckId = safeMapKey(session.deckId);
    const list = Object.hasOwn(output, deckId) ? output[deckId] : (output[deckId] = []);
    for (const detail of Array.isArray(session.details) ? session.details : []) {
      const uid = safeMapKey(detail?.uid);
      if (!uid) continue;
      if (detail.status === 'no' && !list.includes(uid)) list.push(uid);
      if (session.sourceScope === 'wrong' && detail.status === 'ok') {
        const index = list.indexOf(uid);
        if (index >= 0) list.splice(index, 1);
      }
    }
  }
  return output;
}

/** Merge imported sessions without resurrecting deleted IDs or duplicating history. */
export function mergeSessionHistory(existingSessions, incomingSessions, deletedSessionIds = [], incomingDeletedIds = [], limit = 300) {
  const deletedIds = new Set([...normalizeIdList(deletedSessionIds), ...normalizeIdList(incomingDeletedIds)]);
  const existing = Array.isArray(existingSessions) ? existingSessions : [];
  const incoming = Array.isArray(incomingSessions) ? incomingSessions : [];
  const existingIds = new Set();
  const validExisting = existing.filter((session) => {
    const id = safeMapKey(session?.id);
    if (!session || typeof session !== 'object' || Array.isArray(session) || !id || deletedIds.has(id) || existingIds.has(id)) return false;
    existingIds.add(id);
    return true;
  });
  const addedIds = new Set();
  const added = incoming.filter((session) => {
    const id = safeMapKey(session?.id);
    if (!session || typeof session !== 'object' || Array.isArray(session) || !id || deletedIds.has(id) || existingIds.has(id) || addedIds.has(id)) return false;
    addedIds.add(id);
    return true;
  });
  const timestamp = (session) => Number(session.startedAt || session.endedAt) || 0;
  const cap = Number.isFinite(Number(limit)) ? Math.max(0, Math.floor(Number(limit))) : 300;
  const sessions = validExisting.concat(added).sort((left, right) => timestamp(right) - timestamp(left)).slice(0, cap);
  return { sessions, deletedSessionIds:[...deletedIds], addedCount:added.length };
}

/** Merge notebook IDs per deck while preserving local-before-imported order. */
export function mergeNotebookMaps(existingBooks, incomingBooks, normalizeUidList = (list) => Array.isArray(list) ? [...new Set(list.filter(Boolean).map(String))] : []) {
  const output = {};
  existingBooks = objectMap(existingBooks); incomingBooks = objectMap(incomingBooks);
  const kinds = new Set([...Object.keys(existingBooks), ...Object.keys(incomingBooks)].filter(safeMapKey));
  for (const kind of kinds) {
    const existing = objectMap(existingBooks[kind]);
    const incoming = objectMap(incomingBooks[kind]);
    output[kind] = {};
    for (const deckId of new Set([...Object.keys(existing), ...Object.keys(incoming)].filter(safeMapKey))) {
      const local = normalizeUidList(existing[deckId]), imported = normalizeUidList(incoming[deckId]);
      output[kind][deckId] = [...new Set([...(Array.isArray(local) ? local : []), ...(Array.isArray(imported) ? imported : [])].map(safeMapKey).filter(Boolean))];
    }
  }
  return output;
}

/** Shallow-merge imported card annotations without mutating either input. */
export function mergeCardAnnotations(existingAnnotations, incomingAnnotations) {
  const output = {};
  existingAnnotations = objectMap(existingAnnotations); incomingAnnotations = objectMap(incomingAnnotations);
  for (const deckId of new Set([...Object.keys(existingAnnotations), ...Object.keys(incomingAnnotations)].filter(safeMapKey))) {
    const existing = objectMap(existingAnnotations[deckId]);
    const incoming = objectMap(incomingAnnotations[deckId]);
    const merged = {};
    for (const uid of new Set([...Object.keys(existing), ...Object.keys(incoming)].filter(safeMapKey))) {
      const importedValue = incoming[uid];
      const value = typeof importedValue === 'string' ? importedValue : existing[uid];
      if (typeof value === 'string') merged[uid] = value.slice(0, 10000);
    }
    output[deckId] = merged;
  }
  return output;
}

/** Merge imported progress history, notebooks, and annotations into a local snapshot. */
export function mergeProgressHistory(localProgress, incomingProgress, { limit = 300, normalizeNotebookMap, deriveWrongBook } = {}) {
  const local = objectMap(localProgress), incoming = objectMap(incomingProgress);
  if (typeof normalizeNotebookMap !== 'function' || typeof deriveWrongBook !== 'function') {
    throw new TypeError('Notebook normalization dependencies are required');
  }
  const history = mergeSessionHistory(local.sessions, incoming.sessions, local.deletedSessionIds, incoming.deletedSessionIds, limit);
  const notebookFallback = objectMap(incoming.notebooks);
  const reviewSource = { ...objectMap(notebookFallback.reviewBook), ...objectMap(incoming.reviewBook) };
  const wrongSource = { ...objectMap(notebookFallback.wrongBook), ...objectMap(incoming.wrongBook) };
  const incomingBooks = {
    reviewBook:normalizeNotebookMap(reviewSource),
    wrongBook:deriveWrongBook(incoming.sessions, wrongSource)
  };
  const books = mergeNotebookMaps({ reviewBook:local.reviewBook, wrongBook:local.wrongBook }, incomingBooks);
  return {
    sessions:history.sessions,
    deletedSessionIds:history.deletedSessionIds,
    addedCount:history.addedCount,
    reviewBook:books.reviewBook || {},
    wrongBook:books.wrongBook || {},
    cardAnnotations:mergeCardAnnotations(local.cardAnnotations, incoming.cardAnnotations)
  };
}

/** Remove one session and retain a tombstone so later imports cannot restore it. */
export function deleteSessionFromHistory(sessions, deletedSessionIds, id) {
  const sessionId = safeMapKey(id);
  const history = Array.isArray(sessions) ? sessions : [];
  const deleted = normalizeIdList(deletedSessionIds);
  if (!sessionId) return { sessions:history, deletedSessionIds:deleted, deleted:false };
  const nextHistory = history.filter((session) => safeMapKey(session?.id) !== sessionId);
  const wasDeleted = nextHistory.length !== history.length;
  if (wasDeleted && !deleted.includes(sessionId)) deleted.push(sessionId);
  return { sessions:nextHistory, deletedSessionIds:deleted, deleted:wasDeleted };
}

/** Normalize recognized legacy and current backup shapes to one import action. */
export function classifyProgressImport(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  if (value._type === 'smc-data') return { kind:'all', payload:value };
  if (value._type === 'yika-history') {
    return value.progress && Array.isArray(value.progress.sessions)
      ? { kind:'history', payload:value.progress } : null;
  }
  if (value.settings && value.progress) return { kind:'all', payload:value };
  if (value.progress && Array.isArray(value.progress.sessions)) return { kind:'history', payload:value.progress };
  return null;
}
