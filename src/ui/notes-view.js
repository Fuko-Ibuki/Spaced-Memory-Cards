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

/** Render the detailed filter panel used from the notes heading. */
export function renderNotesFilterMenu({ notesFilter, subjects, types, selectedTypes, typeLabels = {}, escapeHtml = String }) {
  return `<div class="notes-filter-menu"><button type="button" class="notes-filter-menu-all" data-notes-heading-filter-reset>全部笔记</button><strong>范围</strong><label class="notes-filter-check"><input type="checkbox" data-notes-heading-bookmarked ${notesFilter.bookmarked?'checked':''}><span>仅收藏内容</span></label><strong>笔记本（学科）</strong><div class="notes-filter-choice-list">${[['all','全部笔记本'],...subjects.map((subject)=>[subject,subject])].map(([value,label])=>`<label class="notes-filter-check"><input type="radio" name="notes-subject" value="${escapeHtml(value)}" data-notes-heading-subject ${notesFilter.subject===value?'checked':''}><span>${escapeHtml(label)}</span></label>`).join('')}</div><strong>分类</strong><div class="notes-filter-choice-list"><label class="notes-filter-check"><input type="checkbox" data-notes-heading-types-all ${selectedTypes.length===types.length?'checked':''}><span>全部类型</span></label>${types.map((type)=>`<label class="notes-filter-check"><input type="checkbox" value="${escapeHtml(type)}" data-notes-heading-type ${selectedTypes.includes(type)?'checked':''}><span>${escapeHtml(typeLabels[type]||type)}</span></label>`).join('')}</div></div>`;
}

/** Render the compact source/type choices in the toolbar overflow menu. */
export function renderNotesMoreMenu({ noteSources, sourceFilter, escapeHtml = String }) {
  const sourceMenu = noteSources.length ? `<div class="notes-menu-divider" role="separator"></div><div class="notes-menu-sources">${noteSources.length>1?`<button type="button" class="${sourceFilter==='all'?'active':''}" data-notes-source="all">显示全部</button>`:''}${noteSources.map((source)=>`<button type="button" class="${sourceFilter===source.key||(noteSources.length===1&&sourceFilter==='all')?'active':''}" data-notes-source="${escapeHtml(source.key)}">${escapeHtml(source.label)}</button>`).join('')}</div>` : '';
  return `<div class="notes-menu-actions"><button type="button" data-menu-import>导入笔记</button><button type="button" data-menu-export>导出笔记</button></div>${sourceMenu}`;
}

/** Bind all visible notes filter controls through an injected state updater. */
export function bindNotesFilterControls(container, { notesFilter, types, selectedTypes, updateFilter, render = () => {} }) {
  const update = (patch) => { updateFilter({ ...notesFilter, ...patch }); render(); };
  container.querySelectorAll('[data-notes-filter-subject]').forEach((button) => { button.onclick = () => update({ subject:button.dataset.notesFilterSubject }); });
  const reset = () => update({ subject:'all', type:types, bookmarked:false, search:'' });
  container.querySelectorAll('[data-notes-heading-filter-reset]').forEach((button) => { button.onclick = reset; });
  const favorite = container.querySelector('[data-notes-heading-bookmarked]');
  if (favorite) favorite.onchange = () => update({ bookmarked:favorite.checked });
  container.querySelectorAll('[data-notes-heading-subject]').forEach((input) => { input.onchange = () => update({ subject:input.value }); });
  const allTypes = container.querySelector('[data-notes-heading-types-all]');
  if (allTypes) allTypes.onchange = () => update({ type:allTypes.checked ? types : [] });
  container.querySelectorAll('[data-notes-heading-type]').forEach((input) => { input.onchange = () => {
    const next = new Set(selectedTypes);
    if (input.checked) next.add(input.value); else next.delete(input.value);
    update({ type:[...next] });
  }; });
  container.querySelectorAll('[data-notes-filter-type]').forEach((button) => { button.onclick = () => update({ type:button.dataset.notesFilterType }); });
  const bookmarkFilter = container.querySelector('[data-notes-filter-bookmarked]');
  if (bookmarkFilter) bookmarkFilter.onclick = () => update({ bookmarked:!notesFilter.bookmarked });
}

/** Transitional notes renderer adapter; legacy interactions are injected until extracted. */
export function renderNotesView(container, ctx = {}) {
  if (typeof ctx.renderLegacyNotesView !== 'function') throw new TypeError('Legacy notes renderer is required');
  return ctx.renderLegacyNotesView(container);
}
