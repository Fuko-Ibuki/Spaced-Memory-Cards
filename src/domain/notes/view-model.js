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

/** Apply the notes page's complete user filter set while preserving source order. */
export function filterNotesSections(sections, { subject = 'all', types = 'all', bookmarked = false, query = '', bookmarks = new Set() } = {}) {
  const selectedTypes = types === 'all' || types == null ? null : new Set(Array.isArray(types) ? types : [types]);
  const normalizedQuery = String(query || '').trim().toLocaleLowerCase();
  return (sections || []).map((section) => {
    const sectionSubject = String(section.sourceSubject || '').trim();
    if (subject !== 'all' && sectionSubject !== String(subject).trim()) return null;
    const articles = (section.articles || []).filter((article) => {
      if (selectedTypes && !selectedTypes.has(article.type || 'concept')) return false;
      if (bookmarked && !bookmarks.has(article.id)) return false;
      return true;
    });
    return articles.length ? { ...section, articles } : null;
  }).filter(Boolean);
}

/** Toggle one stable note ID in a bookmark set and return its new state. */
export function toggleNoteBookmark(bookmarks, id) {
  if (!(bookmarks instanceof Set) || !id) return false;
  if (bookmarks.has(id)) bookmarks.delete(id);
  else bookmarks.add(id);
  return bookmarks.has(id);
}

/** Collect note-page filters and derived source/type lists without DOM concerns. */
export function buildNotesPageModel(pack, state = {}) {
  const notesFilter = state.notesFilter || { subject:'all', type:'all', bookmarked:false, search:'', sourceName:'all' };
  const sourceFilter = notesFilter.sourceName || 'all';
  const noteSources = [...new Map((pack?.sections || []).map((section) => {
    const sourceName = section.sourceName || pack.sourceName || '';
    const sourceSubject = section.sourceSubject || pack.subject || '';
    const label = section.sourceLabel || String(sourceSubject).trim() || sourceName.replace(/\.html?$/i, '');
    const key = section.sourceKey || (String(sourceSubject).trim() ? `subject:${String(sourceSubject).trim()}` : `file:${label}`);
    return [key, { key, label }];
  })).values()];
  const subjects = [...new Set((pack?.sections || []).map((section) => section.sourceSubject || pack.subject).filter(Boolean))];
  const types = [...new Set((pack?.sections || []).flatMap((section) => (section.articles || []).map((article) => article.type || 'concept')))];
  const selectedTypes = Array.isArray(notesFilter.type) ? notesFilter.type : (notesFilter.type === 'all' || !notesFilter.type ? types : [notesFilter.type]);
  const favoritesOnly = Boolean(state.notesTocFavoritesOnly);
  const visible = buildNotesVisibleSections(pack, { sourceFilter, favoritesOnly, bookmarks:state.notesBookmarks || new Set() });
  let filteredSections = filterNotesSections(visible.sections, {
    subject:notesFilter.subject || 'all', types:selectedTypes, bookmarked:Boolean(notesFilter.bookmarked),
    query:'', bookmarks:state.notesBookmarks || new Set()
  });
  const query = (notesFilter.search || '').trim().toLocaleLowerCase();
  if (query) filteredSections = filteredSections.map((section) => ({
    ...section,
    articles:section.articles.filter((article) => `${article.title || ''} ${article.body || ''}`.toLocaleLowerCase().includes(query)),
  })).filter((section) => section.articles.length);
  const visibleGroups = [];
  for (const section of filteredSections) {
    const title = section.chapterTitle || '笔记';
    let group = visibleGroups.find((item) => item.title === title);
    if (!group) { group = { title, sections:[] }; visibleGroups.push(group); }
    group.sections.push(section);
  }
  return {
    notesFilter, sourceFilter, noteSources, subjects, types, selectedTypes,
    query, favoritesOnly,
    filteredSections, visibleTocGroups:visibleGroups,
    tocCollapsed:Boolean(state.notesTocCollapsed),
  };
}
