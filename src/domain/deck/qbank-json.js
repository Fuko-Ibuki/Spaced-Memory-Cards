/** Browser-side adapter for the canonical SMC QBank JSON format. */
const TYPE_MAP = Object.freeze({ single: 'single_choice', multi: 'multiple_choice', tf: 'true_false', blank: 'fill_blank', short: 'short_answer', essay: 'essay' });

export function validateQBankJson(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new TypeError('题库必须是 JSON 对象');
  if (value.format !== 'smc-qbank' || value.version !== 1) throw new TypeError('不支持的题库规范版本');
  if (!Array.isArray(value.questions)) throw new TypeError('题库 questions 必须是数组');
  if (value.deck != null && (!value.deck || typeof value.deck !== 'object' || Array.isArray(value.deck))) throw new TypeError('题库 deck 必须是对象');
  if (value.questions.length > 100000) throw new RangeError('题库题目数量超过上限（100000）');
  const ids = new Set();
  for (const [index, question] of value.questions.entries()) {
    if (!question || typeof question !== 'object' || Array.isArray(question)) throw new TypeError(`第 ${index + 1} 题格式无效`);
    if (typeof question.id !== 'string' || !question.id.trim() || question.id.length > 64) throw new TypeError(`第 ${index + 1} 题 id 必须是 1–64 个字符`);
    const id = question.id.trim();
    if (ids.has(id)) throw new TypeError(`题目 ID 重复：${id}`);
    ids.add(id);
    if (typeof question.type !== 'string' || typeof question.stem !== 'string') throw new TypeError(`题目 ${question.id} 缺少 type 或 stem`);
    if (!Object.hasOwn(TYPE_MAP, question.type)) throw new TypeError(`题目 ${id} 的题型暂不支持：${question.type}`);
    if (question.type === 'single' || question.type === 'multi') {
      if (!Array.isArray(question.options) || question.options.length < 2 || question.options.length > 26 || question.options.some((option) => typeof option !== 'string')) throw new TypeError(`题目 ${id} 的 options 必须是 2–26 个字符串`);
      const validKeys = new Set(question.options.map((_, optionIndex) => String.fromCharCode(65 + optionIndex)));
      const answers = question.type === 'single' ? [question.answer] : question.answer;
      if (!Array.isArray(answers) && question.type === 'multi') throw new TypeError(`题目 ${id} 的多选 answer 必须是选项键数组`);
      if (!Array.isArray(answers) || !answers.length || answers.some((answer) => typeof answer !== 'string' || !validKeys.has(answer)) || new Set(answers).size !== answers.length) throw new TypeError(`题目 ${id} 的 answer 必须引用不重复的有效选项键`);
      if (question.type === 'single' && answers.length !== 1) throw new TypeError(`题目 ${id} 的单选 answer 无效`);
    } else if (question.type === 'tf' && typeof question.answer !== 'boolean') {
      throw new TypeError(`题目 ${id} 的判断 answer 必须是布尔值`);
    } else if (question.type === 'blank' && (!Array.isArray(question.answer) || !question.answer.length || question.answer.some((answers) => !Array.isArray(answers) || !answers.length || answers.some((answer) => typeof answer !== 'string' || !answer.trim())))) {
      throw new TypeError(`题目 ${id} 的填空 answer 必须是非空字符串数组`);
    } else if ((question.type === 'short' || question.type === 'essay') && (typeof question.answer !== 'string' || !question.answer.trim())) {
      throw new TypeError(`题目 ${id} 的参考答案必须是字符串`);
    }
  }
  return value;
}

export function adaptQBankToLegacy(value) {
  const bank = validateQBankJson(value);
  const questions = bank.questions.map((q) => {
    const common = { id: q.id.trim(), type: TYPE_MAP[q.type], chapter: q.chapter, content: [{ type: 'text', text: q.stem }], explanation: q.explain };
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
