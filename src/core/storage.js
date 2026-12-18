/** Browser storage backend with explicit capability injection and memory fallback. */
export function createStorage({ window: win = globalThis.window, localStorage: local = globalThis.localStorage, onQuota = () => {} } = {}) {
  const memory = new Map();
  const hasCloud = () => Boolean(win?.storage && typeof win.storage.get === 'function' && typeof win.storage.set === 'function');
  const isQuota = (error) => ['QuotaExceededError', 'NS_ERROR_DOM_QUOTA_REACHED'].includes(error?.name) || [22, 1014].includes(error?.code);
  return Object.freeze({
    backend: () => hasCloud() ? 'cloud' : 'local',
    async get(key, fallback = null) {
      if (hasCloud()) {
        try { const record = await win.storage.get(key, false); return record ? record.value : fallback; }
        catch { return memory.has(key) ? memory.get(key) : fallback; }
      }
      try { const value = local?.getItem(key); return value !== null && value !== undefined ? value : fallback; }
      catch { return memory.has(key) ? memory.get(key) : fallback; }
    },
    async set(key, value) {
      memory.set(key, value);
      if (hasCloud()) { try { return Boolean(await win.storage.set(key, value, false)); } catch { return false; } }
      try { local?.setItem(key, value); return Boolean(local); }
      catch (error) { if (isQuota(error)) onQuota(error); return false; }
    },
    async getJSON(key, fallback = null) {
      const raw = await this.get(key, null);
      if (raw == null) return fallback;
      try { return JSON.parse(raw); } catch { return fallback; }
    },
    setJSON(key, value) { return this.set(key, JSON.stringify(value)); },
    async remove(key) {
      memory.delete(key);
      if (hasCloud()) { try { await win.storage.delete(key, false); } catch {} return; }
      try { local?.removeItem(key); } catch {}
    }
  });
}
