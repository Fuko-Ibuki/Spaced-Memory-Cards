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
