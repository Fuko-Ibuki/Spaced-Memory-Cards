/** Build the hierarchical notes directory markup without owning application state. */
export function renderNotesToc(groups, { escapeHtml = String, formatTitle = String, bookmarkIcon = () => '' , bookmarks = new Set() } = {}) {
  return groups.map((group) => `<details open class="notes-toc-chapter"><summary data-note-target="notes-section-${escapeHtml(group.sections[0]?.id || '')}">${escapeHtml(formatTitle(group.title))}</summary><div class="notes-toc-chapter-body">${group.sections.map((section) => `<details open class="notes-toc-section"><summary data-note-target="notes-section-${escapeHtml(section.id)}">${escapeHtml(formatTitle(section.title))}</summary><div class="notes-toc-section-body">${section.articles.map((article) => {
    const starred = bookmarks.has(article.id);
    const bookmark = starred ? `<span class="notes-toc-bookmark on" data-note-bookmark="${escapeHtml(article.id)}" role="button" tabindex="0" title="取消收藏" aria-label="取消收藏：${escapeHtml(article.title)}" aria-pressed="true">${bookmarkIcon()}</span>` : '';
    return `<button type="button" class="notes-toc-link" data-note-target="note-${escapeHtml(article.id)}">${bookmark}${escapeHtml(formatTitle(article.title))}</button>`;
  }).join('')}</div></details>`).join('')}</div></details>`).join('');
}

/** Render article cards within their original note-section order. */
export function renderNotesSections(sections, { escapeHtml = String, isArticleLinked = () => false, noteTag = () => '', bookmarkIcon = () => '', bookmarks = new Set() } = {}) {
  if (!sections.length) return '<div class="notes-empty-filter">暂无收藏内容</div>';
  return sections.map((section) => {
    const testArticle = section.articles.find((article) => article.testConfig && isArticleLinked(article));
    const articles = section.articles.map((article) => {
      const starred = bookmarks.has(article.id);
      return `<article class="note-card" id="note-${escapeHtml(article.id)}"><header class="note-card-heading"><div><h3>${escapeHtml(article.title)}</h3></div><div class="note-card-tools">${noteTag(article)}<button type="button" class="note-bookmark-btn ${starred ? 'on' : ''}" data-note-bookmark="${escapeHtml(article.id)}" title="${starred ? '取消收藏' : '收藏'}" aria-label="${starred ? '取消收藏' : '收藏'}：${escapeHtml(article.title)}" aria-pressed="${starred ? 'true' : 'false'}">${bookmarkIcon()}</button><button type="button" class="note-highlight-btn" title="高亮选中内容" aria-label="高亮选中内容" aria-pressed="false"><span aria-hidden="true">􀦇</span></button></div></header><div class="note-rich">${article.body}</div></article>`;
    }).join('');
    return `<section class="note-section" id="notes-section-${escapeHtml(section.id)}"><header class="note-section-heading"><div><h2>${escapeHtml(section.title)}</h2><p class="note-section-description">${section.articles.length} 条${section.description ? ` ｜ ${escapeHtml(section.description)}` : ''}</p></div><div class="note-section-tools">${testArticle ? `<button type="button" class="btn btn-primary note-test-btn" data-note-test="${escapeHtml(testArticle.id)}" title="本节测试">本节测试</button>` : ''}</div></header>${articles}</section>`;
  }).join('');
}

/** Bind an accessible bookmark control without coupling it to application storage. */
export function bindNotesBookmarkControl(button, toggleBookmark) {
  const activate = (event) => {
    event.preventDefault();
    event.stopPropagation();
    toggleBookmark(button.dataset.noteBookmark, button);
  };
  button.onclick = activate;
  button.onkeydown = (event) => {
    if (event.key === 'Enter' || event.key === ' ') activate(event);
  };
}

/** Transitional notes renderer adapter; legacy interactions are injected until extracted. */
export function renderNotesView(container, ctx = {}) {
  if (typeof ctx.renderLegacyNotesView !== 'function') throw new TypeError('Legacy notes renderer is required');
  return ctx.renderLegacyNotesView(container);
}
