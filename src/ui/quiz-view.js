/** Study-session card flow renderer. */
export function renderQuizView(container, ctx = {}) {
  const { App, Utils, finishQuizPhase, formatSessionClockHtml, renderCardHtml, toggleSessionPause,
    confirmExitSession, goToPreviousQuestion, bindCardEvents, schedulePendingCompletion, updateQuizTimer, render,
    document = globalThis.document } = ctx;
  const sess = App.session;
  if (!sess){ App.view='setup'; render(); return; }
  if (!Array.isArray(sess.completedUids)){
    const currentUid = sess.queue && sess.queue[0] && sess.queue[0].uid;
    sess.completedUids = (sess.paperUids||[]).filter(uid=>uid!==currentUid && !(sess.queue||[]).some(q=>q.uid===uid));
  }
  const card = sess.queue[0];
  if (!card){ finishQuizPhase(); return; }
  const doneCount = Math.min((sess.completedUids || []).length, sess.totalInitial);
  const pct = Utils.clamp(Math.round((doneCount/sess.totalInitial)*100), 4, 100);
  const canGoBack = sess.mode==='test' && sess.answeredStack && sess.answeredStack.length>0;

  container.className = 'quiz-shell fade-in';
  container.innerHTML = `
    <div class="quiz-topbar">
      ${canGoBack ? `<button class="btn btn-ghost quiz-prev" id="quiz-prev-btn" type="button"><span class="arrow-symbol" aria-hidden="true">←</span> 上一题</button>` : ''}
      <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
      <div class="progress-label">${Math.min(doneCount+1,sess.totalInitial)} / ${sess.totalInitial}</div>
      ${sess.timeLimitEnabled ? `<div class="quiz-timer ${sess.paused?'is-hidden':''}" id="quiz-timer" aria-label="剩余时间">${sess.paused?'':formatSessionClockHtml(sess)}</div>` : ''}
      <button class="btn btn-ghost quiz-pause" id="quiz-pause-btn" type="button">${sess.paused ? '继续' : '暂停'}</button>
      <button class="btn btn-ghost quiz-exit" id="quiz-exit-btn" type="button">退出</button>
    </div>
    <div class="card-stage">
      <div class="card-stack">${renderCardHtml(sess, card)}</div>
    </div>
    ${sess.paused ? `<div class="pause-overlay" role="dialog" aria-modal="true" aria-label="已暂停"><div class="pause-panel"><div class="pause-icon" aria-hidden="true"><svg viewBox="0 0 24 24" role="img"><rect x="4.5" y="3" width="5.5" height="18" rx="2.75"></rect><rect x="14" y="3" width="5.5" height="18" rx="2.75"></rect></svg></div><h2>已暂停</h2><p>${sess.timeLimitEnabled?'计时已暂停，页面暂不可操作':'已暂停，页面暂不可操作'}</p><button class="btn btn-primary pause-continue" id="pause-continue-btn" type="button">继续</button></div></div>` : ''}
  `;
  const pauseBtn = document.getElementById('quiz-pause-btn');
  if (pauseBtn) pauseBtn.onclick = toggleSessionPause;
  const continueBtn = document.getElementById('pause-continue-btn');
  if (continueBtn) continueBtn.onclick = toggleSessionPause;
  document.getElementById('quiz-exit-btn').onclick = confirmExitSession;
  const prevBtn = document.getElementById('quiz-prev-btn');
  if (prevBtn) prevBtn.onclick = goToPreviousQuestion;
  bindCardEvents(sess, card);
  schedulePendingCompletion(sess);
  sess.transitionLocked = false;
  updateQuizTimer();
}
