export const DEFAULT_TYPE_ORDER = Object.freeze(['fillInTheBlank', 'singleChoice', 'reading', 'multipleChoice', 'trueFalse', 'shortAnswer', 'essay']);
export const DEFAULT_MODES = Object.freeze(['flashcard', 'learn', 'test']);
export const DEFAULT_POINTS = Object.freeze({ fillInTheBlank: 2, singleChoice: 2, reading: 2, multipleChoice: 3, trueFalse: 1, shortAnswer: 5, essay: 10 });
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export function defaultModeSettings({ typeOrder = DEFAULT_TYPE_ORDER, pointsByType = DEFAULT_POINTS } = {}) {
  const includeTypes = Object.fromEntries(typeOrder.map((type) => [type, true]));
  const points = Object.fromEntries(typeOrder.map((type) => [type, pointsByType[type]?.defaultPoints ?? pointsByType[type] ?? 0]));
  return { shuffleQuestions: false, shuffleOptions: false, includeTypes, questionLimit: 'all', points, flashcardScope: 'due', mockExam: false, selectionMode: false, timeLimitEnabled: false, timeLimitMinutes: 15, sourceScope: 'all', chapterFilter: 'all', tfFilter: 'all' };
}
export function cloneModeSettings(state, { typeOrder = DEFAULT_TYPE_ORDER, pointsByType = DEFAULT_POINTS, maxTime = 240 } = {}) {
  const source = state || {}; const defaults = defaultModeSettings({ typeOrder, pointsByType });
  return {
    shuffleQuestions: !!source.shuffleQuestions, shuffleOptions: !!source.shuffleOptions,
    includeTypes: Object.assign({}, defaults.includeTypes, source.includeTypes || {}),
    questionLimit: source.questionLimit ?? 'all', points: Object.assign({}, defaults.points, source.points || {}),
    flashcardScope: source.flashcardScope || 'due', mockExam: !!source.mockExam,
    selectionMode: !!source.selectionMode, timeLimitEnabled: !!source.timeLimitEnabled,
    timeLimitMinutes: clamp(parseInt(source.timeLimitMinutes, 10) || 15, 1, maxTime),
    sourceScope: source.sourceScope || 'all', chapterFilter: source.chapterFilter || 'all', tfFilter: source.tfFilter || 'all'
  };
}
export function normalizeModeSettings(raw, fallback, options = {}) {
  const base = fallback || defaultModeSettings(options); const source = raw && typeof raw === 'object' ? raw : {};
  return cloneModeSettings({ ...base, ...source, includeTypes: { ...base.includeTypes, ...(source.includeTypes || {}) }, points: { ...base.points, ...(source.points || {}) } }, options);
}
export function defaultSettings(options = {}) {
  const defaults = defaultModeSettings(options); const modeSettings = {};
  (options.modes || DEFAULT_MODES).forEach((mode) => { modeSettings[mode] = cloneModeSettings(defaults, options); });
  return { ...defaults, mode: 'test', modeSettings, theme: 'light', themeMode: 'auto', uiFontSize: 'default', uiFontFamily: 'default', allowRemoteMedia:false, remoteMediaHosts:[] };
}
export function normalizeSettings(saved, options = {}) {
  const base = defaultSettings(options);
  if (!saved || typeof saved !== 'object') return base;
  const merged = { ...base, ...saved, includeTypes: { ...base.includeTypes, ...(saved.includeTypes || {}) }, points: { ...base.points, ...(saved.points || {}) } };
  const legacyProfile = normalizeModeSettings(merged, defaultModeSettings(options), options);
  const storedProfiles = saved.modeSettings && typeof saved.modeSettings === 'object' ? saved.modeSettings : {};
  const modeSettings = {};
  (options.modes || DEFAULT_MODES).forEach((mode) => { modeSettings[mode] = normalizeModeSettings(storedProfiles[mode] || legacyProfile, defaultModeSettings(options), options); });
  const mode = (options.modes || DEFAULT_MODES).includes(merged.mode) ? merged.mode : 'test';
  Object.assign(merged, cloneModeSettings(modeSettings[mode], options));
  merged.mode = mode; merged.modeSettings = modeSettings;
  merged.uiFontSize = ['small', 'default', 'large'].includes(saved.uiFontSize) ? saved.uiFontSize : 'default';
  merged.uiFontFamily = ['default', 'serif', 'sans'].includes(saved.uiFontFamily) ? saved.uiFontFamily : 'default';
  merged.allowRemoteMedia = saved.allowRemoteMedia === true;
  merged.remoteMediaHosts = [...new Set((Array.isArray(saved.remoteMediaHosts) ? saved.remoteMediaHosts : [])
    .map((host) => String(host).trim().toLowerCase()).filter((host) => /^(?=.{1,253}$)[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*$/.test(host)))];
  return merged;
}
