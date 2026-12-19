/** Pure queue selection primitives with injected shuffle and policy callbacks. */
export function selectQuestions(deck, settings, {
  shuffle = (items) => items, getSrs = () => ({}), matchesChapter, matchesSourceScope,
  filterQuestion = () => true, strictTypes = false
} = {}) {
  if (!deck || !settings) return [];
  let questions = [...(deck.questions || [])];
  if (matchesChapter) questions = questions.filter((question) => matchesChapter(question, settings));
  if (matchesSourceScope) questions = questions.filter((question) => matchesSourceScope(question, settings, deck.id));
  if (!matchesChapter && !matchesSourceScope && settings.sourceScope === 'due') {
    const srs = getSrs();
    questions = questions.filter((question) => !srs[question.uid] || srs[question.uid].dueAt <= (settings.now ?? Date.now()));
  } else if (!matchesChapter && !matchesSourceScope && settings.sourceScope === 'chapter' && settings.chapterFilter && settings.chapterFilter !== 'all') {
    questions = questions.filter((question) => question.chapter === settings.chapterFilter);
  } else if (!matchesChapter && !matchesSourceScope && settings.sourceScope === 'wrong' && Array.isArray(settings.wrongUids)) {
    const selected = new Set(settings.wrongUids);
    questions = questions.filter((question) => selected.has(question.uid));
  }
  if (settings.includeTypes) questions = questions.filter((question) => strictTypes
    ? settings.includeTypes[question.type] === true
    : settings.includeTypes[question.type] !== false);
  questions = questions.filter(filterQuestion);
  if (settings.shuffleQuestions) questions = shuffle(questions);
  else questions.sort((a, b) => (a._sourceOrder ?? 0) - (b._sourceOrder ?? 0));
  if (settings.questionLimit !== 'all') questions = questions.slice(0, Math.max(0, Number(settings.questionLimit) || 0));
  if (settings.shuffleOptions) questions = questions.map((question) => question.options ? { ...question, options: shuffle(question.options) } : question);
  return questions;
}
