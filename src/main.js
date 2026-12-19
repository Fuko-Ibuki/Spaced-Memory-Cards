/** ESM entrypoint; legacy views remain mounted until their modules are migrated. */
export const APP_VERSION = '0.1.0';

export async function startApp(win = globalThis.window, doc = globalThis.document) {
  if (!win || !doc) return false;
  const srs = await import('./domain/srs/schedule.js');
  const grading = await import('./domain/grading/fill-blanks.js');
  const storage = await import('./core/storage.js');
  const archive = await import('./core/zip.js');
  const notes = await import('./domain/notes/identity.js');
  const notesSanitizer = await import('./domain/notes/sanitizer.js');
  const notesViewModel = await import('./domain/notes/view-model.js');
  const noteSearch = await import('./domain/notes/search.js');
  const selection = await import('./domain/deck/selection.js');
  const deck = await import('./domain/deck/normalize.js');
  const deckAdapter = await import('./domain/deck/adapter.js');
  const deckRegistry = await import('./domain/deck/registry.js');
  const deckMedia = await import('./domain/deck/media.js');
  const session = await import('./domain/session/lifecycle.js');
  const sessionTiming = await import('./domain/session/timing.js');
  const router = await import('./core/router.js');
  const store = await import('./core/store.js');
  const settings = await import('./core/settings.js');
  const progress = await import('./core/progress.js');
  const progressCollections = await import('./domain/progress/collections.js');
  const progressStatistics = await import('./domain/progress/statistics.js');
  const progressHistory = await import('./domain/progress/history.js');
  const progressStreak = await import('./domain/progress/streak.js');
  const progressExport = await import('./domain/progress/export.js');
  const viewRuntime = await import('./ui/view-runtime.js');
  const views = await import('./ui/views.js');
  const loadView = await import('./ui/load-view.js');
  const setupModel = await import('./ui/setup-model.js');
  const setupView = await import('./ui/setup-view.js');
  const theme = await import('./ui/theme.js');
  const browseView = await import('./ui/browse-view.js');
  const gradingView = await import('./ui/grading-view.js');
  const reportView = await import('./ui/report-view.js');
  const notesView = await import('./ui/notes-view.js');
  const quizView = await import('./ui/quiz-view.js');
  const settingsView = await import('./ui/settings-view.js');
  const statsView = await import('./ui/stats-view.js');
  const recordView = await import('./ui/record-view.js');
  win.SMC_SRS = srs;
  win.SMC_GRADING = grading;
  win.SMC_STORAGE = storage;
  win.SMC_ARCHIVE = archive;
  win.SMC_NOTES = { ...notes, ...notesSanitizer, ...notesViewModel, ...noteSearch, renderNotesToc: notesView.renderNotesToc, renderNotesSections: notesView.renderNotesSections, renderNotesPage: notesView.renderNotesPage, bindNotesBookmarkControl: notesView.bindNotesBookmarkControl, renderNotesFilterMenu: notesView.renderNotesFilterMenu, renderNotesMoreMenu: notesView.renderNotesMoreMenu, bindNotesFilterControls: notesView.bindNotesFilterControls, bindNotesMoreMenu: notesView.bindNotesMoreMenu, bindNotesBackToTop: notesView.bindNotesBackToTop, bindNotesTocControls: notesView.bindNotesTocControls, bindNotesTocNavigation: notesView.bindNotesTocNavigation, bindNotesHeadingClearance: notesView.bindNotesHeadingClearance, updateNotesHeadingClearance: notesView.updateNotesHeadingClearance, buildNotesCalendar: notesView.buildNotesCalendar, getNotesCalendarDateKey: notesView.getNotesCalendarDateKey, bindNotesCalendarButton: notesView.bindNotesCalendarButton, showNotesCalendar: notesView.showNotesCalendar, getNotesReadingDate: notesView.getNotesReadingDate, bindNotesHighlightControls: notesView.bindNotesHighlightControls, restoreNotesHighlights: notesView.restoreNotesHighlights, applyNoteHighlight: notesView.applyNoteHighlight, toggleNoteHighlightSelection: notesView.toggleNoteHighlightSelection, clearPendingNotesTocBookmarks: notesView.clearPendingNotesTocBookmarks, toggleNotesBookmark: notesView.toggleNotesBookmark, bindNotesPageDrop: notesView.bindNotesPageDrop, bindNotesImport: notesView.bindNotesImport, openNotesSearchModal: notesView.openNotesSearchModal, openNotesFilterModal: notesView.openNotesFilterModal, highlightNoteSearchMatch: notesView.highlightNoteSearchMatch, getNoteRangeAtTextOffset: notesView.getNoteRangeAtTextOffset, getNoteTextOffset: notesView.getNoteTextOffset, getNoteSelectedTextLength: notesView.getNoteSelectedTextLength, bindNotesImageZoom: notesView.bindNotesImageZoom, createNotesScrollController: notesView.createNotesScrollController };
  win.SMC_SELECTION = selection;
  win.SMC_DECK = { ...deck, ...deckAdapter, ...deckRegistry, ...deckMedia };
  win.SMC_SESSION = { ...session, ...sessionTiming };
  win.SMC_CORE = { ...router, ...store, ...settings, ...progress, ...progressCollections, ...viewRuntime, ...setupModel };
  win.SMC_PROGRESS = { ...progressStatistics, ...progressHistory, ...progressStreak, ...progressExport };
  win.SMC_STATS = statsView;
  win.SMC_VIEWS = views;
  win.SMC_THEME = theme;
  views.registerView('load', (container) => loadView.renderLoadView(container, win.SMC_VIEW_CONTEXT || {}));
  views.registerView('setup', (container) => setupView.renderSetupView(container, win.SMC_VIEW_CONTEXT || {}));
  views.registerView('browse', (container) => browseView.renderBrowseView(container, win.SMC_VIEW_CONTEXT || {}));
  views.registerView('grading', (container) => gradingView.renderGradingView(container, win.SMC_VIEW_CONTEXT || {}));
  views.registerView('report', (container) => reportView.renderReportView(container, win.SMC_VIEW_CONTEXT || {}));
  views.registerView('quiz', (container) => quizView.renderQuizView(container, win.SMC_VIEW_CONTEXT || {}));
  views.registerView('settings', (container) => settingsView.renderSettingsView(container, win.SMC_VIEW_CONTEXT || {}));
  views.registerView('stats', (container) => statsView.renderStatsView(container, win.SMC_VIEW_CONTEXT || {}));
  views.registerView('record', (container) => recordView.renderRecordDetailView(container, win.SMC_VIEW_CONTEXT || {}));
  views.registerView('notes', (container) => notesView.renderNotesView(container, win.SMC_VIEW_CONTEXT || {}));
  if (!doc.querySelector('script[data-smc-legacy]')) {
    const script = doc.createElement('script');
    script.dataset.smcLegacy = 'true';
    script.src = new URL('../app.js?v=20261218.3', import.meta.url).href;
    script.defer = true;
    doc.body.append(script);
    script.addEventListener('load', () => doc.documentElement.classList.remove('app-booting'), { once: true });
    script.addEventListener('error', () => doc.documentElement.classList.remove('app-booting'), { once: true });
  }
  return true;
}

if (typeof window !== 'undefined' && typeof document !== 'undefined') await startApp(window, document);
