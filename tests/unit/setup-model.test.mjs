import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSetupModel } from '../../src/ui/setup-model.js';
import { renderSetupView } from '../../src/ui/setup-view.js';

const deck = {
  id: 'deck-a', totalQuestions: 12,
  questions: [
    { uid: 'a', type: 'single', chapter: 'I', source: 'main' },
    { uid: 'b', type: 'trueFalse', chapter: 'II', source: 'review' },
    { uid: 'c', type: 'single', chapter: 'I', source: 'review' },
  ],
};
const deps = {
  typeOrder: ['single', 'trueFalse'],
  getChapters: (value) => [...new Set(value.questions.map((q) => q.chapter))],
  matchesChapter: (q, settings) => settings.chapterFilter === 'all' || q.chapter === settings.chapterFilter,
  matchesSourceScope: (q, settings) => settings.sourceScope === 'all' || q.source === settings.sourceScope,
  clamp: (value, min, max) => Math.max(min, Math.min(max, value)),
};

test('setup model derives scope, type groups and clamps stale settings', () => {
  const settings = { chapterFilter: 'missing', sourceScope: 'review', questionLimit: 999, timeLimitMinutes: 300 };
  const model = buildSetupModel({ deck, settings, ...deps });
  assert.equal(settings.chapterFilter, 'all');
  assert.equal(settings.questionLimit, 12);
  assert.deepEqual(model.presentTypes, ['single', 'trueFalse']);
  assert.equal(model.scopedQuestions.length, 2);
  assert.equal(model.questionsByType.single.length, 1);
  assert.equal(model.timeLimitMinutes, 240);
  assert.equal(model.timeLimitCustomActive, true);
});

test('setup model applies chapter and source filters consistently', () => {
  const settings = { chapterFilter: 'I', sourceScope: 'review', questionLimit: 'all', timeLimitMinutes: 30 };
  const model = buildSetupModel({ deck, settings, ...deps });
  assert.deepEqual(model.scopedQuestions.map((q) => q.uid), ['c']);
  assert.deepEqual(model.presentTypes, ['single']);
  assert.deepEqual(model.quickQuantities, [10]);
  assert.equal(model.customQuantity, '');
  assert.equal(model.timeLimitCustomActive, false);
});

test('setup view renders and binds its controls with injected context', () => {
  const handlers = {};
  const container = {
    className: '', innerHTML: '',
    querySelectorAll: () => [],
    querySelector: () => null,
  };
  const nodes = new Map();
  for (const id of ['swap-deck-btn','browse-deck-btn','start-btn','adv-head','adv-body']) {
    nodes.set(id, { onclick: null, classList: { contains: () => false, toggle() {} }, setAttribute() {}, querySelector: () => null });
  }
  const document = { getElementById: (id) => nodes.get(id) || null };
  const settings = {
    mode: 'learn', chapterFilter: 'all', sourceScope: 'all', includeTypes: { single: true, trueFalse: true },
    questionLimit: 'all', points: { single: 1, trueFalse: 1 }, timeLimitMinutes: 15,
    shuffleQuestions: false, shuffleOptions: false, selectionMode: false, timeLimitEnabled: false,
    mockExam: false, tfFilter: 'all', flashcardScope: 'all',
  };
  const ctx = {
    App: { deck: { ...deck, meta: { title: 'Demo', description: '' }, byType: { single: [deck.questions[0]], trueFalse: [deck.questions[1]] } }, settings, srs: {}, localDecks: [] },
    Utils: { escapeHtml: String, clamp: deps.clamp, fmtScore: String },
    TYPE_ORDER: deps.typeOrder, MODE_INFO: { learn: {}, flashcard: {}, test: {} }, QuestionTypes: { single: { label:'单选', defaultPoints:1 }, trueFalse: { label:'判断', defaultPoints:1 } },
    TIME_LIMIT_MAX_MINUTES: 240, ...deps,
    planMockExam: () => null, computeSelectedQuestions: () => deck.questions,
    dueCount: () => 0, tfPolarityCountsFromQuestions: () => ({ trueCount:0, falseCount:0, total:0 }),
    getDeckUidSet: () => new Set(), hasRelatedNotesForDeck: () => false,
    ensureSetupCollapse: () => ({ range:false, answer:false, advanced:false }), setMobileSetupCollapse() {},
    setAdvancedOpen() {}, switchLearningMode() {}, saveSettings() {}, render() {}, startSession() {},
    Store: { setJSON() {} }, STORAGE_KEYS: { currentView: 'currentView' }, document, window: { matchMedia: () => ({ matches:false }) },
  };
  renderSetupView(container, ctx);
  assert.match(container.innerHTML, /setup-container/);
  assert.match(container.innerHTML, /开始学习/);
  assert.equal(typeof nodes.get('start-btn').onclick, 'function');
});
