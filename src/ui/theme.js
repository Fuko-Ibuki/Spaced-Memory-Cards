export function systemPrefersDark(windowRef = globalThis.window) {
  return Boolean(windowRef?.matchMedia?.('(prefers-color-scheme: dark)').matches);
}

export function currentTheme(settings = {}, prefersDark = systemPrefersDark()) {
  const mode = settings.themeMode || 'auto';
  return mode === 'auto' ? (prefersDark ? 'dark' : 'light') : settings.theme || 'light';
}

export function applyTypography(settings = {}, documentRef = globalThis.document) {
  const root = documentRef?.documentElement;
  if (!root) return;
  const size = ['small', 'default', 'large'].includes(settings.uiFontSize) ? settings.uiFontSize : 'default';
  const family = ['default', 'serif', 'sans'].includes(settings.uiFontFamily) ? settings.uiFontFamily : 'default';
  if (root.getAttribute('data-font-size') !== size) root.setAttribute('data-font-size', size);
  if (root.getAttribute('data-font-family') !== family) root.setAttribute('data-font-family', family);
}

export function applyTheme(settings = {}, { document: documentRef = globalThis.document, window: windowRef = globalThis.window } = {}) {
  const theme = currentTheme(settings, systemPrefersDark(windowRef));
  documentRef?.documentElement?.setAttribute('data-theme', theme);
  applyTypography(settings, documentRef);
  return theme;
}

export async function waitForInitialTypography(settings = {}, documentRef = globalThis.document, setTimer = setTimeout) {
  const fonts = documentRef?.fonts;
  if (!fonts?.load) return;
  const family = settings.uiFontFamily || 'default';
  const faces = family === 'serif'
    ? ['400 16px "SMC FZ New Book"', '400 16px "SMC Minion"']
    : ['400 16px "SMC HY QiHei"', '400 16px "SMC SF Pro"'];
  if (faces.every((face) => fonts.check(face, '中文Aa'))) return;
  await Promise.race([
    Promise.all(faces.map((face) => fonts.load(face, '中文Aa'))),
    new Promise((resolve) => setTimer(resolve, 120))
  ]);
}

export function themeIcon(settings = {}) {
  const mode = settings.themeMode || 'auto';
  if (mode === 'auto') return '<svg width="16" height="16" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 3.5a8.5 8.5 0 000 17z" fill="currentColor"/></svg>';
  if (settings.theme === 'dark') return '<svg width="16" height="16" viewBox="0 0 24 24"><path d="M20.2 14.7A8.7 8.7 0 019.3 3.8a8.7 8.7 0 1010.9 10.9z" fill="currentColor"/></svg>';
  return '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><circle cx="12" cy="12" r="4.3"/><path d="M12 2.8v2.4M12 18.8v2.4M4.3 4.3l1.7 1.7M18 18l1.7 1.7M2.8 12h2.4M18.8 12h2.4M4.3 19.7L6 18M18 6l1.7-1.7"/></svg>';
}

export function themeTitle(settings = {}) {
  const mode = settings.themeMode || 'auto';
  if (mode === 'auto') return '深色模式：跟随系统，点击可切换为反向的手动模式';
  return settings.theme === 'dark' ? '深色模式：已手动开启，点击恢复跟随系统' : '深色模式：已手动关闭，点击恢复跟随系统';
}
