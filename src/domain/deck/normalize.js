const DEFAULT_TYPES = ['fillInTheBlank', 'singleChoice', 'reading', 'multipleChoice', 'trueFalse', 'shortAnswer', 'essay'];

export function deckFingerprint(meta = {}, questions = []) {
  const signature = questions.map((question) => {
    const options = question.options ? question.options.map((option) => `${option.text}:${option.correct ? '1' : '0'}`).join('~') : '';
    const answers = question.answers ? question.answers.join('~') : '';
    return [question.type, question.rawId, question.chapter, question.question, options, question.answer ?? '', answers, question.reference || ''].join('::');
  }).join('||');
  return [meta.title || 'untitled', meta.version || '', questions.length, signature].join('::');
}

export function normalizeDeck(raw, { typeOrder = DEFAULT_TYPES, questionTypes = {}, adapt = (value) => value, cleanText = (value) => String(value ?? ''), plainAnswer = (value) => String(value ?? ''), normalizeContent = (value) => value, contentPrompt = () => '', resolveChoice = (options, answer) => Number(answer), answerList = (options, answer) => Array.isArray(answer) ? answer : [answer], hash = (value) => value, filename = '未命名题库', now = Date.now } = {}) {
  const source = adapt(raw?.data && typeof raw.data === 'object' ? raw.data : raw);
  if (!source || typeof source !== 'object') throw new Error('数据格式无法识别：既不是题库对象，也不是标准模块导出。');
  if (!typeOrder.some((type) => Array.isArray(source[type]) && source[type].length)) throw new Error('未在文件中找到任何题目数组。');
  const questions = []; const byType = {}; const skipped = []; const seenUids = new Set();
  for (const type of typeOrder) {
    byType[type] = [];
    for (const [index, item] of (Array.isArray(source[type]) ? source[type] : []).entries()) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) { skipped.push(`${type}-${index}:题目记录格式无效`); continue; }
      const rawId = item.id != null ? item.id : index;
      if (!['string', 'number'].includes(typeof rawId) || (typeof rawId === 'number' && !Number.isFinite(rawId))) { skipped.push(`${type}-${index}:题目 ID 格式无效`); continue; }
      const normalizedId = String(rawId).trim() || String(index);
      const uid = `${type}-${normalizedId}`;
      if (seenUids.has(uid)) { skipped.push(`${uid}:题目 ID 重复`); continue; }
      const question = {
        uid, rawId, type, chapter: String(item.chapter || '').trim(),
        question: cleanText(item.question || (Array.isArray(item.content) ? contentPrompt(item.content) : '') || item.prompt || item.title || '').trim(),
        content: Array.isArray(item.content) ? item.content : null,
        explanation: item.explanation ? normalizeContent(item.explanation) : null,
        _sourceOrder: Number.isFinite(Number(item._sourceOrder)) ? Number(item._sourceOrder) : questions.length,
        objective: questionTypes[type]?.objective ?? false
      };
      if (!question.question) { skipped.push(`${uid}:题目为空`); continue; }
      if (type === 'singleChoice' || type === 'reading') {
        if (!Array.isArray(item.options) || !item.options.length) { skipped.push(`${uid}:缺少选项`); continue; }
        if (type === 'reading') { question.readingArticle = cleanText(item.article || item.passage || item.reading || item.text || '').trim(); question.readingId = String(item.articleId || item.passageId || question.readingArticle || uid); }
        const answerIndex = resolveChoice(item.options, item.answer);
        question.options = item.options.map((option, i) => ({ text: cleanText(option && typeof option === 'object' ? option.text : option), content: option && typeof option === 'object' && Array.isArray(option.content) ? option.content : null, correct: i === answerIndex }));
        if (!question.options.some((option) => option.correct)) { skipped.push(`${uid}:未找到匹配的正确选项`); continue; }
      } else if (type === 'multipleChoice') {
        if (!Array.isArray(item.options) || !item.options.length) { skipped.push(`${uid}:缺少选项`); continue; }
        const correct = new Set(answerList(item.options, item.answer).map((answer) => resolveChoice(item.options, answer)).filter((i) => i >= 0));
        question.options = item.options.map((option, i) => ({ text: cleanText(option && typeof option === 'object' ? option.text : option), content: option && typeof option === 'object' && Array.isArray(option.content) ? option.content : null, correct: correct.has(i) }));
        if (!question.options.some((option) => option.correct)) { skipped.push(`${uid}:未找到匹配的正确选项`); continue; }
      } else if (type === 'trueFalse') {
        if (typeof item.answer !== 'boolean') { skipped.push(`${uid}:answer 不是布尔值`); continue; }
        question.answer = item.answer;
      } else if (type === 'fillInTheBlank') {
        if (!Array.isArray(item.answers) || !item.answers.length) { skipped.push(`${uid}:缺少 answers 数组`); continue; }
        question.answers = item.answers.map(String); question.blankCount = (question.question.match(/_{2,}/g) || []).length || 1;
      } else {
        question.reference = plainAnswer(item.answer).trim();
        if (!question.reference) { skipped.push(`${uid}:缺少参考答案`); continue; }
      }
      seenUids.add(uid);
      questions.push(question); byType[type].push(question);
    }
  }
  if (!questions.length) throw new Error(`题库解析后没有任何有效题目。跳过详情：\n${skipped.join('\n')}`);
  questions.sort((a, b) => a._sourceOrder - b._sourceOrder);
  const sourceMeta = source.meta && typeof source.meta === 'object' ? source.meta : {};
  const meta = { title: filename || '未命名题库', subject: '', description: '', version: '', ...sourceMeta };
  if (!sourceMeta.title) meta.title = (filename || '未命名题库').replace(/\.(js|json)$/i, '');
  const id = String(sourceMeta.id || source.id || '').trim() || hash(deckFingerprint(meta, questions));
  return { id, meta, assets: source.assets && typeof source.assets === 'object' ? source.assets : {}, questions, byType, totalQuestions: questions.length, skipped, loadedAt: now() };
}
