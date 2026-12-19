import { deriveProgressTotals } from './statistics.js';
import { deriveWrongBookFromSessions, normalizeNotebookMap } from './history.js';
import { recomputeStreakFromSessions } from './streak.js';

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

/** Produce a clean portable progress snapshot derived from surviving sessions. */
export function sanitizeProgressForExport(progress, { deepClone, dateKey, today, yesterday } = {}) {
  if (typeof deepClone !== 'function' || typeof dateKey !== 'function') {
    throw new TypeError('Progress export clone and date dependencies are required');
  }
  const cloned = deepClone(progress || {});
  const output = objectMap(cloned);
  const deletedIds = new Set(normalizeIdList(output.deletedSessionIds));
  output.sessions = (Array.isArray(output.sessions) ? output.sessions : []).filter((session) => {
    const id = safeMapKey(session?.id);
    return session && typeof session === 'object' && !Array.isArray(session) && id && !deletedIds.has(id);
  });
  const derived = deriveProgressTotals(output.sessions);
  output.totals = derived.totals;
  output.streak = recomputeStreakFromSessions(output.sessions, { dateKey, today, yesterday });
  output.questionStats = derived.questionStats;
  output.reviewBook = normalizeNotebookMap(output.reviewBook);
  output.wrongBook = deriveWrongBookFromSessions(output.sessions, output.wrongBook);
  return output;
}
