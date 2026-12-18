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

/** Normalize supported date inputs and retain the notes calendar's UTC+8 day rule. */
export function getNotesCalendarDateKey(value) {
  const raw = String(value ?? '').trim();
  const date = value instanceof Date ? value : /^\d{10,13}$/.test(raw) ? new Date(Number(raw)) : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const calendarDate = new Date(date.getTime() + 8 * 60 * 60 * 1000);
  return `${calendarDate.getUTCFullYear()}-${String(calendarDate.getUTCMonth() + 1).padStart(2, '0')}-${String(calendarDate.getUTCDate()).padStart(2, '0')}`;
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

/** Render and bind the notes calendar dialog from a day-to-section map. */
export function showNotesCalendar({ days, monthKey, readingKey = '', dateKey, escapeHtml = String, document = globalThis.document, window = globalThis.window, setFocus = () => {}, onNavigate = () => {} } = {}) {
  const months = [...new Set([...days.keys()].map((key) => key.slice(0, 7)))].sort();
  if (!months.length) return null;
  const current = months.includes(monthKey) ? monthKey : months[months.length - 1];
  const index = months.indexOf(current);
  const [year, month] = current.split('-').map(Number);
  const first = new Date(year, month - 1, 1);
  const last = new Date(year, month, 0);
  const today = dateKey(Date.now());
  const cells = [];
  for (let offset = 0; offset < first.getDay(); offset += 1) cells.push('<span class="notes-calendar-day blank" aria-hidden="true"></span>');
  for (let day = 1; day <= last.getDate(); day += 1) {
    const key = `${current}-${String(day).padStart(2, '0')}`;
    const ids = days.get(key);
    const classes = ['notes-calendar-day'];
    if (ids?.length) classes.push('has-notes');
    if (key === readingKey) classes.push('is-reading');
    cells.push(ids?.length
      ? `<button type="button" class="${classes.join(' ')}" data-notes-calendar-target="notes-section-${escapeHtml(ids[0])}" aria-label="${key}，${ids.length} 个章节">${day}</button>`
      : `<span class="${classes.join(' ')}" aria-disabled="true">${day}</span>`);
  }
  const previous = months.length > 1 ? `<button type="button" class="notes-calendar-nav" data-notes-calendar-month="${months[index - 1] || ''}" ${index === 0 ? 'disabled' : ''} aria-label="上一个有笔记的月份">􀆉</button>` : '';
  const next = months.length > 1 ? `<button type="button" class="notes-calendar-nav" data-notes-calendar-month="${months[index + 1] || ''}" ${index === months.length - 1 ? 'disabled' : ''} aria-label="下一个有笔记的月份">􀆊</button>` : '';
  const todayTarget = days.get(today)?.[0] || '';
  const overlay = document.createElement('div');
  overlay.className = 'notes-calendar-overlay';
  overlay.innerHTML = `<section class="notes-calendar-modal" role="dialog" aria-modal="true" aria-label="笔记日历"><header><div class="notes-calendar-title"><span>${year}年 ${month}月</span><span class="notes-calendar-prev">${previous}</span><button type="button" class="notes-calendar-today" data-notes-calendar-today="${escapeHtml(todayTarget)}">今天</button><span class="notes-calendar-next">${next}</span></div><button type="button" class="notes-calendar-close" aria-label="关闭日历">􀆄</button></header><div class="notes-calendar-week">${['日','一','二','三','四','五','六'].map((day) => `<span>${day}</span>`).join('')}</div><div class="notes-calendar-grid">${cells.join('')}</div></section>`;
  const close = () => overlay.remove();
  overlay.addEventListener('click', (event) => { if (event.target === overlay) close(); });
  overlay.querySelector('.notes-calendar-close').onclick = close;
  overlay.querySelectorAll('[data-notes-calendar-month]').forEach((button) => { button.onclick = () => {
    if (button.disabled) return;
    close();
    showNotesCalendar({ days, monthKey:button.dataset.notesCalendarMonth, readingKey, dateKey, escapeHtml, document, window, setFocus, onNavigate });
  }; });
  overlay.querySelector('[data-notes-calendar-today]').onclick = () => {
    if (!todayTarget) return;
    setFocus(today.slice(0, 7), today);
    close();
    const target = document.getElementById(`notes-section-${todayTarget}`) || document.getElementById(todayTarget);
    if (target) window.scrollTo({ top:Math.max(0, target.getBoundingClientRect().top + window.scrollY - 90), behavior:'auto' });
    onNavigate();
  };
  overlay.querySelectorAll('[data-notes-calendar-target]').forEach((button) => { button.onclick = () => {
    const target = document.getElementById(button.dataset.notesCalendarTarget);
    close();
    if (target) window.scrollTo({ top:Math.max(0, target.getBoundingClientRect().top + window.scrollY - 90), behavior:'auto' });
    onNavigate();
  }; });
  document.body.appendChild(overlay);
  return overlay;
}

/** Derive the reading date from the section nearest the sticky reading boundary. */
export function getNotesReadingDate(pack, { sections, dateKey }) {
  const visibleSections = [...sections];
  const reading = visibleSections.reduce((best, section) => {
    const top = section.getBoundingClientRect().top;
    return top <= 120 && (!best || top > best.getBoundingClientRect().top) ? section : best;
  }, null) || visibleSections[0];
  const source = (pack?.sections || []).find((section) => `notes-section-${section.id}` === reading?.id);
  return dateKey(source?.noteDate || source?.sourceTimestamp || pack?.importedAt);
}

/** Bind article highlight mode and text-selection highlighting. */
export function bindNotesHighlightControls(container, { App, window = globalThis.window, NodeClass = globalThis.Node, toggleSelectionHighlight } = {}) {
  const buttons = [...container.querySelectorAll('.note-highlight-btn')];
  const sync = () => buttons.forEach((button) => {
    const active = App.notesHighlightMode && button.closest('.note-card')?.id === App.notesHighlightCardId;
    button.classList.toggle('on', Boolean(active));
    button.setAttribute('aria-pressed', String(Boolean(active)));
    button.title = active ? '退出高亮模式' : '高亮选中内容';
    button.setAttribute('aria-label', button.title);
  });
  buttons.forEach((button) => {
    let pendingRange = null;
    const captureRange = (event) => {
      const selection = window.getSelection();
      if (selection?.rangeCount && !selection.isCollapsed) {
        pendingRange = selection.getRangeAt(0).cloneRange();
        event.preventDefault();
      }
    };
    button.onpointerdown = captureRange;
    button.onmousedown = captureRange;
    button.onclick = (event) => {
      event.preventDefault();
      event.stopPropagation();
      const card = button.closest('.note-card');
      const cardId = card?.id || '';
      const body = card?.querySelector('.note-rich');
      const sameCard = App.notesHighlightMode && App.notesHighlightCardId === cardId;
      const selection = window.getSelection();
      const range = pendingRange || (selection?.rangeCount && !selection.isCollapsed ? selection.getRangeAt(0).cloneRange() : null);
      if (range && body) {
        const start = range.startContainer.nodeType === NodeClass.ELEMENT_NODE ? range.startContainer : range.startContainer.parentElement;
        const end = range.endContainer.nodeType === NodeClass.ELEMENT_NODE ? range.endContainer : range.endContainer.parentElement;
        if (body.contains(start) && body.contains(end)) toggleSelectionHighlight(body, range);
      }
      if (sameCard) {
        App.notesHighlightMode = false;
        App.notesHighlightCardId = '';
      } else {
        App.notesHighlightMode = true;
        App.notesHighlightCardId = cardId;
      }
      pendingRange = null;
      sync();
    };
  });
  sync();
  container.querySelectorAll('.note-rich').forEach((body) => { body.onmouseup = () => {
    if (!App.notesHighlightMode) return;
    App.notesHighlightCardId = body.closest('.note-card')?.id || '';
    sync();
    const selection = window.getSelection();
    if (!selection?.rangeCount || selection.isCollapsed) return;
    toggleSelectionHighlight(body, selection.getRangeAt(0));
  }; });
  return sync;
}

/** Align sticky notes headings with floating controls and avoid visual collisions. */
export function updateNotesHeadingClearance(document = globalThis.document, getStyle = globalThis.getComputedStyle) {
  const layout = document.querySelector('.notes-layout');
  const button = document.querySelector('.notes-toc.collapsed .notes-toc-action');
  const more = document.querySelector('.notes-more-btn');
  if (!layout) return;
  const topnav = document.getElementById('topnav');
  const navHeight = topnav && getStyle(topnav).display !== 'none' ? Math.ceil(topnav.getBoundingClientRect().height) : 0;
  const stickyHeading = layout.querySelector('.note-section-heading');
  const referenceRect = (button || more)?.getBoundingClientRect();
  const headingHeight = Math.ceil(stickyHeading?.getBoundingClientRect().height || 52);
  const controlAlignedTop = referenceRect ? Math.round(referenceRect.top + (referenceRect.height - headingHeight) / 2) : navHeight;
  const stickyTop = `${Math.max(navHeight, controlAlignedTop)}px`;
  if (layout.style.getPropertyValue('--notes-sticky-top') !== stickyTop) layout.style.setProperty('--notes-sticky-top', stickyTop);
  const headings = layout.querySelectorAll('.note-section-heading,.notes-document-heading');
  if (!button) headings.forEach((heading) => heading.classList.remove('needs-toc-clearance'));
  if (button) {
    const buttonRect = button.getBoundingClientRect();
    headings.forEach((heading) => {
      const rect = heading.getBoundingClientRect();
      heading.classList.toggle('needs-toc-clearance', buttonRect.right > rect.left && buttonRect.left < rect.right && buttonRect.bottom > rect.top && buttonRect.top < rect.bottom);
    });
  }
  const moreRect = more?.getBoundingClientRect();
  const calendarRect = document.querySelector('.notes-calendar-btn')?.getBoundingClientRect();
  headings.forEach((heading) => {
    const rect = heading.getBoundingClientRect();
    const overlaps = (controlRect) => Boolean(controlRect && controlRect.right > rect.left && controlRect.left < rect.right && controlRect.bottom > rect.top && controlRect.top < rect.bottom);
    heading.classList.toggle('needs-more-clearance', overlaps(moreRect));
    heading.classList.toggle('needs-calendar-clearance', overlaps(calendarRect));
  });
}

/** Coalesce notes heading measurements to one animation frame per scroll/resize burst. */
export function bindNotesHeadingClearance({ window = globalThis.window, requestFrame = globalThis.requestAnimationFrame, update = () => {} } = {}) {
  let frame = 0;
  const schedule = () => {
    if (frame) return;
    frame = requestFrame(() => { frame = 0; update(); });
  };
  window.addEventListener('resize', schedule, { passive:true });
  window.addEventListener('scroll', schedule, { passive:true });
  return schedule;
}

/** Map a flattened text offset and length back to a DOM Range. */
export function getNoteRangeAtTextOffset(root, start, length, { document = globalThis.document, createWalker } = {}) {
  const walker = createWalker(root);
  let node;
  let offset = 0;
  while ((node = walker.nextNode())) {
    const end = offset + node.nodeValue.length;
    if (start >= offset && start <= end) {
      const range = document.createRange();
      range.setStart(node, Math.max(0, start - offset));
      let endNode = node;
      let endOffset = Math.min(node.nodeValue.length, Math.max(0, start - offset) + length);
      let remaining = length - (endOffset - (start - offset));
      while (remaining > 0 && (endNode = walker.nextNode())) {
        const take = Math.min(endNode.nodeValue.length, remaining);
        endOffset = take;
        remaining -= take;
      }
      if (remaining <= 0) {
        range.setEnd(endNode, endOffset);
        return range;
      }
    }
    offset = end;
  }
  return null;
}

/** Return a text node's flattened offset within a rich note body. */
export function getNoteTextOffset(root, target, offset, { createWalker } = {}) {
  const walker = createWalker(root);
  let node;
  let total = 0;
  while ((node = walker.nextNode())) {
    if (node === target) return total + offset;
    total += node.nodeValue.length;
  }
  return total;
}

/** Count selected text characters across text nodes in a rich note body. */
export function getNoteSelectedTextLength(root, range, { createWalker } = {}) {
  const walker = createWalker(root);
  let node;
  let total = 0;
  while ((node = walker.nextNode())) {
    try {
      if (!range.intersectsNode(node)) continue;
      const start = node === range.startContainer ? range.startOffset : 0;
      const end = node === range.endContainer ? range.endOffset : node.nodeValue.length;
      if (end > start) total += end - start;
    } catch {}
  }
  return total;
}

/** Restore saved note highlight ranges, falling back to the last matching text fragment. */
export function restoreNotesHighlights(container, { records = {}, escapeSelector = (value) => value, document = globalThis.document, createWalker, rangeAtOffset, applyHighlight } = {}) {
  Object.entries(records || {}).forEach(([id, saved]) => {
    const root = container.querySelector(`#note-${escapeSelector(id)} .note-rich`);
    if (!root) return;
    (Array.isArray(saved) ? saved : []).forEach((record) => {
      const text = typeof record === 'string' ? record : String(record?.text || '');
      if (!text) return;
      let range = Number.isFinite(record?.offset)
        ? rangeAtOffset(root, record.offset, Number.isFinite(record?.length) ? record.length : text.length)
        : null;
      if (!range) {
        const walker = createWalker(root);
        let node;
        while ((node = walker.nextNode())) {
          const index = node.nodeValue.lastIndexOf(text);
          if (index >= 0 && !node.parentElement?.closest('mark.note-user-highlight')) {
            range = document.createRange();
            range.setStart(node, index);
            range.setEnd(node, index + text.length);
            break;
          }
        }
      }
      if (range) applyHighlight(range);
    });
    root.querySelectorAll('.note-math').forEach((formula) => {
      const marks = formula.querySelectorAll('mark.note-user-highlight');
      const outer = formula.parentElement?.closest('mark.note-user-highlight');
      if (!marks.length && !outer) return;
      marks.forEach((mark) => mark.replaceWith(...mark.childNodes));
      if (outer && outer.textContent.trim() === formula.textContent.trim()) outer.replaceWith(formula);
      formula.classList.add('note-user-highlight');
    });
  });
}

/** Wrap a selected text range while treating mathematical formula nodes atomically. */
export function applyNoteHighlight(range, { document = globalThis.document, NodeClass = globalThis.Node, window = globalThis.window, createWalker } = {}) {
  if (!range || range.collapsed) return false;
  const startRoot = range.startContainer.nodeType === NodeClass.ELEMENT_NODE ? range.startContainer : range.startContainer.parentElement;
  const endRoot = range.endContainer.nodeType === NodeClass.ELEMENT_NODE ? range.endContainer : range.endContainer.parentElement;
  const startBody = startRoot?.closest('.note-rich');
  const endBody = endRoot?.closest('.note-rich');
  if (!startBody || startBody !== endBody) return false;
  startBody.querySelectorAll('mark.note-user-highlight').forEach((mark) => { if (mark.querySelector('.note-math')) mark.replaceWith(...mark.childNodes); });
  const formulaNodes = [...startBody.querySelectorAll('.note-math')].filter((formula) => {
    try { return range.intersectsNode(formula) && !formula.closest('mark.note-user-highlight'); } catch { return false; }
  });
  for (let index = formulaNodes.length - 1; index >= 0; index -= 1) {
    const formula = formulaNodes[index];
    formula.querySelectorAll('mark.note-user-highlight').forEach((mark) => mark.replaceWith(...mark.childNodes));
    formula.classList.add('note-user-highlight');
  }
  const walker = createWalker(startBody);
  const nodes = [];
  let node;
  while ((node = walker.nextNode())) {
    if (!node.nodeValue.trim() || node.parentElement?.closest('mark.note-user-highlight,.note-math')) continue;
    try { if (range.intersectsNode(node)) nodes.push(node); } catch {}
  }
  let applied = formulaNodes.length > 0;
  for (let index = nodes.length - 1; index >= 0; index -= 1) {
    const textNode = nodes[index];
    let start = textNode === range.startContainer ? range.startOffset : 0;
    let end = textNode === range.endContainer ? range.endOffset : textNode.nodeValue.length;
    if (end <= start) continue;
    const subrange = document.createRange();
    subrange.setStart(textNode, start);
    subrange.setEnd(textNode, end);
    const mark = document.createElement('mark');
    mark.className = 'note-user-highlight';
    try { mark.appendChild(subrange.extractContents()); subrange.insertNode(mark); applied = true; } catch {}
  }
  if (applied) window.getSelection()?.removeAllRanges();
  return applied;
}

/** Toggle persisted highlights for one selected note range. */
export function toggleNoteHighlightSelection(body, range, { App, Store, storageKey, window = globalThis.window, NodeClass = globalThis.Node, applyHighlight, textOffset, selectedTextLength } = {}) {
  if (!body || !range || range.collapsed) return false;
  const start = range.startContainer.nodeType === NodeClass.ELEMENT_NODE ? range.startContainer : range.startContainer.parentElement;
  const end = range.endContainer.nodeType === NodeClass.ELEMENT_NODE ? range.endContainer : range.endContainer.parentElement;
  if (!body.contains(start) || !body.contains(end)) return false;
  const selectedMarks = [...body.querySelectorAll('mark.note-user-highlight,.note-math.note-user-highlight')].filter((mark) => {
    try { return range.intersectsNode(mark); } catch { return false; }
  });
  const formulas = selectedMarks.filter((node) => node.classList.contains('note-math'));
  formulas.forEach((formula) => formula.querySelectorAll('mark.note-user-highlight').forEach((mark) => { if (!selectedMarks.includes(mark)) selectedMarks.push(mark); }));
  const id = body.closest('.note-card')?.id?.replace(/^note-/, '');
  if (selectedMarks.length) {
    const removedTexts = selectedMarks.map((mark) => mark.textContent || '');
    const selectedText = range.toString();
    const normalizedSelected = selectedText.replace(/\s+/g, '');
    const normalizedMarks = removedTexts.map((text) => String(text || '').replace(/\s+/g, ''));
    const cancelOffset = textOffset(body, range.startContainer, range.startOffset);
    const cancelLength = selectedText.length;
    const cancelEnd = cancelOffset + cancelLength;
    selectedMarks.forEach((mark) => {
      if (mark.classList.contains('note-math')) mark.classList.remove('note-user-highlight');
      else mark.replaceWith(...mark.childNodes);
    });
    if (id) {
      App.notesHighlights[id] = (App.notesHighlights[id] || []).filter((record) => {
        const text = typeof record === 'string' ? record : String(record?.text || '');
        const offset = Number(record?.offset);
        const length = Number(record?.length);
        const overlaps = Number.isFinite(offset) && Number.isFinite(length) && cancelLength > 0 && offset < cancelEnd && offset + length > cancelOffset;
        const normalizedText = text.replace(/\s+/g, '');
        const matches = removedTexts.includes(text) || normalizedMarks.some((markText) => markText && (markText.includes(normalizedText) || normalizedText.includes(markText))) || normalizedSelected.includes(normalizedText) || normalizedText.includes(normalizedSelected);
        return !overlaps && (!text || !matches);
      });
      Store.setJSON(storageKey, App.notesHighlights);
    }
    window.getSelection()?.removeAllRanges();
    return true;
  }
  const selectedText = range.toString();
  if (!selectedText.trim()) return false;
  const startOffset = textOffset(body, range.startContainer, range.startOffset);
  const length = selectedTextLength(body, range);
  if (!applyHighlight(range)) return false;
  if (id) {
    App.notesHighlights[id] = [...(App.notesHighlights[id] || []), { text:selectedText, offset:startOffset, length }];
    Store.setJSON(storageKey, App.notesHighlights);
  }
  return true;
}

/** Remove deferred bookmark markers, optionally retaining one target ID. */
export function clearPendingNotesTocBookmarks(document = globalThis.document, exceptId = '') {
  document.querySelectorAll('.notes-toc-bookmark[data-note-pending-cancel="true"]').forEach((marker) => {
    if (exceptId && marker.dataset.noteBookmark === exceptId) return;
    marker.remove();
  });
}

/** Persist and synchronize bookmark state across article cards and directory links. */
export async function toggleNotesBookmark({ id, button, App, Store, storageKey, document = globalThis.document, requestFrame = globalThis.requestAnimationFrame, render = () => {}, toggleState, bookmarkIcon = () => '', bindControl = () => {}, alignActive = () => {}, alignItem = () => {} } = {}) {
  if (!id) return;
  clearPendingNotesTocBookmarks(document, id);
  const on = toggleState(App.notesBookmarks, id);
  await Store.setJSON(storageKey, [...App.notesBookmarks]);
  if (App.notesTocFavoritesOnly && !on) {
    render();
    return;
  }
  const fromToc = Boolean(button?.classList?.contains('notes-toc-bookmark'));
  document.querySelectorAll('[data-note-bookmark]').forEach((control) => {
    if (control.dataset.noteBookmark !== id) return;
    control.classList.toggle('on', on);
    control.setAttribute('aria-pressed', String(on));
    control.setAttribute('title', on ? '取消收藏' : '收藏');
    if (control.classList.contains('note-bookmark-btn')) {
      const title = control.closest('.note-card')?.querySelector('h3')?.textContent?.trim() || '';
      control.setAttribute('aria-label', `${on ? '取消收藏' : '收藏'}：${title}`);
    }
  });
  requestFrame(() => { alignActive(); alignItem(id); });
  const tocLink = [...document.querySelectorAll('.notes-toc-link')].find((link) => link.dataset.noteTarget === `note-${id}`);
  if (!tocLink) return;
  const marker = tocLink.querySelector('.notes-toc-bookmark');
  if (on && !marker) {
    const next = document.createElement('span');
    next.className = 'notes-toc-bookmark on';
    next.dataset.noteBookmark = id;
    next.setAttribute('role', 'button');
    next.tabIndex = 0;
    next.title = '取消收藏';
    next.setAttribute('aria-label', `取消收藏：${tocLink.textContent.trim()}`);
    next.setAttribute('aria-pressed', 'true');
    next.innerHTML = bookmarkIcon();
    bindControl(next);
    tocLink.prepend(next);
  } else if (on && marker) {
    marker.classList.add('on');
    marker.removeAttribute('data-note-pending-cancel');
    marker.setAttribute('aria-pressed', 'true');
    marker.setAttribute('title', '取消收藏');
  } else if (!on && marker) {
    if (fromToc) {
      marker.classList.remove('on');
      marker.dataset.notePendingCancel = 'true';
      marker.setAttribute('aria-pressed', 'false');
      marker.setAttribute('title', '收藏');
    } else marker.remove();
  }
}

/** Bind the full-window drag target used to merge dropped note files. */
export function bindNotesPageDrop(container, { window = globalThis.window, onFiles = () => {}, onInvalid = () => {} } = {}) {
  window.__smcNotesPageDropCleanup?.();
  const overlay = container.querySelector('.notes-drag-overlay');
  if (!overlay) return null;
  let depth = 0;
  const isNoteFile = (file) => /\.(html?|zip)$/i.test(file?.name || '') || file?.type === 'text/html' || file?.type === 'application/zip';
  const hasFiles = (event) => Array.from(event.dataTransfer?.types || []).includes('Files') || Boolean(event.dataTransfer?.files?.length);
  const hide = () => {
    depth = 0;
    container.classList.remove('notes-dragging');
    overlay.setAttribute('aria-hidden', 'true');
  };
  const enter = (event) => {
    if (!hasFiles(event)) { hide(); return; }
    event.preventDefault();
    event.stopPropagation();
    depth += 1;
    container.classList.add('notes-dragging');
    overlay.setAttribute('aria-hidden', 'false');
  };
  const leave = (event) => {
    if (!hasFiles(event)) { hide(); return; }
    event.preventDefault();
    event.stopPropagation();
    depth = Math.max(0, depth - 1);
    if (depth === 0) hide();
  };
  const end = () => hide();
  const drop = (event) => {
    if (!hasFiles(event)) { hide(); return; }
    event.preventDefault();
    event.stopPropagation();
    hide();
    const files = Array.from(event.dataTransfer.files || []).filter(isNoteFile);
    if (files.length) onFiles(files);
    else onInvalid();
  };
  const listeners = { dragenter:enter, dragover:enter, dragleave:leave, dragend:end, drop, pointerup:end, blur:end, visibilitychange:end };
  Object.entries(listeners).forEach(([type, handler]) => window.addEventListener(type, handler));
  const cleanup = () => {
    Object.entries(listeners).forEach(([type, handler]) => window.removeEventListener(type, handler));
    hide();
    if (window.__smcNotesPageDropCleanup === cleanup) delete window.__smcNotesPageDropCleanup;
  };
  window.__smcNotesPageDropCleanup = cleanup;
  return cleanup;
}

/** Highlight matching note text, scroll the first result into view, then clear transient marks. */
export function highlightNoteSearchMatch(target, query, { document = globalThis.document, window = globalThis.window, createWalker } = {}) {
  const root = target?.querySelector('.note-rich') || target;
  if (!root) return;
  root.querySelectorAll('.note-search-highlight').forEach((mark) => mark.replaceWith(document.createTextNode(mark.textContent || '')));
  const value = String(query || '').trim();
  if (!value) return;
  const escaped = value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const matcher = new RegExp(escaped, 'ig');
  const walker = createWalker(root);
  const nodes = [];
  let node;
  while ((node = walker.nextNode())) {
    if (node.parentElement?.closest('mark,code,pre,.note-card-actions')) continue;
    matcher.lastIndex = 0;
    if (matcher.test(node.nodeValue || '')) nodes.push(node);
  }
  nodes.forEach((textNode) => {
    const fragment = document.createDocumentFragment();
    const text = textNode.nodeValue || '';
    let last = 0;
    matcher.lastIndex = 0;
    text.replace(matcher, (match, offset) => {
      fragment.append(text.slice(last, offset));
      const mark = document.createElement('mark');
      mark.className = 'note-search-highlight';
      mark.textContent = match;
      fragment.append(mark);
      last = offset + match.length;
      return match;
    });
    fragment.append(text.slice(last));
    textNode.replaceWith(fragment);
    matcher.lastIndex = 0;
  });
  const first = root.querySelector('.note-search-highlight');
  if (!first) return;
  first.scrollIntoView({ block:'center', inline:'nearest', behavior:'auto' });
  target.classList.add('note-search-target-highlight');
  window.setTimeout(() => {
    target.classList.remove('note-search-target-highlight');
    root.querySelectorAll('.note-search-highlight').forEach((mark) => mark.replaceWith(document.createTextNode(mark.textContent || '')));
  }, 3200);
}

/** Bind keyboard, picker, and local drop interactions for the initial notes importer. */
export function bindNotesImport(container, { onFiles = () => {} } = {}) {
  const dropzone = container.querySelector('#notes-dropzone');
  const input = container.querySelector('#notes-file-input');
  if (!dropzone || !input) return false;
  const choose = () => input.click();
  const pick = container.querySelector('#pick-notes-file-btn');
  if (pick) pick.onclick = (event) => { event.stopPropagation(); choose(); };
  dropzone.onclick = (event) => { if (event.target !== input) choose(); };
  dropzone.onkeydown = (event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); choose(); } };
  input.onchange = (event) => {
    const files = Array.from(event.target.files || []);
    if (files.length) onFiles(files);
    event.target.value = '';
  };
  ['dragenter', 'dragover'].forEach((type) => dropzone.addEventListener(type, (event) => { event.preventDefault(); dropzone.classList.add('dragover'); }));
  ['dragleave', 'drop'].forEach((type) => dropzone.addEventListener(type, (event) => { event.preventDefault(); dropzone.classList.remove('dragover'); }));
  dropzone.addEventListener('drop', (event) => {
    const files = Array.from(event.dataTransfer?.files || []).filter((file) => /\.(html?|zip)$/i.test(file.name || ''));
    if (files.length) onFiles(files);
  });
  return true;
}

/** Open and wire the searchable notes result dialog. */
export function openNotesSearchModal({ root, App, escapeHtml = String, closeModal = () => {}, render = () => {}, document = globalThis.document, window = globalThis.window, requestFrame = globalThis.requestAnimationFrame, highlightMatch = () => {}, searchNotes = () => [], buildSnippet = () => '' } = {}) {
  if (!root) return false;
  const current = App.notesFilter?.search || '';
  const rows = () => searchNotes(App.notesPackage, root.querySelector('[data-notes-modal-search]')?.value || '', 20);
  root.innerHTML = `<div class="modal-overlay notes-search-overlay" id="modal-overlay"><div class="modal-box notes-search-modal" role="dialog" aria-modal="true" aria-labelledby="notes-search-title"><button type="button" class="notes-filter-close" aria-label="关闭">􀆄</button><h3 id="notes-search-title">搜索笔记</h3><div class="notes-search-field"><span aria-hidden="true">􀊫</span><input type="search" autofocus placeholder="搜索笔记标题或内容" value="${escapeHtml(current)}" data-notes-modal-search></div><div class="notes-search-results" data-notes-search-results></div></div></div></div>`;
  const input = root.querySelector('[data-notes-modal-search]');
  const results = root.querySelector('[data-notes-search-results]');
  const paint = () => {
    const found = rows();
    results.innerHTML = found.map(({ article, section }) => {
      const snippet = buildSnippet(article.body, input.value);
      return `<button type="button" class="notes-search-result" data-notes-search-target="${escapeHtml(article.id)}"><strong>${escapeHtml(article.title)}</strong><span>${escapeHtml(snippet)}</span><small>${escapeHtml(section.title)}</small></button>`;
    }).join('');
    results.querySelectorAll('[data-notes-search-target]').forEach((button) => { button.onclick = () => {
      const id = button.dataset.notesSearchTarget;
      const query = input.value.trim();
      closeModal();
      const jump = () => {
        const target = document.getElementById(`note-${id}`);
        if (!target) {
          App.notesFilter = { ...App.notesFilter, subject:'all', type:'all', bookmarked:false, search:'' };
          render();
          requestFrame(() => requestFrame(jump));
          return;
        }
        window.scrollTo({ top:Math.max(0, target.getBoundingClientRect().top + window.scrollY - 90), behavior:'auto' });
        if (query) requestFrame(() => highlightMatch(target, query));
      };
      requestFrame(jump);
    }; });
  };
  input.addEventListener('input', (event) => { event.stopPropagation(); paint(); });
  paint();
  root.querySelector('.notes-filter-close').onclick = closeModal;
  root.querySelector('.notes-search-overlay').onclick = (event) => { if (event.target === event.currentTarget) closeModal(); };
  requestFrame(() => input.focus());
  return true;
}

/** Open and bind the legacy combined notes filter/import modal. */
export function openNotesFilterModal({ root, App, subjects = [], types = [], typeLabels = {}, escapeHtml = String, closeModal = () => {}, render = () => {} } = {}) {
  if (!root) return false;
  const filter = App.notesFilter || { subject:'all', type:'all', bookmarked:false, search:'' };
  const choice = (kind, value, label, active) => `<button type="button" class="notes-filter-choice${active ? ' active' : ''}" data-modal-filter-${kind}="${escapeHtml(value)}">${escapeHtml(label)}</button>`;
  root.innerHTML = `<div class="modal-overlay notes-filter-overlay" id="modal-overlay"><div class="modal-box notes-filter-modal" role="dialog" aria-modal="true" aria-labelledby="notes-filter-title"><button type="button" class="notes-filter-close" aria-label="关闭">􀆄</button><h3 id="notes-filter-title">更多</h3><div class="notes-more-actions"><button type="button" data-modal-open-import>导入笔记</button><button type="button" data-modal-open-filter>筛选</button><button type="button" data-modal-open-search>搜索</button></div><button type="button" class="notes-filter-import" data-modal-import-notes>导入笔记</button><input class="hidden-input" type="file" multiple accept=".html,.htm,text/html" data-modal-notes-input><div class="notes-filter-search"><input type="search" placeholder="搜索笔记标题或内容" value="${escapeHtml(filter.search || '')}" data-modal-notes-search><button type="button" data-modal-search-apply>搜索</button></div><div class="notes-filter-section"><h4>笔记本（学科）</h4><div class="notes-filter-choices">${choice('subject','all','全部笔记本',filter.subject === 'all')}${subjects.map((value) => choice('subject',value,value,filter.subject === value)).join('')}</div></div><div class="notes-filter-section"><h4>类型</h4><div class="notes-filter-choices">${choice('type','all','全部类型',filter.type === 'all')}${types.map((value) => choice('type',value,typeLabels[value] || value,filter.type === value)).join('')}</div></div></div></div>`;
  root.querySelector('.notes-more-actions')?.remove();
  root.querySelector('.notes-filter-import')?.remove();
  root.querySelector('.notes-filter-search')?.remove();
  root.querySelectorAll('.notes-filter-section,.notes-filter-favorite').forEach((element) => element.classList.add('is-visible'));
  const favoriteFilter = root.querySelector('.notes-filter-favorite');
  const firstSection = root.querySelector('.notes-filter-section');
  if (favoriteFilter && firstSection) firstSection.parentNode.insertBefore(favoriteFilter, firstSection);
  root.querySelector('.notes-filter-close').onclick = closeModal;
  root.querySelectorAll('[data-modal-filter-subject]').forEach((button) => { button.onclick = () => { App.notesFilter = { ...filter, subject:button.dataset.modalFilterSubject }; closeModal(); render(); }; });
  root.querySelectorAll('[data-modal-filter-type]').forEach((button) => { button.onclick = () => { App.notesFilter = { ...filter, type:button.dataset.modalFilterType }; closeModal(); render(); }; });
  const favorite = root.querySelector('[data-modal-filter-bookmarked]');
  if (favorite) favorite.onclick = () => { App.notesFilter = { ...filter, bookmarked:!filter.bookmarked }; closeModal(); render(); };
  root.querySelector('.notes-filter-overlay').onclick = (event) => { if (event.target === event.currentTarget) closeModal(); };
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
  if (typeof ctx.renderLegacyNotesView === 'function') return ctx.renderLegacyNotesView(container);
  const { App, Utils, isArticleLinked, noteTocTitle, noteBookmarkIcon, noteTagHtml, bindNotesImport } = ctx;
  if (!App || !Utils || typeof ctx.buildNotesPageModel !== 'function') throw new TypeError('Notes view context is required');
  container.className = 'view-pad';
  const pack = App.notesPackage;
  if (!pack) {
    container.innerHTML = `<div class="center-col" style="min-height:72vh;"><div class="dropzone" id="notes-dropzone" tabindex="0"><div class="dz-icon">🗒️</div><h3>拖拽笔记文件到这里</h3><p>支持结构化 .html / .htm 与应用导出的笔记 .zip<br>将按 main h1、section.sec、article.kp 与 .md 结构导入笔记<br>包内脚本和样式不会执行，内容将套用本地界面</p><button class="btn btn-primary" id="pick-notes-file-btn" type="button">选择文件</button><input type="file" id="notes-file-input" class="hidden-input" multiple accept=".html,.htm,.zip,text/html,application/zip"><div class="dz-hint">或直接将文件拖入此区域</div></div><details class="format-guide notes-format-guide"><summary><h4>笔记数据格式</h4></summary><div class="format-guide-body"><p>推荐使用 <code>main h1</code> 作为标题，使用 <code>section.sec</code> 表示小节，使用 <code>article.kp</code> 表示知识点；知识点正文放在 <code>.md</code>，来源信息放在 <code>.src</code>。</p><div class="format-item"><b>示例结构</b><span><code>&lt;main&gt; &lt;h1&gt;标题&lt;/h1&gt; &lt;section class="sec"&gt;...&lt;article class="kp"&gt;&lt;div class="md"&gt;正文&lt;/div&gt;&lt;/article&gt;&lt;/section&gt; &lt;/main&gt;</code></span></div></div></details></div>`;
    bindNotesImport?.(container);
    ctx.bindEmptyAfterRender?.(container);
    return;
  }
  const model = ctx.buildNotesPageModel(pack, App);
  const toc = renderNotesToc(model.visibleTocGroups || [], { escapeHtml:Utils.escapeHtml, formatTitle:noteTocTitle, bookmarkIcon:noteBookmarkIcon, bookmarks:App.notesBookmarks });
  const content = renderNotesSections(model.filteredSections || pack.sections || [], { escapeHtml:Utils.escapeHtml, isArticleLinked, noteTag:noteTagHtml, bookmarkIcon:noteBookmarkIcon, bookmarks:App.notesBookmarks });
  const chapterArticles = (model.filteredSections || pack.sections || []).flatMap((section) => section.articles || []);
  const hasSectionTest = chapterArticles.some((article) => article.testConfig && isArticleLinked(article));
  const chapterTestArticle = hasSectionTest ? null : chapterArticles.find(isArticleLinked);
  container.innerHTML = renderNotesPage({ subject:pack.subject || '', toc, content, documentTitle:model.visibleTocGroups?.[0]?.title || pack.title, tocCollapsed:model.tocCollapsed, favoritesOnly:model.favoritesOnly, chapterTestId:chapterTestArticle?.id || '' }, { escapeHtml:Utils.escapeHtml, bookmarkIcon:noteBookmarkIcon });
  ctx.bindAfterRender?.(container, model);
}
