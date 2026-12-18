import test from 'node:test';
import assert from 'node:assert/strict';
import { APP_VERSION, startApp } from '../../src/main.js';

test('ESM bootstrap exports version and safely injects the legacy runtime once', async () => {
  assert.equal(APP_VERSION, '0.1.0');
  assert.equal(await startApp(undefined, undefined), false);
  const listeners = {};
  const scripts = [];
  const doc = {
    querySelector: () => scripts.length ? scripts[0] : null,
    createElement: () => ({ dataset: {}, addEventListener: (name, callback) => { listeners[name] = callback; } }),
    body: { append: (script) => scripts.push(script) },
    documentElement: { classList: { removed: false, remove(name) { this.removed = name; } } }
  };
  const win = {};
  assert.equal(await startApp(win, doc), true);
  assert.equal(scripts.length, 1);
  assert.equal(win.SMC_SRS.SRS_INTERVAL_DAYS.length, 8);
  assert.equal(typeof win.SMC_GRADING.gradeFillBlankParts, 'function');
  assert.equal(typeof win.SMC_ARCHIVE.makeStoredZip, 'function');
  assert.equal(typeof win.SMC_STATS.renderSparkline, 'function');
  assert.equal(typeof win.SMC_STATS.renderTypeBarChart, 'function');
  assert.equal(typeof win.SMC_PROGRESS.aggregateByType, 'function');
  assert.equal(typeof win.SMC_DECK.mergeDeckRegistry, 'function');
  assert.equal(typeof win.SMC_DECK.safeMediaUrl, 'function');
  assert.equal(typeof win.SMC_PROGRESS.deriveProgressTotals, 'function');
  assert.equal(typeof win.SMC_PROGRESS.deriveWrongBookFromSessions, 'function');
  assert.equal(typeof win.SMC_PROGRESS.normalizeNotebookMap, 'function');
  assert.equal(typeof win.SMC_PROGRESS.sanitizeProgressForExport, 'function');
  assert.equal(typeof win.SMC_PROGRESS.mergeSessionHistory, 'function');
  assert.equal(typeof win.SMC_PROGRESS.mergeNotebookMaps, 'function');
  assert.equal(typeof win.SMC_PROGRESS.mergeCardAnnotations, 'function');
  assert.equal(typeof win.SMC_PROGRESS.recomputeStreakFromSessions, 'function');
  assert.equal(typeof win.SMC_NOTES.buildNotesVisibleSections, 'function');
  assert.equal(typeof win.SMC_NOTES.renderNotesToc, 'function');
  assert.equal(typeof win.SMC_NOTES.renderNotesSections, 'function');
  assert.equal(typeof win.SMC_NOTES.toggleNoteBookmark, 'function');
  assert.equal(typeof win.SMC_NOTES.buildNotesPageModel, 'function');
  assert.equal(typeof win.SMC_NOTES.sanitizeNoteHtml, 'function');
  assert.equal(typeof win.SMC_NOTES.safeNoteUrl, 'function');
  assert.equal(typeof win.SMC_NOTES.bindNotesBookmarkControl, 'function');
  assert.equal(typeof win.SMC_NOTES.renderNotesFilterMenu, 'function');
  assert.equal(typeof win.SMC_NOTES.renderNotesMoreMenu, 'function');
  assert.equal(typeof win.SMC_NOTES.bindNotesFilterControls, 'function');
  assert.equal(typeof win.SMC_NOTES.renderNotesPage, 'function');
  assert.equal(typeof win.SMC_NOTES.bindNotesImageZoom, 'function');
  assert.equal(typeof win.SMC_NOTES.createNotesScrollController, 'function');
  assert.equal(typeof win.SMC_NOTES.bindNotesMoreMenu, 'function');
  assert.equal(typeof win.SMC_NOTES.bindNotesBackToTop, 'function');
  assert.equal(typeof win.SMC_NOTES.bindNotesTocControls, 'function');
  assert.equal(typeof win.SMC_NOTES.bindNotesTocNavigation, 'function');
  assert.equal(typeof win.SMC_NOTES.buildNotesCalendar, 'function');
  assert.equal(typeof win.SMC_NOTES.bindNotesCalendarButton, 'function');
  assert.equal(typeof win.SMC_NOTES.showNotesCalendar, 'function');
  assert.equal(typeof win.SMC_NOTES.getNotesReadingDate, 'function');
  assert.equal(typeof win.SMC_NOTES.getNotesCalendarDateKey, 'function');
  assert.equal(typeof win.SMC_NOTES.bindNotesHighlightControls, 'function');
  assert.equal(typeof win.SMC_NOTES.bindNotesHeadingClearance, 'function');
  assert.equal(typeof win.SMC_NOTES.updateNotesHeadingClearance, 'function');
  assert.equal(typeof win.SMC_NOTES.getNoteRangeAtTextOffset, 'function');
  assert.equal(typeof win.SMC_NOTES.restoreNotesHighlights, 'function');
  assert.equal(typeof win.SMC_NOTES.applyNoteHighlight, 'function');
  assert.equal(typeof win.SMC_NOTES.toggleNoteHighlightSelection, 'function');
  assert.equal(typeof win.SMC_NOTES.toggleNotesBookmark, 'function');
  assert.equal(typeof win.SMC_NOTES.clearPendingNotesTocBookmarks, 'function');
  assert.equal(typeof win.SMC_NOTES.bindNotesPageDrop, 'function');
  assert.equal(typeof win.SMC_NOTES.highlightNoteSearchMatch, 'function');
  assert.equal(typeof win.SMC_NOTES.bindNotesImport, 'function');
  assert.equal(typeof win.SMC_NOTES.searchNotes, 'function');
  assert.equal(typeof win.SMC_NOTES.buildNotesSearchSnippet, 'function');
  assert.equal(typeof win.SMC_NOTES.openNotesSearchModal, 'function');
  assert.equal(typeof win.SMC_NOTES.openNotesFilterModal, 'function');
  assert.deepEqual(win.SMC_VIEWS.listViews(), ['load','setup','browse','grading','report','quiz','settings','stats','record','notes']);
  listeners.load();
  assert.equal(doc.documentElement.classList.removed, 'app-booting');
  assert.equal(await startApp(win, doc), true);
  assert.equal(scripts.length, 1);
});
