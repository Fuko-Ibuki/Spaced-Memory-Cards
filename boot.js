(function bootstrapDocument() {
  'use strict';
  var root = document.documentElement;
  var saved = {};
  var remoteHosts = [];
  try {
    saved = JSON.parse(localStorage.getItem('settings') || '{}') || {};
    var candidateHosts = Array.isArray(saved.remoteMediaHosts) ? saved.remoteMediaHosts : [];
    remoteHosts = saved.allowRemoteMedia === true ? candidateHosts.map(function (host) {
      return String(host).trim().toLowerCase();
    }).filter(function (host) {
      return /^(?=.{1,253}$)[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*$/.test(host);
    }) : [];
  } catch (error) {}

  var remoteSources = remoteHosts.map(function (host) { return 'https://' + host; });
  var policy = [
    "default-src 'none'",
    "script-src 'self'",
    "style-src 'self'",
    "style-src-attr 'unsafe-inline'",
    "img-src 'self' data: blob:" + (remoteSources.length ? ' ' + remoteSources.join(' ') : ''),
    "font-src 'self'",
    "media-src 'self' data: blob:" + (remoteSources.length ? ' ' + remoteSources.join(' ') : ''),
    "connect-src 'self'" + (remoteSources.length ? ' ' + remoteSources.join(' ') : ''),
    "worker-src 'self'",
    "manifest-src 'self'",
    "frame-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'none'"
  ].join('; ');
  var csp = document.createElement('meta');
  csp.httpEquiv = 'Content-Security-Policy';
  csp.content = policy;
  document.head.insertBefore(csp, document.currentScript.nextSibling);

  try {
    var cached = JSON.parse(localStorage.getItem('smc-typography') || 'null');
    var settings = cached || saved;
    var family = ['default', 'serif', 'sans'].includes(settings && settings.uiFontFamily) ? settings.uiFontFamily : 'default';
    var size = ['small', 'default', 'large'].includes(settings && settings.uiFontSize) ? settings.uiFontSize : 'default';
    root.dataset.fontFamily = family;
    root.dataset.fontSize = size;
    var mode = settings && settings.themeMode;
    var theme = mode === 'light' || mode === 'dark' ? mode : (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    root.dataset.theme = theme;
  } catch (error) {
    root.dataset.theme = 'light';
    root.dataset.fontFamily = 'default';
    root.dataset.fontSize = 'default';
  }

  var ready = false;
  var errorPanel;
  var timer = window.setTimeout(function () {
    if (ready) return;
    root.classList.remove('app-booting');
    if (!errorPanel) return;
    errorPanel.hidden = false;
  }, 5000);
  document.addEventListener('smc:ready', function () {
    ready = true;
    window.clearTimeout(timer);
    root.classList.remove('app-booting');
    if (errorPanel) errorPanel.hidden = true;
  }, { once:true });

  document.addEventListener('DOMContentLoaded', function () {
    errorPanel = document.getElementById('boot-error-panel');
    if (!errorPanel) return;
    errorPanel.querySelector('[data-boot-reload]')?.addEventListener('click', function () { window.location.reload(); });
    errorPanel.querySelector('[data-boot-clear-cache]')?.addEventListener('click', async function () {
      if (window.caches) {
        var keys = await window.caches.keys();
        await Promise.all(keys.map(function (key) { return window.caches.delete(key); }));
      }
      window.location.reload();
    });
    errorPanel.querySelector('[data-boot-export]')?.addEventListener('click', function () {
      var backup = {};
      for (var index = 0; index < localStorage.length; index += 1) {
        var key = localStorage.key(index);
        backup[key] = localStorage.getItem(key);
      }
      var blob = new Blob([JSON.stringify({ type:'smc-local-backup', exportedAt:Date.now(), data:backup }, null, 2)], { type:'application/json' });
      var link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = 'SpacedMemoryCards_启动备份.json';
      link.click();
      URL.revokeObjectURL(link.href);
    });
  }, { once:true });
}());
