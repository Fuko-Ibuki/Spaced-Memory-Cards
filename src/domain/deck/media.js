const IMAGE_DATA_URL = /^data:image\/(?:png|jpe?g|webp|gif|svg\+xml);base64,[a-z\d+/]+={0,2}$/i;
const AUDIO_DATA_URL = /^data:audio\/(?:mpeg|mp4|ogg|wav|webm);base64,[a-z\d+/]+={0,2}$/i;

/** Validate media URLs; remote HTTPS hosts require explicit opt-in and allowlisting. */
export function safeMediaUrl(source, kind, { allowRemote = false, allowedHosts = [], baseUrl = 'https://smc.invalid/' } = {}) {
  const value = String(source ?? '').trim();
  if (!value || !['image', 'audio'].includes(kind) || /[\u0000-\u001f\u007f]/.test(value) || value.startsWith('//') || value.startsWith('\\')) return '';
  if ((kind === 'image' ? IMAGE_DATA_URL : AUDIO_DATA_URL).test(value)) return value;
  if (/^(?:\.\.?\/|\/(?!\/)|#|\?)/.test(value) || (!value.startsWith('//') && !/^[a-z][a-z\d+.-]*:/i.test(value))) return value;
  let url;
  try { url = new URL(value, baseUrl); } catch { return ''; }
  if (url.protocol !== 'https:' || !allowRemote) return '';
  const allowed = new Set(allowedHosts.map((host) => String(host).trim().toLowerCase()).filter(Boolean));
  return allowed.has(url.hostname.toLowerCase()) ? value : '';
}
