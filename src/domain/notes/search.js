const isRecord = (value) => value && typeof value === 'object' && !Array.isArray(value);
const boundedInteger = (value, fallback, maximum = 10000) => {
  let number;
  try { number = Number(value); } catch { return fallback; }
  return Number.isFinite(number) ? Math.min(maximum, Math.max(0, Math.floor(number))) : fallback;
};

/** Search note titles and stored article markup without mutating package order. */
export function searchNotes(pack, query, limit = 20) {
  const normalized = String(query ?? '').trim().toLocaleLowerCase();
  if (!normalized) return [];
  const count = boundedInteger(limit, 20);
  if (!count || !Array.isArray(pack?.sections)) return [];
  return pack.sections.filter(isRecord)
    .flatMap((section) => (Array.isArray(section.articles) ? section.articles.filter(isRecord) : []).map((article) => ({ article, section })))
    .filter(({ article }) => `${article.title ?? ''} ${article.body ?? ''}`.toLocaleLowerCase().includes(normalized))
    .slice(0, count);
}

/** Build a plain-text search preview while preserving a small context window. */
export function buildNotesSearchSnippet(markup, query, options = {}) {
  const { maxLength = 120, context = 48 } = isRecord(options) ? options : {};
  const body = String(markup || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  const limit = boundedInteger(maxLength, 120);
  const contextLength = boundedInteger(context, 48);
  if (body.length <= limit) return body;
  if (!limit) return '';
  const matchAt = body.toLocaleLowerCase().indexOf(String(query ?? '').trim().toLocaleLowerCase());
  const start = matchAt > contextLength ? matchAt - contextLength : 0;
  const end = Math.min(body.length, start + limit);
  return `${start ? '…' : ''}${body.slice(start, end)}${end < body.length ? '…' : ''}`;
}
