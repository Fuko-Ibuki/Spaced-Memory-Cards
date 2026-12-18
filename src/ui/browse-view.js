/** Browse screen renderer isolated with its presentation dependencies injected. */
export function renderBrowseView(container, ctx = {}) {
  const { App, Utils, QuestionTypes, getChapters, normalizeChapterSelection, orderedDeckQuestions,
    isInNotebook, buildBrowseSidebarGroups, getDeckUidList, findDeckQuestion, chapterDropdownHtml,
    renderPreviewSidebar, renderPreviewQuestion, capturePreviewAnchor, captureDesktopPreviewNav,
    restoreDesktopPreviewNav, restorePreviewAnchor, startWrongBookTest, saveBrowseScrollForScope,
    restoreBrowseScrollForScope, bindChapterDropdownDismiss, bindPreviewQuestionActions, setupBrowseScrollSpy,
    render, document = globalThis.document, window = globalThis.window } = ctx;
  const deck = App.deck;
  const showAns = App._browseShowAnswers !== false;
  const scope = App.browseScope || 'all';
  const chapters = getChapters(deck);
  const selectedChapters = normalizeChapterSelection(chapters);
  let qs = orderedDeckQuestions(deck);
  if (scope==='review') qs = qs.filter(q=>isInNotebook('review', q.uid, deck.id));
  if (scope==='wrong') qs = qs.filter(q=>isInNotebook('wrong', q.uid, deck.id));
  if (selectedChapters.length) qs = qs.filter(q=>selectedChapters.includes(q.chapter));
  const grouped = buildBrowseSidebarGroups(qs);
  const wrongCount = getDeckUidList('wrong', deck.id).filter(uid=>findDeckQuestion(uid)).length;
  const scopeButtons = [
    {key:'all', label:'整卷', count:deck.totalQuestions},
    {key:'wrong', label:'错题本', count:wrongCount},
    {key:'review', label:'复习本', count:getDeckUidList('review', deck.id).filter(uid=>findDeckQuestion(uid)).length}
  ].map(x=>`<button type="button" data-browse-scope="${x.key}" class="${scope===x.key?'active':''}">${x.label} ${x.count}</button>`).join('');
  const chapterFilterHtml = chapters.length ? `<div class="browse-filter-line"><span>筛选章节</span>${chapterDropdownHtml(chapters, selectedChapters)}${selectedChapters.length ? '<button type="button" class="chapter-clear-btn" data-browse-chapter-clear="1">清除筛选</button>' : ''}</div>` : '';
  const wrongTestStrip = scope==='wrong' && wrongCount>0 ? `
    <div class="wrong-test-strip">
      <div>
        <strong>错题本测试</strong>
        <span>将从错题本的 ${wrongCount} 题开始测试；测试中答对的题目会在结算后自动移出错题本。</span>
      </div>
      <button class="btn btn-primary" id="wrong-test-btn" type="button">从错题本开始测试</button>
    </div>` : '';

  const hasNav = grouped.length > 0;
  const showAnswerControl = grouped.length > 0;
  const sidebarHtml = hasNav ? renderPreviewSidebar(grouped, 'bq') : '';
  const mobileSidebarHtml = hasNav ? renderPreviewSidebar(grouped, 'bq', {showChapters:true}) : '';

  const mainHtml = qs.length ? (()=>{
    let previousReadingId='';
    const items = qs.map((q,i)=>{
      const shown=q.type==='reading'&&q.readingId===previousReadingId;
      previousReadingId=q.type==='reading'?q.readingId:'';
      return renderPreviewQuestion(q, i+1, {showAns, idPrefix:'bq', actions:true, readingArticleShown:shown});
    }).join('');
    return `<div class="browse-section"><h3>整卷（${qs.length} 题）</h3>${items}</div>`;
  })() : `<div class="empty-state browse-empty-state"><span class="e-icon">□</span><p>当前筛选下没有题目</p></div>`;

  container.className = 'view-pad has-fixed-previewbar fade-in';
  container.innerHTML = `
    <div class="container setup-container browse-container">
      <div class="browse-topbar">
        ${showAnswerControl ? `<div class="browse-answer-fixed">
          <div class="label" style="font-size:13px;">显示答案</div>
          <button type="button" class="switch ${showAns?'on':''}" id="browse-answer-switch" aria-label="显示答案" aria-pressed="${showAns?'true':'false'}"><span class="knob"></span></button>
        </div>` : '<div class="browse-answer-placeholder" aria-hidden="true"></div>'}
        <div class="browse-filter-pack">
          <div class="seg">${scopeButtons}</div>
          ${chapterFilterHtml}
          ${hasNav ? '<button class="btn btn-secondary browse-nav-toggle" type="button">题目导航</button>' : ''}
        </div>
        <button class="btn btn-secondary" id="browse-back-btn" type="button"><span class="arrow-symbol" aria-hidden="true">←</span> 返回学习</button>
        ${hasNav ? `<div class="browse-sidebar mobile-nav-dropdown show-chapters mobile-collapsed">${mobileSidebarHtml}</div>` : ''}
      </div>
      ${wrongTestStrip}
      <div class="browse-shell ${hasNav?'':'is-empty'}">
        <div class="browse-main ${hasNav?'':'is-empty'}">${mainHtml}</div>
        ${hasNav ? `<div class="browse-sidebar mobile-collapsed">${sidebarHtml}</div>` : ''}
      </div>
    </div>
  `;
  document.getElementById('browse-back-btn').onclick = ()=>{ App.view=App.browseBackView||'setup'; render(); };
  const answerSwitch = document.getElementById('browse-answer-switch');
  if (answerSwitch) answerSwitch.onclick = ()=>{
    const anchor = capturePreviewAnchor(container);
    const navState = captureDesktopPreviewNav(container);
    App._browseShowAnswers = !showAns;
    render();
    restoreDesktopPreviewNav(document.getElementById('view'), navState);
    restorePreviewAnchor(document.getElementById('view'), anchor);
  };
  const wrongTestBtn = document.getElementById('wrong-test-btn');
  if (wrongTestBtn) wrongTestBtn.onclick = startWrongBookTest;
  const browseNavToggle = container.querySelector('.browse-nav-toggle');
  if (browseNavToggle) browseNavToggle.onclick = ()=>{
    const sidebar = container.querySelector('.mobile-nav-dropdown');
    if (sidebar){
      const collapsed = sidebar.classList.toggle('mobile-collapsed');
      browseNavToggle.textContent = collapsed ? '题目导航' : '收起导航';
    }
  };
  container.querySelectorAll('[data-browse-scope]').forEach(btn=>btn.onclick=()=>{
    saveBrowseScrollForScope(scope);
    App.browseScope=btn.dataset.browseScope;
    render();
    restoreBrowseScrollForScope(App.browseScope);
  });
  container.querySelectorAll('[data-browse-chapter]').forEach(inp=>inp.onchange=()=>{
    const ch = inp.dataset.browseChapter;
    const set = new Set(App.browseChapters||[]);
    if (inp.checked) set.add(ch); else set.delete(ch);
    App.browseChapters = [...set];
    render();
  });
  const chapterAll = container.querySelector('[data-browse-chapter-all]');
  if (chapterAll) chapterAll.onclick = ()=>{ App.browseChapters=[]; render(); };
  const chapterClear = container.querySelector('[data-browse-chapter-clear]');
  if (chapterClear) chapterClear.onclick = ()=>{ App.browseChapters=[]; render(); };
  bindChapterDropdownDismiss(container);
  bindPreviewQuestionActions(container);
  container.querySelectorAll('[data-jump]').forEach(a=>{
    a.addEventListener('click', e=>{
      e.preventDefault();
      const target = document.getElementById('bq-'+a.dataset.jump);
      if (target) target.scrollIntoView({block:'start'});
      if (window.matchMedia && window.matchMedia('(max-width:640px)').matches){
        const sidebar = container.querySelector('.mobile-nav-dropdown');
        const toggle = container.querySelector('.browse-nav-toggle');
        if (sidebar) sidebar.classList.add('mobile-collapsed');
        if (toggle) toggle.textContent = '题目导航';
      }
    });
  });
  setupBrowseScrollSpy(container);
}
