import { deriveProgressTotals } from './statistics.js';

/** Rebuild consecutive-day learning streaks from session timestamps. */
export function advanceStreak(streakState, nowTs, { dateKey } = {}) {
  if (typeof dateKey !== 'function') throw new TypeError('dateKey is required');
  const today = dateKey(nowTs);
  const source = streakState && typeof streakState === 'object' && !Array.isArray(streakState) ? streakState : {};
  const count = (value) => Number.isFinite(Number(value)) && Number(value) >= 0 ? Math.floor(Number(value)) : 0;
  let current = count(source.current), longest = count(source.longest);
  let lastDate = typeof source.lastDate === 'string' ? source.lastDate : null;
  let bumped = false;
  if (lastDate !== today) {
    const yesterday = dateKey(nowTs - 86_400_000);
    current = lastDate === yesterday ? current + 1 : 1;
    lastDate = today;
    bumped = true;
  }
  longest = Math.max(longest, current);
  return { state:{ current, longest, lastDate }, bumped };
}

export function recomputeStreakFromSessions(sessions, { dateKey, today, yesterday }) {
  if (typeof dateKey !== 'function') throw new TypeError('dateKey is required');
  const dateKeys = (Array.isArray(sessions) ? sessions : []).flatMap((session) => {
    if (!session || typeof session !== 'object' || Array.isArray(session)) return [];
    const timestamp = session.endedAt || session.startedAt;
    if (timestamp == null || (typeof timestamp === 'number' && !Number.isFinite(timestamp))) return [];
    const day = dateKey(timestamp);
    return typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day) && Number.isFinite(Date.parse(`${day}T00:00:00Z`)) ? [day] : [];
  });
  const days = [...new Set(dateKeys)].sort();
  let current = 0;
  let longest = 0;
  let previous = null;
  for (const day of days) {
    if (previous) {
      const difference = Math.round((new Date(day) - new Date(previous)) / 86400000);
      current = difference === 1 ? current + 1 : 1;
    } else current = 1;
    longest = Math.max(longest, current);
    previous = day;
  }
  const lastDate = days.at(-1) || null;
  if (lastDate !== today && lastDate !== yesterday) current = 0;
  return { current, longest, lastDate };
}

/** Rebuild all session-derived overview fields from the same history snapshot. */
export function deriveProgressState(sessions, { dateKey, today, yesterday } = {}) {
  const history = Array.isArray(sessions) ? sessions : [];
  return {
    ...deriveProgressTotals(history),
    streak:recomputeStreakFromSessions(history, { dateKey, today, yesterday })
  };
}
