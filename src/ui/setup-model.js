/** Build the derived values consumed by the setup screen. */
export function buildSetupModel({ deck, settings, typeOrder, getChapters, matchesChapter, matchesSourceScope, clamp, maxTimeLimit = 240 }) {
  const chapters = getChapters(deck);
  if (settings.chapterFilter !== 'all' && !chapters.includes(settings.chapterFilter)) settings.chapterFilter = 'all';
  const chapterQuestions = deck.questions.filter((question) => matchesChapter(question, settings));
  const scopedQuestions = chapterQuestions.filter((question) => matchesSourceScope(question, settings, deck.id));
  const questionsByType = Object.fromEntries(typeOrder.map((type) => [type, scopedQuestions.filter((question) => question.type === type)]));
  const presentTypes = typeOrder.filter((type) => questionsByType[type].length > 0);
  if (typeof settings.questionLimit === 'number') {
    settings.questionLimit = clamp(Math.floor(settings.questionLimit) || 1, 1, Math.max(1, deck.totalQuestions));
  }
  const quickQuantities = [10, 20, 30, 50].filter((quantity) => quantity < deck.totalQuestions);
  const timeLimitPresets = [15, 30, 45, 60];
  const timeLimitMinutes = Math.max(1, Math.min(maxTimeLimit, parseInt(settings.timeLimitMinutes, 10) || 15));
  return {
    chapters,
    chapterQuestions,
    scopedQuestions,
    questionsByType,
    presentTypes,
    quickQuantities,
    customQuantity: typeof settings.questionLimit === 'number' && !quickQuantities.includes(settings.questionLimit) ? settings.questionLimit : '',
    timeLimitPresets,
    timeLimitMinutes,
    timeLimitCustomActive: !timeLimitPresets.includes(timeLimitMinutes),
  };
}
