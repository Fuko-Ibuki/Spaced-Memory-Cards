/** Small observable state container for gradual replacement of the legacy App object. */
export function createStore(initialState = {}) {
  let state = { ...initialState };
  const listeners = new Set();
  return Object.freeze({
    get: (selector = (value) => value) => selector(state),
    set: (updater) => {
      const next = typeof updater === 'function' ? updater(state) : updater;
      if (!next || typeof next !== 'object' || Array.isArray(next)) throw new TypeError('Store state must be an object');
      const previous = state;
      state = next;
      for (const listener of [...listeners]) {
        const selected = listener.selector(state);
        if (!Object.is(selected, listener.value)) {
          const old = listener.value;
          listener.value = selected;
          listener.callback(selected, old);
        }
      }
      return previous;
    },
    subscribe: (selector, callback) => {
      if (typeof callback !== 'function') throw new TypeError('Store subscriber must be a function');
      const listener = { selector: selector || ((value) => value), callback, value: (selector || ((value) => value))(state) };
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    clear: () => { listeners.clear(); }
  });
}

/** Proxy an existing mutable object into a selector store without changing identity. */
export function createStateBridge(target, onWrite = () => {}) {
  if (!target || typeof target !== 'object') throw new TypeError('Bridge target must be an object');
  const proxy = new Proxy(target, {
    set(object, key, value) { const previous = object[key]; object[key] = value; if (!Object.is(previous, value)) onWrite(key, value, previous); return true; },
    deleteProperty(object, key) { const existed = key in object; const previous = object[key]; delete object[key]; if (existed) onWrite(key, undefined, previous); return true; }
  });
  return proxy;
}
