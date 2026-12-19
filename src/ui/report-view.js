/** Session report screen renderer. */
export function renderReportView(container, ctx = {}) {
  const { App, Utils, TYPE_ORDER, buildTypeBarChart, animateScoreCounter,
    renderFillAnswerPartsHtml, plainAnswer, getCardAnnotation, detailScoreText, recordContextLabel,
    startSession, render, document = globalThis.document } = ctx;
  const r = App.lastReport;
  if (!r){ App.view='setup'; render(); return; }
  container.className = 'view-pad fade-in';

  const typeBreakdownHtml = buildTypeBarChart(
    TYPE_ORDER.filter(t=>r.byType[t] && r.byType[t].total>0)
      .map(t=>({ type:t, pct: r.byType[t].maxScore>0 ? Math.round((r.byType[t].score/r.byType[t].maxScore)*100) : 0, sub:`${Utils.fmtScore(r.byType[t].score)}/${Utils.fmtScore(r.byType[t].maxScore)}分` }))
  );

  const snapshotMap = new Map((r.questionSnapshots || []).map(q=>[q.uid, q]));
  const qaListHtml = r.details.map((d,i)=>{
    const status = ['ok','good','mid','no'].includes(d.status) ? d.status : 'no';
    const snapshot = snapshotMap.get(d.uid);
    const userAnswerHtml = d.type==='fillInTheBlank'
      ? renderFillAnswerPartsHtml(d.userAnswer, snapshot && snapshot.answers)
      : Utils.escapeHtml(plainAnswer(d.userAnswer) || '（未作答）');
    const statusIcon = (status==='mid' || status==='good') ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12"></path></svg>' : {ok:'<span class="icon-symbol">✓</span>',no:'<span class="icon-symbol">✗</span>'}[status];
    const annotation = getCardAnnotation(d.uid, r.deckId).trim();
    const annotationHtml = annotation ? `<div class="row question-annotation-row"><div class="k">我的注释</div><div class="v question-annotation-text"><strong>“${Utils.escapeHtml(annotation).replace(/\n/g,'<br>')}”</strong></div></div>` : '';
    return `<div class="qa-item" data-qa="${i}">
      <div class="qa-head" tabindex="0" role="button" aria-expanded="false">
        <div class="qa-status ${status}">${statusIcon}</div>
        <div class="qa-q">${Utils.escapeHtml(d.question)}</div>
        <div class="qa-score">${detailScoreText(d)}</div>
        <div class="chev">􀆍</div>
      </div>
      <div class="qa-detail"><div class="qa-detail-inner">
        <div class="row"><div class="k">你的答案</div><div class="v ${d.status==='ok'?'ok':(d.status==='no'?'no':'')}">${userAnswerHtml}</div></div>
        <div class="row"><div class="k">正确 / 参考答案</div><div class="v ok">${Utils.escapeHtml(plainAnswer(d.correctAnswer))}</div></div>
        ${annotationHtml}
      </div></div>
    </div>`;
  }).join('');
  const correctQuestions = (r.details || []).filter(d=>d.status==='ok').length;
  const reportActionsHtml = r.partial
    ? `<button class="btn btn-secondary" id="report-study-btn" type="button">返回学习</button>
        <button class="btn btn-primary" id="report-restart-btn" type="button">再来一轮</button>`
    : `<button class="btn btn-secondary" id="report-preview-btn" type="button">整卷预览</button>
        <button class="btn btn-secondary" id="report-study-btn" type="button">返回学习</button>
        <button class="btn btn-primary" id="report-restart-btn" type="button">再来一轮</button>`;

  container.innerHTML = `
    <div class="container">
      <div class="report-hero">
        <div class="score-big"><span id="score-counter">0</span><small>/${Utils.fmtScore(r.maxScore)}</small></div>
        <div class="score-label">${Utils.escapeHtml(recordContextLabel(r))}</div>
        ${r.mode==='flashcard' ? `<div class="score-label" style="margin-top:2px;font-size:11.5px;opacity:.7;">闪卡模式得分由你的自我评分换算而来，用于估算记忆掌握度</div>` : ''}
      </div>
      <div class="report-stat-grid">
        <div class="stat-card"><div class="v">${r.percentage}%</div><div class="l">正确率</div></div>
        <div class="stat-card"><div class="v">${correctQuestions}/${r.totalQuestions}</div><div class="l">正确/题目总数</div></div>
        <div class="stat-card"><div class="v">${Utils.fmtClock(r.durationMs)}</div><div class="l">用时</div></div>
        <div class="stat-card"><div class="v">${Utils.fmtDateShort(r.endedAt)}</div><div class="l">完成日期</div></div>
      </div>
      <div class="section-title">题型得分明细<span class="line"></span></div>
      ${typeBreakdownHtml}
      <div class="section-title" style="margin-top:22px;">逐题详情<span class="line"></span></div>
      <div class="qa-list">${qaListHtml}</div>
      <div class="report-actions">
        ${reportActionsHtml}
      </div>
    </div>
  `;
  animateScoreCounter(r.score);
  container.querySelectorAll('[data-qa]').forEach(item=>{
    const head = item.querySelector('.qa-head');
    const toggleQa = ()=>{
      const open = item.classList.toggle('open');
      head.setAttribute('aria-expanded', open ? 'true' : 'false');
    };
    head.addEventListener('click', toggleQa);
    head.addEventListener('keydown', e=>{
      if (e.key==='Enter' || e.key===' '){
        e.preventDefault();
        toggleQa();
      }
    });
  });
  document.getElementById('report-restart-btn').onclick = startSession;
  document.getElementById('report-study-btn').onclick = ()=>{ App.view='setup'; render(); };
  const previewBtn = document.getElementById('report-preview-btn');
  if (previewBtn) previewBtn.onclick = ()=>{
    App.recordDetailId = r.id;
    App.view='record';
    render();
  };
}
