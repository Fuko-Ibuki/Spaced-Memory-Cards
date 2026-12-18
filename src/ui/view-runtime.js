/** Transitional adapter; mappings are explicit and independent of DOM globals. */
export function renderLegacyView(name, container, views) {
  const render = views?.[name] || views?.load;
  if (typeof render !== 'function') throw new TypeError(`Missing renderer for view: ${name}`);
  render(container);
}

export function createViewContext({ state, actions = {}, signal } = {}) {
  return Object.freeze({ state, actions: Object.freeze({ ...actions }), signal });
}
