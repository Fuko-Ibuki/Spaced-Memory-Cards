/** Hash router with explicit view lifecycle and listener cleanup. */
export function createRouter({ window: win = globalThis.window, routes = {}, onNotFound = () => {} } = {}) {
  let active = null;
  const parse = () => {
    const raw = (win?.location?.hash || '#/load').replace(/^#\/?/, '');
    const [name, ...parts] = raw.split('/');
    return { name: name || 'load', params: parts.map(decodeURIComponent) };
  };
  const go = (name, ...params) => {
    const path = `#/${[name, ...params].map(encodeURIComponent).join('/')}`;
    if (win?.location) win.location.hash = path;
    return path;
  };
  const replace = (name, ...params) => {
    const path = `#/${[name, ...params].map(encodeURIComponent).join('/')}`;
    if (win?.history?.replaceState) win.history.replaceState(null, '', path);
    else if (win?.location) win.location.hash = path;
    return path;
  };
  const mount = () => {
    const route = parse();
    const component = routes[route.name];
    if (!component) { onNotFound(route); return false; }
    active?.destroy?.();
    const lifecycle = component.mount?.({ route, go });
    active = lifecycle || null;
    return true;
  };
  const start = () => { win?.addEventListener('hashchange', mount); mount(); return () => { win?.removeEventListener('hashchange', mount); active?.destroy?.(); active = null; }; };
  return Object.freeze({ go, replace, start, current: parse });
}

/** Build view components from a registry of render callbacks. */
export function createViewRegistry(views, { clear = (container) => { container.innerHTML = ''; } } = {}) {
  return Object.freeze(Object.fromEntries(Object.entries(views || {}).map(([name, render]) => [name, {
    mount({ container }) {
      clear(container);
      render(container);
      return { update: () => render(container), destroy: () => clear(container) };
    }
  }])));
}
