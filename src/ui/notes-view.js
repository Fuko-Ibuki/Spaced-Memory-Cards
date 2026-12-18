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

/** Compose the stable notes page shell around its injected directory and body markup. */
export function renderNotesPage({ subject = '', toc = '', content = '', documentTitle = '', tocCollapsed = false, favoritesOnly = false, chapterTestId = '' }, { escapeHtml = String, bookmarkIcon = () => '' } = {}) {
  const collapsed = Boolean(tocCollapsed);
  const chapterTest = chapterTestId ? `<button type="button" class="btn btn-primary note-test-btn" data-note-test="${escapeHtml(chapterTestId)}" title="开始测试">开始测试</button>` : '';
  return `<div class="container notes-shell notes-has-package${!collapsed ? ' notes-toc-expanded' : ''}"><div class="notes-package-toolbar"><span>${escapeHtml(subject)}</span><button type="button" class="notes-calendar-btn" aria-label="笔记日历" title="笔记日历">􀉉</button><button type="button" class="notes-more-btn" aria-label="更多" aria-expanded="false"><svg class="notes-more-icon" viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="M4.166 8.501a1.499 1.499 0 1 1 0 2.998 1.499 1.499 0 0 1 0-2.998M10 8.501a1.499 1.499 0 1 1 0 2.998 1.499 1.499 0 0 1 0-2.998M15.833 8.501a1.5 1.5 0 1 1 0 2.999 1.5 1.5 0 0 1 0-2.999"></path></svg></button><div class="notes-more-menu" hidden></div></div><div class="notes-layout${collapsed ? ' toc-collapsed' : ''}"><aside class="notes-toc${collapsed ? ' collapsed' : ''}" aria-label="笔记目录"><div class="notes-toc-head"><h2>目录</h2><div class="notes-toc-controls"><button type="button" class="notes-toc-action" aria-label="${collapsed ? '展开目录' : '收起目录'}" title="${collapsed ? '展开目录' : '收起目录'}" aria-expanded="${collapsed ? 'false' : 'true'}"><svg data-no-autosize="true" aria-hidden="true" class="Icon-X4VkKC" focusable="false" height="20" viewBox="0 0 20 20" width="20" xmlns="http://www.w3.org/2000/svg" fill="currentColor" fill-rule="evenodd" clip-rule="evenodd"><path d="M14.5 2.877a3.665 3.665 0 0 1 3.665 3.665v6.917a3.665 3.665 0 0 1-3.665 3.665h-9a3.665 3.665 0 0 1-3.665-3.665V6.542A3.665 3.665 0 0 1 5.5 2.877zM8.165 15.794H14.5a2.335 2.335 0 0 0 2.335-2.335V6.542A2.335 2.335 0 0 0 14.5 4.207H8.165zM5.5 4.207a2.335 2.335 0 0 0-2.335 2.335v6.917A2.335 2.335 0 0 0 5.5 15.794h1.335V4.207z"></path></svg></button><button type="button" class="notes-toc-search" aria-label="搜索笔记" title="搜索笔记"><span class="icon-symbol">􀊫</span></button><button type="button" class="notes-toc-favorites-filter${favoritesOnly ? ' on' : ''}" aria-label="${favoritesOnly ? '显示全部笔记' : '仅显示收藏'}" title="${favoritesOnly ? '显示全部笔记' : '仅显示收藏'}" aria-pressed="${favoritesOnly ? 'true' : 'false'}">${bookmarkIcon()}</button></div></div><div class="notes-toc-body">${toc}</div></aside><main class="notes-document"><header class="notes-document-heading"><h1 class="notes-document-title">${escapeHtml(documentTitle)}</h1><div class="notes-heading-actions">${chapterTest}</div></header>${content}</main></div></div><button type="button" class="notes-back-to-top" aria-label="返回顶部" title="返回顶部"><span class="icon-symbol" aria-hidden="true">􀄨</span></button>`;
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

/** Bind the notes overflow menu and its source/import/export actions. */
export function bindNotesMoreMenu(container, { onSource = () => {}, onImport = () => {}, onExport = () => {} } = {}) {
  const button = container.querySelector('.notes-more-btn');
  const menu = container.querySelector('.notes-more-menu');
  if (!button || !menu) return false;
  button.onclick = (event) => {
    event.stopPropagation();
    menu.hidden = !menu.hidden;
    button.setAttribute('aria-expanded', String(!menu.hidden));
  };
  menu.querySelectorAll('[data-notes-source]').forEach((item) => { item.onclick = () => onSource(item.dataset.notesSource); });
  const importButton = menu.querySelector('[data-menu-import]');
  if (importButton) importButton.onclick = onImport;
  const exportButton = menu.querySelector('[data-menu-export]');
  if (exportButton) exportButton.onclick = onExport;
  return true;
}

/** Control the floating notes back-to-top affordance and its scroll listener. */
export function bindNotesBackToTop(container, { window = globalThis.window, AbortControllerClass = globalThis.AbortController } = {}) {
  const button = container.querySelector('.notes-back-to-top');
  if (!button) return null;
  const controller = new AbortControllerClass();
  const update = () => button.classList.toggle('is-visible', (window.scrollY || 0) >= 480);
  window.addEventListener('scroll', update, { passive:true, signal:controller.signal });
  update();
  button.onclick = () => window.scrollTo({ top:0, behavior:'smooth' });
  return controller;
}

/** Bind directory controls while delegating state writes and navigation to the host. */
export function bindNotesTocControls(container, { App, Store, collapsedKey, favoritesKey, onSearch = () => {}, render = () => {}, window = globalThis.window } = {}) {
  const layout = container.querySelector('.notes-layout');
  const toc = container.querySelector('.notes-toc');
  const action = container.querySelector('.notes-toc-action');
  if (!layout || !toc || !action) return null;
  const favorite = container.querySelector('.notes-toc-favorites-filter');
  const search = container.querySelector('.notes-toc-search');
  if (search) search.onclick = onSearch;
  if (favorite) favorite.onclick = () => {
    App.notesTocFavoritesOnly = !App.notesTocFavoritesOnly;
    Store.setJSON(favoritesKey, App.notesTocFavoritesOnly);
    render();
  };
  action.onclick = () => {
    const opening = toc.classList.contains('collapsed');
    App.notesTocCollapsed = !opening;
    Store.setJSON(collapsedKey, !opening);
    layout.classList.toggle('toc-collapsed', !opening);
    toc.classList.toggle('collapsed', !opening);
    container.querySelector('.notes-shell')?.classList.toggle('notes-toc-expanded', opening);
    action.setAttribute('aria-expanded', String(opening));
    action.setAttribute('aria-label', opening ? '收起目录' : '展开目录');
    action.title = opening ? '收起目录' : '展开目录';
    if (favorite) favorite.hidden = !opening;
  };
  const collapseMobile = () => {
    if (!window.matchMedia?.('(max-width:760px)').matches || toc.classList.contains('collapsed')) return;
    App.notesTocReturnY = Math.max(0, window.scrollY);
    App.notesTocCollapsed = true;
    Store.setJSON(collapsedKey, true);
    layout.classList.add('toc-collapsed');
    toc.classList.add('collapsed');
    container.querySelector('.notes-shell')?.classList.remove('notes-toc-expanded');
    action.setAttribute('aria-expanded', 'false');
    action.setAttribute('aria-label', '展开目录');
    action.title = '展开目录';
  };
  toc.addEventListener('touchmove', (event) => event.stopPropagation(), { passive:true });
  layout.addEventListener('click', (event) => { if (!toc.contains(event.target)) collapseMobile(); });
  let touchStart = null;
  layout.addEventListener('touchstart', (event) => {
    if (event.target.closest?.('.notes-document')) {
      const point = event.touches[0];
      touchStart = { x:point.clientX, y:point.clientY };
    } else touchStart = null;
  }, { passive:true, capture:true });
  layout.addEventListener('touchend', (event) => {
    if (!touchStart) return;
    const point = event.changedTouches[0];
    if (Math.hypot(point.clientX - touchStart.x, point.clientY - touchStart.y) > 12) collapseMobile();
    touchStart = null;
  }, { passive:true, capture:true });
  return { collapseMobile };
}

/** Navigate directory links and synchronize the active card with the visible TOC. */
export function bindNotesTocNavigation(container, { window = globalThis.window, document = globalThis.document, IntersectionObserverClass = window?.IntersectionObserver, beforeNavigate = () => {} } = {}) {
  const links = [...container.querySelectorAll('[data-note-target]')];
  links.forEach((link) => { link.onclick = (event) => {
    event.preventDefault();
    event.stopPropagation();
    beforeNavigate();
    const target = document.getElementById(link.dataset.noteTarget);
    if (target) window.scrollTo({ top:Math.max(0, target.getBoundingClientRect().top + window.scrollY - 90), behavior:'auto' });
  }; });
  const cards = [...container.querySelectorAll('.note-card')];
  if (!IntersectionObserverClass || !cards.length) return null;
  const linksByTarget = new Map(links.map((link) => [link.dataset.noteTarget, link]));
  const tocBody = container.querySelector('.notes-toc-body');
  const observer = new IntersectionObserverClass((entries) => {
    entries.filter((entry) => entry.isIntersecting).forEach((entry) => {
      links.forEach((link) => link.classList.remove('active'));
      const active = linksByTarget.get(entry.target.id);
      if (!active) return;
      active.classList.add('active');
      if (!tocBody) return;
      const linkRect = active.getBoundingClientRect();
      const bodyRect = tocBody.getBoundingClientRect();
      if (linkRect.top < bodyRect.top) tocBody.scrollTop -= bodyRect.top - linkRect.top + 8;
      else if (linkRect.bottom > bodyRect.bottom) tocBody.scrollTop += linkRect.bottom - bodyRect.bottom + 8;
    });
  }, { rootMargin:'-18% 0px -68% 0px', threshold:0 });
  cards.forEach((card) => observer.observe(card));
  return observer;
}

/** Build stable day-to-section entries from a notes package. */
export function buildNotesCalendar(pack, { dateKey }) {
  const days = new Map();
  (pack?.sections || []).forEach((section) => {
    const key = dateKey(section.noteDate || section.sourceTimestamp || pack.importedAt);
    if (!key) return;
    const items = days.get(key) || [];
    items.push(section.id);
    days.set(key, items);
  });
  return days;
}

/** Bind the calendar launcher while leaving calendar data and modal behavior injectable. */
export function bindNotesCalendarButton(container, { getDays, getReadingDate, getMonth, setMonth = () => {}, showCalendar = () => {} } = {}) {
  const button = container.querySelector('.notes-calendar-btn');
  if (!button) return false;
  button.onclick = () => {
    const days = getDays();
    const readingDate = getReadingDate();
    const month = days.has(readingDate) ? readingDate.slice(0, 7) : getMonth() || [...days.keys()].sort().at(-1)?.slice(0, 7) || '';
    setMonth(month, readingDate);
    showCalendar(days, month, readingDate);
  };
  return true;
}

/** Add persistent zoom toggles to note figures and standalone media blocks. */
export function bindNotesImageZoom(container, { App, Store, storageKey, window = globalThis.window, document = globalThis.document }) {
  const cards = [...container.querySelectorAll('.note-card')];
  const mobile = Boolean(window.matchMedia?.('(max-width: 640px)').matches);
  const bind = (media, key) => {
    media.dataset.imageZoomKey = key;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'note-image-zoom';
    const expanded = mobile ? App.notesImageZoom[key] !== false : Boolean(App.notesImageZoom[key]);
    media.classList.toggle('is-expanded', expanded);
    const updateButton = (value) => {
      button.setAttribute('aria-label', value ? '还原图片' : '放大图片');
      button.title = value ? '还原图片' : '放大图片';
      button.innerHTML = `<span aria-hidden="true">${value ? '􀊭' : '􀊬'}</span>`;
    };
    updateButton(expanded);
    button.onclick = (event) => {
      event.preventDefault(); event.stopPropagation();
      const next = media.classList.toggle('is-expanded');
      App.notesImageZoom[key] = next;
      Store.setJSON(storageKey, App.notesImageZoom);
      updateButton(next);
    };
    media.appendChild(button);
  };
  container.querySelectorAll('.note-rich :where(figure.note-image,figure:has(> img),figure:has(> svg))').forEach((media) => {
    const card = media.closest('.note-card');
    const key = `${card?.id || 'notes'}:${cards.indexOf(card)}:${[...card?.querySelectorAll('figure,img,svg') || []].indexOf(media)}`;
    bind(media, key);
  });
  container.querySelectorAll('.note-rich > p,.note-rich > div').forEach((media) => {
    if (!media.querySelector(':scope > img,:scope > svg') || media.querySelector('.note-image-zoom')) return;
    const card = media.closest('.note-card');
    const key = `${card?.id || 'notes'}:${cards.indexOf(card)}:${[...card?.querySelectorAll('p,div,img,svg') || []].indexOf(media)}`;
    media.classList.add('note-media-frame');
    bind(media, key);
  });
}

/** Persist and restore the active note and page offset through injected browser services. */
export function createNotesScrollController({ App, Store, scrollKey, readingKey, window = globalThis.window, document = globalThis.document, requestFrame = globalThis.requestAnimationFrame, setTimer = globalThis.setTimeout, clearTimer = globalThis.clearTimeout }) {
  let writeTimer = 0;
  const capture = () => {
    if (App.view !== 'notes') return;
    App.notesScrollY = Math.max(0, Math.round(window.scrollY || 0));
    const cards = [...document.querySelectorAll('.notes-document .note-card')];
    const active = cards.find((card) => { const rect = card.getBoundingClientRect(); return rect.top <= 120 && rect.bottom > 120; }) || cards.find((card) => card.getBoundingClientRect().top > 120);
    App.notesReadingState = { sourceName:App.notesFilter?.sourceName || 'all', cardId:active?.id || App.notesReadingState?.cardId || '' };
    clearTimer(writeTimer);
    writeTimer = setTimer(() => {
      Store.setJSON(scrollKey, App.notesScrollY);
      Store.setJSON(readingKey, App.notesReadingState);
    }, 120);
  };
  const flush = () => {
    if (App.view !== 'notes') return;
    clearTimer(writeTimer);
    App.notesScrollY = Math.max(0, Math.round(window.scrollY || 0));
    Store.setJSON(scrollKey, App.notesScrollY);
    Store.setJSON(readingKey, App.notesReadingState);
  };
  const restore = () => {
    const y = Number.isFinite(App.notesScrollY) ? Math.max(0, App.notesScrollY) : 0;
    const cardId = App.notesReadingState?.cardId || '';
    if (!y && !cardId) return;
    const apply = () => {
      const target = cardId && document.getElementById(cardId);
      const top = target ? Math.max(0, target.getBoundingClientRect().top + window.scrollY - 90) : y;
      if (top) window.scrollTo({ top, behavior:'auto' });
    };
    const afterLayout = () => requestFrame(() => requestFrame(apply));
    if (document.fonts?.ready) document.fonts.ready.then(afterLayout).catch(afterLayout);
    else afterLayout();
  };
  const bind = () => {
    window.addEventListener('scroll', capture, { passive:true });
    window.addEventListener('pagehide', flush);
  };
  return { capture, flush, restore, bind };
}

/** Transitional notes renderer adapter; legacy interactions are injected until extracted. */
export function renderNotesView(container, ctx = {}) {
  if (typeof ctx.renderLegacyNotesView !== 'function') throw new TypeError('Legacy notes renderer is required');
  return ctx.renderLegacyNotesView(container);
}
