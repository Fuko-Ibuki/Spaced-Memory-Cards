/** Browser-side adapter for the canonical SMC QBank JSON format. */
export function validateQBankJson(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new TypeError('题库必须是 JSON 对象');
  if (value.format !== 'smc-qbank' || value.version !== 1) throw new TypeError('不支持的题库规范版本');
  if (!Array.isArray(value.questions)) throw new TypeError('题库 questions 必须是数组');
  const ids = new Set();
  for (const [index, question] of value.questions.entries()) {
    if (!question || typeof question !== 'object' || Array.isArray(question)) throw new TypeError(`第 ${index + 1} 题格式无效`);
    if (typeof question.id !== 'string' || !question.id.trim()) throw new TypeError(`第 ${index + 1} 题缺少 id`);
    if (ids.has(question.id)) throw new TypeError(`题目 ID 重复：${question.id}`);
    ids.add(question.id);
    if (typeof question.type !== 'string' || typeof question.stem !== 'string') throw new TypeError(`题目 ${question.id} 缺少 type 或 stem`);
  }
  return value;
}

export function adaptQBankToLegacy(value) {
  const bank = validateQBankJson(value);
  const typeMap = { single: 'single_choice', multi: 'multiple_choice', tf: 'true_false', blank: 'fill_blank', short: 'short_answer', essay: 'essay' };
  const questions = bank.questions.map((q) => {
    const common = { id: q.id, type: typeMap[q.type] || q.type, chapter: q.chapter, content: [{ type: 'text', text: q.stem }], explanation: q.explain };
    if (q.type === 'single') return { ...common, options: (q.options || []).map((text, i) => ({ key: String.fromCharCode(65 + i), text })), answer: { keys: [q.answer] } };
    if (q.type === 'multi') return { ...common, options: (q.options || []).map((text, i) => ({ key: String.fromCharCode(65 + i), text })), answer: { keys: q.answer || [] } };
    if (q.type === 'tf') return { ...common, answer: { value: !!q.answer } };
    if (q.type === 'blank') return { ...common, blanks: (q.answer || []).map((answers) => ({ answers })) };
    return { ...common, answer: q.answer, referenceAnswer: q.answer };
  });
  return { schemaVersion: '2', deck: bank.deck || {}, assets: bank.assets || {}, questions };
}

export function parseQBankJson(text) {
  return adaptQBankToLegacy(JSON.parse(String(text)));
}
