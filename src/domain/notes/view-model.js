/** Derive the visible note sections and grouped table of contents. */
export function buildNotesVisibleSections(pack, { sourceFilter = 'all', favoritesOnly = false, bookmarks = new Set() } = {}) {
  const sections = (pack?.sections || [])
    .filter((section) => {
      const subject = String(section.sourceSubject || pack.subject || '').trim();
      const key = section.sourceKey || (subject ? `subject:${subject}` : `file:${(section.sourceLabel || section.sourceName || '').replace(/\.html?$/i, '')}`);
      return sourceFilter === 'all' || key === sourceFilter;
    })
    .map((section) => ({ ...section, articles: [...(section.articles || [])].filter((article) => !favoritesOnly || bookmarks.has(article.id)) }))
    .filter((section) => section.articles.length > 0);
  const groups = [];
  for (const section of sections) {
    const title = section.chapterTitle || '笔记';
    let group = groups.find((item) => item.title === title);
    if (!group) { group = { title, sections: [] }; groups.push(group); }
    group.sections.push(section);
  }
  return { sections, groups };
}

/** Toggle one stable note ID in a bookmark set and return its new state. */
export function toggleNoteBookmark(bookmarks, id) {
  if (!(bookmarks instanceof Set) || !id) return false;
  if (bookmarks.has(id)) bookmarks.delete(id);
  else bookmarks.add(id);
  return bookmarks.has(id);
}
