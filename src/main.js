/** ESM entrypoint; legacy views remain mounted until their modules are migrated. */
export const APP_VERSION = '0.1.0';

export async function startApp(win = globalThis.window, doc = globalThis.document) {
  if (!win || !doc) return false;
  const srs = await import('./domain/srs/schedule.js');
  const grading = await import('./domain/grading/fill-blanks.js');
  const storage = await import('./core/storage.js');
  const notes = await import('./domain/notes/identity.js');
  const selection = await import('./domain/deck/selection.js');
  const deck = await import('./domain/deck/normalize.js');
  const session = await import('./domain/session/lifecycle.js');
  const router = await import('./core/router.js');
  const store = await import('./core/store.js');
  const settings = await import('./core/settings.js');
  const progress = await import('./core/progress.js');
  const viewRuntime = await import('./ui/view-runtime.js');
  const views = await import('./ui/views.js');
  const loadView = await import('./ui/load-view.js');
  win.SMC_SRS = srs;
  win.SMC_GRADING = grading;
  win.SMC_STORAGE = storage;
  win.SMC_NOTES = notes;
  win.SMC_SELECTION = selection;
  win.SMC_DECK = deck;
  win.SMC_SESSION = session;
  win.SMC_CORE = { ...router, ...store, ...settings, ...progress, ...viewRuntime };
  win.SMC_VIEWS = views;
  views.registerView('load', (container) => loadView.renderLoadView(container, win.SMC_VIEW_CONTEXT || {}));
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
