/** Setup screen renderer, isolated behind explicit legacy-context dependencies. */
export function renderSetupView(container, ctx = {}) {
  const { App, Utils, handleFiles, loadDeckFromRaw, selectLocalDeck, DEMO_DECK_RAW,
    TYPE_ORDER, MODE_INFO, QuestionTypes, TIME_LIMIT_MAX_MINUTES, getChapters, matchesChapter,
    matchesSourceScope, planMockExam, computeSelectedQuestions, dueCount, tfPolarityCountsFromQuestions,
    getDeckUidSet, hasRelatedNotesForDeck, ensureSetupCollapse, setMobileSetupCollapse,
    advancedOpen = false, setAdvancedOpen = () => {}, switchLearningMode, saveSettings, render, startSession, Store,
    STORAGE_KEYS, document = globalThis.document, window = globalThis.window } = ctx;
  const s = App.settings;
  const deck = App.deck;
  const setupModel = ctx.buildSetupModel?.({
    deck, settings:s, typeOrder:TYPE_ORDER, getChapters, matchesChapter, matchesSourceScope,
    clamp:Utils.clamp, maxTimeLimit:TIME_LIMIT_MAX_MINUTES
  });
  const modeCards = ['flashcard','learn','test'].map(key=>{
    const m = MODE_INFO[key];
    return `<button type="button" class="mode-card ${s.mode===key?'selected':''}" data-mode="${key}">
      <span class="mode-icon">${m.icon}</span><h4>${m.title}</h4><p>${m.desc}</p><span class="mode-tag">${m.tag}</span>
    </button>`;
  }).join('');
  const chapters = setupModel?.chapters || getChapters(deck);
  if (!setupModel && s.chapterFilter!=='all' && !chapters.includes(s.chapterFilter)) s.chapterFilter = 'all';
  const chapterQs = setupModel?.chapterQuestions || deck.questions.filter(q=>matchesChapter(q, s));
  const scopedQs = setupModel?.scopedQuestions || chapterQs.filter(q=>matchesSourceScope(q, s, deck.id));
  const scopedByType = setupModel?.questionsByType || Object.fromEntries(TYPE_ORDER.map(t=>[t,scopedQs.filter(q=>q.type===t)]));
  const presentTypes = setupModel?.presentTypes || TYPE_ORDER.filter(t=>scopedByType[t] && scopedByType[t].length);
  const typeChips = presentTypes.map(t=>{
    const on = !!s.includeTypes[t];
    return `<button type="button" class="type-chip ${on?'on':''}" data-type="${t}">
      <span class="chip-check icon-symbol">${on?'✓':'○'}</span>${QuestionTypes[t].label}<span class="cnt">${scopedByType[t].length}</span>
    </button>`;
  }).join('');
  if (!setupModel && typeof s.questionLimit==='number'){
    s.questionLimit = Utils.clamp(Math.floor(s.questionLimit)||1, 1, Math.max(1, deck.totalQuestions));
  }
  const mockPlan = s.mockExam ? planMockExam(deck, s, 100) : null;
  const selectedQs = s.mockExam && mockPlan
    ? deck.questions.filter(q=>false) /* 占位，实际抽题在 buildQueue 中按 mockPlan 处理 */
    : computeSelectedQuestions(deck, s);
  const previewQs = (!s.mockExam && s.questionLimit!=='all') ? selectedQs.slice(0, s.questionLimit) : selectedQs;
  const previewCount = s.mockExam && mockPlan ? mockPlan.totalCount : previewQs.length;
  const previewScore = s.mockExam && mockPlan ? mockPlan.achievedTotal : previewQs.reduce((sum,q)=>sum+(Number(s.points[q.type])||0),0);
  const dueN = dueCount(deck, App.srs);
  const quickNums = setupModel?.quickQuantities || [10,20,30,50].filter(n=>n<deck.totalQuestions);
  const qtyHtml = quickNums.map(n=>`<button type="button" data-qty="${n}" class="${s.questionLimit===n?'active':''}">${n}题</button>`).join('')
    + `<button type="button" data-qty="all" class="${s.questionLimit==='all'?'active':''}">全部</button>`;
  const customQtyVal = setupModel?.customQuantity ?? ((typeof s.questionLimit==='number' && !quickNums.includes(s.questionLimit)) ? s.questionLimit : '');
  const timeLimitPresets = setupModel?.timeLimitPresets || [15,30,45,60];
  const timeLimitMinutes = setupModel?.timeLimitMinutes ?? Math.max(1, Math.min(TIME_LIMIT_MAX_MINUTES, parseInt(s.timeLimitMinutes,10) || 15));
  const timeLimitCustomActive = setupModel?.timeLimitCustomActive ?? !timeLimitPresets.includes(timeLimitMinutes);
  const mockPreviewLine = mockPlan ? TYPE_ORDER.filter(t=>mockPlan.counts[t]>0).map(t=>`${QuestionTypes[t].label} ${mockPlan.counts[t]} 道`).join('、') : '';
  const tfPol = tfPolarityCountsFromQuestions(scopedQs);
  const showTfFilter = s.mode!=='test' && s.includeTypes.trueFalse && tfPol.trueCount>0 && tfPol.falseCount>0;
  const reviewSet = getDeckUidSet('review', deck.id);
  const wrongSet = getDeckUidSet('wrong', deck.id);
  const reviewCount = chapterQs.filter(q=>reviewSet.has(q.uid)).length;
  const wrongCount = chapterQs.filter(q=>wrongSet.has(q.uid)).length;
  const sourceScope = s.sourceScope || 'all';
  const sourceScopeHtml = [
    {key:'all', label:'全部题库', count:chapterQs.length},
    {key:'wrong', label:'错题本', count:wrongCount},
    {key:'review', label:'复习本', count:reviewCount}
  ].map(x=>`<button type="button" data-source-scope="${x.key}" class="${sourceScope===x.key?'active':''}">${x.label} ${x.count}</button>`).join('');
  const chapterHtml = chapters.length ? `
    <div class="chapter-filter-row">
      <span class="tf-filter-label">章节筛选</span>
      <div class="chapter-chip-row">
        <button type="button" class="chapter-chip ${(s.chapterFilter||'all')==='all'?'active':''}" data-chapter-filter="all">全部</button>
        ${chapters.map(ch=>`<button type="button" class="chapter-chip ${s.chapterFilter===ch?'active':''}" data-chapter-filter="${Utils.escapeHtml(ch)}">${Utils.escapeHtml(ch)}</button>`).join('')}
      </div>
    </div>` : '';
  const manyLocalDecks = App.localDecks && App.localDecks.length>3;
  const localDeckSelector = App.localDecks && App.localDecks.length>1 ? `
    <div class="deck-switcher ${manyLocalDecks?'too-many':''}">
      ${App.localDecks.map(d=>`<button type="button" class="${d.id===deck.id?'active':''}" data-local-deck="${Utils.escapeHtml(d.id)}">
        <span>${Utils.escapeHtml(d.meta.title)}</span><b>${d.totalQuestions}</b>
      </button>`).join('')}
    </div>
    <div class="deck-switch-select ${manyLocalDecks?'too-many':''}">
      <select id="deck-switch-select" aria-label="切换题库">
        ${App.localDecks.map(d=>`<option value="${Utils.escapeHtml(d.id)}" ${d.id===deck.id?'selected':''}>${Utils.escapeHtml(d.meta.title)}（${d.totalQuestions}题）</option>`).join('')}
      </select>
    </div>` : '';
  const mockRuleText = '抽题规则：优先抽取未完成的题目；题库全部完成一遍后，将提高错题本与复习本的抽取权重。';
  const startButtonText = previewCount>0 ? `开始学习 (${previewCount}题) <span class="arrow-symbol" aria-hidden="true">→</span>` : '没有可学习题目';
  const mobileLayout = window.matchMedia && window.matchMedia('(max-width:640px)').matches;
  const collapseState = ensureSetupCollapse();
  if (collapseState.range !== collapseState.answer){
    const pairOpen = !!(collapseState.range || collapseState.answer);
    collapseState.range = pairOpen;
    collapseState.answer = pairOpen;
  }
  const activeMobileCollapse = mobileLayout ? ['range','answer','advanced'].find(key=>collapseState[key]) : null;
  const rangeOpen = !!collapseState.range;
  const answerOpen = !!collapseState.answer;
  const advancedVisible = mobileLayout ? activeMobileCollapse==='advanced' : advancedOpen;

  container.className = 'view-pad fade-in';
  container.innerHTML = `
    <div class="container setup-container">
      <div class="deck-info-card">
        <span class="deck-emoji">📚</span>
        <div>
          <h2>${Utils.escapeHtml(deck.meta.title)}</h2>
          <p>${Utils.escapeHtml(deck.meta.description||deck.meta.subject||'')} · 共 ${deck.totalQuestions} 题</p>
        </div>
        <div class="deck-actions">
          ${hasRelatedNotesForDeck(deck) ? '<button class="btn btn-secondary" id="setup-notes-btn" type="button">查看笔记</button>' : ''}
          <button class="btn btn-secondary" id="browse-deck-btn" type="button">浏览整卷</button>
          <button class="btn btn-secondary swap" id="swap-deck-btn" type="button">导入题库</button>
        </div>
      </div>
      ${localDeckSelector}

      <div class="section-title">学习模式<span class="line"></span></div>
      <div class="mode-grid">${modeCards}</div>

      <div class="setup-grid">
        <div class="panel setup-panel ${rangeOpen?'open':''}" data-collapse-key="range">
          <button type="button" class="mobile-collapse-head" aria-expanded="${rangeOpen?'true':'false'}"><span>题目范围</span><span class="chev">${rangeOpen?'􀄥':'􀄧'}</span></button>
          <div class="mobile-collapse-body">
          <div class="section-title">题目范围<span class="line"></span></div>
          <div class="source-scope-row">
            <span class="tf-filter-label">学习来源</span>
            <div class="seg">${sourceScopeHtml}</div>
          </div>
          <div class="chips-row">${typeChips}
            <button type="button" class="type-chip" id="type-select-all" style="border-style:dashed;">全选</button>
            <button type="button" class="type-chip" id="type-select-none" style="border-style:dashed;">全不选</button>
          </div>
          ${chapterHtml}
          ${showTfFilter ? `
          <div class="tf-filter-row">
            <span class="tf-filter-label">判断题范围（便于集中记忆）</span>
            <div class="seg">
              <button type="button" data-tffilter="all" class="${(s.tfFilter||'all')==='all'?'active':''}">全部 ${tfPol.total}</button>
              <button type="button" data-tffilter="true" class="${s.tfFilter==='true'?'active':''}">仅“对” ${tfPol.trueCount}</button>
              <button type="button" data-tffilter="false" class="${s.tfFilter==='false'?'active':''}">仅“错” ${tfPol.falseCount}</button>
            </div>
          </div>` : ''}
          ${s.mode==='flashcard' ? `
          <div class="toggle-row" style="margin-top:6px;">
            <div><div class="label">仅复习到期卡片</div><div class="desc">当前到期 ${dueN} / ${presentTypes.reduce((n,t)=>n+deck.byType[t].length,0)} 张</div></div>
            <button type="button" class="switch ${s.flashcardScope==='due'?'on':''}" data-switch="flashcardScope" aria-label="仅复习到期卡片" aria-pressed="${s.flashcardScope==='due'}"><span class="knob"></span></button>
          </div>` : ''}
          <div class="toggle-row">
            <div><div class="label"><span class="emoji-icon">🎯</span> 模拟考试模式</div><div class="desc">按各题型分值自动配比抽题，凑近满分 100 分</div></div>
            <button type="button" class="switch ${s.mockExam?'on':''}" data-switch="mockExam" aria-label="模拟考试模式" aria-pressed="${s.mockExam?'true':'false'}"><span class="knob"></span></button>
          </div>
          ${s.mockExam ? `
            <div class="mock-preview">${mockPlan ? `将抽取 <b>${mockPlan.totalCount}</b> 道题：${mockPreviewLine}，合计 <b>${Utils.fmtScore(mockPlan.achievedTotal)}</b> 分${mockPlan.achievedTotal<100?'（题库题量有限，暂无法凑满 100 分）':''}<br>${mockRuleText}` : '请先勾选至少一种题型'}</div>
          ` : `
          <div class="section-title" style="margin-top:18px;">题量<span class="line"></span></div>
          <div class="qty-row">
            <div class="seg">${qtyHtml}</div>
            <input type="number" class="num-input" id="qty-custom" min="1" max="${deck.totalQuestions}" placeholder="自定义" value="${customQtyVal}">
          </div>`}
          </div>
        </div>

        <div class="panel setup-panel ${answerOpen?'open':''}" data-collapse-key="answer">
          <button type="button" class="mobile-collapse-head" aria-expanded="${answerOpen?'true':'false'}"><span>答题设置</span><span class="chev">${answerOpen?'􀄥':'􀄧'}</span></button>
          <div class="mobile-collapse-body">
          <div class="section-title">答题设置<span class="line"></span></div>
          <div class="toggle-row">
            <div><div class="label">题目顺序乱序</div><div class="desc">每次学习打乱题目出现顺序</div></div>
            <button type="button" class="switch ${s.shuffleQuestions?'on':''}" data-switch="shuffleQuestions" aria-label="题目顺序乱序" aria-pressed="${s.shuffleQuestions?'true':'false'}"><span class="knob"></span></button>
          </div>
          <div class="toggle-row">
            <div><div class="label">选项顺序乱序</div><div class="desc">仅影响单选题，正确答案随内容一起移动</div></div>
            <button type="button" class="switch ${s.shuffleOptions?'on':''}" data-switch="shuffleOptions" aria-label="选项顺序乱序" aria-pressed="${s.shuffleOptions?'true':'false'}"><span class="knob"></span></button>
          </div>
          <div class="toggle-row">
            <div><div class="label">选择模式</div><div class="desc">简答题与填空题改为选项作答；多空填空题逐空选择</div></div>
            <button type="button" class="switch ${s.selectionMode?'on':''}" data-switch="selectionMode" aria-label="选择模式" aria-pressed="${s.selectionMode?'true':'false'}"><span class="knob"></span></button>
          </div>
          <div class="toggle-row">
            <div><div class="label">限时模式</div><div class="desc">倒计时结束后自动结束本轮答题</div></div>
            <button type="button" class="switch ${s.timeLimitEnabled?'on':''}" data-switch="timeLimitEnabled" aria-label="限时模式" aria-pressed="${s.timeLimitEnabled?'true':'false'}"><span class="knob"></span></button>
          </div>
          ${s.timeLimitEnabled ? `
            <div class="time-limit-options">
              <div class="time-limit-choice-row">
                <div class="seg time-limit-presets">
                ${timeLimitPresets.map(m=>`<button type="button" data-time-limit="${m}" class="${timeLimitMinutes===m?'active':''}">${m}</button>`).join('')}
                </div>
                <input type="number" class="num-input time-limit-custom-input" id="time-limit-custom" min="1" max="${TIME_LIMIT_MAX_MINUTES}" placeholder="自定义" value="${timeLimitCustomActive ? timeLimitMinutes : ''}" aria-label="自定义分钟数">
                <span class="time-limit-unit">分钟</span>
              </div>
              <div class="time-limit-range-note">可自定义 1～240 分钟</div>
            </div>` : ''}
          </div>
        </div>
      </div>

      <div class="panel adv-panel">
        <button type="button" class="collapsible-head ${advancedVisible?'open':''}" id="adv-head" aria-expanded="${advancedVisible?'true':'false'}"><span class="chev">${advancedVisible?'􀄥':'􀄧'}</span><span>高级设置 · 各题型分值</span><span class="line"></span></button>
        <div class="collapsible-body ${advancedVisible?'open':''}" id="adv-body">
          <div class="points-grid">
            ${presentTypes.map(t=>`<div class="points-item"><span>${QuestionTypes[t].label}</span><input type="number" class="num-input" min="0" step="0.5" data-points="${t}" value="${s.points[t]}"></div>`).join('')}
          </div>
          <button type="button" class="btn btn-ghost" id="restore-points-btn" style="margin-top:14px;font-size:12.5px;padding:8px 14px;">↺ 恢复默认分值</button>
        </div>
      </div>

      <div class="start-bar">
        <div class="est">已选 <b class="num">${previewCount}</b> 题 · 满分 <b class="num">${Utils.fmtScore(previewScore)}</b> 分</div>
        <button class="btn btn-primary btn-lg ${previewCount===0?'is-empty':''}" id="start-btn" type="button" ${previewCount===0?'disabled':''}>${startButtonText}</button>
      </div>
    </div>
  `;

  document.getElementById('swap-deck-btn').onclick = ()=>{ App.view='load'; render(); };
  const setupNotesBtn = document.getElementById('setup-notes-btn');
  if (setupNotesBtn) setupNotesBtn.onclick = ()=>{ App.view='notes'; Store.setJSON(STORAGE_KEYS.currentView, App.view); render(); };
  document.getElementById('browse-deck-btn').onclick = ()=>{ App.browseScope='all'; App.browseBackView='setup'; App.view='browse'; render(); };
  container.querySelectorAll('[data-local-deck]').forEach(btn=>btn.onclick=()=>selectLocalDeck(btn.dataset.localDeck));
  const deckSelect = document.getElementById('deck-switch-select');
  if (deckSelect) deckSelect.onchange = ()=>selectLocalDeck(deckSelect.value);
  container.querySelectorAll('.mobile-collapse-head').forEach(btn=>btn.onclick=()=>{
    const panel = btn.closest('.setup-panel');
    if (panel){
      const open = !panel.classList.contains('open');
      panel.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      const chev=btn.querySelector('.chev');
      if (chev) chev.textContent=open?'􀄥':'􀄧';
      const key = panel.dataset.collapseKey;
      if (key){
        if (key==='range' || key==='answer'){
          if (mobileLayout){
            setMobileSetupCollapse(open ? key : null);
            render();
            return;
          }
          const state = ensureSetupCollapse();
          state.range = open;
          state.answer = open;
          container.querySelectorAll('.setup-panel[data-collapse-key="range"], .setup-panel[data-collapse-key="answer"]').forEach(pairPanel=>{
            pairPanel.classList.toggle('open', open);
            const pairHead = pairPanel.querySelector('.mobile-collapse-head');
            if (pairHead){ pairHead.setAttribute('aria-expanded', open ? 'true' : 'false'); const pairChev=pairHead.querySelector('.chev'); if (pairChev) pairChev.textContent=open?'􀄥':'􀄧'; }
          });
          return;
        }
        ensureSetupCollapse()[key] = open;
      }
    }
  });
  container.querySelectorAll('[data-mode]').forEach(btn=>btn.onclick=()=>switchLearningMode(btn.dataset.mode));
  container.querySelectorAll('[data-type]').forEach(btn=>btn.onclick=()=>{ const t=btn.dataset.type; s.includeTypes[t]=!s.includeTypes[t]; saveSettings(); render(); });
  container.querySelectorAll('[data-source-scope]').forEach(btn=>btn.onclick=()=>{ s.sourceScope=btn.dataset.sourceScope; saveSettings(); render(); });
  container.querySelectorAll('[data-chapter-filter]').forEach(btn=>btn.onclick=()=>{ s.chapterFilter=btn.dataset.chapterFilter; saveSettings(); render(); });
  const selAllBtn = document.getElementById('type-select-all');
  if (selAllBtn) selAllBtn.onclick = ()=>{ presentTypes.forEach(t=>s.includeTypes[t]=true); saveSettings(); render(); };
  const selNoneBtn = document.getElementById('type-select-none');
  if (selNoneBtn) selNoneBtn.onclick = ()=>{ presentTypes.forEach(t=>s.includeTypes[t]=false); saveSettings(); render(); };
  container.querySelectorAll('[data-switch]').forEach(sw=>sw.onclick=()=>{
    const key = sw.dataset.switch;
    s[key] = key==='flashcardScope' ? (s[key]==='due'?'all':'due') : !s[key];
    saveSettings(); render();
  });
  container.querySelectorAll('[data-qty]').forEach(btn=>btn.onclick=()=>{
    const v = btn.dataset.qty; s.questionLimit = v==='all' ? 'all' : parseInt(v,10); saveSettings(); render();
  });
  container.querySelectorAll('[data-tffilter]').forEach(btn=>btn.onclick=()=>{
    s.tfFilter = btn.dataset.tffilter; saveSettings(); render();
  });
  const qtyCustom = document.getElementById('qty-custom');
  if (qtyCustom){
    const applyCustomQty = ()=>{
      const v = parseInt(qtyCustom.value,10);
      if (v>0){ s.questionLimit = Utils.clamp(v,1,deck.totalQuestions); saveSettings(); render(); }
    };
    qtyCustom.onchange = applyCustomQty;
    qtyCustom.onkeydown = e=>{ if (e.key==='Enter'){ e.preventDefault(); applyCustomQty(); } };
  }
  container.querySelectorAll('[data-time-limit]').forEach(btn=>btn.onclick=()=>{
    s.timeLimitMinutes = Utils.clamp(parseInt(btn.dataset.timeLimit,10)||15, 1, TIME_LIMIT_MAX_MINUTES);
    saveSettings(); render();
  });
  const customTimeLimit = document.getElementById('time-limit-custom');
  if (customTimeLimit){
    customTimeLimit.oninput = ()=>{
      const v = parseInt(customTimeLimit.value,10);
      if (Number.isFinite(v) && v > TIME_LIMIT_MAX_MINUTES) customTimeLimit.value = String(TIME_LIMIT_MAX_MINUTES);
    };
    const applyCustomTimeLimit = ()=>{
      const v = parseInt(customTimeLimit.value,10);
      if (v>0){ s.timeLimitMinutes = Utils.clamp(v,1,TIME_LIMIT_MAX_MINUTES); saveSettings(); render(); }
    };
    customTimeLimit.onchange = applyCustomTimeLimit;
    customTimeLimit.onkeydown = e=>{ if (e.key==='Enter'){ e.preventDefault(); applyCustomTimeLimit(); } };
  }
  const advHead=document.getElementById('adv-head'), advBody=document.getElementById('adv-body');
  advHead.onclick = ()=>{
    const open = !advBody.classList.contains('open');
    if (mobileLayout){
      setMobileSetupCollapse(open ? 'advanced' : null);
      render();
      return;
    }
    setAdvancedOpen(open);
    ensureSetupCollapse().advanced = open;
    advHead.classList.toggle('open', open);
    advHead.setAttribute('aria-expanded', open ? 'true' : 'false');
    const advChev=advHead.querySelector('.chev');
    if (advChev) advChev.textContent=open?'􀄥':'􀄧';
    advBody.classList.toggle('open', open);
  };
  container.querySelectorAll('[data-points]').forEach(inp=>inp.onchange=()=>{
    const t=inp.dataset.points, v=parseFloat(inp.value);
    s.points[t] = isNaN(v) ? 0 : Math.max(0,v);
    saveSettings(); render();
  });
  const restorePointsBtn = document.getElementById('restore-points-btn');
  if (restorePointsBtn) restorePointsBtn.onclick = ()=>{
    TYPE_ORDER.forEach(t=>{ s.points[t] = QuestionTypes[t].defaultPoints; });
    saveSettings(); render();
  };
  document.getElementById('start-btn').onclick = startSession;
}
