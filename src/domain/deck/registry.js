/** Merge deck registry records by stable ID and retain the newest last-used time. */
function normalizeRecord(entry) {
  if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return null;
  const id = typeof entry.id === 'string' ? entry.id.trim() : '';
  if (!id || id.length > 256) return null;
  const record = { id };
  if (typeof entry.title === 'string') record.title = entry.title.slice(0, 500);
  if (typeof entry.source === 'string') record.source = entry.source.slice(0, 1000);
  if (Number.isFinite(entry.totalQuestions) && entry.totalQuestions >= 0) record.totalQuestions = Math.floor(entry.totalQuestions);
  record.lastUsed = Number.isFinite(entry.lastUsed) && entry.lastUsed >= 0 ? entry.lastUsed : 0;
  return record;
}

export function mergeDeckRegistry(existingRegistry, incomingRegistry) {
  const records = new Map();
  for (const entries of [existingRegistry, incomingRegistry]) {
    for (const candidate of Array.isArray(entries) ? entries : []) {
      const entry = normalizeRecord(candidate);
      if (!entry) continue;
      const previous = records.get(entry.id) || {};
      records.set(entry.id, { ...previous, ...entry, lastUsed: Math.max(previous.lastUsed || 0, entry.lastUsed || 0) });
    }
  }
  return [...records.values()];
}
