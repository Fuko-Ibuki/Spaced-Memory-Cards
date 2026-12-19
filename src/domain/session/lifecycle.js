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

export function resultStatus(result) {
  if (result?.ratingKey) {
    if (result.ratingKey === 'easy') return 'ok';
    if (result.ratingKey === 'hard') return 'mid';
    if (result.ratingKey === 'good') return 'good';
    if (result.ratingKey === 'again') return 'no';
  }
  if (typeof result?.blankCorrectCount === 'number' && typeof result.blankTotal === 'number') {
    if (result.blankCorrectCount >= result.blankTotal) return 'ok';
    if (result.blankCorrectCount > 0) return 'mid';
    return 'no';
  }
  if (typeof result?.pct === 'number') return result.pct >= 80 ? 'ok' : result.pct >= 50 ? 'mid' : 'no';
  return result?.isCorrect ? 'ok' : 'no';
}

export function isUnansweredDisplay(value) {
  return (Array.isArray(value) ? value : [value]).map((item) => String(item).trim())
    .every((item) => !item || item === '(未作答)');
}

export function buildSessionRecord(session, {
  deck, typeOrder = [], id, endedAt = Date.now(), partial = false, snapshotQuestion = (question) => ({ ...question })
} = {}) {
  if (!session || !deck) throw new TypeError('A session and deck are required');
  const byType = Object.fromEntries(typeOrder.map((type) => [type, { correct:0, mid:0, total:0, score:0, maxScore:0 }]));
  const results = (Array.isArray(session.results) ? session.results : []).filter((result) => result?.graded !== false);
  let score = 0, maxScore = 0;
  for (const result of results) {
    const earned = Number(result.scoreEarned) || 0, possible = Number(result.maxScore) || 0;
    score += earned; maxScore += possible;
    const type = byType[result.type] || (byType[result.type] = { correct:0, mid:0, total:0, score:0, maxScore:0 });
    type.total += 1; type.score += earned; type.maxScore += possible;
    const status = resultStatus(result);
    if (status === 'ok') type.correct += 1;
    else if (status === 'mid' || status === 'good') type.mid += 1;
  }
  return {
    id, deckId:deck.id, deckTitle:deck.meta?.title, mode:session.mode,
    startedAt:session.startedAt, endedAt, durationMs:endedAt - session.startedAt,
    totalQuestions:results.length,
    score:Math.round(score * 100) / 100, maxScore:Math.round(maxScore * 100) / 100,
    percentage:maxScore > 0 ? Math.round((score / maxScore) * 1000) / 10 : 0,
    byType, partial:Boolean(partial), sourceScope:session.sourceScope || 'all', chapterFilter:session.chapterFilter || 'all',
    paperUids:(session.paperUids || []).slice(),
    questionSnapshots:(session.questionSnapshots || []).map(snapshotQuestion),
    details:results.map((result) => ({
      uid:result.uid, type:result.type, chapter:result.chapter || '', question:result.question,
      userAnswer:result.userAnswerDisplay, correctAnswer:result.correctAnswerDisplay,
      status:resultStatus(result), pct:typeof result.pct === 'number' ? result.pct : undefined, ratingKey:result.ratingKey,
      unanswered:isUnansweredDisplay(result.userAnswerDisplay), scoreEarned:result.scoreEarned, maxScore:result.maxScore,
      blankCorrectCount:typeof result.blankCorrectCount === 'number' ? result.blankCorrectCount : undefined,
      blankTotal:typeof result.blankTotal === 'number' ? result.blankTotal : undefined
    }))
  };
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

export function toggleSessionPause(session, now = Date.now()) {
  if (!session || session.phase !== 'quiz') return false;
  if (session.paused) {
    session.pausedMs = (Number(session.pausedMs) || 0) + Math.max(0, now - (session.pausedAt ?? now));
    session.pausedAt = null;
    session.paused = false;
  } else {
    session.paused = true;
    session.pausedAt = now;
  }
  return true;
}

export function expireSession(session, { timeoutGrade = () => ({}), append = appendResult } = {}) {
  if (!session || session.timeExpired || session.phase !== 'quiz') return false;
  session.timeExpired = true;
  session.paused = false;
  session.pausedAt = null;
  for (const entry of Array.isArray(session.results) ? session.results : []) {
    if (entry?.graded === false) {
      entry.pct = 0;
      entry.scoreEarned = 0;
      entry.userAnswerDisplay = entry.pendingUserText && entry.pendingUserText.trim() ? entry.pendingUserText : '(未作答)';
      entry.correctAnswerDisplay = entry.reference || '';
      entry.graded = true;
    }
  }
  session.results ||= [];
  for (const card of Array.isArray(session.queue) ? session.queue : []) {
    if (!session.results.some((result) => result.uid === card.uid)) append(session, card, timeoutGrade(card));
  }
  session.queue = [];
  session.completedUids = (session.paperUids || []).slice();
  return true;
}
