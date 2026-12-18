/** Load/import view extracted from the legacy renderer. */
export function renderLoadView(container,ctx={}){
  const {App={},Utils={escapeHtml:(v)=>String(v)},handleFiles=()=>{},loadDeckFromRaw=()=>{},selectLocalDeck=()=>{}}=ctx;
  const DEMO_DECK_RAW=ctx.DEMO_DECK_RAW;
  const localDeckHtml = App.localDecks && App.localDecks.length ? `
      <div class="local-deck-panel">
        <div class="local-deck-title">同目录题库</div>
        <div class="local-deck-list">
          ${App.localDecks.map(d=>`<button type="button" class="local-deck-btn ${App.deck&&d.id===App.deck.id?'active':''}" data-local-deck="${Utils.escapeHtml(d.id)}">
            <span>${Utils.escapeHtml(d.meta.title)}</span><b>${d.totalQuestions}题</b>
          </button>`).join('')}
        </div>
      </div>` : '';
  container.className = 'view-pad';
  container.innerHTML = `
    <div class="center-col" style="min-height:72vh;">
      <div class="dropzone" id="dropzone" tabindex="0">
        <div class="dz-icon">🗂️</div>
        <h3>拖拽题库文件到这里</h3>
        <p>支持 .js（UMD / CommonJS 模块）、.json 题库、应用导出的 .zip 与结构化 .html 笔记包<br>题库以稳定唯一 ID 合并；可同时选择同目录的题库与笔记<br>分享题库建议使用 .json；.js 题库仅导入可信来源</p>
        <button class="btn btn-primary" id="pick-file-btn" type="button">选择文件</button>
        <input type="file" id="file-input" class="hidden-input" multiple accept=".js,.json,.zip,.html,.htm,application/json,application/zip,text/javascript,text/html">
        <div class="dz-hint">或直接将文件拖入此区域</div>
      </div>
      ${localDeckHtml}
      <details class="format-guide" ${App.formatGuideOpen?'open':''}>
        <summary><h4>题库数据格式</h4></summary>
        <div class="format-guide-body">
          <p>推荐 JSON v2 格式：顶层使用 <code>deck</code> 与 <code>questions</code>，<code>deck.id</code> 和题目 <code>id</code> 应稳定唯一。<code>explanation</code> 是可选字段，写入后会在答题反馈、测试结果或闪卡翻面中显示；主观题仍需填写 <code>answer</code> 作为参考答案。</p>
          <div class="format-json-demo"><b>JSON v2 单选示例</b><pre>{
  "deck": { "id": "eng-day0", "title": "英语第0天", "subject": "英语" },
  "questions": [{
    "id": "q-001", "type": "single_choice", "chapter": "词汇 W1D1",
    "content": [{ "type": "text", "text": "Choose the correct answer." }],
    "options": [{ "key": "A", "text": "go" }, { "key": "B", "text": "went" }],
    "answer": { "keys": ["B"] }, "explanation": "The sentence describes a past event."
  }]
}</pre></div>
          <div class="format-guide-grid">
            <div class="format-item"><b>fill_blank</b><span>并列填空使用 <code>___</code>；答案写 <code>answers:["答案1","答案2"]</code>。可接受答案保留在数组中，不要用斜杠拼接。</span></div>
            <div class="format-item"><b>single_choice</b><span>选项使用 <code>{key,text}</code> 或旧版字符串数组；v2 答案使用 <code>{"keys":["B"]}</code>。</span></div>
            <div class="format-item"><b>reading</b><span>阅读题支持 <code>article</code> 与 <code>articleId</code>；同一篇文章连续排列时，页面只显示一次文章。</span></div>
            <div class="format-item"><b>multiple_choice</b><span>多选题的 <code>answer.keys</code> 写多个选项键，例如 <code>["A","C"]</code>。</span></div>
            <div class="format-item"><b>true_false</b><span>v2 使用 <code>answer:{"value":true}</code>；旧版可直接使用 <code>answer:true</code>。</span></div>
            <div class="format-item"><b>short_answer / essay</b><span><code>answer</code> 写参考答案；<code>explanation</code> 可写补充讲解，测试模式进入自评。</span></div>
            <div class="format-item"><b>内容块</b><span><code>content</code> 支持 <code>text</code>、<code>math</code>、<code>image</code>、<code>audio</code>、<code>blank</code>、<code>lineBreak</code>。</span></div>
            <div class="format-item"><b>旧版兼容</b><span>仍支持 <code>question</code>、字符串选项、字母答案，以及 <code>singleChoice</code> 等历史顶层数组字段。</span></div>
          </div>
        </div>
      </details>
      <div class="demo-link">还没有题库？<button id="load-demo-btn" type="button">先用示例教程试一试 <span class="arrow-symbol" aria-hidden="true">→</span></button></div>
      <div id="load-error-slot" style="width:100%;display:flex;justify-content:center;"></div>
    </div>
  `;
  const dz = document.getElementById('dropzone');
  const fileInput = document.getElementById('file-input');
  const formatGuide = container.querySelector('.format-guide');
  if (formatGuide) formatGuide.addEventListener('toggle', ()=>{ App.formatGuideOpen = formatGuide.open; });
  document.getElementById('pick-file-btn').onclick = (e)=>{ e.stopPropagation(); fileInput.click(); };
  dz.onclick = ()=>fileInput.click();
  dz.addEventListener('keydown', e=>{ if (e.key==='Enter'||e.key===' '){ e.preventDefault(); fileInput.click(); } });
  fileInput.onchange = (e)=>{ if (e.target.files.length) handleFiles(e.target.files); fileInput.value=''; };

  ['dragenter','dragover'].forEach(evt=>dz.addEventListener(evt, e=>{ e.preventDefault(); e.stopPropagation(); dz.classList.add('dragover'); }));
  ['dragleave','drop'].forEach(evt=>dz.addEventListener(evt, e=>{ e.preventDefault(); e.stopPropagation(); dz.classList.remove('dragover'); }));
  dz.addEventListener('drop', e=>{ if (e.dataTransfer.files?.length) handleFiles(e.dataTransfer.files); });

  document.getElementById('load-demo-btn').onclick = ()=>loadDeckFromRaw(DEMO_DECK_RAW, '新手教程示例题库');
  container.querySelectorAll('[data-local-deck]').forEach(btn=>btn.onclick=()=>selectLocalDeck(btn.dataset.localDeck));

}
