/** Search note titles and stored article markup without mutating package order. */
export function searchNotes(pack, query, limit = 20) {
  const normalized = String(query || '').trim().toLocaleLowerCase();
  if (!normalized) return [];
  return (pack?.sections || [])
    .flatMap((section) => (section.articles || []).map((article) => ({ article, section })))
    .filter(({ article }) => `${article.title} ${article.body}`.toLocaleLowerCase().includes(normalized))
    .slice(0, Math.max(0, limit));
}

/** Build a plain-text search preview while preserving a small context window. */
export function buildNotesSearchSnippet(markup, query, { maxLength = 120, context = 48 } = {}) {
  const body = String(markup || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  if (body.length <= maxLength) return body;
  const matchAt = body.toLocaleLowerCase().indexOf(String(query || '').trim().toLocaleLowerCase());
  const start = matchAt > context ? matchAt - context : 0;
  const end = start + maxLength;
  return `${start ? '…' : ''}${body.slice(start, end)}${end < body.length ? '…' : ''}`;
}
