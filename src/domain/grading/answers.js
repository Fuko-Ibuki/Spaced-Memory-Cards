export function normalizeAnswerText(value) {
  return String(value ?? '').normalize('NFKC').trim().replace(/\u3000/g, ' ').replace(/\s+/g, '').toLowerCase();
}

export function gradeTextAnswer(input, acceptedAnswers) {
  const normalized = normalizeAnswerText(input);
  if (!normalized) return false;
  return (acceptedAnswers || []).some((answer) => (Array.isArray(answer) ? answer : [answer]).some((candidate) => normalizeAnswerText(candidate) === normalized));
}

export function gradeChoiceAnswer(selected, correct, multiple = false) {
  const actual = [...new Set((Array.isArray(selected) ? selected : [selected]).filter(Number.isInteger))].sort((a,b) => a-b);
  const expected = [...new Set((Array.isArray(correct) ? correct : [correct]).filter(Number.isInteger))].sort((a,b) => a-b);
  if (!actual.length || !expected.length) return false;
  return multiple ? actual.length === expected.length && actual.every((value, index) => value === expected[index]) : actual.length === 1 && actual[0] === expected[0];
}
