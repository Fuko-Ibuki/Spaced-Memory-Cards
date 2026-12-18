/** Merge deck registry records by stable ID and retain the newest last-used time. */
export function mergeDeckRegistry(existingRegistry, incomingRegistry) {
  const records = new Map();
  for (const entry of Array.isArray(existingRegistry) ? existingRegistry : []) {
    if (!entry?.id) continue;
    const previous = records.get(entry.id) || {};
    records.set(entry.id, { ...previous, ...entry, lastUsed:Math.max(previous.lastUsed || 0, entry.lastUsed || 0) });
  }
  for (const entry of Array.isArray(incomingRegistry) ? incomingRegistry : []) {
    if (!entry?.id) continue;
    const previous = records.get(entry.id) || {};
    records.set(entry.id, { ...previous, ...entry, lastUsed:Math.max(previous.lastUsed || 0, entry.lastUsed || 0) });
  }
  return [...records.values()];
}
