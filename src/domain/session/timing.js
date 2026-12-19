/** Elapsed wall time with paused intervals removed. */
export function activeElapsedMs(session, now = Date.now()) {
  if (!session) return 0;
  const pausedMs = (Number(session.pausedMs) || 0)
    + (session.paused && session.pausedAt != null ? Math.max(0, now - session.pausedAt) : 0);
  return Math.max(0, now - (session.startedAt ?? now) - pausedMs);
}

/** Return null for an untimed session; otherwise clamp remaining time at zero. */
export function timeRemainingMs(session, now = Date.now()) {
  if (!session?.timeLimitEnabled || !(session.timeLimitMs > 0)) return null;
  return Math.max(0, session.timeLimitMs - activeElapsedMs(session, now));
}
