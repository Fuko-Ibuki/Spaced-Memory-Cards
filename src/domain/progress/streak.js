/** Rebuild consecutive-day learning streaks from session timestamps. */
export function recomputeStreakFromSessions(sessions, { dateKey, today, yesterday }) {
  if (typeof dateKey !== 'function') throw new TypeError('dateKey is required');
  const days = [...new Set((sessions || []).map((session) => dateKey(session.endedAt || session.startedAt)))].sort();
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
