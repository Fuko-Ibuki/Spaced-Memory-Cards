/** Historical session detail renderer. */
export function renderRecordDetailView(container, ctx = {}) {
  const { App, Utils, findSessionRecord, recordQuestionList, renderPreviewSidebar, recordContextLabel,
    renderPreviewQuestion, render, capturePreviewAnchor, captureDesktopPreviewNav, restoreDesktopPreviewNav,
    restorePreviewAnchor, setupBrowseScrollSpy, document = globalThis.document, window = globalThis.window } = ctx;
  const record = findSessionRecord(App.recordDetailId);
  if (!record){ App.view='stats'; render(); return; }
  const showAns = App._recordShowAnswers !== false;
  const items = recordQuestionList(record);
  const grouped = items.length ? [{type:'paper',items}] : [];
  const detailMap = new Map((record.details||[]).map(d=>[d.uid,d]));
  const sidebarHtml = renderPreviewSidebar(grouped, 'rq', {detailMap, mode:record.mode});
  const contextLabel = recordContextLabel(record);
  const groupedHtml = items.length ? (()=>{
    let previousReadingId='';
    const qHtml = items.map((x,i)=>{
      const q=x.question;
      const shown=q.type==='reading'&&q.readingId===previousReadingId;
      previousReadingId=q.type==='reading'?q.readingId:'';
      return renderPreviewQuestion(q, i+1, {showAns, detail:x.detail, idPrefix:'rq', actions:false, mode:record.mode, deckId:record.deckId, readingArticleShown:shown});
    }).join('');
    return `<div class="browse-section"><h3>整卷（${items.length} 题）</h3>${qHtml}</div>`;
  })() : '';
  container.className = 'view-pad has-fixed-previewbar fade-in';
  container.innerHTML = `
    <div class="container" style="max-width:1120px;">
      <div class="record-topbar">
        <div class="browse-answer-fixed">
          <div class="label" style="font-size:13px;">显示答案</div>
          <button type="button" class="switch ${showAns?'on':''}" id="record-answer-switch" aria-label="显示答案" aria-pressed="${showAns?'true':'false'}"><span class="knob"></span></button>
        </div>
        <div class="record-title">
          <h2>${Utils.escapeHtml(contextLabel)}</h2>
          <p>${Utils.fmtDateTime(record.startedAt)} · ${Utils.fmtScore(record.score)}/${Utils.fmtScore(record.maxScore)} 分 · ${record.percentage}%</p>
        </div>
        <button class="btn btn-secondary" id="record-back-btn" type="button"><span class="arrow-symbol" aria-hidden="true">←</span> 返回统计</button>
        <button class="btn btn-secondary browse-nav-toggle" type="button">题目导航</button>
        <div class="browse-sidebar mobile-nav-dropdown mobile-collapsed">${sidebarHtml}</div>
      </div>
      <div class="browse-shell">
        <div class="browse-main record-paper">
          <div class="record-mobile-title">
            <h2>${Utils.escapeHtml(contextLabel)}</h2>
            <p>${Utils.fmtDateTime(record.startedAt)} · ${Utils.fmtScore(record.score)}/${Utils.fmtScore(record.maxScore)} 分 · ${record.percentage}%</p>
          </div>
          ${groupedHtml || `<div class="empty-state"><span class="e-icon">□</span><p>这条记录没有逐题详情</p></div>`}
        </div>
        <div class="browse-sidebar mobile-collapsed">${sidebarHtml}</div>
      </div>
    </div>
  `;
  document.getElementById('record-back-btn').onclick = ()=>{ App.view='stats'; render(); };
  document.getElementById('record-answer-switch').onclick = ()=>{
    const anchor = capturePreviewAnchor(container);
    const navState = captureDesktopPreviewNav(container);
    App._recordShowAnswers = !showAns;
    render();
    restoreDesktopPreviewNav(document.getElementById('view'), navState);
    restorePreviewAnchor(document.getElementById('view'), anchor);
  };
  const recordNavToggle = container.querySelector('.browse-nav-toggle');
  if (recordNavToggle) recordNavToggle.onclick = ()=>{
    const sidebar = container.querySelector('.browse-sidebar');
    if (sidebar){
      const collapsed = sidebar.classList.toggle('mobile-collapsed');
      recordNavToggle.textContent = collapsed ? '题目导航' : '收起导航';
    }
  };
  container.querySelectorAll('[data-jump]').forEach(a=>{
    a.addEventListener('click', e=>{
      e.preventDefault();
      const target = document.getElementById('rq-'+a.dataset.jump);
      if (target){
        target.scrollIntoView({block:'start'});
      }
      if (window.matchMedia && window.matchMedia('(max-width:640px)').matches){
        const sidebar = container.querySelector('.browse-sidebar');
        const toggle = container.querySelector('.browse-nav-toggle');
        if (sidebar) sidebar.classList.add('mobile-collapsed');
        if (toggle) toggle.textContent = '题目导航';
      }
    });
  });
  setupBrowseScrollSpy(container, 'rq');
}
