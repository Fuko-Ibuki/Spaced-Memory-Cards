/** Subjective grading screen renderer. */
export function renderGradingView(container, ctx = {}) {
  const { App, Utils, typeLabelHtml, renderSelfGradeGrid, finalizeSession, finalizeGradingEntry,
    persistActiveSession, transitionRender, render, document = globalThis.document } = ctx;
  const sess = App.session;
  if (!sess){ App.view='setup'; render(); return; }
  const pending = sess.results.filter(r=>r.graded===false);
  if (!pending.length){ finalizeSession().then(()=>{ App.view='report'; render(); }); return; }
  if (!sess.gradingTotal || sess.gradingTotal<pending.length) sess.gradingTotal = pending.length;
  const gradedCount = Math.max(0, sess.gradingTotal - pending.length);
  sess.gradingIndex = gradedCount;
  const entry = pending[0];
  container.className = 'quiz-shell fade-in';
  container.innerHTML = `
    <div class="quiz-topbar">
      <div class="progress-track"><div class="progress-fill" style="width:${Math.round((gradedCount/sess.gradingTotal)*100)}%"></div></div>
      <div class="progress-label">自评判分 ${gradedCount+1} / ${sess.gradingTotal}</div>
    </div>
    <div class="card-stage">
      <div class="card-stack">
        <div class="qcard" id="qcard-el">
          ${typeLabelHtml(entry, '请对照参考答案自行估分')}
          <div class="qcard-question">${Utils.escapeHtml(entry.question)}</div>
          <div class="qcard-body">
            <div class="reveal-label">你的回答</div>
            <div class="your-answer-box">${(entry.pendingUserText&&entry.pendingUserText.trim())?Utils.escapeHtml(entry.pendingUserText):'（未作答）'}</div>
            <div class="reveal-divider"></div>
            <div class="reveal-label">参考答案</div>
            <div class="reveal-answer">${Utils.escapeHtml(entry.reference)}</div>
          </div>
          ${renderSelfGradeGrid(entry.maxScore)}
          <div class="grading-note">测试模式中，填空题手动输入留空并确认会直接自动结算；简答题或论述题留空并确认，会在这里对照参考答案自评。</div>
        </div>
      </div>
    </div>
  `;
  document.querySelectorAll('[data-sg]').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      finalizeGradingEntry(entry, btn.dataset.sg);
      sess.gradingIndex = gradedCount + 1;
      persistActiveSession();
      transitionRender(render);
    });
  });
}
