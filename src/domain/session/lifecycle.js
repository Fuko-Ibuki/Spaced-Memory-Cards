export function createSession({ mode = 'test', queue = [], settings = {}, srs = {}, now = Date.now, clone = (value) => JSON.parse(JSON.stringify(value)) } = {}) {
  const startedAt = now(); const limit = Boolean(settings.timeLimitEnabled);
  return {
    mode, selectionMode: !!settings.selectionMode, status: 'active', phase: 'quiz', queue,
    totalInitial: queue.length, sourceScope: settings.sourceScope || 'all', chapterFilter: settings.chapterFilter || 'all',
    baseSrs: clone(srs || {}), questionSnapshots: queue.map((q) => ({ ...q })), paperUids: queue.map((q) => q.uid),
    revealed: false, annotationOpen: false, annotationDraft: '', selectedOptionIdx: null, selectedOptionIdxs: [],
    selectedPerBlank: null, activeBlankIdx: 0, selectedTF: null, userTextAnswer: '', feedbackFlash: null,
    lastUserInput: null, lastGradeCorrect: null, requeueCounts: {}, results: [], gradingIndex: 0,
    answeredStack: [], completedUids: [], startedAt, cardStartedAt: startedAt, paused: false, pausedAt: null,
    pausedMs: 0, timeLimitEnabled: limit,
    timeLimitMs: limit ? Math.max(1, Number(settings.timeLimitMinutes) || 15) * 60000 : 0, timeExpired: false
  };
}

export function appendResult(session, card, gradeInfo) {
  if (!session || !card) throw new TypeError('An active session and card are required');
  const existing = session.results.find((result) => result.uid === card.uid);
  if (existing) { Object.assign(existing, gradeInfo, { graded: true }); return existing; }
  const result = { uid: card.uid, type: card.type, chapter: card.chapter || '', question: card.question, graded: true, ...gradeInfo };
  session.results.push(result);
  return result;
}

export function advanceSession(session, { requeue = false, delay = 3, now = Date.now } = {}) {
  if (!session || session.transitionLocked) return { advanced: false, finished: false };
  session.transitionLocked = true;
  const card = session.queue.shift();
  session.completedUids ||= [];
  if (card && !session.completedUids.includes(card.uid)) session.completedUids.push(card.uid);
  if (requeue && card) session.queue.splice(Math.min(session.queue.length, delay), 0, card);
  else if (session.mode === 'test' && card) { session.answeredStack ||= []; session.answeredStack.push(card); }
  const finished = session.queue.length === 0;
  session.transitionLocked = false;
  if (session.queue[0]) session.cardStartedAt = now();
  return { advanced: true, finished, card };
}
