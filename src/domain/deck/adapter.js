import { adaptQBankToLegacy } from './qbank-json.js';

export const V2_TYPE_MAP = Object.freeze({
  single_choice: 'singleChoice', multiple_choice: 'multipleChoice', true_false: 'trueFalse',
  fill_blank: 'fillInTheBlank', short_answer: 'shortAnswer', essay: 'essay', reading: 'reading'
});

export function cleanDeckText(value) { return String(value ?? ''); }

export function plainContent(blocks) {
  if (!Array.isArray(blocks)) return String(blocks || '');
  return blocks.map((block) => {
    if (!block || typeof block !== 'object') return '';
    if (block.type === 'text') return cleanDeckText(block.text || '');
    if (block.type === 'math') return String(block.latex || '');
    if (block.type === 'blank') return '___';
    return '';
  }).join('');
}

export function plainAnswer(value) {
  if (value == null) return '';
  if (['string', 'number', 'boolean'].includes(typeof value)) return String(value);
  if (Array.isArray(value)) return value.map(plainAnswer).filter(Boolean).join('；');
  if (typeof value === 'object') {
    if (typeof value.text === 'string') return value.text;
    if (typeof value.value === 'string' || typeof value.value === 'number') return String(value.value);
    if (Array.isArray(value.content)) return plainContent(value.content);
    return Object.entries(value).map(([key, item]) => `${key}：${plainAnswer(item)}`).join('\n');
  }
  return '';
}

export function contentPrompt(blocks) {
  if (!Array.isArray(blocks)) return '';
  return blocks.map((block) => {
    if (!block || typeof block !== 'object') return '';
    if (block.type === 'text') return cleanDeckText(block.text || '');
    if (block.type === 'math') return String(block.latex || '');
    if (block.type === 'blank') return '___';
    if (block.type === 'lineBreak') return '\n';
    return '';
  }).join('');
}

export function normalizeContent(value) {
  return Array.isArray(value)
    ? value.filter((block) => block && typeof block === 'object').map((block) => ({ ...block }))
    : [{ type: 'text', text: String(value ?? '') }];
}

export function hasLegacyObjectAnswer(deck) {
  return Boolean(deck && Array.isArray(deck.questions) && deck.questions.some((question) =>
    question && typeof question === 'object' && ['reference', 'answer'].some((key) => question[key] === '[object Object]')
  ));
}

export function adaptDeckV2(raw) {
  if (raw?.format === 'smc-qbank') raw = adaptQBankToLegacy(raw);
  if (!raw || !Array.isArray(raw.questions)) return raw;
  const schemaMajor = raw.schemaVersion == null ? '2' : String(raw.schemaVersion).split('.')[0];
  if (schemaMajor !== '2') return raw;
  const out = { meta: { ...(raw.deck || {}) }, assets: raw.assets || {} };
  raw.questions.forEach((question, index) => {
    const type = V2_TYPE_MAP[question.type];
    if (!type) return;
    const content = question.content || question.stem || '';
    const item = {
      id: question.id ?? `${String(index + 1).padStart(4, '0')}-${type}-1`,
      chapter: question.chapter, article: question.article, articleId: question.articleId,
      question: contentPrompt(content), content: normalizeContent(content),
      explanation: question.explanation, answer: question.referenceAnswer || question.answer,
      _sourceOrder: index
    };
    if (type === 'singleChoice' || type === 'multipleChoice') {
      item.options = (question.options || []).map((option) => ({
        text: plainContent(option.content || option.text || ''),
        content: normalizeContent(option.content || option.text || '')
      }));
      const keys = question.answer?.keys || [];
      item.answer = keys.map((key) => (question.options || []).findIndex((option) => option.key === key));
      if (type === 'singleChoice') item.answer = item.answer[0];
    } else if (type === 'trueFalse') {
      item.answer = !!question.answer?.value;
    } else if (type === 'fillInTheBlank') {
      item.answers = (question.blanks || []).map((blank) => Array.isArray(blank.answers) ? blank.answers.slice() : []);
    } else {
      item.answer = plainAnswer(question.referenceAnswer || question.answer || '');
    }
    (out[type] ||= []).push(item);
  });
  out.questions = raw.questions;
  return out;
}

export function parseDeckJson(text) {
  const trimmed = String(text || '').trim();
  if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) {
    throw new Error('仅支持 JSON 题库；为避免导入文件执行任意代码，.js 题库请转换为 .json。');
  }
  return adaptDeckV2(JSON.parse(trimmed));
}
