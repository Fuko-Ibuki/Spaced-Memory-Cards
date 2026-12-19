const RESERVED_MAP_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export function finiteNumberOrZero(value) {
  return Number.isFinite(Number(value)) ? Number(value) : 0;
}

export function nonNegativeFiniteNumberOrZero(value) {
  const number = finiteNumberOrZero(value);
  return number >= 0 ? number : 0;
}

export function safeProgressMapKey(value) {
  if (value == null || !['string', 'number'].includes(typeof value)) return '';
  const key = String(value).trim();
  return key && !RESERVED_MAP_KEYS.has(key) ? key : '';
}

export function normalizeProgressIds(value) {
  return Array.isArray(value) ? [...new Set(value.map(safeProgressMapKey).filter(Boolean))] : [];
}

export function asProgressObject(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
}
