/** ESM bootstrap for incremental migration from the legacy monolith. */
export const APP_VERSION = '0.1.0';

export function startLegacyApp(doc = globalThis.document) {
  if (!doc?.head) return false;
  if (doc.querySelector('script[data-smc-legacy]')) return true;
  const script = doc.createElement('script');
  script.dataset.smcLegacy = 'true';
  script.src = new URL('../app.js?v=20261218.1', import.meta.url).href;
  script.defer = true;
  doc.head.append(script);
  return true;
}

if (typeof document !== 'undefined') startLegacyApp(document);
