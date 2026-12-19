export function normalizeAnswerText(value) {
  return String(value ?? '').normalize('NFKC').trim().replace(/\u3000/g, ' ').replace(/\s+/g, '').toLowerCase();
}
export function gradeFillBlankParts(userInput, acceptedAnswers, blankTotal) {
  const answers = acceptedAnswers || [];
  if (Array.isArray(userInput)) {
    const total = Math.max(1, blankTotal || answers.length || userInput.length);
    if (!answers.length) return { correct: 0, total, pct: 0, isCorrect: false };
    const unused = answers.map((answer, index) => ({ answer, index }));
    let correct = 0;
    userInput.slice(0, total).forEach((value) => {
      const normalized = normalizeAnswerText(value);
      if (!normalized) return;
      const match = unused.findIndex(({ answer }) => (Array.isArray(answer) ? answer : [answer]).map(normalizeAnswerText).includes(normalized));
      if (match >= 0) { correct++; unused.splice(match, 1); }
    });
    return { correct, total, pct: Math.round((correct / total) * 100), isCorrect: correct === total };
  }
  const normalized = normalizeAnswerText(userInput);
  const correct = normalized && answers.some((answer) => (Array.isArray(answer) ? answer : [answer]).map(normalizeAnswerText).includes(normalized)) ? 1 : 0;
  const total = Math.max(1, blankTotal || 1);
  return { correct, total, pct: Math.round((correct / total) * 100), isCorrect: correct === total };
}

export function gradeObjectiveAnswer(card, userInput, { points = 0, fillBlankCount, fillAnswerDisplay } = {}) {
  const maxScore = Number(points) || 0;
  if (card?._perBlankChoice) {
    const selections = Array.isArray(userInput) ? userInput : [];
    const options = Array.isArray(card._blankOptions) ? card._blankOptions : [];
    const isCorrect = options.every((items, index) => Array.isArray(items) && items[selections[index]]?.correct === true);
    const userTexts = options.map((items, index) => items?.[selections[index]]?.text || '(未选)');
    const correctTexts = options.map((items) => items?.find((option) => option?.correct)?.text || '');
    return { isCorrect, scoreEarned:isCorrect ? maxScore : 0, maxScore, userAnswerDisplay:userTexts.join(' / '), correctAnswerDisplay:correctTexts.join(' / ') };
  }
  if (card?.type === 'multipleChoice' || card?._multiSelect) {
    const options = Array.isArray(card.options) ? card.options : [];
    const selected = Array.isArray(userInput) ? userInput : [];
    const correctIndexes = options.map((option, index) => option?.correct ? index : -1).filter((index) => index >= 0);
    const selectedSet = new Set(selected), correctSet = new Set(correctIndexes);
    const isCorrect = selectedSet.size === correctSet.size && [...selectedSet].every((index) => correctSet.has(index));
    const selectedTexts = selected.map((index) => options[index]?.text).filter(Boolean);
    const correctTexts = correctIndexes.map((index) => options[index].text);
    return { isCorrect, scoreEarned:isCorrect ? maxScore : 0, maxScore, userAnswerDisplay:selectedTexts.length ? selectedTexts.join('、') : '(未作答)', correctAnswerDisplay:correctTexts.join('、') };
  }
  if (card?.type === 'singleChoice' || card?.type === 'reading' || card?._dynamicChoice) {
    const options = Array.isArray(card.options) ? card.options : [];
    const option = options[userInput];
    const isCorrect = Boolean(option?.correct);
    return { isCorrect, scoreEarned:isCorrect ? maxScore : 0, maxScore, userAnswerDisplay:option ? option.text : '(未作答)', correctAnswerDisplay:options.find((item) => item?.correct)?.text || '' };
  }
  if (card?.type === 'trueFalse') {
    const isCorrect = userInput === card.answer;
    return { isCorrect, scoreEarned:isCorrect ? maxScore : 0, maxScore, userAnswerDisplay:userInput == null ? '(未作答)' : (userInput ? '对' : '错'), correctAnswerDisplay:card.answer ? '对' : '错' };
  }
  const blankGrade = gradeFillBlankParts(userInput, card?.answers, Array.isArray(userInput) ? fillBlankCount?.(card) : 1);
  const scoreEarned = Math.round((maxScore * blankGrade.correct / blankGrade.total + Number.EPSILON) * 100) / 100;
  return {
    isCorrect:blankGrade.isCorrect, pct:blankGrade.pct, blankCorrectCount:blankGrade.correct, blankTotal:blankGrade.total,
    scoreEarned, maxScore, userAnswerDisplay:fillAnswerDisplay?.(userInput) ?? '(未作答)',
    correctAnswerDisplay:(card?.answers || []).join(' / ')
  };
}
