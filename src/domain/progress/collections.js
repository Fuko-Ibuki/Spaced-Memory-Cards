import { safeProgressMapKey } from './values.js';

export function getCardAnnotation(annotations, deckId, uid) {
  const deckKey = safeProgressMapKey(deckId), questionKey = safeProgressMapKey(uid);
  if (!deckKey || !questionKey || !annotations || typeof annotations !== 'object' || Array.isArray(annotations)) return '';
  const notes = Object.hasOwn(annotations, deckKey) ? annotations[deckKey] : null;
  if (!notes || typeof notes !== 'object' || Array.isArray(notes) || !Object.hasOwn(notes, questionKey)) return '';
  return typeof notes[questionKey] === 'string' ? notes[questionKey] : '';
}

export function setCardAnnotation(annotations, deckId, uid, value) {
  const deckKey = safeProgressMapKey(deckId), questionKey = safeProgressMapKey(uid);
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
  const deckKey = safeProgressMapKey(deckId), questionKey = safeProgressMapKey(uid);
  const output = book && typeof book === 'object' && !Array.isArray(book) ? book : {};
  if (!deckKey || !questionKey || !['add', 'remove'].includes(action)) return output;
  const existing = Object.hasOwn(output, deckKey) && Array.isArray(output[deckKey]) ? output[deckKey] : [];
  const ids = [...new Set(existing.map(safeProgressMapKey).filter(Boolean))];
  const next = action === 'add'
    ? ids.includes(questionKey) ? ids : [...ids, questionKey]
    : ids.filter((id) => id !== questionKey);
  if (next.length) Object.defineProperty(output, deckKey, { value:next, enumerable:true, configurable:true, writable:true });
  else delete output[deckKey];
  return output;
}

export function hasNotebookEntry(book, deckId, uid) {
  const deckKey = safeProgressMapKey(deckId), questionKey = safeProgressMapKey(uid);
  return Boolean(deckKey && questionKey && book && typeof book === 'object' && !Array.isArray(book)
    && Object.hasOwn(book, deckKey) && Array.isArray(book[deckKey]) && book[deckKey].some((id) => safeProgressMapKey(id) === questionKey));
}

export function getNotebookEntries(book, deckId) {
  const deckKey = safeProgressMapKey(deckId);
  if (!deckKey || !book || typeof book !== 'object' || Array.isArray(book) || !Object.hasOwn(book, deckKey) || !Array.isArray(book[deckKey])) return [];
  return [...new Set(book[deckKey].map(safeProgressMapKey).filter(Boolean))];
}

export function updateWrongBookFromRecord(book, record) {
  if (!record || typeof record !== 'object' || Array.isArray(record)) return book && typeof book === 'object' && !Array.isArray(book) ? book : {};
  let output = book && typeof book === 'object' && !Array.isArray(book) ? book : {};
  for (const detail of Array.isArray(record.details) ? record.details : []) {
    if (!detail || typeof detail !== 'object' || Array.isArray(detail)) continue;
    if (detail.status === 'no') output = updateNotebook(output, record.deckId, detail.uid, 'add');
    if (record.sourceScope === 'wrong' && detail.status === 'ok') output = updateNotebook(output, record.deckId, detail.uid, 'remove');
  }
  return output;
}
