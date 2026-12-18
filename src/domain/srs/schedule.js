export const SRS_INTERVAL_DAYS = Object.freeze([0, 1, 2, 4, 7, 14, 30, 60]);
export const RATING_TO_PERCENT = Object.freeze({ again: 0, hard: 50, good: 80, easy: 100 });
export const SELF_GRADE_FRACTION = Object.freeze({ again: 0, hard: 1 / 3, good: 2 / 3, easy: 1 });
const DAY_MS = 86_400_000;

export function applySrsRating(cardState, rating, now = Date.now()) {
  let { level = 0, reviewCount = 0 } = cardState || {};
  let requeue = false;
  if (rating === 'again') { level = 0; requeue = true; }
  else if (rating === 'hard') level = Math.max(0, level);
  else if (rating === 'good') level = Math.min(SRS_INTERVAL_DAYS.length - 1, level + 1);
  else if (rating === 'easy') level = Math.min(SRS_INTERVAL_DAYS.length - 1, level + 2);
  else throw new TypeError(`Unknown SRS rating: ${rating}`);
  const intervalDays = SRS_INTERVAL_DAYS[level];
  return { level, dueAt: requeue ? now : now + intervalDays * DAY_MS, reviewCount: reviewCount + 1, lastRating: rating, requeue, intervalDays };
}

export function dueCount(deck, srs, now = Date.now()) {
  return (deck?.questions || []).filter((question) => !srs?.[question.uid] || srs[question.uid].dueAt <= now).length;
}

export function streakForDate(streakState, now = Date.now(), toDate = (timestamp) => new Date(timestamp).toISOString().slice(0, 10)) {
  const today = toDate(now);
  let { current = 0, longest = 0, lastDate = null } = streakState || {};
  let bumped = false;
  if (lastDate !== today) {
    const yesterday = toDate(now - DAY_MS);
    current = lastDate === yesterday ? current + 1 : 1;
    lastDate = today;
    bumped = true;
  }
  longest = Math.max(longest, current);
  return { state: { current, longest, lastDate }, bumped };
}
