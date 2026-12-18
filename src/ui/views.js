const renderers = new Map();
const fallbackRenderer = (viewName, container) => {
  container.className = 'view-pad';
  container.innerHTML = `<section class="center-col"><h2>${escapeText(viewName)}</h2><p>该页面正在切换至独立视图模块。</p></section>`;
};
function escapeText(value) { return String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]); }

export function registerView(name, renderer) {
  if (typeof name !== 'string' || !name || typeof renderer !== 'function') throw new TypeError('A view name and renderer are required');
  renderers.set(name, renderer);
  return () => renderers.delete(name);
}

export function render(name, container) {
  const renderer = renderers.get(name);
  if (!renderer) return false;
  renderer(container);
  return true;
}

export function renderView(name, container) {
  if (!render(name, container)) fallbackRenderer(name, container);
}

export function listViews() { return [...renderers.keys()]; }
