/** Render the score breakdown using injected question-type labels. */
const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[char]);

export function renderTypeBarChart(items, { questionTypes = {} } = {}) {
  if (!items.length) return '<div class="chart-empty">暂无数据</div>';
  return `<div class="type-breakdown">${items.map((item) => {
    const type = String(item.type ?? '');
    const pct = Number.isFinite(Number(item.pct)) ? Math.max(0, Math.min(100, Number(item.pct))) : 0;
    const label = questionTypes[type]?.label || type;
    const sub = item.sub ?? `${pct}%`;
    return `
    <div class="tb-row">
      <div class="tb-label">${escapeHtml(label)}</div>
      <div class="tb-bar-track"><div class="tb-bar-fill" style="width:${pct}%"></div></div>
      <div class="tb-pct">${escapeHtml(sub)}</div>
    </div>`;
  }).join('')}</div>`;
}

/** Render the responsive SVG accuracy trend with injected viewport and clamp rules. */
export function renderSparkline(values, { isMobileViewport = () => false, clamp = (value, min, max) => Math.max(min, Math.min(max, value)) } = {}) {
  if (!values.length) return '<div class="chart-empty">还没有学习记录</div>';
  const mobileChart = isMobileViewport();
  const mobileH = 168, w = 600, h = mobileChart ? mobileH : 150, padL = 58, padR = 8, padY = mobileChart ? 24 : 22;
  const cssWidthPx = Math.max(260, Math.round((Math.max(1, values.length - 1) * 42) + 148));
  const n = values.length, stepX = n > 1 ? (w - padL - padR) / (n - 1) : 0;
  const points = values.map((value, index) => {
    const numeric = Number(value);
    const bounded = Number.isFinite(numeric) ? clamp(numeric, 0, 100) : 0;
    return [padL + index * stepX, padY + (1 - bounded / 100) * (h - 2 * padY)];
  });
  const pathD = points.map((point, index) => `${index === 0 ? 'M' : 'L'}${point[0].toFixed(1)},${point[1].toFixed(1)}`).join(' ');
  const areaD = `${pathD} L${points.at(-1)[0].toFixed(1)},${h - padY} L${points[0][0].toFixed(1)},${h - padY} Z`;
  const dots = points.map((point) => `<circle class="sparkline-dot" cx="${point[0].toFixed(1)}" cy="${point[1].toFixed(1)}" r="3.5" fill="var(--accent)"/>`).join('');
  const gridLines = [0, 50, 100].map((value) => {
    const y = padY + (1 - value / 100) * (h - 2 * padY);
    return `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${w - padR}" y2="${y.toFixed(1)}" stroke="var(--border-soft)" stroke-width="1"/><text x="4" y="${(y + (mobileChart ? 7 : 4)).toFixed(1)}" font-size="${mobileChart ? 20 : 12}" fill="var(--text-faint)">${value}</text>`;
  }).join('');
  return `<div class="sparkline-scroll"><svg class="sparkline-chart" viewBox="0 0 ${w} ${h}" style="width:max(100%, ${cssWidthPx}px);min-width:100%;aspect-ratio:${w}/${h};${mobileChart ? '' : 'height:auto;'}overflow:visible;display:block;">${gridLines}<path d="${areaD}" fill="var(--accent-glow)" stroke="none"/><path class="sparkline-line" d="${pathD}" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>${dots}</svg></div>`;
}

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
    return `<tr class="history-row" data-session-id="${Utils.escapeHtml(s.id)}" tabindex="0" title="查看整卷记录">
      <td class="history-date-cell"><span>${dateParts[0]}</span><span>${dateParts[1]||''}</span></td>
      <td class="history-context-cell" title="${Utils.escapeHtml(contextLabel)}">${Utils.escapeHtml(contextLabel)}</td>
      <td class="score-cell">${Utils.fmtScore(s.score)}/${Utils.fmtScore(s.maxScore)}</td>
      <td>${s.percentage}%</td>
      <td>${Utils.fmtClock(s.durationMs)}</td>
      <td><button type="button" class="record-delete-btn" data-delete-session="${Utils.escapeHtml(s.id)}" title="删除这条学习记录">删除</button></td>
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
