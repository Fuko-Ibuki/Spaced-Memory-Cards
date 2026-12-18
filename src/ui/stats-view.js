/** Study statistics dashboard renderer. */
export function renderStatsView(container, ctx = {}) {
  const { App, Utils, aggregateByType, buildTypeBarChart, buildSparkline, recordContextLabel,
    findDeckTitle, findSessionRecord, dataManagementHtml, confirmModal, deleteSessionRecord, bindDataManagement,
    render, document = globalThis.document } = ctx;
  const p = App.progress, sessions = p.sessions;
  container.className = 'view-pad fade-in';
  const overallPct = p.totals.totalMaxPoints>0 ? Math.round((p.totals.totalScorePoints/p.totals.totalMaxPoints)*1000)/10 : 0;
  const trendChart = sessions.length ? buildSparkline(sessions.slice(0,20).slice().reverse().map(s=>s.percentage)) : `<div class="chart-empty">还没有学习记录，快去开始第一轮学习吧</div>`;
  const typeAgg = aggregateByType(sessions);
  const typeChart = buildTypeBarChart(typeAgg.map(a=>Object.assign({},a,{sub:a.pct+'%'})));
  const historyRows = sessions.slice(0,50).map(s=>{
    const dateParts = Utils.fmtDateTime(s.startedAt).split(' ');
    const contextLabel = recordContextLabel(s);
    return `<tr class="history-row" data-session-id="${s.id}" tabindex="0" title="查看整卷记录">
      <td class="history-date-cell"><span>${dateParts[0]}</span><span>${dateParts[1]||''}</span></td>
      <td class="history-context-cell" title="${Utils.escapeHtml(contextLabel)}">${Utils.escapeHtml(contextLabel)}</td>
      <td class="score-cell">${Utils.fmtScore(s.score)}/${Utils.fmtScore(s.maxScore)}</td>
      <td>${s.percentage}%</td>
      <td>${Utils.fmtClock(s.durationMs)}</td>
      <td><button type="button" class="record-delete-btn" data-delete-session="${s.id}" title="删除这条学习记录">删除</button></td>
    </tr>`;
  }).join('');

  container.innerHTML = `
    <div class="container">
      <div class="section-title">总览<span class="line"></span></div>
      <div class="stats-grid">
        <div class="big-stat"><span class="icon">🔥</span><div class="v">${p.streak.current}</div><div class="l">连续学习天数</div></div>
        <div class="big-stat"><span class="icon">🏆</span><div class="v">${p.streak.longest}</div><div class="l">最长连续记录</div></div>
        <div class="big-stat"><span class="icon">📚</span><div class="v">${p.totals.totalSessions}</div><div class="l">学习轮次</div></div>
        <div class="big-stat"><span class="icon">🎯</span><div class="v">${overallPct}%</div><div class="l">总体得分率</div></div>
      </div>
      <div class="stats-grid" style="grid-template-columns:repeat(2,1fr);">
        <div class="big-stat"><span class="icon">✍️</span><div class="v">${p.totals.totalQuestionsAnswered}</div><div class="l">累计答题数</div></div>
        <div class="big-stat"><span class="icon">⏱️</span><div class="v">${Utils.fmtClock(p.totals.totalTimeMs)}</div><div class="l">累计学习时长</div></div>
      </div>
      <div class="panel chart-panel trend-chart-panel"><h4>最近正确率趋势</h4>${trendChart}</div>
      <div class="panel chart-panel"><h4>各题型累计得分率</h4>${typeChart}</div>
      <div class="section-title">学习记录<span class="line"></span></div>
      ${sessions.length ? `<p class="muted record-preview-hint">点击任意记录可进入整卷预览，右侧导航栏会标出正误并可快速定位。</p>` : ''}
      ${sessions.length ? `<div class="history-table-wrap"><table class="history-table">
        <thead><tr><th>时间</th><th>学习内容</th><th>得分</th><th>正确率</th><th>用时</th><th>操作</th></tr></thead>
        <tbody>${historyRows}</tbody></table></div>`
        : `<div class="empty-state"><span class="e-icon">📭</span><p>还没有任何学习记录，快去开始第一轮学习吧！</p></div>`}
      ${dataManagementHtml()}
    </div>
  `;
  container.querySelectorAll('[data-session-id]').forEach(row=>{
    const openRecord = ()=>{
      App.recordDetailId = row.dataset.sessionId;
      App.view = 'record';
      render();
    };
    row.addEventListener('click', openRecord);
    row.addEventListener('keydown', e=>{
      if (e.key==='Enter' || e.key===' '){
        e.preventDefault();
        openRecord();
      }
    });
  });
  container.querySelectorAll('[data-delete-session]').forEach(btn=>btn.addEventListener('click', e=>{
    e.stopPropagation();
    const id = btn.dataset.deleteSession;
    confirmModal('删除这条学习记录？', '此操作会从统计中移除该轮学习记录，并重新计算总览数据。', ()=>deleteSessionRecord(id), { danger:true, confirmLabel:'删除' });
  }));
  bindDataManagement(container);
}
