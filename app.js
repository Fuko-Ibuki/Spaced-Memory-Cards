'use strict';
/* ============================================================
   §0. 常量
   ============================================================ */
const QuestionTypes = {
  fillInTheBlank: { label:'填空题', short:'填空', objective:true,  defaultPoints:2,  icon:'✎' },
  singleChoice:   { label:'单选题', short:'单选', objective:true,  defaultPoints:2,  icon:'◉' },
  reading:        { label:'阅读题', short:'阅读', objective:true,  defaultPoints:2,  icon:'▤' },
  multipleChoice: { label:'多选题', short:'多选', objective:true,  defaultPoints:3,  icon:'☑' },
  trueFalse:      { label:'判断题', short:'判断', objective:true,  defaultPoints:1,  icon:'✓' },
  shortAnswer:    { label:'简答题', short:'简答', objective:false, defaultPoints:5,  icon:'✍' },
  essay:          { label:'综合分析题', short:'综合分析', objective:false, defaultPoints:10, icon:'📑' }
};
const TYPE_ORDER = ['fillInTheBlank','singleChoice','reading','multipleChoice','trueFalse','shortAnswer','essay'];
const SRS_INTERVAL_DAYS = globalThis.SMC_SRS?.SRS_INTERVAL_DAYS || [0,1,2,4,7,14,30,60]; // index = 记忆等级(level)
const RATING_TO_PCT = globalThis.SMC_SRS?.RATING_TO_PERCENT || { again:0, hard:50, good:80, easy:100 };
const SELF_GRADE_FRACTION = globalThis.SMC_SRS?.SELF_GRADE_FRACTION || { again:0, hard:1/3, good:2/3, easy:1 };
const TIME_LIMIT_MAX_MINUTES = 240;
const LEARNING_MODE_KEYS = ['flashcard','learn','test'];
const STORAGE_KEYS = { settings:'settings', progress:'progress', lastDeck:'lastDeck', deckRegistry:'deckRegistry', deckLibrary:'deckLibrary', activeSession:'activeSession', notesPackage:'notesPackage', notesBookmarks:'notesBookmarks', notesHighlights:'notesHighlights', notesImageZoom:'notesImageZoom', notesScrollY:'notesScrollY', notesReadingState:'notesReadingState', notesTocCollapsed:'notesTocCollapsed', notesTocFavoritesOnly:'notesTocFavoritesOnly', currentView:'currentView', recordDetailId:'recordDetailId' };
const VIEW_CACHE_KEY = 'smc-current-view';
const TYPOGRAPHY_CACHE_KEY = 'smc-typography';
function cacheCurrentView(view){ try{ localStorage.setItem(VIEW_CACHE_KEY,view); }catch(e){} }
function cachedCurrentView(){ try{ return localStorage.getItem(VIEW_CACHE_KEY); }catch(e){ return null; } }
function cacheTypography(settings){ try{ localStorage.setItem(TYPOGRAPHY_CACHE_KEY,JSON.stringify({uiFontFamily:settings?.uiFontFamily||'default',uiFontSize:settings?.uiFontSize||'default'})); }catch(e){} }
const LOCAL_DECK_FILES = [
  '数字印刷.json'
];
const LOCAL_NOTE_FILES = [];

/* ============================================================
   §1. 工具函数
   ============================================================ */
const Utils = {
  escapeHtml(str){
    return String(str ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  },
  shuffle(arr){
    const a = arr.slice();
    for (let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; }
    return a;
  },
  clamp(n,min,max){ return Math.max(min,Math.min(max,n)); },
  pad2(n){ return String(n).padStart(2,'0'); },
  hashStr(s){
    let h=5381;
    for (let i=0;i<s.length;i++){ h=((h<<5)+h)+s.charCodeAt(i); h|=0; }
    return (h>>>0).toString(36);
  },
  uid(prefix){ return prefix+'_'+Date.now().toString(36)+Math.random().toString(36).slice(2,7); },
  letterToIndex(letter){
    if (letter==null) return -1;
    const text = String(letter).trim();
    if (!/^[A-Za-z]$/.test(text)) return -1;
    const c = text.toUpperCase().charCodeAt(0);
    return (c>=65 && c<=90) ? c-65 : -1;
  },
  normalizeAnswerText(s){
    return String(s ?? '').trim().replace(/\u3000/g,' ').replace(/\s+/g,'').toLowerCase();
  },
  todayStr(ts){
    const d = new Date(ts ?? Date.now());
    return `${d.getFullYear()}-${this.pad2(d.getMonth()+1)}-${this.pad2(d.getDate())}`;
  },
  fmtClock(ms){
    if (ms==null || isNaN(ms) || ms<0) ms=0;
    const totalSec = Math.round(ms/1000);
    const h = Math.floor(totalSec/3600), m = Math.floor((totalSec%3600)/60), s = totalSec%60;
    if (h>0) return `${h}时${this.pad2(m)}分`;
    return `${m}:${this.pad2(s)}`;
  },
  fmtDateTime(ts){
    const d = new Date(ts);
    return `${d.getMonth()+1}月${d.getDate()}日 ${this.pad2(d.getHours())}:${this.pad2(d.getMinutes())}`;
  },
  fmtDateShort(ts){
    const d = new Date(ts);
    return `${this.pad2(d.getMonth()+1)}-${this.pad2(d.getDate())}`;
  },
  fmtScore(n){
    const num = Number(n);
    if (!Number.isFinite(num)) return '0';
    return (Math.round((num + Number.EPSILON)*100)/100).toFixed(2).replace(/\.?0+$/,'');
  },
  downloadJSON(filename, obj){
    const blob = new Blob([JSON.stringify(obj,null,2)], {type:'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click();
    setTimeout(()=>{ document.body.removeChild(a); URL.revokeObjectURL(url); }, 400);
  },
  downloadBlob(filename, blob){
    const url=URL.createObjectURL(blob), a=document.createElement('a');
    a.href=url; a.download=filename; document.body.appendChild(a); a.click();
    setTimeout(()=>{ a.remove(); URL.revokeObjectURL(url); },400);
  },
  readFileAsText(file){
    return new Promise((resolve,reject)=>{
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('文件读取失败'));
      reader.readAsText(file, 'utf-8');
    });
  },
  deepClone(obj){
    return JSON.parse(JSON.stringify(obj));
  }
};

/* ============================================================
   §2. 存储抽象层
   优先使用 window.storage（在 Claude 内预览时可用的云端存储）；
   若不存在（下载到本地、脱离 Claude 环境直接打开），
   则改用浏览器 localStorage；两者都失败时退化为内存存储
   （仅保证当前这次打开不报错，但刷新后会丢失）。
   ============================================================ */
const legacyStore = globalThis.SMC_STORAGE?.createStorage ? globalThis.SMC_STORAGE.createStorage({ window, localStorage, onQuota:()=>toast('存储空间已满，请导出数据后清理历史记录或清空旧数据', {icon:'⚠️'}) }) : null;
const Store = legacyStore ? {
  memory:{}, backendName:null,
  hasCloud(){ return legacyStore.backend()==='cloud'; },
  isQuotaError(e){ return !!e && (e.name==='QuotaExceededError'||e.name==='NS_ERROR_DOM_QUOTA_REACHED'||e.code===22||e.code===1014); },
  backend(){ return legacyStore.backend(); },
  get(key,fallback=null){ return legacyStore.get(key,fallback); },
  set(key,value){ return legacyStore.set(key,value); },
  getJSON(key,fallback){ return legacyStore.getJSON(key,fallback); },
  setJSON(key,value){ return legacyStore.setJSON(key,value); },
  remove(key){ return legacyStore.remove(key); }
} : {
  memory:{},
  backendName:null,
  lastQuotaToastAt:0,
  hasCloud(){
    return typeof window.storage !== 'undefined' && window.storage &&
      typeof window.storage.get === 'function' && typeof window.storage.set === 'function';
  },
  isQuotaError(e){
    return !!e && (
      e.name==='QuotaExceededError' ||
      e.name==='NS_ERROR_DOM_QUOTA_REACHED' ||
      e.code===22 ||
      e.code===1014
    );
  },
  notifyQuotaExceeded(){
    const now = Date.now();
    if (now - this.lastQuotaToastAt < 6000) return;
    this.lastQuotaToastAt = now;
    toast('存储空间已满，请导出数据后清理历史记录或清空旧数据', {icon:'⚠️'});
  },
  backend(){
    if (this.backendName) return this.backendName;
    this.backendName = this.hasCloud() ? 'cloud' : 'local';
    return this.backendName;
  },
  async get(key, fallback=null){
    if (this.hasCloud()){
      try{ const r = await window.storage.get(key, false); return r ? r.value : fallback; }
      catch(e){ return (key in this.memory) ? this.memory[key] : fallback; }
    }
    try{
      const v = localStorage.getItem(key);
      return v!==null ? v : fallback;
    }catch(e){ return (key in this.memory) ? this.memory[key] : fallback; }
  },
  async set(key, value){
    this.memory[key] = value;
    if (this.hasCloud()){
      try{ const r = await window.storage.set(key, value, false); return !!r; }
      catch(e){ return false; }
    }
    try{ localStorage.setItem(key, value); return true; }
    catch(e){
      if (this.isQuotaError(e)) this.notifyQuotaExceeded();
      return false;
    }
  },
  async getJSON(key, fallback){
    const raw = await this.get(key, null);
    if (raw==null) return fallback;
    try{ return JSON.parse(raw); }catch(e){ return fallback; }
  },
  async setJSON(key, obj){ return this.set(key, JSON.stringify(obj)); },
  async remove(key){
    delete this.memory[key];
    if (this.hasCloud()){ try{ await window.storage.delete(key,false); }catch(e){} return; }
    try{ localStorage.removeItem(key); }catch(e){}
  }
};

/* ============================================================
   §3. 内置示例题库（关于本应用自身用法的教程题库）
   ============================================================ */
const DEMO_DECK_RAW = {
  meta:{
    title:'示例教程：使用方式与题库格式',
    subject:'应用使用指南',
    description:'演示题库格式、公式渲染与三种学习模式的完整示例。',
    version:'1.2'
  },
  fillInTheBlank:[
    { id:1, question:'页面顶部用 🔥 图标显示的连续学习天数激励机制，设计上参照了___。', answers:['Duolingo/多邻国'] },
    { id:2, question:'在闪卡模式中，翻面查看答案要按下___键。', answers:['空格'] },
    { id:3, question:'本应用支持闪卡模式、学习模式和___模式，共三种学习模式。', answers:['测试'] },
    { id:4, chapter:'题库格式', question:'填空题题干建议使用三个下划线（___）表示需要填写的位置。', content:[{type:'text',text:'填空题题干建议使用三个下划线（___）表示需要填写的位置。复杂公式测试：'},{type:'math',latex:String.raw`\int_{0}^{\infty} e^{-x^2} \, dx = \frac{\sqrt{\pi}}{2}`,display:true},{type:'math',latex:String.raw`\sqrt{\frac{a^2+b^2}{c^2}}+\left(\int_{0}^{\infty}e^{-x^2}\,dx\right)\left[\sum_{n=1}^{\infty}\frac{1}{n^2}\right]`,display:true},{type:'math',latex:String.raw`\left\lVert\begin{bmatrix} a & b \\ c & d \end{bmatrix}\begin{bmatrix} x \\ y \end{bmatrix}\right\rVert_2=\sqrt{\left\lvert x\right\rvert^2+\left\lvert y\right\rvert^2}`,display:true}], answers:['___/三个下划线'] }
  ],
  singleChoice:[
    { id:1, question:'以下哪种题型的得分方式是“用户看到参考答案后自行估分”？', content:[{type:'text',text:'以下哪种题型的得分方式是“用户看到参考答案后自行估分”？'}], options:['单选题','判断题','简答题 / 综合分析题','填空题'], answer:'C' },
    { id:2, question:'“学习模式”在你答错一道客观题之后，通常会怎么处理这道题？', content:[{type:'text',text:'“学习模式”在你答错一道客观题之后，通常会怎么处理这道题？其中记忆等级示例：'},{type:'math',latex:String.raw`I_{n+1}=I_n+1`}], options:['直接跳过不再出现','立刻结束本轮学习','重新排入本轮队列稍后再考一次','自动帮你标记为正确'], answer:'C' },
    { id:3, question:'闪卡模式里，如果你把刚复习的卡片评为“Again（完全不会）”，系统会怎么安排？', options:['很久之后才会再看到它','本轮结束前会再考你一次，且记忆等级清零','从题库中彻底删除','自动改成简单模式'], answer:'B' },
    { id:4, chapter:'题库格式', question:'单选题的正确答案字段可以怎样写？', options:['answer: “A”','answer: [“A”,“C”]','answer: true','answers: ["参考答案"]'], answer:'A' }
  ],
  multipleChoice:[
    { id:1, chapter:'题库格式', question:'一个题库对象可以包含哪些题型数组字段？', options:['fillInTheBlank','singleChoice','trueFalse','shortAnswer / essay'], answer:['A','B','C','D'] },
    { id:2, chapter:'题库格式', question:'关于 multipleChoice 多选题格式，哪些说法是正确的？', content:[{type:'text',text:'关于 multipleChoice 多选题格式，哪些说法是正确的？复杂公式字段示例：'},{type:'math',latex:String.raw`\sum_{n=1}^{\infty} \frac{1}{n^2}=\frac{\pi^2}{6}`,display:true},{type:'math',latex:String.raw`f(x)=\begin{cases} x^2, & x\ge 0 \\ -x, & x<0 \end{cases}`,display:true},{type:'math',latex:String.raw`\sqrt{1+\frac{1}{x^2}}\;\left(\frac{\alpha+\beta}{\gamma}\right)`,display:true}], options:[{text:'options 是选项文本数组'},{text:'answer 可以写成 [“A”,“C”]'},{content:[{type:'math',latex:String.raw`\left(\sqrt{n}+1\right)^2`}]},{text:'answer 必须只能是一个字符串'}], answer:['A','B','C'] }
  ],
  trueFalse:[
    { id:1, question:'测试模式会在你每答完一题后立刻告诉你这题对不对。', answer:false },
    { id:2, question:'开启"选项乱序"后，正确答案会跟着选项文字一起打乱位置，不会因此被误判。', answer:true },
    { id:3, question:'简答题和综合分析题也能被系统百分之百精确自动判分。', answer:false },
    { id:4, chapter:'题库格式', question:'题库文件可以只包含一种题型数组，不必六种题型全部写满。', answer:true }
  ],
  shortAnswer:[
    { id:1, question:'简述“学习模式”与“测试模式”在反馈时机上的核心区别。', answer:'学习模式：每答完一题立即给出对错反馈，答错的题会重新排入本轮队列，直到练熟为止，重在即时反馈和重复巩固。\n测试模式：模拟真实考试，一次性做完所有题目，中途不提示对错，最后统一进入判分环节，重在真实评估。' },
    { id:2, question:'简述客观题与主观题在判分方式上的区别，以及总分是如何得出的。', answer:'客观题（单选、判断、填空）有唯一标准答案，由系统自动比对判分；主观题（简答、综合分析）没有唯一表述，因此在你看到参考答案后，由你自己估算掌握程度（0%/50%/80%/100%），两部分得分按各题设定的分值加权后相加，得到最终总分。' },
    { id:3, chapter:'题库格式', question:'简述一个最小可用题库文件需要包含什么。', answer:'最小题库只需要导出一个对象，并至少包含一个题型数组，例如 singleChoice、fillInTheBlank、trueFalse、shortAnswer 或 essay。每道题通常包含 id、question 和该题型所需的 answer / answers / options 字段；chapter 是可选字段，用于筛选和整卷预览。' }
  ],
  essay:[
    { id:1, question:'结合 Anki、Quizlet、Duolingo 三款产品，说说本应用分别借鉴了它们哪些设计理念。', answer:'① Anki：单题聚焦的卡片流、空格翻面 + 数字键1-4评分的键盘操作方式，以及背后简化版的间隔重复算法，是闪卡模式的直接参照；\n② Quizlet：闪卡 / 学习 / 测试三种模式之间自由切换的产品结构，以及统计页面里清晰直观的图表与历史记录，参照了它的信息架构；\n③ Duolingo：答题后克制而及时的正负反馈动效，以及连续学习天数(streak)这种轻量激励机制，用来提升长期坚持复习的动力，同时避免过度打扰。' }
  ]
};

/* ============================================================
   §4. 数据解析：三层兜底策略
   1) 标准 JSON  2) UMD/CommonJS 模块 (module.exports)  3) 裸对象/数组表达式
   ============================================================ */
const V2_TYPE_MAP = { single_choice:'singleChoice', multiple_choice:'multipleChoice', true_false:'trueFalse', fill_blank:'fillInTheBlank', short_answer:'shortAnswer', essay:'essay', reading:'reading' };
function cleanDeckText(value){
  return String(value ?? '');
}

function plainContent(blocks){
  if (!Array.isArray(blocks)) return String(blocks||'');
  return blocks.map(b=>{
    if (!b || typeof b!=='object') return '';
    if (b.type==='text') return cleanDeckText(b.text||'');
    if (b.type==='math') return String(b.latex||'');
    if (b.type==='blank') return '___';
    return '';
  }).join('');
}
function plainAnswer(value){
  if (value==null) return '';
  if (typeof value==='string' || typeof value==='number' || typeof value==='boolean') return String(value);
  if (Array.isArray(value)) return value.map(plainAnswer).filter(Boolean).join('；');
  if (typeof value==='object'){
    if (typeof value.text==='string') return value.text;
    if (typeof value.value==='string' || typeof value.value==='number') return String(value.value);
    if (Array.isArray(value.content)) return plainContent(value.content);
    return Object.entries(value).map(([k,v])=>`${k}：${plainAnswer(v)}`).join('\n');
  }
  return '';
}
function hasLegacyObjectAnswer(deck){
  return !!(deck && (deck.questions||[]).some(q=>
    ['reference','answer'].some(key=>q && q[key]==='[object Object]')
  ));
}
function contentPrompt(blocks){
  if(!Array.isArray(blocks)) return '';
  return blocks.map(block=>{
    if(!block||typeof block!=='object') return '';
    if(block.type==='text') return cleanDeckText(block.text||'');
    if(block.type==='math') return String(block.latex||'');
    if(block.type==='blank') return '___';
    if(block.type==='lineBreak') return '\n';
    return '';
  }).join('');
}
function safeMediaUrl(src, kind){
  const value=String(src||'').trim();
  const dataPrefix=kind==='image' ? /^data:image\/(png|jpe?g|webp|gif|svg\+xml);base64,/i : /^data:audio\/(mpeg|mp4|ogg|wav|webm);base64,/i;
  if (dataPrefix.test(value) || /^(https?:\/\/|\.\/|\.\.\/|\/|[^:/?#]+(?:\/[^?#]*)?(?:[?#].*)?$)/.test(value)) return value;
  return '';
}
function normalizeContent(value){
  if (Array.isArray(value)) return value.filter(b=>b&&typeof b==='object');
  return [{type:'text', text:cleanDeckText(value||'')}];
}
// 题库文本允许使用四类安全的行内格式；先转义全部内容，再只还原白名单标签。
function renderInlineText(value){
  const text=cleanDeckText(value||'');
  if (/<svg\b[\s\S]*?<\/svg>/i.test(text)) return text.split(/(<svg\b[\s\S]*?<\/svg>)/ig).map(part=>/^<svg\b/i.test(part)?renderInlineSvg(part):renderInlineText(part)).join('');
  let html=Utils.escapeHtml(text);
  return html.replace(/&lt;(\/?)(strong|b|em|i|del|s|u)&gt;/gi,'<$1$2>');
}
function renderInlineSvg(markup){
  try{
    const parsed=new DOMParser().parseFromString(String(markup||''),'text/html');
    const svg=parsed.querySelector('svg');
    if (!svg || svg.tagName.toUpperCase()!=='SVG') return '';
    const holder=document.createElement('div');
    // Pass an SVG root as a node, not as a fragment's children: the SVG root
    // is itself essential for namespace and viewBox-based rendering.
    const root=document.createDocumentFragment(); root.appendChild(svg.cloneNode(true));
    holder.appendChild(sanitizeNoteFragment(root));
    return holder.innerHTML;
  }catch(e){ return '<span class="media-error">SVG 图形不可用</span>'; }
}
function richText(blocks){ return plainContent(blocks); }
function renderMathFallback(latex){
  let t=Utils.escapeHtml(String(latex||''));
  t=t.replace(/\\iff/g,'⇔').replace(/\\times/g,'×').replace(/\\cdot/g,'·');
  t=t.replace(/\\log_\{([^}]+)\}/g,'<span class=\"math-log\">log<sub>$1</sub></span>');
  t=t.replace(/\\log_([A-Za-z0-9]+)/g,'<span class=\"math-log\">log<sub>$1</sub></span>');
  t=t.replace(/\^\{([^}]+)\}/g,'<sup>$1</sup>').replace(/\^([A-Za-z0-9]+)/g,'<sup>$1</sup>');
  t=t.replace(/_\{([^}]+)\}/g,'<sub>$1</sub>').replace(/_([A-Za-z0-9]+)/g,'<sub>$1</sub>');
  return `<span class=\"math-fallback-render\">${t}</span>`;
}
function renderQuestionFormula(value){
  const latex=String(value||'');
  if (/<svg\b[\s\S]*?<\/svg>/i.test(latex)) return renderInlineText(latex);
  // 题库中也常用 Unicode 素材直接书写导数、分式（如 y′(t)/x′(t)、1/x），
  // 这些内容没有反斜杠，但仍应按公式排版；含中文的混合选项继续按正文处理。
  const looksLikeFormula=/[\\^_]/.test(latex) ||
    (!/[\\u3400-\\u9fff]/.test(latex) && /[\\/＝=′″]/.test(latex));
  if(!looksLikeFormula) return renderInlineText(latex);
  try{
    const katex=(window.katex&&typeof window.katex.renderToString==='function') ? window.katex : (window.katex&&window.katex.default);
    return katex&&typeof katex.renderToString==='function'
      ? katex.renderToString(latex,{throwOnError:true,displayMode:false})
      : renderMathFallback(latex);
  }catch(e){ return renderMathFallback(latex); }
}
function renderRichContent(blocks, assets){
  return normalizeContent(blocks).map(block=>{
    if (block.type==='text') return renderInlineText(block.text||'');
    if (block.type==='lineBreak') return '<br>';
    if (block.type==='math'){
      const latex=String(block.latex||'');
      if (!latex) return '';
      try{ const katex=(window.katex&&typeof window.katex.renderToString==='function') ? window.katex : (window.katex&&window.katex.default); return katex&&typeof katex.renderToString==='function' ? katex.renderToString(latex,{throwOnError:true,displayMode:!!block.display}) : renderMathFallback(latex); }
      catch(e){ return renderMathFallback(latex); }
    }
    if (block.type==='svg' || block.type==='inlineSvg') return renderInlineSvg(block.svg || block.markup || block.content || '');
    const asset=(assets&&block.asset&&assets[block.asset]) || block;
    if (block.type==='image' || asset.type==='image'){
      const src=safeMediaUrl(asset.src,'image'); if (!src) return '<span class="media-error">图片资源不可用</span>';
      return `<figure class="question-media question-image"><img src="${Utils.escapeHtml(src)}" alt="${Utils.escapeHtml(asset.alt||'题目图片')}" loading="lazy">${asset.caption?`<figcaption>${Utils.escapeHtml(asset.caption)}</figcaption>`:''}</figure>`;
    }
    if (block.type==='audio' || asset.type==='audio'){
      const src=safeMediaUrl(asset.src,'audio'); if (!src) return '<span class="media-error">音频资源不可用</span>';
      return `<span class="question-media question-audio"><audio controls preload="metadata" src="${Utils.escapeHtml(src)}">此浏览器不支持音频播放。</audio>${asset.transcript?`<span class="audio-transcript">${Utils.escapeHtml(asset.transcript)}</span>`:''}</span>`;
    }
    return '';
  }).join('');
}
function renderOptionContent(option){ return option.content ? renderRichContent(option.content, App.deck&&App.deck.assets) : renderQuestionFormula(option.text||''); }
function adaptDeckV2(raw){
  if (!raw || !Array.isArray(raw.questions)) return raw;
  const schemaMajor=raw.schemaVersion==null ? '2' : String(raw.schemaVersion).split('.')[0];
  if (schemaMajor!=='2') return raw;
  const out={ meta:Object.assign({},raw.deck||{}), assets:raw.assets||{} };
  const byKey=new Map();
  raw.questions.forEach((q,index)=>{
    const type=V2_TYPE_MAP[q.type]; if (!type) return;
    const key=q.chapter || type;
    if(!byKey.has(key)) byKey.set(key,{});
    const group=byKey.get(key);
    const prev=group[type]||0; group[type]=prev+1;
    const stableId=q.id ?? `${String(index+1).padStart(4,'0')}-${type}-${prev+1}`;
    (out[type]||(out[type]=[]));
    const item={id:stableId, chapter:q.chapter, article:q.article, articleId:q.articleId, question:contentPrompt(q.content||q.stem||''), content:normalizeContent(q.content||q.stem||''), explanation:q.explanation, answer:q.referenceAnswer||q.answer, _sourceOrder:index};
    if (type==='singleChoice'||type==='multipleChoice'){
      item.options=(q.options||[]).map(o=>({text:plainContent(o.content||o.text||''), content:normalizeContent(o.content||o.text||'')}));
      const keys=(q.answer&&q.answer.keys)||[];
      item.answer=keys.map(key=>(q.options||[]).findIndex(o=>o.key===key));
      if(type==='singleChoice'||type==='reading') item.answer=item.answer[0];
    } else if(type==='trueFalse') item.answer=!!(q.answer&&q.answer.value);
    else if(type==='fillInTheBlank') item.answers=(q.blanks||[]).map(b=>Array.isArray(b.answers)?b.answers.slice():[]);
    else item.answer=plainAnswer(q.referenceAnswer||q.answer||'');
    out[type].push(item);
  });
  out.questions=raw.questions;
  return out;
}

function parseDeckFile(text, filename){
  const trimmed=String(text||'').trim();
  if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) throw new Error('仅支持 JSON 题库；为避免导入文件执行任意代码，.js 题库请转换为 .json。');
  try { return normalizeDeck(JSON.parse(trimmed), filename); }
  catch(e){ throw new Error('JSON 题库解析失败：'+e.message); }
}

/*
 * HTML 笔记包只读取约定的结构，不执行包内的 <script> 或 <style>。
 * 约定：main h1 为标题，section.sec 为小节，article.kp 为知识点，
 * article .md 为正文，article .src 为来源。其它页面装饰会被丢弃。
 */
const NOTE_ALLOWED_TAGS = new Set(['P','BR','STRONG','B','EM','I','U','S','CODE','PRE','BLOCKQUOTE','UL','OL','LI','TABLE','THEAD','TBODY','TFOOT','TR','TH','TD','H5','H6','DIV','SPAN','A','IMG','HR','SUP','SUB','MARK','DL','DT','DD']);
const NOTE_SVG_TAGS = new Set(['SVG','G','PATH','CIRCLE','ELLIPSE','LINE','POLYLINE','POLYGON','RECT','DEFS','TITLE','DESC','USE','TEXT','TSPAN','CLIPPATH','MASK','MARKER','LINEARGRADIENT','RADIALGRADIENT','STOP']);
const NOTE_SVG_ATTRS = new Set(['xmlns','viewbox','width','height','fill','stroke','stroke-width','stroke-linecap','stroke-linejoin','stroke-miterlimit','fill-rule','clip-rule','clip-path','d','cx','cy','r','rx','ry','x','y','x1','x2','y1','y2','points','offset','stop-color','stop-opacity','opacity','preserveaspectratio','role','aria-label','marker-start','marker-mid','marker-end','markerwidth','markerheight','refx','refy','orient','gradientunits','gradienttransform','id','href','xlink:href','stroke-dasharray','stroke-dashoffset','stroke-opacity','transform','font-size','font-family','font-style','font-weight','text-anchor','dominant-baseline','color','vector-effect','display','visibility']);
const NOTE_TYPE_LABELS = { rule:'规则', concept:'概念', contrast:'辨析', method:'方法', example:'例题', pitfall:'易错', memo:'记忆项', warning:'易错', vocabulary:'词汇' };
const NOTE_TYPE_ICONS = {
  concept:'<path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/>',
  rule:'<path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z"/><path d="m14.5 12.5 2-2"/><path d="m11.5 9.5 2-2"/><path d="m8.5 6.5 2-2"/><path d="m17.5 15.5 2-2"/>',
  method:'<circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/>',
  contrast:'<path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="M7 21h10"/><path d="M12 3v18"/><path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/>',
  pitfall:'<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
  example:'<path d="M12 20h9"/><path d="M16.376 3.622a1 1 0 0 1 3.002 3.002L7.368 18.635a2 2 0 0 1-.855.506l-2.872.838a.5.5 0 0 1-.62-.62l.838-2.872a2 2 0 0 1 .506-.854z"/><path d="m15 5 3 3"/>',
  memo:'<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" x2="4" y1="22" y2="15"/>'
};
function noteTypeIcon(type){ return `<svg class="note-tag-icon" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${NOTE_TYPE_ICONS[type]||NOTE_TYPE_ICONS.concept}</svg>`; }
function noteTagHtml(article){ const type=article.type || 'concept'; return `<span class="note-tag t-${Utils.escapeHtml(type)}">${noteTypeIcon(type)}<span>${Utils.escapeHtml(article.typeLabel || NOTE_TYPE_LABELS[type] || type)}</span></span>`; }
function noteBookmarkIcon(){ return '<svg class="note-bookmark-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/></svg>'; }
function safeNoteUrl(value, kind){
  const raw = String(value||'').trim();
  if (!raw || /^javascript:/i.test(raw) || /^vbscript:/i.test(raw) || /^data:text\/html/i.test(raw)) return '';
  if (kind==='img' && /^data:image\//i.test(raw)) return raw;
  if (/^(https?:|mailto:|#|\/|\.\/|\.\.\/)/i.test(raw)) return raw;
  return '';
}
function sanitizeNoteFragment(source){
  const doc = source && source.ownerDocument ? source.ownerDocument : new DOMParser().parseFromString('', 'text/html');
  const out = document.createDocumentFragment();
  const copy = (node, inSvg=false) => {
    if (node.nodeType===Node.TEXT_NODE) return document.createTextNode(node.nodeValue || '');
    if (node.nodeType!==Node.ELEMENT_NODE) return document.createDocumentFragment();
    const tag = node.tagName.toUpperCase();
    if (tag==='SVG'){
      // Preserve and sanitize the SVG root itself. Its xmlns, viewBox and sizing
      // attributes are required; walking only its children strips the root.
      const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
      Array.from(node.attributes).forEach(attr=>{
        const name=attr.name.toLowerCase();
        if(NOTE_SVG_ATTRS.has(name) && !/^on/i.test(name)) svg.setAttribute(name==='viewbox'?'viewBox':attr.name,attr.value.slice(0,20000));
      });
      Array.from(node.childNodes).forEach(child=>svg.appendChild(copy(child,true)));
      return svg;
    }
    if (['SCRIPT','STYLE','NOSCRIPT','IFRAME','OBJECT','EMBED','FORM','INPUT','BUTTON','TEXTAREA','SELECT','OPTION','LINK','META','BASE'].includes(tag)) return document.createDocumentFragment();
    const svgNode = inSvg || tag==='SVG';
    if (svgNode && !NOTE_SVG_TAGS.has(tag)) return document.createDocumentFragment();
    const target = svgNode ? document.createElementNS('http://www.w3.org/2000/svg', tag.toLowerCase()) : (NOTE_ALLOWED_TAGS.has(tag) ? document.createElement(tag.toLowerCase()) : document.createDocumentFragment());
    if (target.nodeType===Node.ELEMENT_NODE){
      if (tag==='A'){
        const href=safeNoteUrl(node.getAttribute('href'),'a');
        if (href) target.setAttribute('href',href);
        const title=node.getAttribute('title'); if (title) target.setAttribute('title',title.slice(0,200));
      } else if (tag==='IMG'){
        const src=safeNoteUrl(node.getAttribute('src'),'img');
        if (!src) return document.createTextNode(node.getAttribute('alt') || '');
        target.setAttribute('src',src);
        target.setAttribute('alt',(node.getAttribute('alt')||'图片').slice(0,200));
        target.setAttribute('loading','lazy');
      } else if (svgNode){
        Array.from(node.attributes).forEach(attr=>{
          const name=attr.name.toLowerCase();
          if (NOTE_SVG_ATTRS.has(name) && !/^on/i.test(name)) target.setAttribute(name==='viewbox'?'viewBox':attr.name, attr.value.slice(0,20000));
        });
      } else {
        ['colspan','rowspan','scope','datetime','lang'].forEach(name=>{ const value=node.getAttribute(name); if (value) target.setAttribute(name,value.slice(0,100)); });
      }
      Array.from(node.childNodes).forEach(child=>target.appendChild(copy(child,svgNode)));
      return target;
    }
    Array.from(node.childNodes).forEach(child=>target.appendChild(copy(child)));
    return target;
  };
  Array.from(source && source.childNodes || []).forEach(node=>out.appendChild(copy(node)));
  return out;
}
function renderNoteMath(latex, display){
  try{
    const katex=(window.katex&&typeof window.katex.renderToString==='function') ? window.katex : (window.katex&&window.katex.default);
    return katex&&typeof katex.renderToString==='function' ? katex.renderToString(latex,{throwOnError:false,displayMode:display}) : renderMathFallback(latex);
  }catch(e){ return renderMathFallback(latex); }
}
function repairLegacyNoteMathHtml(html){
  const wrapper=document.createElement('div'); wrapper.innerHTML=String(html||''); let changed=false;
  [...wrapper.querySelectorAll('.note-math[data-note-latex]')].forEach(node=>{
    let latex=node.dataset.noteLatex||'';
    const display=node.tagName==='DIV' || !!node.querySelector('.katex-display');
    // Older imports split TeX at every comma, including the spacing command \,.
    // A display formula has one block wrapper, so all adjacent comma pieces belong together.
    while(display || /\\$/.test(latex)){
      const delimiter=node.nextSibling, next=delimiter?.nextSibling;
      if(delimiter?.nodeType!==Node.TEXT_NODE || !/^[,，]$/.test(delimiter.nodeValue||'') || !(next instanceof Element) || !next.classList.contains('note-math')) break;
      latex+=delimiter.nodeValue+(next.dataset.noteLatex||''); delimiter.remove(); next.remove(); changed=true;
    }
    const rendered=renderNoteMath(latex,display);
    if(node.dataset.noteLatex!==latex || node.innerHTML!==rendered){ node.dataset.noteLatex=latex; node.innerHTML=rendered; changed=true; }
  });
  return {html:wrapper.innerHTML,changed};
}
function notesPackageNeedsMathRepair(pack){
  if (!pack || pack._mathRepairVersion===1) return false;
  // 旧版错误只会把 TeX 在 \, / ，处分裂；不扫描或重渲染正常笔记。
  return (pack.sections||[]).some(section=>(section.articles||[]).some(article=>
    /class=["'][^"']*note-math[^"']*["'][^>]*data-note-latex=["'][^"']*\\(?:["']|&quot;)/.test(String(article.body||''))
  ));
}
function repairNotesPackageMath(pack){
  if (!notesPackageNeedsMathRepair(pack)) return false;
  let changed=false;
  (pack.sections||[]).forEach(section=>(section.articles||[]).forEach(article=>{
    const repaired=repairLegacyNoteMathHtml(article.body); if(repaired.changed){ article.body=repaired.html; changed=true; }
  }));
  pack._mathRepairVersion=1;
  return changed;
}
function bindNoteMathPunctuation(root){
  if (!root) return;
  root.querySelectorAll('.note-math:not(div)').forEach(math=>{
    const next=math.nextSibling;
    if (!next || next.nodeType!==Node.TEXT_NODE) return;
    const text=next.nodeValue||'';
    const match=text.match(/^([、，。；：！？）】》〉])/);
    if (!match) return;
    const group=document.createElement('span'); group.className='note-math-punctuation';
    math.before(group); group.append(math,document.createTextNode(match[1]));
    next.nodeValue=text.slice(match[1].length);
    if (!next.nodeValue) next.remove();
  });
}
function sanitizeNoteHtml(element){
  const fragment=sanitizeNoteFragment(element);
  const wrapper=document.createElement('div'); wrapper.appendChild(fragment);
  const walker=document.createTreeWalker(wrapper, NodeFilter.SHOW_TEXT);
  const nodes=[]; while(walker.nextNode()) nodes.push(walker.currentNode);
  nodes.forEach(node=>{
    if(node.parentElement?.closest('code,pre')) return;
    const text=node.nodeValue||'';
    if(!/\*\*[^*\n]+?\*\*/.test(text)) return;
    const frag=document.createDocumentFragment(); let last=0;
    text.replace(/\*\*([^*\n]+?)\*\*/g,(match,value,offset)=>{
      if(offset>last) frag.appendChild(document.createTextNode(text.slice(last,offset)));
      const strong=document.createElement('strong'); strong.textContent=value; frag.appendChild(strong); last=offset+match.length; return match;
    });
    if(last<text.length) frag.appendChild(document.createTextNode(text.slice(last)));
    node.replaceWith(frag);
  });
  const mathWalker=document.createTreeWalker(wrapper, NodeFilter.SHOW_TEXT);
  const mathNodes=[]; while(mathWalker.nextNode()) mathNodes.push(mathWalker.currentNode);
  const mathPattern=/\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)|\$([^$\n]+?)\$/g;
  mathNodes.forEach(node=>{
    if(node.parentElement?.closest('code,pre,.katex')) return;
    const text=node.nodeValue||''; if(!mathPattern.test(text)){ mathPattern.lastIndex=0; return; } mathPattern.lastIndex=0;
    const frag=document.createDocumentFragment(); let last=0, match;
    while((match=mathPattern.exec(text))){
      if(match.index>last) frag.appendChild(document.createTextNode(text.slice(last,match.index)));
      const latex=match[1]||match[2]||match[3]||match[4]||''; const display=Boolean(match[1]||match[2]);
      const span=document.createElement(display?'div':'span'); span.className='note-math'; span.dataset.noteLatex=latex;
      span.innerHTML=renderNoteMath(latex,display);
      frag.appendChild(span);
      last=match.index+match[0].length;
    }
    if(last<text.length) frag.appendChild(document.createTextNode(text.slice(last)));
    node.replaceWith(frag);
  });
  bindNoteMathPunctuation(wrapper);
  return wrapper.innerHTML;
}
function noteArticleTitle(article){
  const heading=article.querySelector('.kh h4, h4, h3');
  return heading ? heading.textContent.replace(/\s+/g,' ').trim() : (article.getAttribute('data-id') || '未命名知识点');
}
function noteTocTitle(value){
  return String(value||'').replace(/^\s*\d+(?:\.\d+)*(?:\s+|$)/,'').trim();
}
function parseNoteTestConfig(article){
  const raw=article?.getAttribute('data-test-config');
  if(!raw) return null;
  try{ const cfg=JSON.parse(raw); return cfg&&typeof cfg==='object'?cfg:null; }catch(e){ return null; }
}
function applyNoteTestConfig(config){
  if(!App.settings) return;
  const s=App.settings;
  Object.assign(s, defaultModeSettings());
  s.mode='test';
  if(!config) return;
  if(config.questionLimit==='all'||Number.isFinite(Number(config.questionLimit))) s.questionLimit=config.questionLimit==='all'?'all':Utils.clamp(Number(config.questionLimit),1,Math.max(1,App.deck.totalQuestions));
  if(typeof config.timeLimitEnabled==='boolean') s.timeLimitEnabled=config.timeLimitEnabled;
  if(Number.isFinite(Number(config.timeLimitMinutes))) s.timeLimitMinutes=Utils.clamp(Number(config.timeLimitMinutes),1,TIME_LIMIT_MAX_MINUTES);
  if(typeof config.shuffleQuestions==='boolean') s.shuffleQuestions=config.shuffleQuestions;
  if(typeof config.shuffleOptions==='boolean') s.shuffleOptions=config.shuffleOptions;
  if(Array.isArray(config.includeTypes)) TYPE_ORDER.forEach(t=>{ s.includeTypes[t]=config.includeTypes.includes(t); });
  if(typeof config.chapterFilter==='string') s.chapterFilter=config.chapterFilter;
}
function noteArticleMatchesQuestion(article,q){
  if(globalThis.SMC_NOTES?.noteArticleMatchesQuestion) return globalThis.SMC_NOTES.noteArticleMatchesQuestion(article,q);
  if(!article||!q) return false;
  return (article.questionId && (String(q.uid)===String(article.questionId) || String(q.rawId)===String(article.questionId))) || String(q.uid)===String(article.id) || String(q.rawId)===String(article.id) || q.question===article.title;
}
function isNoteArticleLinked(article){
  if(!article||!App.deck) return false;
  return App.deck.questions.some(q=>noteArticleMatchesQuestion(article,q));
}
async function startNoteTest(articleId){
  const hit=(App.notesPackage?.sections||[]).map(section=>({section,article:(section.articles||[]).find(item=>item.id===articleId)})).find(item=>item.article);
  const article=hit?.article;
  if(!article){ toast('未找到此笔记内容',{icon:'⚠️'}); return; }
  const linkedDeckId=hit.section.sourceDeckId||App.notesPackage?.deckId||'';
  if(linkedDeckId && (!App.deck || App.deck.id!==linkedDeckId)){
    const target=(App.localDecks||[]).find(deck=>deck.id===linkedDeckId);
    if(target) await finishDeckLoad(Utils.deepClone(target),{switching:true});
  }
  if(!App.deck){ toast('请先导入关联题库',{icon:'⚠️'}); return; }
  const match=App.deck.questions.find(q=>
    (article.questionId && (q.uid===article.questionId || q.rawId===article.questionId)) ||
    q.uid===article.id || q.rawId===article.id || q.question===article.title
  );
  if(!match){ toast(linkedDeckId?'关联题库中未找到该题目':'该笔记尚未关联题库题目',{icon:'⚠️'}); return; }
  applyNoteTestConfig(article.testConfig);
  await saveSettings();
  startSession();
}
function jsonScriptData(value){ return JSON.stringify(value||{}).replace(/</g,'\\u003c'); }
function notesPackageToHtml(pack, linkedDecks={}){
  const esc=Utils.escapeHtml, sections=(pack.sections||[]).map(section=>`<section class="sec" id="${esc(section.id)}" data-date="${esc(section.noteDate||'')}" data-deck-id="${esc(section.sourceDeckId||pack.deckId||'')}"><h2>${esc(section.title)}</h2>${(section.articles||[]).map(article=>`<article class="kp" data-id="${esc(article.id)}" data-question-id="${esc(article.questionId||'')}" data-type="${esc(article.type||'note')}" data-num="${esc(article.number||'')}" data-path="${esc(article.path||'')}"${article.testConfig?` data-test-config="${esc(JSON.stringify(article.testConfig))}"`:''}><h3>${esc(article.title)}</h3><div class="md">${article.body}</div>${article.source?`<div class="src">${esc(article.source)}</div>`:''}</article>`).join('')}</section>`).join('');
  const preserved=jsonScriptData(pack.originalSources||{}), decks=jsonScriptData(linkedDecks);
  return '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="subject" content="'+esc(pack.subject||'')+'"><title>'+esc(pack.title||'笔记')+'</title></head><body><main data-subject="'+esc(pack.subject||'')+'" data-deck-id="'+esc(pack.deckId||'')+'"><h1>'+esc(pack.title||'笔记')+'</h1>'+sections+'</main><script type="application/json" id="smc-note-original-sources">'+preserved+'</script><script type="application/json" id="smc-linked-decks">'+decks+'</script></body></html>';
}
async function linkedDeckSourcesForNotes(pack){
  const ids=new Set((pack.sections||[]).map(section=>section.sourceDeckId||pack.deckId).filter(Boolean));
  const library=await Store.getJSON(STORAGE_KEYS.deckLibrary,[]), output={};
  for(const entry of Array.isArray(library)?library:[]) if(ids.has(entry.id)) output[entry.id]={title:entry.title,sources:entry.sources||[]};
  return output;
}
async function exportNotesHtml(){
  const pack=App.notesPackage; if(!pack){ toast('没有可导出的笔记',{icon:'⚠️'}); return; }
  const original=Object.entries(pack.originalSources||{}).filter(([,text])=>typeof text==='string'&&text.trim());
  const fallbackName=`${(pack.title||'笔记').replace(/[\/:*?"<>|]/g,'_')}.html`;
  const files=original.length ? original.map(([name,text],index)=>({name:`notes/${String(index+1).padStart(3,'0')}-${name.replace(/[\\/:*?"<>|]/g,'_')}`,text})) : [{name:`notes/001-${fallbackName}`,text:notesPackageToHtml(pack,await linkedDeckSourcesForNotes(pack))}];
  const manifestFiles=files.map((file,index)=>({archive:file.name,name:original[index]?.[0]||fallbackName}));
  files.push({name:'manifest.json',text:JSON.stringify({type:'smc-notes-library',version:1,exportedAt:Date.now(),files:manifestFiles},null,2)});
  Utils.downloadBlob(`SpacedMemoryCards_笔记_${Utils.todayStr()}.zip`,makeStoredZip(files));
  toast(`已导出 ${manifestFiles.length} 份笔记 ZIP`,{icon:'⬇️'});
}

function parseNotesHtmlPackage(text, filename){
  const source=String(text||'');
  if (!source.trim()) throw new Error('HTML 笔记包为空。');
  const parsed=new DOMParser().parseFromString(source,'text/html');
  if (parsed.querySelector('parsererror')) throw new Error('HTML 笔记包解析失败。');
  const root=parsed.querySelector('main') || parsed.body;
  const readEmbedded=id=>{ const el=parsed.querySelector('#'+id); if(!el) return {}; try{return JSON.parse(el.textContent||'{}');}catch(e){return {}; } };
  const originalSources=readEmbedded('smc-note-original-sources');
  const linkedDecks=readEmbedded('smc-linked-decks');
  const subject=root.getAttribute('data-subject') || parsed.querySelector('meta[name=subject]')?.getAttribute('content') || '';
  const sourceLabel=String(subject).trim() || String(filename||'notes').replace(/\.html?$/i,'');
  const sourceKey=String(subject).trim() ? `subject:${String(subject).trim()}` : `file:${sourceLabel}`;
  const title=(root.querySelector('h1') || parsed.querySelector('title'))?.textContent.replace(/\s+/g,' ').trim() || (filename||'HTML 笔记包').replace(/\.html?$/i,'');
  const sectionNodes=Array.from(root.querySelectorAll('section.sec'));
  const articleNodes=Array.from(root.querySelectorAll('article.kp'));
  if (!articleNodes.length) throw new Error('未找到知识点：请使用 section.sec > article.kp 结构，并在 article 内提供 .md 正文。');
  const sections=[];
  const noteTimestampFromNode=node=>{
    if(!node) return '';
    return node.getAttribute('data-date') || node.getAttribute('data-source-time') || node.getAttribute('datetime') || node.querySelector('time[datetime]')?.getAttribute('datetime') || node.querySelector('time[data-epoch-ms]')?.getAttribute('data-epoch-ms') || '';
  };
  const makeArticle=(article,index,sectionTitle,chapterTitle)=>{
    const body=article.querySelector('.md, .note-body, [data-note-body]');
    if (!body) return null;
    const id=String(article.getAttribute('data-id') || article.id || `note-${index+1}`).replace(/[^a-zA-Z0-9_-]/g,'-');
    const typeRaw=String(article.getAttribute('data-type') || Array.from(article.classList).find(c=>/^t-/.test(c))?.slice(2) || 'note');
    const src=article.querySelector('.src');
    return { id, title:noteArticleTitle(article), number:article.getAttribute('data-num')||'', type:typeRaw, typeLabel:NOTE_TYPE_LABELS[typeRaw] || typeRaw || '笔记', path:article.getAttribute('data-path')||'', body:sanitizeNoteHtml(body), source:src ? src.textContent.replace(/\s+/g,' ').trim() : '', testConfig:parseNoteTestConfig(article), questionId:article.getAttribute('data-question-id') || article.getAttribute('data-uid') || article.getAttribute('data-raw-id') || '', sectionTitle, chapterTitle };
  };
  const addSection=(node, index)=>{
    const heading=node.querySelector(':scope > h3, :scope > h2');
    const chapter=node.closest('section.chap');
    const chapterHeading=chapter && chapter.querySelector(':scope > h2');
    const articles=Array.from(node.querySelectorAll(':scope > article.kp')).map((a,i)=>makeArticle(a,i,index,chapterHeading?.textContent.replace(/\s+/g,' ').trim()||'')).filter(Boolean);
    if (articles.length) sections.push({ id:(node.id||`section-${index+1}`).replace(/[^a-zA-Z0-9_-]/g,'-'), path:node.getAttribute('data-path')||'', noteDate:node.getAttribute('data-date')||chapter?.getAttribute('data-date')||root.getAttribute('data-date')||noteTimestampFromNode(node.querySelector('article.kp'))||'', sourceDeckId:node.getAttribute('data-deck-id')||root.getAttribute('data-deck-id')||'', title:heading?.textContent.replace(/\s+/g,' ').trim()||'未命名小节', description:node.querySelector(':scope > .desc')?.textContent.replace(/\s+/g,' ').trim()||'', chapterTitle:chapterHeading?.textContent.replace(/\s+/g,' ').trim()||'', articles });
  };
  sectionNodes.forEach(addSection);
  if (!sections.length){
    const articles=articleNodes.map((a,i)=>makeArticle(a,i,'','')).filter(Boolean);
    sections.push({id:'section-1',path:'',noteDate:root.getAttribute('data-date')||noteTimestampFromNode(articles[0] ? articleNodes[0] : null)||'',sourceDeckId:root.getAttribute('data-deck-id')||'',title:'笔记',description:'',chapterTitle:'',articles});
  }
  const count=sections.reduce((n,s)=>n+s.articles.length,0);
  if (!count) throw new Error('笔记包中没有可显示的正文。');
  return { version:1, title, subject, sourceKey, sourceLabel, deckId:root.getAttribute('data-deck-id')||'', sourceName:filename||'notes.html', importedAt:Date.now(), originalSources:originalSources&&typeof originalSources==='object'?originalSources:{}, linkedDecks:linkedDecks&&typeof linkedDecks==='object'?linkedDecks:{}, sections, totalArticles:count };
}
function hydrateNotesPackageTimestamps(pack){
  if(!pack?.originalSources || !Array.isArray(pack.sections)) return false;
  let changed=false;
  for(const [filename,source] of Object.entries(pack.originalSources)){
    if(typeof source!=='string') continue;
    try{
      const imported=parseNotesHtmlPackage(source,filename);
      const byId=new Map(imported.sections.map(section=>[section.id,section.noteDate||'']));
      pack.sections.forEach(section=>{
        const timestamp=byId.get(section.id);
        if(timestamp && section.noteDate!==timestamp){ section.noteDate=timestamp; changed=true; }
      });
    }catch(e){}
  }
  return changed;
}
let notesMergeQueue=Promise.resolve();
function mergeNotesPackage(pack, opts={}){
  const task=notesMergeQueue.then(()=>mergeNotesPackageNow(pack,opts));
  notesMergeQueue=task.catch(()=>{});
  return task;
}
async function mergeNotesPackageNow(pack, opts={}){
  const result=globalThis.SMC_NOTES?.mergeNoteArticles
    ? globalThis.SMC_NOTES.mergeNoteArticles(App.notesPackage,{...pack,mergeTimestamp:Date.now()})
    : mergeNotesPackageLegacy(App.notesPackage,pack);
  App.notesPackage=result.package;
  await Store.setJSON(STORAGE_KEYS.notesPackage,result.package);
  return result.added;
}
function mergeNotesPackageLegacy(existing,pack){
  const seen=new Set((existing?.sections||[]).flatMap(section=>(section.articles||[]).map(article=>`${article.questionId||article.id}|${article.title}|${article.body}`)));
  const fresh=pack.sections.map(section=>({...section,sourceTimestamp:pack.importedAt,sourceName:pack.sourceName,sourceSubject:pack.subject||'',sourceKey:pack.sourceKey,sourceLabel:pack.sourceLabel,articles:(section.articles||[]).filter(article=>{const key=`${article.questionId||article.id}|${article.title}|${article.body}`;if(seen.has(key))return false;seen.add(key);return true;})})).filter(section=>section.articles.length);
  const count=fresh.reduce((n,section)=>n+section.articles.length,0);
  return {package:existing?{...existing,sections:[...(existing.sections||[]),...fresh],totalArticles:(existing.totalArticles||0)+count,importedAt:Date.now()}:{...pack,sourceNames:[pack.sourceName],sections:fresh},added:count};
}
async function handleNotesHtmlFile(file, opts={}){
  const name=file?.name || 'notes.html';
  if (!/\.html?$/i.test(name)){ toast('笔记导入只支持 .html 文件', {icon:'⚠️'}); return 0; }
  try{
    const text=await Utils.readFileAsText(file);
    const pack=parseNotesHtmlPackage(text,name);
    pack.originalSources=Object.assign({},pack.originalSources||{},{[name]:text});
    // 笔记只保存关联 ID；导入笔记不会隐式载入题库。
    const added=await mergeNotesPackage(pack,opts);
    if(!opts.stayView){ App.view='notes'; render(); }
    if(!opts.silent) toast(`已导入「${pack.title}」，新增 ${added} 条笔记`, {icon:'📖'});
    return added;
  }catch(e){ if(!opts.silent) toast('笔记导入失败：'+e.message, {icon:'⚠️', duration:4200}); return 0; }
}


function choiceOptionText(opt){
  return opt && typeof opt==='object' ? plainContent(opt.content || opt.text || '') : String(opt ?? '');
}
function resolveChoiceAnswerIndex(options, answer){
  if (typeof answer==='number') return answer;
  const answerText = String(answer ?? '').trim();
  if (!answerText) return -1;
  const exactIdx = options.findIndex(opt=>choiceOptionText(opt).trim()===answerText);
  if (exactIdx>=0) return exactIdx;
  const answerNorm = Utils.normalizeAnswerText(answerText);
  const normalizedIdx = options.findIndex(opt=>Utils.normalizeAnswerText(choiceOptionText(opt))===answerNorm);
  if (normalizedIdx>=0) return normalizedIdx;
  return Utils.letterToIndex(answerText);
}
function choiceAnswerList(options, answer){
  if (Array.isArray(answer)) return answer;
  if (typeof answer==='number') return [answer];
  const text = String(answer || '').trim();
  if (!text) return [];
  return resolveChoiceAnswerIndex(options, text)>=0 ? [text] : text.split(/[,\s、，]+/).filter(Boolean);
}
function deckFingerprint(meta, questions){
  const title = meta.title || 'untitled';
  const version = meta.version || '';
  const questionSignature = questions.map(q=>{
    const options = q.options ? q.options.map(o=>`${o.text}:${o.correct?'1':'0'}`).join('~') : '';
    const answers = q.answers ? q.answers.join('~') : '';
    return [q.type, q.rawId, q.chapter, q.question, options, q.answer ?? '', answers, q.reference || ''].join('::');
  }).join('||');
  return [title, version, questions.length, questionSignature].join('::');
}

function normalizeDeck(raw, sourceName){
  const srcRaw = raw && raw.data && typeof raw.data==='object' ? raw.data : raw;
  const src = adaptDeckV2(srcRaw);
  if (!src || typeof src!=='object') throw new Error('数据格式无法识别：既不是题库对象，也不是标准模块导出。');

  const hasAny = TYPE_ORDER.some(t => Array.isArray(src[t]) && src[t].length);
  if (!hasAny) throw new Error('未在文件中找到任何题目数组，期望字段至少包含 fillInTheBlank / singleChoice / trueFalse / shortAnswer / essay 中的一种或多种；多选题可使用 multipleChoice。');

  const questions = [];
  const byType = {};
  const skipped = [];

  TYPE_ORDER.forEach(type=>{
    const arr = Array.isArray(src[type]) ? src[type] : [];
    byType[type] = [];
    arr.forEach((q,idx)=>{
      const uid = type+'-'+(q.id!=null ? q.id : idx);
      const base = {
        uid,
        rawId:q.id!=null ? q.id : idx,
        type,
        chapter:String(q.chapter||'').trim(),
        question:cleanDeckText(q.question || (Array.isArray(q.content)?contentPrompt(q.content):'') || q.prompt || q.title || '').trim(),
        content:Array.isArray(q.content) ? q.content : null,
        explanation:q.explanation ? normalizeContent(q.explanation) : null,
        _sourceOrder:Number.isFinite(Number(q._sourceOrder))?Number(q._sourceOrder):questions.length,
        objective:QuestionTypes[type].objective
      };
      if (!base.question){ skipped.push(uid+':题目为空'); return; }

      if (type==='singleChoice' || type==='reading'){
        if (!Array.isArray(q.options) || !q.options.length){ skipped.push(uid+':缺少选项'); return; }
        if (type==='reading') {
          base.readingArticle = cleanDeckText(q.article || q.passage || q.reading || q.text || '').trim();
          base.readingId = String(q.articleId || q.passageId || base.readingArticle || uid);
        }
        const correctIdx = resolveChoiceAnswerIndex(q.options, q.answer);
        base.options = q.options.map((opt,i)=>({ text:cleanDeckText(opt&&typeof opt==='object' ? opt.text : opt), content:opt&&typeof opt==='object'&&Array.isArray(opt.content)?opt.content:null, correct:i===correctIdx }));
        if (!base.options.some(o=>o.correct)){ skipped.push(uid+':未找到匹配的正确选项(answer='+q.answer+')'); return; }
      } else if (type==='multipleChoice'){
        if (!Array.isArray(q.options) || !q.options.length){ skipped.push(uid+':缺少选项'); return; }
        const answerArr = choiceAnswerList(q.options, q.answer);
        const correctIdxs = answerArr.map(a=>resolveChoiceAnswerIndex(q.options, a)).filter(i=>i>=0);
        const correctSet = new Set(correctIdxs);
        base.options = q.options.map((opt,i)=>({ text:cleanDeckText(opt&&typeof opt==='object' ? opt.text : opt), content:opt&&typeof opt==='object'&&Array.isArray(opt.content)?opt.content:null, correct:correctSet.has(i) }));
        if (!base.options.some(o=>o.correct)){ skipped.push(uid+':未找到匹配的正确选项(answer='+JSON.stringify(q.answer)+')'); return; }
      } else if (type==='trueFalse'){
        if (typeof q.answer!=='boolean'){ skipped.push(uid+':answer 不是布尔值'); return; }
        base.answer = q.answer;
      } else if (type==='fillInTheBlank'){
        if (!Array.isArray(q.answers) || !q.answers.length){ skipped.push(uid+':缺少 answers 数组'); return; }
        base.answers = q.answers.map(String);
        base.blankCount = (base.question.match(/_{2,}/g)||[]).length || 1;
      } else {
        base.reference = plainAnswer(q.answer).trim();
        if (!base.reference){ skipped.push(uid+':缺少参考答案'); return; }
      }
      questions.push(base);
      byType[type].push(base);
    });
  });

  if (!questions.length) throw new Error('题库解析后没有任何有效题目。跳过详情：\n'+skipped.join('\n'));
  questions.sort((a,b)=>a._sourceOrder-b._sourceOrder);

  const metaSrc = (src.meta && typeof src.meta==='object') ? src.meta : {};
  const meta = Object.assign({ title:sourceName||'未命名题库', subject:'', description:'', version:'' }, metaSrc);
  if (!metaSrc.title) meta.title = (sourceName||'未命名题库').replace(/\.(js|json)$/i,'');
  const declaredId=String(metaSrc.id || src.id || '').trim();
  const deckId = declaredId || Utils.hashStr(deckFingerprint(meta, questions));
  return { id:deckId, meta, assets:(src.assets&&typeof src.assets==='object'?src.assets:{}), questions, byType, totalQuestions:questions.length, skipped, loadedAt:Date.now() };
}

/* ============================================================
   §5. 全局状态 & 持久化设置/进度的读写
   ============================================================ */
const App = {
  view:'load',
  deck:null,
  localDecks:[],
  settings:null,
  progress:null,
  srs:{},
  session:null,
  lastReport:null,
  statsFilterDeck:'all',
  recordDetailId:null,
  browseScope:'all',
  browseBackView:'setup',
  browseChapters:[],
  browseScrollByScope:{},
  previewAnnotationEditors:{},
  restorePreviewAnnotationFocus:'',
  formatGuideOpen:false,
  setupCollapse:{ range:false, answer:false, advanced:false },
  notesPackage:null,
  notesScrollY:0,
  notesReadingState:{sourceName:'all',cardId:''},
  notesTocReturnY:0,
  notesTocCollapsed:!!(window.matchMedia && window.matchMedia('(max-width:760px)').matches),
  notesTocFavoritesOnly:false,
  notesCalendarFocusKey:'',
  notesBookmarks:new Set(),
  notesHighlights:{},
  notesHighlightMode:false,
  notesHighlightCardId:'',
  notesImageZoom:{},
  notesFilter:{subject:'all',type:'all',bookmarked:false,search:''}
};

const legacyRouteNames=['load','setup','quiz','grading','report','stats','notes','settings','record','browse'];
const legacyRouter=globalThis.SMC_CORE?.createRouter ? globalThis.SMC_CORE.createRouter({window,routes:Object.fromEntries(legacyRouteNames.map(name=>[name,{mount:()=>({destroy(){}})}])),onNotFound:()=>{}}) : null;
if(legacyRouter){
  globalThis.SMC_CORE.routerSync=legacyRouter;
  legacyRouter.start();
  window.addEventListener('hashchange',()=>{const route=legacyRouter.current().name;if(legacyRouteNames.includes(route)&&route!==App.view){App.view=route;render();}});
}

function defaultModeSettings(){
  if(globalThis.SMC_CORE?.defaultModeSettings) return globalThis.SMC_CORE.defaultModeSettings({typeOrder:TYPE_ORDER,pointsByType:QuestionTypes});
  const includeTypes={}; TYPE_ORDER.forEach(t=>includeTypes[t]=true); const points={}; TYPE_ORDER.forEach(t=>points[t]=QuestionTypes[t].defaultPoints);
  return {shuffleQuestions:false,shuffleOptions:false,includeTypes,questionLimit:'all',points,flashcardScope:'due',mockExam:false,selectionMode:false,timeLimitEnabled:false,timeLimitMinutes:15,sourceScope:'all',chapterFilter:'all',tfFilter:'all'};
}
function cloneModeSettings(state){
  if(globalThis.SMC_CORE?.cloneModeSettings) return globalThis.SMC_CORE.cloneModeSettings(state,{typeOrder:TYPE_ORDER,pointsByType:QuestionTypes,maxTime:TIME_LIMIT_MAX_MINUTES});
  const source=state||{}; return {shuffleQuestions:!!source.shuffleQuestions,shuffleOptions:!!source.shuffleOptions,includeTypes:Object.assign({},source.includeTypes||{}),questionLimit:source.questionLimit??'all',points:Object.assign({},source.points||{}),flashcardScope:source.flashcardScope||'due',mockExam:!!source.mockExam,selectionMode:!!source.selectionMode,timeLimitEnabled:!!source.timeLimitEnabled,timeLimitMinutes:Utils.clamp(parseInt(source.timeLimitMinutes,10)||15,1,TIME_LIMIT_MAX_MINUTES),sourceScope:source.sourceScope||'all',chapterFilter:source.chapterFilter||'all',tfFilter:source.tfFilter||'all'};
}
function normalizeModeSettings(raw,fallback){
  if(globalThis.SMC_CORE?.normalizeModeSettings) return globalThis.SMC_CORE.normalizeModeSettings(raw,fallback,{typeOrder:TYPE_ORDER,pointsByType:QuestionTypes,maxTime:TIME_LIMIT_MAX_MINUTES});
  const base=fallback||defaultModeSettings(),source=raw&&typeof raw==='object'?raw:{}; return cloneModeSettings(Object.assign({},base,source,{includeTypes:Object.assign({},base.includeTypes,source.includeTypes||{}),points:Object.assign({},base.points,source.points||{})}));
}
function defaultSettings(){
  if(globalThis.SMC_CORE?.defaultSettings) return globalThis.SMC_CORE.defaultSettings({typeOrder:TYPE_ORDER,pointsByType:QuestionTypes,modes:LEARNING_MODE_KEYS});
  const modeDefaults=defaultModeSettings(),modeSettings={}; LEARNING_MODE_KEYS.forEach(mode=>modeSettings[mode]=cloneModeSettings(modeDefaults));
  return Object.assign({},modeDefaults,{mode:'test',modeSettings,theme:'light',themeMode:'auto',uiFontSize:'default',uiFontFamily:'default'});
}
function normalizeSettings(saved){
  if(globalThis.SMC_CORE?.normalizeSettings) return globalThis.SMC_CORE.normalizeSettings(saved,{typeOrder:TYPE_ORDER,pointsByType:QuestionTypes,modes:LEARNING_MODE_KEYS,maxTime:TIME_LIMIT_MAX_MINUTES});
  const base=defaultSettings(); if(!saved||typeof saved!=='object')return base;
  const merged=Object.assign({},base,saved,{includeTypes:Object.assign({},base.includeTypes,saved.includeTypes||{}),points:Object.assign({},base.points,saved.points||{})});
  const legacyProfile=normalizeModeSettings(merged,defaultModeSettings()),storedProfiles=saved.modeSettings&&typeof saved.modeSettings==='object'?saved.modeSettings:{},modeSettings={};
  LEARNING_MODE_KEYS.forEach(mode=>modeSettings[mode]=normalizeModeSettings(storedProfiles[mode]||legacyProfile,defaultModeSettings()));
  const activeMode=LEARNING_MODE_KEYS.includes(merged.mode)?merged.mode:'test'; Object.assign(merged,cloneModeSettings(modeSettings[activeMode])); merged.mode=activeMode; merged.modeSettings=modeSettings;
  merged.uiFontSize=['small','default','large'].includes(saved.uiFontSize)?saved.uiFontSize:'default'; merged.uiFontFamily=['default','serif','sans'].includes(saved.uiFontFamily)?saved.uiFontFamily:'default'; return merged;
}
async function loadSettings(){
  const saved = await Store.getJSON(STORAGE_KEYS.settings, null);
  const settings=normalizeSettings(saved);
  cacheTypography(settings);
  return settings;
}
async function saveSettings(){
  if (App.settings){
    App.settings.modeSettings = App.settings.modeSettings || {};
    App.settings.modeSettings[App.settings.mode] = cloneModeSettings(App.settings);
  }
  cacheTypography(App.settings);
  await Store.setJSON(STORAGE_KEYS.settings, App.settings);
}

function defaultProgress(){
  return globalThis.SMC_CORE?.defaultProgress ? globalThis.SMC_CORE.defaultProgress() : {streak:{current:0,longest:0,lastDate:null},sessions:[],totals:{totalSessions:0,totalQuestionsAnswered:0,totalScorePoints:0,totalMaxPoints:0,totalTimeMs:0},reviewBook:{},wrongBook:{},questionStats:{},cardAnnotations:{}};
}
async function loadProgress(){
  const saved=await Store.getJSON(STORAGE_KEYS.progress,null);
  if(globalThis.SMC_CORE?.normalizeProgress) return globalThis.SMC_CORE.normalizeProgress(saved);
  const base=defaultProgress(); if(!saved)return base;
  return Object.assign({},base,saved,{streak:Object.assign({},base.streak,saved.streak||{}),totals:Object.assign({},base.totals,saved.totals||{}),sessions:Array.isArray(saved.sessions)?saved.sessions:[],reviewBook:saved.reviewBook&&typeof saved.reviewBook==='object'?saved.reviewBook:{},wrongBook:saved.wrongBook&&typeof saved.wrongBook==='object'?saved.wrongBook:{},questionStats:saved.questionStats&&typeof saved.questionStats==='object'?saved.questionStats:{},cardAnnotations:saved.cardAnnotations&&typeof saved.cardAnnotations==='object'?saved.cardAnnotations:{}});
}
async function saveProgress(){ await Store.setJSON(STORAGE_KEYS.progress, App.progress); }

async function loadSrs(deckId){ return await Store.getJSON('srs:'+deckId, {}); }
async function saveSrs(){ if (App.deck) await Store.setJSON('srs:'+App.deck.id, App.srs); }

function mergeDeckInstances(base, incoming){
  if (!base || base.id!==incoming.id) return incoming;
  const questions=[...base.questions]; const known=new Map(questions.map((q,i)=>[q.uid,i]));
  incoming.questions.forEach(q=>{ const index=known.get(q.uid); if(index==null){ known.set(q.uid,questions.length); questions.push(q); } else questions[index]=q; });
  const byType={}; TYPE_ORDER.forEach(type=>byType[type]=questions.filter(q=>q.type===type));
  return Object.assign({},base,incoming,{meta:Object.assign({},base.meta,incoming.meta),questions,byType,totalQuestions:questions.length,loadedAt:Date.now()});
}
async function saveDeckSource(deck, text, filename){
  if (!text || !filename) return;
  const library=await Store.getJSON(STORAGE_KEYS.deckLibrary, []);
  const entries=Array.isArray(library)?library:[];
  const index=entries.findIndex(item=>item&&item.id===deck.id);
  const entry=index>=0?entries[index]:{id:deck.id,title:deck.meta.title,sources:[]};
  entry.title=deck.meta.title;
  entry.sources=Array.isArray(entry.sources)?entry.sources:[];
  const content=String(text), sourceId=Utils.hashStr(`${filename}::${content}`);
  const source={name:filename,sourceId,text:content,updatedAt:Date.now()};
  const sourceIndex=entry.sources.findIndex(item=>(item.sourceId&&item.sourceId===sourceId)||(!item.sourceId&&item.name===filename&&item.text===content));
  if(sourceIndex>=0) entry.sources[sourceIndex]=Object.assign({},entry.sources[sourceIndex],source); else entry.sources.push(source);
  if(index>=0) entries[index]=entry; else entries.push(entry);
  await Store.setJSON(STORAGE_KEYS.deckLibrary,entries);
}
async function loadDeckLibrary(){
  const library=await Store.getJSON(STORAGE_KEYS.deckLibrary, []); const loaded=[];
  for(const entry of Array.isArray(library)?library:[]){
    let merged=null;
    for(const source of entry.sources||[]){ try{ const deck=parseDeckFile(source.text,source.name); merged=merged?mergeDeckInstances(merged,deck):deck; }catch(e){} }
    if(merged) loaded.push(merged);
  }
  return loaded;
}
async function registerDeck(deck){
  const reg = await Store.getJSON(STORAGE_KEYS.deckRegistry, []);
  const idx = reg.findIndex(d=>d.id===deck.id);
  const entry = { id:deck.id, title:deck.meta.title, totalQuestions:deck.totalQuestions, lastUsed:Date.now() };
  if (idx>=0) reg[idx]=entry; else reg.push(entry);
  await Store.setJSON(STORAGE_KEYS.deckRegistry, reg);
}
async function getKnownDeckIds(){
  const ids = new Set();
  if (App.deck && App.deck.id) ids.add(App.deck.id);
  (App.localDecks || []).forEach(d=>d && d.id && ids.add(d.id));
  const reg = await Store.getJSON(STORAGE_KEYS.deckRegistry, []);
  if (Array.isArray(reg)) reg.forEach(d=>d && d.id && ids.add(d.id));
  const p = App.progress || {};
  ['reviewBook','wrongBook','questionStats','cardAnnotations'].forEach(k=>{
    Object.keys(p[k] || {}).forEach(id=>ids.add(id));
  });
  (p.sessions || []).forEach(s=>s && s.deckId && ids.add(s.deckId));
  return [...ids];
}
async function exportAllSrs(){
  const out = {};
  const ids = await getKnownDeckIds();
  for (const id of ids){
    const data = (App.deck && App.deck.id===id) ? (App.srs || {}) : await loadSrs(id);
    if (data && Object.keys(data).length) out[id] = data;
  }
  return out;
}
async function importAllSrs(srsObj){
  if (!srsObj || typeof srsObj!=='object') return;
  for (const [deckId, data] of Object.entries(srsObj)){
    if (!deckId || !data || typeof data!=='object') continue;
    const prev = await loadSrs(deckId);
    const merged = Object.assign({}, prev || {}, data);
    if (App.deck && App.deck.id===deckId) App.srs = merged;
    await Store.setJSON('srs:'+deckId, merged);
  }
}
async function clearKnownSrs(){
  const ids = await getKnownDeckIds();
  for (const id of ids) await Store.remove('srs:'+id);
  App.srs = {};
}

function normalizeUidList(list){
  return Array.isArray(list) ? [...new Set(list.filter(Boolean).map(String))] : [];
}
function getDeckUidList(kind, deckId){
  const p = App.progress || defaultProgress();
  const bucket = kind==='wrong' ? (p.wrongBook || (p.wrongBook={})) : (p.reviewBook || (p.reviewBook={}));
  bucket[deckId] = normalizeUidList(bucket[deckId]);
  return bucket[deckId];
}
function getDeckUidSet(kind, deckId){
  return new Set(getDeckUidList(kind, deckId));
}
function isInNotebook(kind, uid, deckId){
  if (!App.progress || !deckId) return false;
  return getDeckUidSet(kind, deckId).has(uid);
}
async function addToNotebook(kind, uid, opts={}){
  if (!App.deck || !uid) return false;
  const list = getDeckUidList(kind, App.deck.id);
  if (!list.includes(uid)) list.push(uid);
  await saveProgress();
  if (opts.toast) toast(kind==='wrong'?'已加入错题本':'已加入复习本', {icon:kind==='wrong'?'✗':'★'});
  render();
  return true;
}
async function removeFromNotebook(kind, uid, opts={}){
  if (!App.deck || !uid) return false;
  const list = getDeckUidList(kind, App.deck.id);
  const next = list.filter(x=>x!==uid);
  const bucket = kind==='wrong' ? App.progress.wrongBook : App.progress.reviewBook;
  bucket[App.deck.id] = next;
  await saveProgress();
  if (opts.toast) toast(kind==='wrong'?'已移出错题本':'已移出复习本', {icon:'−'});
  render();
  return true;
}
async function toggleReviewBook(uid){
  if (!App.deck || !uid) return;
  if (isInNotebook('review', uid, App.deck.id)){
    await removeFromNotebook('review', uid, {toast:true});
  } else {
    await addToNotebook('review', uid, {toast:true});
  }
}
function getCardAnnotation(uid, deckId=App.deck?.id){
  if (!uid || !deckId) return '';
  return String(App.progress?.cardAnnotations?.[deckId]?.[uid] || '');
}
async function saveCardAnnotation(uid, value){
  if (!App.deck || !uid) return;
  const deckId=App.deck.id, text=String(value||'').trim();
  const all=App.progress.cardAnnotations || (App.progress.cardAnnotations={});
  const notes=all[deckId] || (all[deckId]={});
  if (text) notes[uid]=text;
  else { delete notes[uid]; if(!Object.keys(notes).length) delete all[deckId]; }
  await saveProgress();
}
async function toggleCardAnnotationFace(){
  const sess=App.session, card=sess?.queue?.[0];
  if (!sess || !card || cardInteractionLocked(sess)) return;
  if (sess.annotationOpen){
    const input=document.getElementById('card-annotation-input');
    await saveCardAnnotation(card.uid,input ? input.value : sess.annotationDraft);
    sess.annotationOpen=false;
    sess.annotationDraft='';
    sess.annotationClosing=true;
  } else {
    sess.annotationOpen=true;
    sess.annotationDraft=getCardAnnotation(card.uid);
    sess.annotationClosing=false;
  }
  sess.suppressCardEnterOnce=true;
  const flipDirection=sess.annotationClosing?'back':'forward';
  persistActiveSession();
  sess.cardFlipAnimating=flipDirection;
  render();
  setTimeout(()=>{ if(App.session===sess){ sess.annotationClosing=false; sess.cardFlipAnimating=''; } }, 460);
}
function getQuestionStats(deckId){
  if (!App.progress.questionStats) App.progress.questionStats = {};
  if (!App.progress.questionStats[deckId]) App.progress.questionStats[deckId] = {};
  return App.progress.questionStats[deckId];
}
function getChapters(deck){
  return [...new Set((deck.questions||[]).map(q=>q.chapter).filter(Boolean))];
}
function normalizeChapterSelection(chapters){
  const selected = Array.isArray(App.browseChapters) ? App.browseChapters.filter(ch=>chapters.includes(ch)) : [];
  App.browseChapters = [...new Set(selected)];
  return App.browseChapters;
}
function chapterDropdownHtml(chapters, selected){
  if (!chapters.length) return '';
  const label = selected.length ? `已筛选${selected.length}个章节` : '全部章节';
  return `<details class="chapter-dropdown">
    <summary><span>${Utils.escapeHtml(label)}</span><span class="chev">▾</span></summary>
    <div class="chapter-menu">
      <button type="button" class="chapter-menu-action" data-browse-chapter-all="1">全部章节</button>
      ${chapters.map(ch=>`<label class="chapter-check">
        <input type="checkbox" data-browse-chapter="${Utils.escapeHtml(ch)}" ${selected.includes(ch)?'checked':''}>
        <span>${Utils.escapeHtml(ch)}</span>
      </label>`).join('')}
    </div>
  </details>`;
}
function bindChapterDropdownDismiss(container){
  const dropdown = container.querySelector('.chapter-dropdown');
  if (!dropdown) return;
  const closeOnOutside = e=>{
    if (!dropdown.open || dropdown.contains(e.target)) return;
    dropdown.open = false;
    document.removeEventListener('pointerdown', closeOnOutside);
  };
  dropdown.addEventListener('toggle', ()=>{
    if (dropdown.open) setTimeout(()=>document.addEventListener('pointerdown', closeOnOutside), 0);
    else document.removeEventListener('pointerdown', closeOnOutside);
  });
}
function previewViewportTop(container){
  const bar = container.querySelector('.browse-topbar,.record-topbar');
  return bar ? bar.getBoundingClientRect().bottom + 12 : 0;
}
function isMobileViewport(){
  return !!(window.matchMedia && window.matchMedia('(max-width:640px)').matches);
}
function saveBrowseScrollForScope(scope){
  if (!isMobileViewport()) return;
  App.browseScrollByScope = App.browseScrollByScope || {};
  App.browseScrollByScope[scope || App.browseScope || 'all'] = window.scrollY || 0;
}
function restoreBrowseScrollForScope(scope){
  if (!isMobileViewport()) return;
  const y = App.browseScrollByScope && App.browseScrollByScope[scope || App.browseScope || 'all'];
  if (typeof y !== 'number') return;
  requestAnimationFrame(()=>window.scrollTo({top:y, behavior:'auto'}));
}
function capturePreviewAnchor(container){
  const top = previewViewportTop(container);
  const x = Math.min(window.innerWidth - 24, Math.max(24, window.innerWidth * .5));
  let probeY = Math.min(window.innerHeight - 24, Math.max(top + 18, 90));
  let target = null;
  for (let i=0; i<8 && !target; i++){
    const el = document.elementFromPoint(x, probeY + i*28);
    target = el && el.closest ? el.closest('.browse-q[id]') : null;
  }
  if (!target) target = container.querySelector('.browse-q[id]');
  if (!target) return null;
  return { id:target.id, delta:target.getBoundingClientRect().top - top };
}
function restorePreviewAnchor(container, anchor){
  if (!anchor || !anchor.id) return;
  const target = document.getElementById(anchor.id);
  if (!target) return;
  const top = previewViewportTop(container);
  const nextTop = window.scrollY + target.getBoundingClientRect().top - top - anchor.delta;
  if (Math.abs(nextTop - window.scrollY) > 1) window.scrollTo({ top:nextTop, behavior:'auto' });
}
function captureDesktopPreviewNav(container){
  if (isMobileViewport()) return null;
  const sidebar = container.querySelector('.browse-shell > .browse-sidebar');
  if (!sidebar) return null;
  const active = sidebar.querySelector('.nav-cell.active');
  return {
    scrollTop:sidebar.scrollTop,
    activeUid:active ? active.dataset.jump : ''
  };
}
function restoreDesktopPreviewNav(container, state){
  if (!state || isMobileViewport()) return;
  const sidebar = container.querySelector('.browse-shell > .browse-sidebar');
  if (!sidebar) return;
  sidebar.scrollTop = state.scrollTop || 0;
  if (state.activeUid){
    sidebar.querySelectorAll('.nav-cell').forEach(cell=>{
      cell.classList.toggle('active', cell.dataset.jump===state.activeUid);
    });
  }
}
function matchesChapter(q, s){
  return !s.chapterFilter || s.chapterFilter==='all' || q.chapter===s.chapterFilter;
}
function matchesSourceScope(q, s, deckId){
  const scope = s.sourceScope || 'all';
  if (scope==='review') return isInNotebook('review', q.uid, deckId);
  if (scope==='wrong') return isInNotebook('wrong', q.uid, deckId);
  return true;
}
function snapshotQuestion(q){
  const out = {
    uid:q.uid, rawId:q.rawId, type:q.type, chapter:q.chapter||'',
    question:q.question, objective:q.objective, content:q.content||null,
    readingArticle:q.readingArticle||'', readingId:q.readingId||'', rawOrder:q._sourceOrder
  };
  if (q.options) out.options = q.options.map(o=>({text:o.text, correct:!!o.correct}));
  if (q.answer!=null) out.answer = q.answer;
  if (q.answers) out.answers = q.answers.slice();
  if (q.reference) out.reference = q.reference;
  return out;
}
function findDeckQuestion(uid){
  return App.deck && App.deck.questions ? App.deck.questions.find(q=>q.uid===uid) : null;
}

function persistActiveSession(){
  if (!App.session || App.session.status!=='active' || !App.deck) return Store.remove(STORAGE_KEYS.activeSession);
  return Store.setJSON(STORAGE_KEYS.activeSession, { deckId:App.deck.id, savedAt:Date.now(), session:App.session, srs:App.srs });
}
async function clearActiveSessionDraft(){
  await Store.remove(STORAGE_KEYS.activeSession);
}

/* ============================================================
   §6. 间隔重复(SRS) & 连续学习天数(Streak) 逻辑
   ============================================================ */
function applySrsRating(cardState, rating, now){
  if (globalThis.SMC_SRS?.applySrsRating) return globalThis.SMC_SRS.applySrsRating(cardState, rating, now);
  now = now || Date.now();
  let { level=0, reviewCount=0 } = cardState || {};
  let requeue = false;
  if (rating==='again'){ level=0; requeue=true; }
  else if (rating==='hard'){ level=Math.max(0,level); }
  else if (rating==='good'){ level=Math.min(SRS_INTERVAL_DAYS.length-1, level+1); }
  else if (rating==='easy'){ level=Math.min(SRS_INTERVAL_DAYS.length-1, level+2); }
  const days = SRS_INTERVAL_DAYS[level];
  const dueAt = requeue ? now : now + days*86400000;
  return { level, dueAt, reviewCount:reviewCount+1, lastRating:rating, requeue, intervalDays:days };
}
function dueCount(deck, srs, now){
  now = now || Date.now();
  return deck.questions.filter(q => !srs[q.uid] || srs[q.uid].dueAt<=now).length;
}
function updateStreak(streakState, nowTs){
  if(globalThis.SMC_SRS?.streakForDate) return globalThis.SMC_SRS.streakForDate(streakState,nowTs,Utils.todayStr.bind(Utils));
  nowTs = nowTs || Date.now(); const today=Utils.todayStr(nowTs); let {current=0,longest=0,lastDate=null}=streakState||{}; let bumped=false;
  if(lastDate!==today){const yesterday=Utils.todayStr(nowTs-86400000);current=lastDate===yesterday?current+1:1;lastDate=today;bumped=true;}
  longest=Math.max(longest,current); return {state:{current,longest,lastDate},bumped};
}

/* ============================================================
   §7. Toast / Modal 轻提示与弹窗
   ============================================================ */
function toast(msg, opts={}){
  const root = document.getElementById('toast-root');
  root.querySelectorAll('.toast').forEach(el=>el.remove());
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = (opts.icon ? `<span class="toast-icon">${opts.icon}</span>` : '') + `<span>${Utils.escapeHtml(msg)}</span>`;
  root.appendChild(el);
  setTimeout(()=>{ el.classList.add('leaving'); setTimeout(()=>el.remove(), 260); }, opts.duration || 2600);
}
function showModal({title, bodyHtml, actions}){
  const root = document.getElementById('modal-root');
  const actionsHtml = actions.map((a,i)=>`<button class="btn ${a.cls||'btn-secondary'}" data-modal-action="${i}" type="button">${Utils.escapeHtml(a.label)}</button>`).join('');
  root.innerHTML = `<div class="modal-overlay" id="modal-overlay"><div class="modal-box" role="dialog" aria-modal="true"><h3>${Utils.escapeHtml(title)}</h3><p>${bodyHtml}</p><div class="modal-actions">${actionsHtml}</div></div></div>`;
  const overlay = document.getElementById('modal-overlay');
  overlay.addEventListener('click', e=>{ if (e.target===overlay) closeModal(); });
  root.querySelectorAll('[data-modal-action]').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      const idx = +btn.dataset.modalAction;
      closeModal();
      if (actions[idx].onClick) actions[idx].onClick();
    });
  });
  const firstAction = root.querySelector('[data-modal-action]');
  if (firstAction) setTimeout(()=>firstAction.focus(), 0);
}
function closeModal(){ const r=document.getElementById('modal-root'); if(r) r.innerHTML=''; }
function confirmModal(title, bodyHtml, onConfirm, opts={}){
  showModal({ title, bodyHtml, actions:[
    { label:opts.cancelLabel||'取消', cls:'btn-secondary' },
    { label:opts.confirmLabel||'确定', cls:opts.danger?'btn-danger':'btn-primary', onClick:onConfirm }
  ]});
}

/* ============================================================
   §8. 路由 / 顶部导航渲染
   ============================================================ */
function render(){
  if (globalThis.SMC_CORE?.routerSync && App.view && !['quiz','grading','report'].includes(App.view)) globalThis.SMC_CORE.routerSync.replace(App.view);
  if (['notes','stats','settings','setup','browse','record'].includes(App.view)) { cacheCurrentView(App.view); Store.setJSON(STORAGE_KEYS.currentView, App.view); if (App.view==='record' && App.recordDetailId) Store.setJSON(STORAGE_KEYS.recordDetailId, App.recordDetailId); }
  renderNav();
  document.body.classList.remove('view-swipe-active');
  document.querySelectorAll('.view-swipe-preview').forEach(el=>el.remove());
  const view = document.getElementById('view');
  view.innerHTML = '';
  view.className = '';
  view.style.transform = '';
  view.style.opacity = '';
  renderViewContent(App.view, view);
}
let notesScrollWriteTimer=0;
function captureNotesScrollPosition(){
  if (App.view!=='notes') return;
  App.notesScrollY=Math.max(0, Math.round(window.scrollY||0));
  const cards=[...document.querySelectorAll('.notes-document .note-card')];
  const active=cards.find(card=>{ const rect=card.getBoundingClientRect(); return rect.top<=120 && rect.bottom>120; }) || cards.find(card=>card.getBoundingClientRect().top>120);
  App.notesReadingState={sourceName:App.notesFilter?.sourceName||'all',cardId:active?.id||App.notesReadingState?.cardId||''};
  clearTimeout(notesScrollWriteTimer);
  notesScrollWriteTimer=setTimeout(()=>{ Store.setJSON(STORAGE_KEYS.notesScrollY, App.notesScrollY); Store.setJSON(STORAGE_KEYS.notesReadingState, App.notesReadingState); },120);
}
function flushNotesScrollPosition(){
  if (App.view!=='notes') return;
  clearTimeout(notesScrollWriteTimer);
  App.notesScrollY=Math.max(0, Math.round(window.scrollY||0));
  Store.setJSON(STORAGE_KEYS.notesScrollY, App.notesScrollY);
  Store.setJSON(STORAGE_KEYS.notesReadingState, App.notesReadingState);
}
function restoreNotesScrollPosition(){
  const y=Number.isFinite(App.notesScrollY) ? Math.max(0, App.notesScrollY) : 0;
  const cardId=App.notesReadingState?.cardId||'';
  const restore=()=>{
    const target=cardId&&document.getElementById(cardId);
    const top=target ? Math.max(0,target.getBoundingClientRect().top+window.scrollY-90) : y;
    if(top) window.scrollTo({top,behavior:'auto'});
  };
  if (!y && !cardId) return;
  const afterLayout=()=>requestAnimationFrame(()=>requestAnimationFrame(restore));
  if(document.fonts?.ready) document.fonts.ready.then(afterLayout).catch(afterLayout); else afterLayout();
}
window.addEventListener('scroll', captureNotesScrollPosition, {passive:true});
window.addEventListener('pagehide', flushNotesScrollPosition);
function renderViewContent(viewName, view){
  if (viewName==='load') renderLoadView(view);
  else if (viewName==='setup') renderSetupView(view);
  else if (viewName==='quiz') renderQuizView(view);
  else if (viewName==='grading') renderGradingView(view);
  else if (viewName==='report') renderReportView(view);
  else if (viewName==='stats') renderStatsView(view);
  else if (viewName==='notes') renderNotesView(view);
  else if (viewName==='settings') renderSettingsView(view);
  else if (viewName==='record') renderRecordDetailView(view);
  else if (viewName==='browse') renderBrowseView(view);
  else renderLoadView(view);
}
function renderNav(){
  const nav = document.getElementById('topnav');
  if (!App.progress){ nav.style.display='none'; return; }
  nav.style.display='';
  const streak = App.progress.streak.current;
  nav.classList.toggle('has-streak', streak>0);
  nav.classList.toggle('no-streak', streak<=0);
  nav.classList.toggle('preview-fixed', ['browse','record'].includes(App.view));
  const studyActive = ['load','setup','quiz','grading','report'].includes(App.view);
  nav.innerHTML = `
    <div class="brand"><span class="brand-mark">🗂️</span><span class="brand-text">Spaced Memory Cards</span></div>
    <div class="nav-spacer"></div>
    <div class="streak-pill ${streak>0?'':'streak-placeholder'}" id="streak-pill" aria-hidden="${streak>0?'false':'true'}"><span class="flame">🔥</span><span class="streak-num">${Math.max(1, streak)}</span><span class="streak-unit">天</span></div>
    <div class="nav-primary-group">
      <div class="nav-standalone nav-standalone-left">
        <button type="button" class="nav-tab nav-standalone-btn ${App.view==='notes'?'active':''}" data-nav="notes">笔记</button>
      </div>
      <div class="nav-tabs">
        <button type="button" class="nav-tab ${studyActive?'active':''}" data-nav="study">学习</button>
        <button type="button" class="nav-tab ${['stats','record'].includes(App.view)?'active':''}" data-nav="stats">统计</button>
      </div>
      <div class="nav-standalone nav-standalone-settings">
        <button type="button" class="nav-tab nav-standalone-btn ${App.view==='settings'?'active':''}" data-nav="settings">设置</button>
      </div>
    </div>
    <div class="nav-standalone nav-standalone-right">
      <button class="icon-btn" id="theme-toggle" type="button" title="${themeTitle()}">${themeIcon()}</button>
    </div>
  `;
  nav.querySelector('[data-nav="notes"]').onclick = ()=>{ App.view='notes'; Store.setJSON(STORAGE_KEYS.currentView, App.view); render(); };
  nav.querySelector('[data-nav="study"]').onclick = goStudyHome;
  nav.querySelector('[data-nav="stats"]').onclick = ()=>{ App.view='stats'; Store.setJSON(STORAGE_KEYS.currentView, App.view); render(); };
  nav.querySelector('[data-nav="settings"]').onclick = ()=>{ App.view='settings'; Store.setJSON(STORAGE_KEYS.currentView, App.view); render(); };
  document.getElementById('theme-toggle').onclick = toggleTheme;
}
function goStudyHome(){
  if (App.session && App.session.status==='active'){ App.view = App.session.phase==='grading' ? 'grading' : 'quiz'; }
  else if (App.deck){ App.view='setup'; }
  else { App.view='load'; }
  Store.setJSON(STORAGE_KEYS.currentView, App.view);
  render();
}
function canUseViewSwipe(e){
  if (!isMobileViewport()) return false;
  if (document.getElementById('modal-overlay')) return false;
  if (e.target && e.target.closest('input,textarea,select,button,a,.sparkline-scroll,.deck-switcher,.history-table,.chapter-menu,.browse-sidebar')) return false;
  return ['setup','report','stats'].includes(App.view);
}
function setupMobileViewSwipe(){
  let startX=0, startY=0, startT=0, tracking=false, dragging=false, lastDx=0, preview=null, swipeDir=0, validSwipe=false;
  const allowedDirection = ()=>{
    if (['load','setup','report'].includes(App.view)) return -1;
    if (App.view==='stats') return 1;
    return 0;
  };
  const targetViewFor = (dir)=>{
    if (dir<0) return 'stats';
    if (dir>0){
      if (App.session && App.session.status==='active') return App.session.phase==='grading' ? 'grading' : 'quiz';
      if (App.deck) return 'setup';
      return 'load';
    }
    return App.view;
  };
  const viewEl = ()=>document.getElementById('view');
  const setViewFade = (opacity=1, progress=0)=>{
    const el = viewEl();
    if (!el) return;
    el.style.transform = '';
    el.style.opacity = String(opacity);
    if (preview){
      preview.style.transform = '';
      preview.style.opacity = String(Math.min(1, progress));
    }
  };
  const setInvalidPull = (dx)=>{
    const el = viewEl();
    if (!el) return;
    el.style.transform = `translate3d(${dx}px,0,0)`;
    el.style.opacity = '1';
  };
  const removePreview = ()=>{
    if (preview && preview.parentNode) preview.parentNode.removeChild(preview);
    preview = null;
  };
  const ensurePreview = (dir)=>{
    if (preview) return preview;
    preview = document.createElement('div');
    preview.className = 'view-swipe-preview';
    const previousView = App.view;
    renderViewContent(targetViewFor(dir), preview);
    App.view = previousView;
    preview.style.transform = '';
    preview.style.opacity = '0';
    document.body.appendChild(preview);
    return preview;
  };
  const armSnap = (el)=>{
    if (!el) return;
    el.classList.remove('view-dragging');
    void el.offsetWidth;
    el.classList.add('view-snap');
  };
  const clearViewMotion = ()=>{
    const el = viewEl();
    document.body.classList.remove('view-swipe-active');
    if (!el) return;
    el.classList.remove('view-dragging','view-snap');
    el.style.transform = '';
    el.style.opacity = '';
    removePreview();
  };
  const snapBack = ()=>{
    const el = viewEl();
    if (!el) return;
    const dir = swipeDir || allowedDirection() || Math.sign(lastDx) || 1;
    armSnap(el);
    if (preview) armSnap(preview);
    setViewFade(1,0);
    setTimeout(clearViewMotion, 360);
  };
  const finishSwipe = (dir)=>{
    const el = viewEl();
    if (!el) return;
    armSnap(el);
    if (preview) armSnap(preview);
    setViewFade(0,1);
    setTimeout(()=>{
      removePreview();
      if (dir<0){ App.view='stats'; render(); }
      else goStudyHome();
      requestAnimationFrame(()=>{
        const next = viewEl();
        if (!next) return;
        next.classList.add('view-snap');
        next.style.transform = '';
        next.style.opacity = '0';
        void next.offsetWidth;
        requestAnimationFrame(()=>setViewFade(1,0));
        setTimeout(clearViewMotion, 360);
      });
    }, 180);
  };
  document.addEventListener('touchstart', e=>{
    if (!e.touches || e.touches.length!==1 || !canUseViewSwipe(e)){ tracking=false; return; }
    const t = e.touches[0];
    startX = t.clientX; startY = t.clientY; startT = Date.now(); tracking = true; dragging=false; lastDx=0; swipeDir=0; validSwipe=false;
  }, {passive:true});
  document.addEventListener('touchmove', e=>{
    if (!tracking || !e.touches || e.touches.length!==1) return;
    const dir = allowedDirection();
    if (!dir) return;
    const t = e.touches[0];
    const dx = t.clientX - startX;
    const dy = t.clientY - startY;
    if (!dragging && (Math.abs(dx)<12 || Math.abs(dx)<Math.abs(dy)*1.15)) return;
    const moveDir = Math.sign(dx);
    if (!moveDir) return;
    validSwipe = moveDir===dir;
    swipeDir = validSwipe ? dir : moveDir;
    dragging = true;
    lastDx = dx;
    if (validSwipe) ensurePreview(dir);
    const el = viewEl();
    if (el) el.classList.add('view-dragging');
    document.body.classList.add('view-swipe-active');
    e.preventDefault();
    const width = window.innerWidth || 360;
    if (validSwipe){
      const progress = Math.min(1, Math.abs(dx)/(width*.62));
      setViewFade(1 - progress*.82, progress);
    } else {
      const resisted = moveDir * Math.min(54, Math.pow(Math.abs(dx), .72) * 3.2);
      setInvalidPull(resisted);
    }
  }, {passive:false});
  document.addEventListener('touchend', e=>{
    if (!tracking || !e.changedTouches || e.changedTouches.length!==1){ tracking=false; return; }
    tracking = false;
    if (!canUseViewSwipe(e)){ clearViewMotion(); return; }
    const t = e.changedTouches[0];
    const dx = t.clientX - startX;
    const dy = t.clientY - startY;
    const dt = Date.now() - startT;
    const dir = allowedDirection();
    if (!dragging || !dir){ clearViewMotion(); return; }
    const fastEnough = dt<420 && Math.abs(dx)>52;
    const farEnough = Math.abs(lastDx)>Math.min(130,(window.innerWidth||360)*.28);
    if (validSwipe && Math.sign(dx)===dir && Math.abs(dx)>=Math.abs(dy)*1.25 && (fastEnough || farEnough)) finishSwipe(dir);
    else snapBack();
  }, {passive:true});
  document.addEventListener('touchcancel', ()=>{ tracking=false; dragging=false; snapBack(); }, {passive:true});
}
function systemPrefersDark(){
  return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
}
function currentTheme(){
  const mode = App.settings.themeMode || 'auto';
  return mode==='auto' ? (systemPrefersDark()?'dark':'light') : (App.settings.theme||'light');
}
function applyTheme(){
  const theme = currentTheme();
  document.documentElement.setAttribute('data-theme', theme);
  applyTypography();
  return theme;
}
function applyTypography(){
  const root = document.documentElement;
  const size=['small','default','large'].includes(App.settings?.uiFontSize) ? App.settings.uiFontSize : 'default';
  const family=['default','serif','sans'].includes(App.settings?.uiFontFamily) ? App.settings.uiFontFamily : 'default';
  if (root.getAttribute('data-font-size')!==size) root.setAttribute('data-font-size',size);
  if (root.getAttribute('data-font-family')!==family) root.setAttribute('data-font-family',family);
}
async function waitForInitialTypography(){
  if (!document.fonts?.load) return;
  const family=App.settings?.uiFontFamily||'default';
  const faces=family==='serif' ? ['400 16px "SMC FZ New Book"','400 16px "SMC Minion"'] : ['400 16px "SMC HY QiHei"','400 16px "SMC SF Pro"'];
  if (faces.every(face=>document.fonts.check(face,'中文Aa'))) return;
  await Promise.race([
    Promise.all(faces.map(face=>document.fonts.load(face,'中文Aa'))),
    new Promise(resolve=>setTimeout(resolve,120))
  ]);
}
function themeIcon(){
  const mode = App.settings.themeMode||'auto';
  if (mode==='auto'){
    return `<svg width="16" height="16" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 3.5a8.5 8.5 0 000 17z" fill="currentColor"/></svg>`;
  }
  if (App.settings.theme==='dark'){
    return `<svg width="16" height="16" viewBox="0 0 24 24"><path d="M20.2 14.7A8.7 8.7 0 019.3 3.8a8.7 8.7 0 1010.9 10.9z" fill="currentColor"/></svg>`;
  }
  return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><circle cx="12" cy="12" r="4.3"/><path d="M12 2.8v2.4M12 18.8v2.4M4.3 4.3l1.7 1.7M18 18l1.7 1.7M2.8 12h2.4M18.8 12h2.4M4.3 19.7L6 18M18 6l1.7-1.7"/></svg>`;
}
function themeTitle(){
  const mode = App.settings.themeMode||'auto';
  if (mode==='auto') return '深色模式：跟随系统，点击可切换为反向的手动模式';
  return App.settings.theme==='dark' ? '深色模式：已手动开启，点击恢复跟随系统' : '深色模式：已手动关闭，点击恢复跟随系统';
}
function toggleTheme(){
  capturePreviewAnnotationEditors();
  const mode = App.settings.themeMode || 'auto';
  if (mode==='auto'){
    const sysTheme = systemPrefersDark() ? 'dark' : 'light';
    App.settings.themeMode = 'manual';
    App.settings.theme = sysTheme==='dark' ? 'light' : 'dark';
  } else {
    App.settings.themeMode = 'auto';
  }
  applyTheme();
  saveSettings();
  render();
}
function bumpStreakPill(){
  const el = document.getElementById('streak-pill');
  if (el){ el.classList.remove('bump'); requestAnimationFrame(()=>el.classList.add('bump')); }
}

/* ============================================================
   §9. 视图：加载题库
   ============================================================ */
function renderLoadView(container){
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
async function readStoredZip(file){
  const bytes=new Uint8Array(await file.arrayBuffer()), view=new DataView(bytes.buffer), dec=new TextDecoder(), entries=[]; let offset=0;
  while(offset+30<=bytes.length && view.getUint32(offset,true)===0x04034b50){ const flags=view.getUint16(offset+6,true), method=view.getUint16(offset+8,true), size=view.getUint32(offset+22,true), nameLength=view.getUint16(offset+26,true), extraLength=view.getUint16(offset+28,true); if(flags&8 || method!==0) throw new Error('ZIP 仅支持本应用导出的未压缩 ZIP。'); const name=dec.decode(bytes.slice(offset+30,offset+30+nameLength)), dataStart=offset+30+nameLength+extraLength; entries.push({name,text:dec.decode(bytes.slice(dataStart,dataStart+size))}); offset=dataStart+size; }
  if(!entries.length) throw new Error('ZIP 中没有可读取的文件。'); return entries;
}
async function importDeckZip(file){
  const entries=await readStoredZip(file); let manifest={};
  try{ manifest=JSON.parse(entries.find(item=>item.name==='manifest.json')?.text||'{}'); }catch(e){}
  if(manifest.type==='smc-notes-library') return importNotesZipEntries(entries,manifest);
  const sourceNames=new Map((manifest.files||[]).map(item=>[item.archive,item.name])); let count=0;
  for(const entry of entries.filter(item=>/\.(json|js)$/i.test(item.name)&&item.name!=='manifest.json')){
    const name=sourceNames.get(entry.name)||entry.name.split('/').pop()||'deck.json', deck=parseDeckFile(entry.text,name);
    await finishDeckLoad(deck,{sourceText:entry.text,sourceName:name}); count++;
  }
  if(!count) throw new Error('ZIP 中没有题库 JSON 或 JS 文件。'); toast(`已导入并合并 ${count} 个题库文件`,{icon:'📚'});
}
async function importNotesZipEntries(entries, manifest={}){
  if(manifest.type && manifest.type!=='smc-notes-library') throw new Error('该 ZIP 不是笔记导出包。');
  const sourceNames=new Map((manifest.files||[]).map(item=>[item.archive,item.name]));
  const noteEntries=entries.filter(entry=>/\.html?$/i.test(entry.name));
  if(!noteEntries.length) throw new Error('ZIP 中没有 HTML 笔记文件。');
  let files=0, added=0;
  for(const entry of noteEntries){
    const name=sourceNames.get(entry.name)||entry.name.split('/').pop()||'notes.html';
    const pack=parseNotesHtmlPackage(entry.text,name);
    pack.originalSources=Object.assign({},pack.originalSources||{},{[name]:entry.text});
    added+=await mergeNotesPackage(pack,{silent:true}); files++;
  }
  App.view='notes'; render();
  toast(`已导入 ${files} 份笔记，新增 ${added} 条`,{icon:'📖'});
  return added;
}
async function importNotesZip(file){
  const entries=await readStoredZip(file); let manifest={};
  try{ manifest=JSON.parse(entries.find(item=>item.name==='manifest.json')?.text||'{}'); }catch(e){}
  return importNotesZipEntries(entries,manifest);
}
async function handleNotesImportFile(file, opts={}){
  if(/\.zip$/i.test(file?.name||'')) return importNotesZip(file);
  return handleNotesHtmlFile(file,opts);
}
async function handleFiles(fileList){
  const files=Array.from(fileList||[]); if(!files.length) return;
  const deckFiles=files.filter(file=>/\.(js|json|zip)$/i.test(file.name||''));
  const noteFiles=files.filter(file=>/\.html?$/i.test(file.name||''));
  const unsupported=files.filter(file=>!deckFiles.includes(file)&&!noteFiles.includes(file));
  for(const file of deckFiles) await handleFile(file);
  for(const file of noteFiles) await handleNotesHtmlFile(file,{stayView:deckFiles.length>0});
  if(unsupported.length) showLoadError(`已忽略 ${unsupported.length} 个不支持的文件。`);
}
async function handleFile(file){
  const name = file.name || '未命名文件';
  if (/\.zip$/i.test(name)){ try{ await importDeckZip(file); }catch(e){ showLoadError(e.message); } return; }
  if (/\.html?$/i.test(name)){ await handleNotesHtmlFile(file); return; }
  if (!/\.(js|json)$/i.test(name)){
    showLoadError(`不支持的文件类型："${name}"。请上传 .js、.json、.zip 或 .html 文件。`);
    return;
  }
  if (/\.js$/i.test(name)){
    toast('JS 题库会执行文件代码，请仅导入可信来源；分享题库建议使用 JSON', {icon:'⚠️'});
  }
  try{
    const text = await Utils.readFileAsText(file);
    const deck = parseDeckFile(text, name);
    await finishDeckLoad(deck, {sourceText:text,sourceName:name});
  }catch(e){ showLoadError(e.message); }
}
async function loadDeckFromRaw(raw, name){
  try{ await finishDeckLoad(normalizeDeck(raw, name)); }
  catch(e){ showLoadError(e.message); }
}
function showLoadError(msg){
  const slot = document.getElementById('load-error-slot');
  if (slot) slot.innerHTML = `<div class="load-error fade-in">⚠️ ${Utils.escapeHtml(msg)}</div>`;
}
function localDeckFileNames(){
  const fromWindow = Array.isArray(window.QUIZ_BANK_FILES) ? window.QUIZ_BANK_FILES : [];
  return [...new Set(fromWindow.concat(LOCAL_DECK_FILES).filter(Boolean))];
}

async function loadLocalDeckFiles(){
  const files = localDeckFileNames();
  const loaded = [];
  await Promise.all(files.map(async filename=>{
    let deck = null;
    try{
      const res = await fetch(filename, {cache:'force-cache'});
      if (res.ok){
        const text = await res.text();
        deck = parseDeckFile(text, filename);
        if (deck) deck.sourceText=text;
      }
    }catch(e){}
    // Local decks are fetched and parsed as JSON only; never inject a script tag.
    if (deck){
      deck.sourceName = filename;
      if (!loaded.some(d=>d.id===deck.id)) loaded.push(deck);
    }
  }));
  return loaded.sort((a,b)=>a.meta.title.localeCompare(b.meta.title, 'zh-Hans-CN'));
}
function localNoteFileNames(){
  const fromWindow=Array.isArray(window.NOTE_FILES) ? window.NOTE_FILES : [];
  return [...new Set(fromWindow.concat(LOCAL_NOTE_FILES).filter(Boolean))];
}
async function loadLocalAssociatedNotes(deckIds){
  const allowed=new Set(deckIds||[]); let added=0;
  for(const filename of localNoteFileNames()){
    try{
      const res=await fetch(filename,{cache:'no-store'}); if(!res.ok) continue;
      const text=await res.text(), pack=parseNotesHtmlPackage(text,filename);
      const associationIds=new Set([pack.deckId,...(pack.sections||[]).map(section=>section.sourceDeckId)].filter(Boolean));
      if(!associationIds.size || ![...associationIds].some(id=>allowed.has(id))) continue;
      pack.originalSources=Object.assign({},pack.originalSources||{},{[filename]:text});
      added+=await mergeNotesPackage(pack,{silent:true});
    }catch(e){}
  }
  return added;
}
async function selectLocalDeck(deckId){
  const deck = App.localDecks.find(d=>d.id===deckId);
  if (deck) await finishDeckLoad(Utils.deepClone(deck), {switching:true});
}
function tfPolarityCounts(deck){
  const tf = (deck.byType && deck.byType.trueFalse) || [];
  const trueCount = tf.filter(q=>q.answer===true).length;
  const falseCount = tf.filter(q=>q.answer===false).length;
  return { total:tf.length, trueCount, falseCount };
}
function tfPolarityCountsFromQuestions(questions){
  const tf = (questions || []).filter(q=>q.type==='trueFalse');
  const trueCount = tf.filter(q=>q.answer===true).length;
  const falseCount = tf.filter(q=>q.answer===false).length;
  return { total:tf.length, trueCount, falseCount };
}
async function mergeAndStoreDeck(deck, opts={}){
  const known=(App.localDecks||[]).find(item=>item.id===deck.id) || (App.deck&&App.deck.id===deck.id?App.deck:null);
  deck=known ? mergeDeckInstances(known,deck) : deck;
  if (opts.sourceText) await saveDeckSource(deck,opts.sourceText,opts.sourceName||deck.meta.title+'.json');
  App.localDecks=App.localDecks||[];
  const localIndex=App.localDecks.findIndex(item=>item.id===deck.id);
  if(localIndex>=0) App.localDecks[localIndex]=deck; else App.localDecks.push(deck);
  await registerDeck(deck);
  return deck;
}
async function importEmbeddedNoteDecks(linkedDecks){
  for(const [deckId,entry] of Object.entries(linkedDecks||{})) for(const source of entry?.sources||[]){
    try{ const deck=parseDeckFile(source.text,source.name||`${deckId}.json`); await mergeAndStoreDeck(deck,{sourceText:source.text,sourceName:source.name||`${deckId}.json`}); }catch(e){ console.warn('关联题库导入跳过',e); }
  }
}
async function finishDeckLoad(deck, opts={}){
  deck=await mergeAndStoreDeck(deck,opts);
  App.deck = deck;
  App.srs = await loadSrs(deck.id);
  await Store.setJSON(STORAGE_KEYS.lastDeck, deck);
  await clearActiveSessionDraft();
  TYPE_ORDER.forEach(t=>{
    if (deck.byType[t] && deck.byType[t].length && !(t in App.settings.includeTypes)) App.settings.includeTypes[t]=true;
  });
  App.settings.tfFilter = 'all';
  App.session = null;
  App.view = 'setup';
  toast(opts.switching ? '已切换' : `已加载「${deck.meta.title}」，共 ${deck.totalQuestions} 题`, {icon:'📚'});
  render();
}

/* ============================================================
   §10. 视图：学习设置
   ============================================================ */
function computeSelectedQuestions(deck, s){
  let qs = deck.questions.filter(q => s.includeTypes[q.type] && matchesChapter(q, s) && matchesSourceScope(q, s, deck.id));
  if (s.mode!=='test' && s.tfFilter && s.tfFilter!=='all'){
    const want = s.tfFilter==='true';
    qs = qs.filter(q => q.type!=='trueFalse' || q.answer===want);
  }
  if (s.mode==='flashcard' && s.flashcardScope==='due'){
    const now = Date.now();
    qs = qs.filter(q => !App.srs[q.uid] || App.srs[q.uid].dueAt<=now);
  }
  return qs;
}
function orderedDeckQuestions(deck){
  const qs=(deck?.questions||[]).slice();
  return qs.sort((a,b)=>{
    const ao=Number(a._sourceOrder),bo=Number(b._sourceOrder);
    const aHasOrder=Number.isFinite(ao),bHasOrder=Number.isFinite(bo);
    if(aHasOrder&&bHasOrder&&ao!==bo) return ao-bo;
    if(aHasOrder!==bHasOrder) return aHasOrder?-1:1;
    const an=Number(a.rawId),bn=Number(b.rawId);
    const aNum=Number.isFinite(an)&&String(a.rawId).trim()!=='';
    const bNum=Number.isFinite(bn)&&String(b.rawId).trim()!=='';
    if(aNum&&bNum&&an!==bn) return an-bn;
    if(aNum!==bNum) return aNum?-1:1;
    return String(a.rawId??'').localeCompare(String(b.rawId??''),undefined,{numeric:true});
  });
}
const MODE_INFO = {
  flashcard:{ icon:'🗂️', title:'闪卡模式', desc:'单题聚焦卡片流，空格翻面、1-4 评分，配合间隔重复安排复习节奏。', tag:'Anki 式回顾' },
  learn:{ icon:'🎯', title:'学习模式', desc:'主动作答 + 即时反馈，答错会重新排队，直到你掌握为止。', tag:'逐步攻克' },
  test:{ icon:'📝', title:'测试模式', desc:'模拟真实考试，一次性作答完毕后统一判分，给出完整报告。', tag:'真实评估' }
};
let advancedOpen = false; // 桌面端高级设置展开状态
function ensureSetupCollapse(){
  return App.setupCollapse || (App.setupCollapse = { range:false, answer:false, advanced:false });
}
function setMobileSetupCollapse(openKey){
  const state = ensureSetupCollapse();
  if (openKey==='range' || openKey==='answer'){
    const open = !!openKey;
    state.range = open;
    state.answer = open;
    state.advanced = false;
    return;
  }
  ['range','answer','advanced'].forEach(key=>{ state[key] = key===openKey; });
}
function getEffectiveByType(deck, s){
  const out = {};
  TYPE_ORDER.forEach(t=>{
    out[t] = (deck.byType[t]||[]).filter(q => matchesChapter(q, s) && matchesSourceScope(q, s, deck.id));
  });
  if (s.mode!=='test' && s.tfFilter && s.tfFilter!=='all'){
    const want = s.tfFilter==='true';
    out.trueFalse = (out.trueFalse||[]).filter(q=>q.answer===want);
  }
  return out;
}
function hasCompletedDeckOnce(deck){
  const stats = getQuestionStats(deck.id);
  return deck.questions.length>0 && deck.questions.every(q=>stats[q.uid] && stats[q.uid].attempts>0);
}
function weightedSampleQuestions(pool, n, deck, completedOnce){
  const stats = getQuestionStats(deck.id);
  const wrongSet = getDeckUidSet('wrong', deck.id);
  const reviewSet = getDeckUidSet('review', deck.id);
  const shuffledPool = Utils.shuffle(pool);
  const unattempted = shuffledPool.filter(q=>!(stats[q.uid] && stats[q.uid].attempts>0));
  const picked = unattempted.slice(0, n);
  if (picked.length>=n) return picked;
  const pickedSet = new Set(picked.map(q=>q.uid));
  const rest = shuffledPool.filter(q=>!pickedSet.has(q.uid));
  while (picked.length<n && rest.length){
    const weighted = rest.map(q=>{
      let weight = 1;
      if (wrongSet.has(q.uid)) weight += completedOnce ? 4 : 1.5;
      if (reviewSet.has(q.uid)) weight += completedOnce ? 2 : 1;
      return { q, weight };
    });
    const total = weighted.reduce((sum,x)=>sum+x.weight,0);
    let roll = Math.random()*total;
    let idx = 0;
    for (; idx<weighted.length; idx++){
      roll -= weighted[idx].weight;
      if (roll<=0) break;
    }
    const chosen = weighted[Math.min(idx, weighted.length-1)].q;
    picked.push(chosen);
    rest.splice(rest.findIndex(q=>q.uid===chosen.uid), 1);
  }
  return picked;
}
function planMockExam(deck, s, targetScore){
  const byType = getEffectiveByType(deck, s);
  const types = TYPE_ORDER.filter(t=>s.includeTypes[t] && byType[t] && byType[t].length);
  if (!types.length) return null;
  const avail = {}; types.forEach(t=>avail[t]=byType[t].length);
  const totalAvail = types.reduce((sum,t)=>sum+avail[t],0);
  if (!totalAvail) return null;
  const counts = {};
  types.forEach(t=>{ counts[t] = Math.min(1, avail[t]); }); // 每种已选题型先保底1题
  let achievedTotal = types.reduce((sum,t)=>sum+counts[t]*(Number(s.points[t])||1),0);
  let guard=0;
  while (achievedTotal < targetScore-0.001 && guard<600){
    guard++;
    const remaining = targetScore - achievedTotal;
    let candidates = types.filter(t=>counts[t]<avail[t] && (Number(s.points[t])||1)<=remaining+0.001);
    if (!candidates.length) break;
    candidates.sort((a,b)=>{
      const ar = counts[a] / Math.max(1, avail[a]);
      const br = counts[b] / Math.max(1, avail[b]);
      if (Math.abs(ar-br)>0.0001) return ar-br;
      return (avail[b]/totalAvail) - (avail[a]/totalAvail);
    });
    const chosen = candidates[0];
    counts[chosen]++;
    achievedTotal = Math.round((achievedTotal + (Number(s.points[chosen])||1))*100)/100;
  }
  const totalCount = types.reduce((sum,t)=>sum+counts[t],0);
  return { counts, achievedTotal, totalCount };
}
function activateLearningMode(nextMode){
  const s = App.settings;
  if (!s || !LEARNING_MODE_KEYS.includes(nextMode)) return false;
  if (s.mode===nextMode) return true;
  s.modeSettings = s.modeSettings || {};
  s.modeSettings[s.mode] = cloneModeSettings(s);
  const nextProfile = normalizeModeSettings(s.modeSettings[nextMode], defaultModeSettings());
  Object.assign(s, nextProfile);
  s.mode = nextMode;
  s.modeSettings[nextMode] = cloneModeSettings(nextProfile);
  return true;
}
function switchLearningMode(nextMode){
  if (!activateLearningMode(nextMode)) return;
  saveSettings();
  render();
}
function renderSetupView(container){
  const deck = App.deck, s = App.settings;
  const modeCards = ['flashcard','learn','test'].map(key=>{
    const m = MODE_INFO[key];
    return `<button type="button" class="mode-card ${s.mode===key?'selected':''}" data-mode="${key}">
      <span class="mode-icon">${m.icon}</span><h4>${m.title}</h4><p>${m.desc}</p><span class="mode-tag">${m.tag}</span>
    </button>`;
  }).join('');
  const chapters = getChapters(deck);
  if (s.chapterFilter!=='all' && !chapters.includes(s.chapterFilter)) s.chapterFilter = 'all';
  const chapterQs = deck.questions.filter(q=>matchesChapter(q, s));
  const scopedQs = chapterQs.filter(q=>matchesSourceScope(q, s, deck.id));
  const scopedByType = {};
  TYPE_ORDER.forEach(t=>{ scopedByType[t] = scopedQs.filter(q=>q.type===t); });
  const presentTypes = TYPE_ORDER.filter(t=>scopedByType[t] && scopedByType[t].length);
  const typeChips = presentTypes.map(t=>{
    const on = !!s.includeTypes[t];
    return `<button type="button" class="type-chip ${on?'on':''}" data-type="${t}">
      <span class="chip-check icon-symbol">${on?'✓':'○'}</span>${QuestionTypes[t].label}<span class="cnt">${scopedByType[t].length}</span>
    </button>`;
  }).join('');
  if (typeof s.questionLimit==='number'){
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
  const quickNums = [10,20,30,50].filter(n=>n<deck.totalQuestions);
  const qtyHtml = quickNums.map(n=>`<button type="button" data-qty="${n}" class="${s.questionLimit===n?'active':''}">${n}题</button>`).join('')
    + `<button type="button" data-qty="all" class="${s.questionLimit==='all'?'active':''}">全部</button>`;
  const customQtyVal = (typeof s.questionLimit==='number' && !quickNums.includes(s.questionLimit)) ? s.questionLimit : '';
  const timeLimitPresets = [15,30,45,60];
  const timeLimitMinutes = Math.max(1, Math.min(TIME_LIMIT_MAX_MINUTES, parseInt(s.timeLimitMinutes,10) || 15));
  const timeLimitCustomActive = !timeLimitPresets.includes(timeLimitMinutes);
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
        ${App.localDecks.map(d=>`<option value="${d.id}" ${d.id===deck.id?'selected':''}>${Utils.escapeHtml(d.meta.title)}（${d.totalQuestions}题）</option>`).join('')}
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
    advancedOpen = open;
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

/* ============================================================
   §11. 答题引擎：判分函数
   ============================================================ */
function gradeFillInBlank(userInput, acceptedAnswers){
  const userNorm = Utils.normalizeAnswerText(userInput);
  if (!userNorm) return false;
  return acceptedAnswers.some(ans => (Array.isArray(ans)?ans:[ans]).map(Utils.normalizeAnswerText).includes(userNorm));
}
function fillBlankCount(card){
  return Math.max((card.question.match(/_{2,}/g)||[]).length, (card.answers||[]).length, card.blankCount||1, 1);
}
function isManualMultiBlank(card){
  return card && card.type==='fillInTheBlank' && !card._dynamicChoice && !card._perBlankChoice && fillBlankCount(card)>1;
}
function restoreMultiBlankTextInputs(sess){
  if(!sess||!Array.isArray(sess.queue)) return false;
  if(sess.selectionMode===true || (sess.selectionMode==null && App.settings?.selectionMode)) return false;
  let changed=false;
  const card=sess.queue[0];
  const selected=Array.isArray(sess.selectedPerBlank)?sess.selectedPerBlank:[];
  const restored=card&&Array.isArray(card._blankOptions)
    ? selected.map((index,i)=>{ const option=card._blankOptions[i]&&card._blankOptions[i][index]; return option&&option.text||''; })
    : [];
  sess.queue.forEach(card=>{
    if(card&&card.type==='fillInTheBlank'&&card._perBlankChoice&&fillBlankCount(card)>1){
      delete card._perBlankChoice;
      delete card._blankOptions;
      changed=true;
    }
  });
  if(card&&card.type==='fillInTheBlank'&&fillBlankCount(card)>1){
    const prior=Array.isArray(sess.blankInputs)?sess.blankInputs:[];
    sess.blankInputs=Array.from({length:fillBlankCount(card)},(_,i)=>prior[i]||restored[i]||'');
    sess.selectedPerBlank=null;
  }
  return changed;
}
function gradeFillBlankInput(userInput, acceptedAnswers){
  return gradeFillBlankParts(userInput, acceptedAnswers).isCorrect;
}
function gradeFillBlankParts(userInput, acceptedAnswers, blankTotal){
  if (globalThis.SMC_GRADING?.gradeFillBlankParts) return globalThis.SMC_GRADING.gradeFillBlankParts(userInput, acceptedAnswers, blankTotal);
  const answers = acceptedAnswers || [];
  if (Array.isArray(userInput)){
    const total = Math.max(1, blankTotal || answers.length || userInput.length);
    if (!answers.length) return { correct:0, total, pct:0, isCorrect:false };
    const unused = answers.map((answer,i)=>({answer,i})); let correct=0;
    userInput.slice(0,total).forEach(value=>{ const userNorm=Utils.normalizeAnswerText(value); if(!userNorm)return; const idx=unused.findIndex(item=>(Array.isArray(item.answer)?item.answer:[item.answer]).map(Utils.normalizeAnswerText).includes(userNorm)); if(idx>=0){correct++;unused.splice(idx,1);} });
    return {correct,total,pct:Math.round((correct/total)*100),isCorrect:correct===total};
  }
  const userNorm=Utils.normalizeAnswerText(userInput); const correct=userNorm&&answers.some(answer=>(Array.isArray(answer)?answer:[answer]).map(Utils.normalizeAnswerText).includes(userNorm))?1:0; const total=Math.max(1,blankTotal||1);
  return {correct,total,pct:Math.round((correct/total)*100),isCorrect:correct===total};
}
function fillAnswerDisplay(input){
  if (Array.isArray(input)){
    return input.map(v=>(v&&String(v).trim()) ? String(v).trim() : '(未作答)').join(' / ');
  }
  return (input&&String(input).trim()) ? input : '(未作答)';
}
function manualInputForCard(sess, card){
  if (card.type==='fillInTheBlank'){
    return isManualMultiBlank(card) ? (sess.blankInputs||[]).slice() : (sess.userTextAnswer||'');
  }
  return sess.userTextAnswer || '';
}
function referenceForManualCard(card){
  return card.type==='fillInTheBlank' ? (card.answers||[]).join(' / ') : card.reference;
}
function splitAnswerDisplayParts(value){
  const text = String(value || '').trim();
  if (!text) return ['(未作答)'];
  return text.split(/\s+\/\s+/).map(s=>s.trim() || '(未作答)');
}
function fillAnswerPartStates(userAnswer, acceptedAnswers){
  const parts = splitAnswerDisplayParts(userAnswer);
  const unused = (acceptedAnswers || []).map(answer=>String(answer));
  return parts.map(part=>{
    const userNorm = Utils.normalizeAnswerText(part);
    let ok = false;
    if (userNorm){
      const idx = unused.findIndex(answer=>(Array.isArray(answer)?answer:[answer]).flatMap(v=>String(v).split('\u0000')).map(Utils.normalizeAnswerText).includes(userNorm));
      if (idx>=0){
        ok = true;
        unused.splice(idx, 1);
      }
    }
    return { text:part, ok };
  });
}
function renderFillAnswerPartsHtml(userAnswer, acceptedAnswers){
  if (!Array.isArray(acceptedAnswers) || !acceptedAnswers.length) return Utils.escapeHtml(userAnswer || '（未作答）');
  return `<span class="answer-fragments">${fillAnswerPartStates(userAnswer, acceptedAnswers).map((part,i)=>{
    const sep = i ? '<span class="answer-sep">/</span>' : '';
    return `${sep}<span class="answer-part ${part.ok?'ok':'no'}">${Utils.escapeHtml(part.text)}</span>`;
  }).join('')}</span>`;
}
function gradeObjective(card, userInput){
  const points = Number(App.settings.points[card.type])||0;
  if (card._perBlankChoice){
    const sel = Array.isArray(userInput) ? userInput : [];
    const isCorrect = card._blankOptions.every((opts,i)=> opts[sel[i]] && opts[sel[i]].correct);
    const userTexts = card._blankOptions.map((opts,i)=> (sel[i]!=null && opts[sel[i]]) ? opts[sel[i]].text : '(未选)');
    const correctTexts = card._blankOptions.map(opts=>{ const c=opts.find(o=>o.correct); return c?c.text:''; });
    return { isCorrect, scoreEarned:isCorrect?points:0, maxScore:points,
      userAnswerDisplay: userTexts.join(' / '), correctAnswerDisplay: correctTexts.join(' / ') };
  }
  if (card.type==='multipleChoice' || card._multiSelect){
    const selected = Array.isArray(userInput) ? userInput : [];
    const correctIdxs = card.options.map((o,i)=>o.correct?i:-1).filter(i=>i>=0);
    const selectedSet = new Set(selected), correctSet = new Set(correctIdxs);
    const isCorrect = selectedSet.size===correctSet.size && [...selectedSet].every(i=>correctSet.has(i));
    const selectedTexts = selected.map(i=>card.options[i] && card.options[i].text).filter(Boolean);
    const correctTexts = correctIdxs.map(i=>card.options[i].text);
    return { isCorrect, scoreEarned:isCorrect?points:0, maxScore:points,
      userAnswerDisplay: selectedTexts.length ? selectedTexts.join('、') : '(未作答)', correctAnswerDisplay: correctTexts.join('、') };
  }
  if ((card.type==='singleChoice' || card.type==='reading' || card._dynamicChoice)){
    const opt = card.options[userInput];
    const isCorrect = !!(opt && opt.correct);
    const correctOpt = card.options.find(o=>o.correct);
    return { isCorrect, scoreEarned:isCorrect?points:0, maxScore:points,
      userAnswerDisplay: opt ? opt.text : '(未作答)', correctAnswerDisplay: correctOpt ? correctOpt.text : '' };
  }
  if (card.type==='trueFalse'){
    const isCorrect = userInput===card.answer;
    return { isCorrect, scoreEarned:isCorrect?points:0, maxScore:points,
      userAnswerDisplay: userInput==null?'(未作答)':(userInput?'对':'错'), correctAnswerDisplay: card.answer?'对':'错' };
  }
  // fillInTheBlank
  const blankGrade = gradeFillBlankParts(userInput, card.answers, Array.isArray(userInput) ? fillBlankCount(card) : 1);
  const scoreEarned = Math.round((points * blankGrade.correct / blankGrade.total + Number.EPSILON) * 100) / 100;
  return { isCorrect:blankGrade.isCorrect, pct:blankGrade.pct, blankCorrectCount:blankGrade.correct, blankTotal:blankGrade.total,
    scoreEarned, maxScore:points,
    userAnswerDisplay: fillAnswerDisplay(userInput),
    correctAnswerDisplay: card.answers.join(' / ') };
}
function gradeSubjective(card, userText, ratingKey){
  const points = Number(App.settings.points[card.type])||0;
  const pct = selfGradePct(ratingKey);
  return { pct, ratingKey, scoreEarned:selfGradeScore(points, ratingKey), maxScore:points,
    userAnswerDisplay:(userText&&userText.trim())?userText:'(未作答)', correctAnswerDisplay:card.reference };
}
function manualTextMatchesReference(userText, reference){
  const userNorm = Utils.normalizeAnswerText(userText);
  if (!userNorm) return false;
  return (Array.isArray(reference)?reference:[reference]).map(Utils.normalizeAnswerText).some(ans=>ans && ans===userNorm);
}
function manualAnswerMatchesReference(card, input){
  if (!card) return false;
  if (card.type==='fillInTheBlank') return gradeFillBlankInput(input, card.answers);
  if (card.type==='shortAnswer' || card.type==='essay') return manualTextMatchesReference(input, card.reference);
  return false;
}
function manualBlankValueMatchesReference(card, value){
  return gradeFillInBlank(value, card.answers || []);
}
function gradeSubjectiveExact(card, userText){
  const points = Number(App.settings.points[card.type])||0;
  return {
    isCorrect:true,
    scoreEarned:points,
    maxScore:points,
    userAnswerDisplay:(userText&&userText.trim())?userText:'(未作答)',
    correctAnswerDisplay:card.reference
  };
}
function gradeFlashcardRating(card, ratingKey){
  const points = Number(App.settings.points[card.type])||0;
  const pct = RATING_TO_PCT[ratingKey] ?? 0;
  let correctAnswerDisplay;
  if (card.type==='singleChoice') correctAnswerDisplay = card.options.find(o=>o.correct).text;
  else if (card.type==='multipleChoice') correctAnswerDisplay = card.options.filter(o=>o.correct).map(o=>o.text).join('、');
  else if (card.type==='trueFalse') correctAnswerDisplay = card.answer?'对':'错';
  else if (card.type==='fillInTheBlank') correctAnswerDisplay = card.answers.join(' / ');
  else correctAnswerDisplay = card.reference;
  return { pct, scoreEarned: Math.round(points*pct)/100, maxScore:points,
    userAnswerDisplay:'（自我评分：'+ratingLabel(ratingKey)+'）', correctAnswerDisplay };
}
function ratingLabel(key){ return {again:'完全不会',hard:'有点模糊',good:'基本记得',easy:'完全掌握'}[key] || key; }
function resultStatus(r){
  if (r && r.ratingKey){
    if (r.ratingKey==='easy') return 'ok';
    if (r.ratingKey==='hard') return 'mid';
    if (r.ratingKey==='good') return 'good';
    if (r.ratingKey==='again') return 'no';
  }
  if (r && typeof r.blankCorrectCount==='number' && typeof r.blankTotal==='number'){
    if (r.blankCorrectCount>=r.blankTotal) return 'ok';
    if (r.blankCorrectCount>0) return 'mid';
    return 'no';
  }
  if (typeof r.pct==='number') return r.pct>=80 ? 'ok' : (r.pct>=50 ? 'mid' : 'no');
  return r.isCorrect ? 'ok' : 'no';
}
function recordResult(card, gradeInfo){
  const sess = App.session;
  const already = sess.results.find(r=>r.uid===card.uid);
  if (already){
    Object.assign(already, gradeInfo, { graded:true });
    return already;
  }
  const entry = Object.assign({ uid:card.uid, type:card.type, chapter:card.chapter||'', question:card.question, graded:true }, gradeInfo);
  sess.results.push(entry);
  return entry;
}
function recordPendingSubjective(card, userText){
  const existing = App.session.results.find(r=>r.uid===card.uid);
  if (existing && existing.graded!==false) return existing;
  const pendingEntry = {
    uid:card.uid, type:card.type, chapter:card.chapter||'', question:card.question, reference:card.reference,
    maxScore:Number(App.settings.points[card.type])||0, pendingUserText:userText||'', graded:false
  };
  if (existing){
    Object.assign(existing, pendingEntry);
    return existing;
  }
  App.session.results.push(pendingEntry);
}
function finalizeGradingEntry(entry, ratingKey){
  const pct = selfGradePct(ratingKey);
  entry.pct = pct;
  entry.ratingKey = ratingKey;
  entry.scoreEarned = selfGradeScore(entry.maxScore, ratingKey);
  entry.userAnswerDisplay = (entry.pendingUserText&&entry.pendingUserText.trim()) ? entry.pendingUserText : '(未作答)';
  entry.correctAnswerDisplay = entry.reference;
  entry.graded = true;
}
function isUnansweredDisplay(value){
  return (Array.isArray(value)?value:[value]).map(s=>String(s).trim()).every(s=>!s || s==='(未作答)');
}

/* ============================================================
   §12. 答题引擎：队列构建 & 会话生命周期
   ============================================================ */
function buildDynamicChoiceOptions(card, pool, count){
  const others = pool.filter(p=>p.uid!==card.uid);
  const correctText = String(card.reference||'').trim();
  if (!correctText) return null;
  const candidateTexts = others.map(p=>String(p.reference||'').trim());
  const uniqueDistractors = [...new Set(Utils.shuffle(candidateTexts))].filter(t=>t && t!==correctText).slice(0,count);
  if (uniqueDistractors.length<1) return null;
  const options = [{text:correctText, correct:true}].concat(uniqueDistractors.map(t=>({text:t, correct:false})));
  return Utils.shuffle(options);
}
function buildFillBlankChoiceOptions(card, pool){
  const blankCount = (card.answers||[]).length;
  if (!blankCount) return null;
  const correctTexts = card.answers.map(a=>String(a).trim());
  if (correctTexts.some(t=>!t)) return null;
  const others = pool.filter(p=>p.uid!==card.uid);
  const candidateTexts = others.map(p=>String(p.answers[0]).trim());
  const uniqueCorrectSet = new Set(correctTexts);
  const perBlankOptions = [];
  for (const correctText of correctTexts){
    // 干扰项只从"本题以外的其它题目"里取，绝不包含本题任何一个空(包括自己和其它空)的正确答案。
    // 这样每个空的选项彼此完全独立，用户不可能"选到别的空的答案"，
    // 从UI层面直接消除了"并列关系/顺序关系"的判分歧义，不需要猜测两者关系。
    const distractors = [...new Set(Utils.shuffle(candidateTexts))]
      .filter(t=>t && !uniqueCorrectSet.has(t))
      .slice(0,3);
    if (!distractors.length) return null; // 干扰项不足，放弃转换，上层会回退为原生填空输入
    const opts = Utils.shuffle([{text:correctText, correct:true}].concat(distractors.map(t=>({text:t, correct:false}))));
    perBlankOptions.push(opts);
  }
  return { blankCount, perBlankOptions };
}
function applySelectionMode(qs, deck, testFillBlankOnly=false){
  const blankPool = deck.byType.fillInTheBlank || [];
  const shortPool = deck.byType.shortAnswer || [];
  return qs.map(q=>{
    if (q.type==='fillInTheBlank'){
      const res = buildFillBlankChoiceOptions(q, blankPool);
      if (res){
        if (res.blankCount<=1) return Object.assign({}, q, { options:res.perBlankOptions[0], _dynamicChoice:true });
        return Object.assign({}, q, { _perBlankChoice:true, _blankOptions:res.perBlankOptions });
      }
    } else if (q.type==='shortAnswer' && !testFillBlankOnly){
      const opts = buildDynamicChoiceOptions(q, shortPool, 2);
      if (opts) return Object.assign({}, q, { options:opts, _dynamicChoice:true });
    }
    return q;
  });
}
function buildQueue(deck, s){
  let qs;
  if (s.mockExam){
    const plan = planMockExam(deck, s, 100);
    const byType = getEffectiveByType(deck, s);
    const completedOnce = hasCompletedDeckOnce(deck);
    qs = [];
    if (plan){
      TYPE_ORDER.forEach(t=>{
        const n = plan.counts[t]||0;
        if (n>0) qs = qs.concat(weightedSampleQuestions(byType[t], n, deck, completedOnce));
      });
    }
    qs = Utils.shuffle(qs);
  } else {
    qs = computeSelectedQuestions(deck, s);
    if (s.shuffleQuestions) qs = Utils.shuffle(qs);
    else qs.sort((a,b)=>(a._sourceOrder??0)-(b._sourceOrder??0));
    if (s.questionLimit!=='all') qs = qs.slice(0, s.questionLimit);
  }
  if (s.shuffleOptions){
    qs = qs.map(q => q.options ? Object.assign({}, q, { options:Utils.shuffle(q.options) }) : q);
  }
  // 选择模式必须由设置显式开启；关闭时填空题维持原生文本输入。
  if (s.selectionMode && s.mode!=='flashcard') qs = applySelectionMode(qs, deck, s.mode==='test');
  return qs;
}
function startSession(){
  const deck = App.deck, s = App.settings;
  const queue = buildQueue(deck, s);
  if (!queue.length){ toast('没有可学习的题目，请检查题型筛选 / 到期范围设置', {icon:'⚠️'}); return; }
  App.session = {
    mode:s.mode, selectionMode:!!s.selectionMode, status:'active', phase:'quiz',
    queue, totalInitial:queue.length,
    sourceScope:s.sourceScope||'all',
    chapterFilter:s.chapterFilter||'all',
    baseSrs:Utils.deepClone(App.srs||{}),
    questionSnapshots:queue.map(snapshotQuestion),
    paperUids:queue.map(q=>q.uid),
    revealed:false, annotationOpen:false, annotationDraft:'', selectedOptionIdx:null, selectedOptionIdxs:[], selectedPerBlank:null, activeBlankIdx:0, selectedTF:null, userTextAnswer:'',
    feedbackFlash:null, lastUserInput:null, lastGradeCorrect:null,
    requeueCounts:{}, results:[], gradingIndex:0, answeredStack:[], completedUids:[],
    startedAt:Date.now(), cardStartedAt:Date.now(), paused:false, pausedAt:null, pausedMs:0,
    timeLimitEnabled:!!s.timeLimitEnabled,
    timeLimitMs:s.timeLimitEnabled ? Utils.clamp(Number(s.timeLimitMinutes)||15, 1, TIME_LIMIT_MAX_MINUTES)*60000 : 0,
    timeExpired:false
  };
  App.view = 'quiz';
  persistActiveSession();
  render();
}
function startWrongBookTest(){
  const deck = App.deck, s = App.settings;
  if (!deck || !s) return;
  const wrongUids = getDeckUidList('wrong', deck.id).filter(uid=>findDeckQuestion(uid));
  if (!wrongUids.length){ toast('错题本没有可测试的题目', {icon:'□'}); return; }
  const wrongSet = new Set(wrongUids);
  const presentTypes = TYPE_ORDER.filter(t=>(deck.byType[t]||[]).some(q=>wrongSet.has(q.uid)));
  activateLearningMode('test');
  TYPE_ORDER.forEach(t=>{ s.includeTypes[t] = presentTypes.includes(t); });
  s.sourceScope = 'wrong';
  s.mockExam = false;
  s.questionLimit = 'all';
  s.chapterFilter = 'all';
  saveSettings();
  startSession();
}
function transitionRender(renderFn){
  const existing = document.getElementById('qcard-el');
  if (existing && !document.hidden){
    existing.classList.add('leaving');
    setTimeout(renderFn, 120);
  } else {
    renderFn();
  }
}
function clearPendingCompletion(sess){
  if (!sess) return;
  if (sess._pendingTimer){
    clearTimeout(sess._pendingTimer);
    sess._pendingTimer = null;
  }
  sess.pendingCompletion = null;
}
function completeCurrentCard(opts){
  opts = opts || {};
  const sess = App.session;
  if (!sess || sess.transitionLocked) return;
  sess.transitionLocked = true;
  const currentCard = sess.queue[0];
  saveCurrentDraftAnswer(sess, currentCard);
  const card = sess.queue.shift();
  clearPendingCompletion(sess);
  sess.completedUids = sess.completedUids || [];
  if (card && !sess.completedUids.includes(card.uid)) sess.completedUids.push(card.uid);
  if (opts.requeue){
    const insertAt = Math.min(sess.queue.length, opts.requeueDelay==null?3:opts.requeueDelay);
    sess.queue.splice(insertAt, 0, card);
  } else if (sess.mode==='test'){
    sess.answeredStack = sess.answeredStack || [];
    sess.answeredStack.push(card);
  }
  if (!sess.queue.length){ finishQuizPhase(); return; }
  prepareCardState(sess, sess.queue[0]);
  sess.feedbackFlash=null; sess.lastUserInput=null; sess.lastGradeCorrect=null;
  sess.cardStartedAt = Date.now();
  persistActiveSession();
  transitionRender(render);
}
function cardInteractionLocked(sess){
  return !!(sess && (sess.transitionLocked || sess.paused));
}
function selfGradeReviewResultForCard(sess, card){
  if (!sess || sess.mode!=='test' || !card) return null;
  if (!['fillInTheBlank','shortAnswer','essay'].includes(card.type)) return null;
  return sess.results.find(r=>r.uid===card.uid && r.ratingKey) || null;
}
function applySelfGradeReviewState(sess, card){
  const result = selfGradeReviewResultForCard(sess, card);
  if (!result) return false;
  sess.revealed = true;
  sess.manualSelfEval = true;
  sess.selfGradeSelection = result.ratingKey;
  sess.selfGradeReviewing = true;
  return true;
}
function hasSessionResultForCard(sess, card){
  return !!(sess && card && Array.isArray(sess.results) && sess.results.some(r=>r.uid===card.uid));
}
function goToNextAnsweredQuestion(){
  const sess = App.session;
  const card = sess && sess.queue && sess.queue[0];
  if (!sess || cardInteractionLocked(sess) || sess.mode!=='test' || !card || !hasSessionResultForCard(sess, card)) return false;
  if (sess.manualSelfEval && sess.selfGradeReviewing && sess.selfGradeSelection){
    submitManualSelfRating(sess.selfGradeSelection);
  } else {
    completeCurrentCard({ requeue:false });
  }
  return true;
}
function goToPreviousQuestion(){
  const sess = App.session;
  if (!sess || cardInteractionLocked(sess) || !sess.answeredStack || !sess.answeredStack.length) return;
  clearPendingCompletion(sess);
  saveCurrentDraftAnswer(sess, sess.queue[0]);
  const prevCard = sess.answeredStack.pop();
  if (sess.completedUids) sess.completedUids = sess.completedUids.filter(uid=>uid!==prevCard.uid);
  sess.queue.unshift(prevCard);
  restoreAnswerForCard(sess, prevCard);
  applySelfGradeReviewState(sess, prevCard);
  sess.feedbackFlash=null; sess.lastUserInput=null; sess.lastGradeCorrect=null;
  sess.cardStartedAt = Date.now();
  persistActiveSession();
  transitionRender(render);
}
function finishQuizPhase(){
  const sess = App.session;
  if (sess) sess.transitionLocked = false;
  const hasPending = sess.results.some(r=>r.graded===false);
  if (hasPending){
    const pendingCount = sess.results.filter(r=>r.graded===false).length;
    sess.phase='grading'; sess.gradingIndex=0; sess.gradingTotal=pendingCount; App.view='grading';
  }
  else {
    finalizeSession().then(()=>{ App.view='report'; render(); });
    return;
  }
  if (App.session && App.session.status==='active') persistActiveSession();
  render();
}
function buildRecordFromSession(sess, opts={}){
  const endedAt = opts.endedAt || Date.now();
  const byType = {};
  TYPE_ORDER.forEach(t=>{ byType[t] = { correct:0, mid:0, total:0, score:0, maxScore:0 }; });
  let score=0, maxScore=0;
  const gradedResults = sess.results.filter(r=>r.graded!==false);
  gradedResults.forEach(r=>{
    score += r.scoreEarned||0; maxScore += r.maxScore||0;
    const b = byType[r.type];
    b.total++; b.score += r.scoreEarned||0; b.maxScore += r.maxScore||0;
    const status = resultStatus(r);
    if (status==='ok') b.correct++; else if (status==='mid' || status==='good') b.mid++;
  });
  return {
    id: opts.id || Utils.uid('sess'), deckId:App.deck.id, deckTitle:App.deck.meta.title, mode:sess.mode,
    startedAt:sess.startedAt, endedAt, durationMs:endedAt-sess.startedAt,
    totalQuestions:gradedResults.length,
    score:Math.round(score*100)/100, maxScore:Math.round(maxScore*100)/100,
    percentage: maxScore>0 ? Math.round((score/maxScore)*1000)/10 : 0,
    byType,
    partial:!!opts.partial,
    sourceScope:sess.sourceScope||'all',
    chapterFilter:sess.chapterFilter||'all',
    paperUids:(sess.paperUids||[]).slice(),
    questionSnapshots:(sess.questionSnapshots||[]).map(snapshotQuestion),
    details: gradedResults.map(r=>({
      uid:r.uid, type:r.type, chapter:r.chapter||'', question:r.question,
      userAnswer:r.userAnswerDisplay, correctAnswer:r.correctAnswerDisplay,
      status:resultStatus(r), pct:typeof r.pct==='number'?r.pct:undefined, ratingKey:r.ratingKey,
      unanswered:isUnansweredDisplay(r.userAnswerDisplay), scoreEarned:r.scoreEarned, maxScore:r.maxScore,
      blankCorrectCount:typeof r.blankCorrectCount==='number'?r.blankCorrectCount:undefined,
      blankTotal:typeof r.blankTotal==='number'?r.blankTotal:undefined
    }))
  };
}
function recordContextLabel(record){
  const modeTitle = (MODE_INFO[record.mode] && MODE_INFO[record.mode].title) || record.mode || '学习';
  const parts = [modeTitle, record.deckTitle || '未命名题库'];
  if (record.chapterFilter && record.chapterFilter !== 'all') parts.push(record.chapterFilter);
  return parts.join(' · ');
}
function updateQuestionStatsFromRecord(record){
  const stats = getQuestionStats(record.deckId);
  record.details.forEach(d=>{
    const cur = stats[d.uid] || {attempts:0, correct:0, wrong:0, mid:0};
    cur.attempts++;
    if (d.status==='ok') cur.correct++;
    else if (d.status==='mid' || d.status==='good') cur.mid++;
    else cur.wrong++;
    cur.lastStatus = d.status;
    cur.lastAt = record.endedAt;
    stats[d.uid] = cur;
  });
}
function applyNotebookUpdatesFromRecord(record){
  const wrongList = getDeckUidList('wrong', record.deckId);
  record.details.forEach(d=>{
    if (d.status==='no' && !wrongList.includes(d.uid)) wrongList.push(d.uid);
    if (record.sourceScope==='wrong' && d.status==='ok'){
      const idx = wrongList.indexOf(d.uid);
      if (idx>=0) wrongList.splice(idx, 1);
    }
  });
}
async function finalizeSession(){
  const sess = App.session;
  const record = buildRecordFromSession(sess);
  const { state:newStreak, bumped } = updateStreak(App.progress.streak, record.endedAt);
  App.progress.streak = newStreak;
  App.progress.sessions.unshift(record);
  if (App.progress.sessions.length>300) App.progress.sessions.length = 300;
  App.progress.totals.totalSessions++;
  App.progress.totals.totalQuestionsAnswered += record.totalQuestions;
  App.progress.totals.totalScorePoints += record.score;
  App.progress.totals.totalMaxPoints += record.maxScore;
  App.progress.totals.totalTimeMs += record.durationMs;
  updateQuestionStatsFromRecord(record);
  applyNotebookUpdatesFromRecord(record);
  await saveProgress();
  if (sess.mode==='flashcard') await saveSrs();
  await clearActiveSessionDraft();
  sess.status = 'finished';
  App.lastReport = record;
  App.session = null;
  if (bumped) setTimeout(bumpStreakPill, 350);
}

/* ============================================================
   §13. 视图：答题卡片流
   ============================================================ */
function renderQuizView(container){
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
function sessionActiveElapsedMs(sess, now=Date.now()){
  const pausedMs = (sess.pausedMs||0) + (sess.paused && sess.pausedAt ? now-sess.pausedAt : 0);
  return Math.max(0, now-(sess.startedAt||now)-pausedMs);
}
function formatSessionElapsed(sess, now=Date.now()){
  return Utils.fmtClock(sessionActiveElapsedMs(sess, now));
}
function sessionTimeRemainingMs(sess, now=Date.now()){
  if (!sess || !sess.timeLimitEnabled || !(sess.timeLimitMs>0)) return null;
  return Math.max(0, sess.timeLimitMs-sessionActiveElapsedMs(sess, now));
}
function formatSessionClock(sess, now=Date.now()){
  const remaining = sessionTimeRemainingMs(sess, now);
  return remaining==null ? formatSessionElapsed(sess, now) : Utils.fmtClock(remaining);
}
function formatSessionClockHtml(sess, now=Date.now()){
  const remaining = sessionTimeRemainingMs(sess, now);
  if (remaining==null) return '';
  const totalSec = Math.max(0, Math.ceil(remaining/1000));
  const minutes = Math.floor(totalSec/60);
  const seconds = totalSec%60;
  const colonHidden = totalSec%2===0;
  return `<span class="timer-minutes">${minutes}</span><span class="timer-colon ${colonHidden?'is-hidden':''}" aria-hidden="true">:</span><span class="timer-seconds">${String(seconds).padStart(2,'0')}</span>`;
}
function timeoutGradeForCard(card){
  const maxScore = Number(App.settings.points[card.type])||0;
  try{
    if (QuestionTypes[card.type] && QuestionTypes[card.type].objective){
      const grade = gradeObjective(card, undefined);
      grade.isCorrect = false;
      grade.scoreEarned = 0;
      grade.pct = 0;
      if (typeof grade.blankCorrectCount==='number') grade.blankCorrectCount = 0;
      grade.userAnswerDisplay = '(未作答)';
      return grade;
    }
  }catch(e){}
  return { pct:0, scoreEarned:0, maxScore, userAnswerDisplay:'(未作答)', correctAnswerDisplay:card.reference||'' };
}
function finishTimedOutSession(){
  const sess = App.session;
  if (!sess || sess.timeExpired || sess.phase!=='quiz') return;
  sess.timeExpired = true;
  sess.paused = false;
  sess.pausedAt = null;
  clearPendingCompletion(sess);
  (sess.results||[]).filter(r=>r.graded===false).forEach(entry=>{
    entry.pct = 0;
    entry.scoreEarned = 0;
    entry.userAnswerDisplay = entry.pendingUserText && entry.pendingUserText.trim() ? entry.pendingUserText : '(未作答)';
    entry.correctAnswerDisplay = entry.reference || '';
    entry.graded = true;
  });
  (sess.queue||[]).forEach(card=>{
    if (!sess.results.some(r=>r.uid===card.uid)) recordResult(card, timeoutGradeForCard(card));
  });
  sess.queue = [];
  sess.completedUids = (sess.paperUids||[]).slice();
  toast('时间到，本轮答题已结束',{icon:'⏱️'});
  finishQuizPhase();
}
function updateQuizTimer(){
  const el = document.getElementById('quiz-timer');
  if (!el || !App.session || App.session.phase!=='quiz' || !App.session.timeLimitEnabled) return;
  if (App.session.paused){ el.textContent=''; return; }
  const remaining = sessionTimeRemainingMs(App.session);
  if (remaining===0){ el.textContent='0:00'; finishTimedOutSession(); return; }
  el.innerHTML = formatSessionClockHtml(App.session);
  requestAnimationFrame(()=>setTimeout(updateQuizTimer, 1000));
}
function toggleSessionPause(){
  const sess = App.session;
  if (!sess || sess.phase!=='quiz') return;
  if (sess.paused){
    sess.pausedMs = (sess.pausedMs||0) + Math.max(0, Date.now()-(sess.pausedAt||Date.now()));
    sess.pausedAt = null;
    sess.paused = false;
  } else {
    sess.paused = true;
    sess.pausedAt = Date.now();
  }
  persistActiveSession();
  render();
}
function schedulePendingCompletion(sess){
  if (!sess || !sess.pendingCompletion) return;
  if (sess._pendingTimer) clearTimeout(sess._pendingTimer);
  const pending = sess.pendingCompletion;
  sess._pendingTimer = setTimeout(()=>{
    if (!App.session || App.session!==sess || !sess.pendingCompletion) return;
    const cur = sess.queue[0];
    if (pending.requeue && cur) sess.requeueCounts[cur.uid] = (sess.requeueCounts[cur.uid]||0)+1;
    completeCurrentCard({ requeue:pending.requeue, requeueDelay:pending.requeueDelay });
  }, Math.max(0, (pending.dueAt||Date.now())-Date.now()));
}
function cardClasses(sess){
  let cls = 'qcard';
  if (sess.suppressCardEnterOnce){
    cls += ' no-enter';
    sess.suppressCardEnterOnce = false;
  }
  if (sess.cardFlipAnimating) cls += ' flipping';
  if (sess.annotationOpen) cls += ' annotation-face';
  if (sess.annotationClosing && sess.cardFlipAnimating==='back') cls += ' annotation-closing';
  if (sess.feedbackFlash==='good') cls += ' pulse-good';
  if (sess.feedbackFlash==='bad') cls += ' pulse-bad shake';
  return cls;
}
function typeLabelHtml(card, extra){
  return `<div class="qcard-type"><span class="dot"></span>${QuestionTypes[card.type].label}${extra?(' · '+extra):''}</div>`;
}
function renderQuestionText(card){
  let text = card.content ? renderRichContent(card.content, App.deck&&App.deck.assets) : renderQuestionFormula(card.question);
  if (card.type==='reading' && card.readingArticle){
    const article = Utils.escapeHtml(card.readingArticle).replace(/\n{2,}/g,'</p><p>').replace(/\n/g,'<br>');
    text = `<div class="reading-article"><p>${article}</p></div>${text}`;
  }
  if (card.type==='fillInTheBlank') text = text.replace(/_{2,}/g, '<span class="blank" aria-hidden="true"></span>');
  return text;
}
function blankInputChars(value){
  const text = String(value||'');
  const weighted = Array.from(text).reduce((sum,ch)=>sum + (/[\u2E80-\u9FFF\uF900-\uFAFF]/.test(ch) ? 1.15 : .62), 0);
  return Math.max(6, Math.ceil(weighted));
}
function syncBlankInputWidth(input){
  const wrap = input && input.closest('.blank-wrap');
  if (wrap) wrap.style.setProperty('--blank-chars', blankInputChars(input.value));
}
function renderFilledBlankHtml(card){
  let i = 0;
  const answers = card.answers || [];
  return Utils.escapeHtml(card.question).replace(/_{2,}/g, ()=>{
    const raw = answers[i] != null ? answers[i] : answers[answers.length-1];
    i++;
    return `<b>${Utils.escapeHtml(String(raw))}</b>`;
  });
}
function renderRateGrid(card){
  const cur = App.srs[card.uid] || { level:0 };
  const lvl = Math.max(0, cur.level||0);
  const fmt = d => d===0 ? '<1天' : d+'天';
  const pHard = SRS_INTERVAL_DAYS[lvl];
  const pGood = SRS_INTERVAL_DAYS[Math.min(SRS_INTERVAL_DAYS.length-1,lvl+1)];
  const pEasy = SRS_INTERVAL_DAYS[Math.min(SRS_INTERVAL_DAYS.length-1,lvl+2)];
  return `<div class="rate-grid">
    <button type="button" class="rate-btn rate-again" data-rate="again"><span>完全不会</span><span class="kbd">1</span><span class="interval">重来</span></button>
    <button type="button" class="rate-btn rate-hard" data-rate="hard"><span>有点模糊</span><span class="kbd">2</span><span class="interval">${fmt(pHard)}</span></button>
    <button type="button" class="rate-btn rate-good" data-rate="good"><span>基本记得</span><span class="kbd">3</span><span class="interval">${fmt(pGood)}</span></button>
    <button type="button" class="rate-btn rate-easy" data-rate="easy"><span>完全掌握</span><span class="kbd">4</span><span class="interval">${fmt(pEasy)}</span></button>
  </div>`;
}
function selfGradeScore(points, ratingKey){
  return Math.round((points * (SELF_GRADE_FRACTION[ratingKey] ?? 0) + Number.EPSILON) * 100) / 100;
}
function selfGradePct(ratingKey){
  return Math.round(((SELF_GRADE_FRACTION[ratingKey] ?? 0) * 100 + Number.EPSILON) * 100) / 100;
}
function renderSelfGradeGrid(points, selectedKey, confirmMode){
  const max = Number(points)||0;
  const btn = (key, cls, label, kbd, score)=>`<button type="button" class="sg-btn ${cls} ${selectedKey===key?'selected':''}" data-sg="${key}" aria-pressed="${selectedKey===key?'true':'false'}">${label}<span class="kbd">${kbd}</span><span class="pct">${score}</span></button>`;
  return `<div class="self-grade-grid">
    ${btn('again','sg-0','错误','1',`${Utils.fmtScore(selfGradeScore(max,'again'))}分`)}
    ${btn('hard','sg-50','部分正确','2',`${Utils.fmtScore(selfGradeScore(max,'hard'))}分`)}
    ${btn('good','sg-80','基本正确','3',`${Utils.fmtScore(selfGradeScore(max,'good'))}分`)}
    ${btn('easy','sg-100','完全正确','4',`${Utils.fmtScore(max)}分`)}
  </div>${confirmMode ? `<div class="qcard-actions"><button type="button" class="btn btn-primary" id="self-grade-confirm-btn" ${selectedKey?'':'disabled'}>确认 <span class="kbd">⏎</span></button></div>` : ''}`;
}
function renderCardHtml(sess, card){
  if (sess.annotationOpen) return renderCardAnnotationFace(sess, card);
  return sess.mode==='flashcard' ? renderFlashcardFace(sess, card) : renderInteractiveFace(sess, card);
}
function renderCardAnnotationFace(sess, card){
  const saved=sess.annotationDraft ?? getCardAnnotation(card.uid);
  return `<div class="${cardClasses(sess)}" id="qcard-el">
    ${renderQuestionTools(card)}
    ${typeLabelHtml(card, '我的注释')}
    <div class="qcard-question annotation-card-title">${renderQuestionText(card)}</div>
    <div class="qcard-body annotation-card-body"><div class="annotation-editor-wrap"><textarea id="card-annotation-input" class="card-annotation-input" placeholder="记录理解、疑问或复习提示…">${Utils.escapeHtml(saved)}</textarea></div><div class="annotation-editor-footer"><p>再次点击注释按钮返回正面。</p><button type="button" class="annotation-clear-btn" data-card-annotation-clear ${saved.trim()?'':'hidden'}>清除</button></div></div>
  </div>`;
}
function renderQuestionTools(card){
  if (!App.deck) return '';
  const starred = isInNotebook('review', card.uid, App.deck.id);
  const wrong = isInNotebook('wrong', card.uid, App.deck.id);
  const hasAnnotation=Boolean(getCardAnnotation(card.uid));
  const annotationActive=hasAnnotation || Boolean(App.session?.annotationOpen && App.session?.queue?.[0]?.uid===card.uid);
  return `<div class="qcard-tools">
    ${wrong ? `<span class="wrong-chip">错题本</span>` : ''}
    <button type="button" class="annotation-btn ${annotationActive?'on':''}" data-card-annotation="${Utils.escapeHtml(card.uid)}" title="${annotationActive?'编辑注释':'添加注释'}" aria-label="${annotationActive?'编辑注释':'添加注释'}" aria-pressed="${annotationActive?'true':'false'}"><span class="icon-symbol">${annotationActive?'􀌳':'􀌲'}</span></button>
    <button type="button" class="bookmark-btn ${starred?'on':''}" data-bookmark="${card.uid}" title="${starred?'移出复习本':'加入复习本'}" aria-label="${starred?'移出复习本':'加入复习本'}" aria-pressed="${starred?'true':'false'}"><span class="icon-symbol">${starred?'★':'☆'}</span></button>
  </div>`;
}
function renderFlashcardFace(sess, card){
  const revealed = sess.revealed;
  const isFillBlank = card.type==='fillInTheBlank';
  const questionHtml = (isFillBlank && revealed)
    ? `<div class="qcard-question">${renderFilledBlankHtml(card)}</div>`
    : `<div class="qcard-question">${renderQuestionText(card)}</div>`;

  let bodyHtml = '';
  if (card.type==='singleChoice' || card.type==='multipleChoice'){
    const listClass = card.type==='multipleChoice' ? 'opt-list opt-list-free' : 'opt-list';
    bodyHtml = `<div class="${listClass}">` + card.options.map((o,i)=>{
      const cls = (revealed && o.correct) ? 'correct' : '';
      return `<div class="opt-btn ${cls}" style="cursor:default;">
        <span class="opt-key">${String.fromCharCode(65+i)}</span><span class="opt-text">${renderOptionContent(o)}</span></div>`;
    }).join('') + `</div>`;
  } else if (card.type==='trueFalse'){
    bodyHtml = `<div class="tf-row">
      <div class="tf-btn ${revealed&&card.answer===true?'correct':''}" style="cursor:default;">对</div>
      <div class="tf-btn ${revealed&&card.answer===false?'correct':''}" style="cursor:default;">错</div>
    </div>`;
  } else if ((card.type==='shortAnswer'||card.type==='essay') && revealed){
    bodyHtml = `<div class="reveal-divider"></div><div class="reveal-label">参考答案</div><div class="reveal-answer">${card.explanation ? renderRichContent(card.explanation, App.deck&&App.deck.assets) : Utils.escapeHtml(plainAnswer(card.reference))}</div>`;
  }
  const bottomHtml = revealed ? renderRateGrid(card) : `<div class="flip-hint"><span class="kbd">SPACE</span>翻面查看答案</div>`;
  return `<div class="${cardClasses(sess)}" id="qcard-el">
    ${renderQuestionTools(card)}
    ${typeLabelHtml(card, '闪卡')}
    ${questionHtml}
    <div class="qcard-body">${bodyHtml}</div>
    ${bottomHtml}
  </div>`;
}
function renderPerBlankQuestionHtml(card, sel, activeIdx, revealed){
  let i = 0;
  const blanks = card._blankOptions || [];
  const html = Utils.escapeHtml(card.question).replace(/_{2,}/g, ()=>{
    const bi = i++;
    const opts = blanks[bi] || [];
    const picked = sel[bi]!=null ? opts[sel[bi]] : null;
    let cls = 'inline-blank-choice';
    if (bi===activeIdx && !revealed) cls += ' active';
    if (picked) cls += ' filled';
    if (revealed && picked) cls += picked.correct ? ' correct' : ' wrong';
    const content = picked ? Utils.escapeHtml(picked.text) : '<span class="blank-line-only" aria-hidden="true"></span>';
    return `<button type="button" class="${cls}" data-blank-nav="${bi}" ${revealed?'disabled':''} aria-label="填空">${content}</button>`;
  });
  if (i===0){
    return html + blanks.map((opts,bi)=>{
      const picked = sel[bi]!=null ? opts[sel[bi]] : null;
      let cls = 'inline-blank-choice';
      if (bi===activeIdx && !revealed) cls += ' active';
      if (picked) cls += ' filled';
      if (revealed && picked) cls += picked.correct ? ' correct' : ' wrong';
      const content = picked ? Utils.escapeHtml(picked.text) : '<span class="blank-line-only" aria-hidden="true"></span>';
      return ` <button type="button" class="${cls}" data-blank-nav="${bi}" ${revealed?'disabled':''} aria-label="填空">${content}</button>`;
    }).join('');
  }
  return html;
}
function ensureManualBlankInputs(sess, card){
  const count = fillBlankCount(card);
  if (!Array.isArray(sess.blankInputs) || sess.blankInputs.length!==count){
    const old = Array.isArray(sess.blankInputs) ? sess.blankInputs : (sess.userTextAnswer ? [sess.userTextAnswer] : []);
    sess.blankInputs = Array.from({length:count}, (_,i)=>old[i]||'');
  }
  sess.activeBlankIdx = Utils.clamp(sess.activeBlankIdx||0, 0, count-1);
  return sess.blankInputs;
}
function advanceManualBlankOnEnter(event, index, total, focusBlank, submit){
  if(!event||event.key!=='Enter') return false;
  event.preventDefault();
  if(index+1<total) focusBlank(index+1);
  else submit();
  return true;
}
function renderManualFillQuestionHtml(sess, card){
  const values = ensureManualBlankInputs(sess, card);
  const count = values.length;
  const inputAt = i=>{
    const value = values[i] || '';
    const inputCls = sess.revealed ? (manualBlankValueMatchesReference(card, value) ? 'correct' : 'wrong') : '';
    return `<span class="blank-wrap" style="--blank-chars:${blankInputChars(value)}"><input type="text" class="qcard-blank-input ${inputCls}" data-blank-input="${i}" value="${Utils.escapeHtml(value)}" ${sess.revealed?'disabled':''} autocomplete="off" autocapitalize="off" spellcheck="false"><span class="blank-underline"></span></span>`;
  };
  if (Array.isArray(card.content) && card.content.length){
    let blankIndex=0;
    const renderTextWithInputs=text=>String(text||'').split(/_{2,}/g).map((part,index)=>
      (index ? inputAt(blankIndex++) : '') + Utils.escapeHtml(cleanDeckText(part))
    ).join('');
    return card.content.map(block=>{
      if (block.type==='blank') return inputAt(blankIndex++);
      if (block.type==='text') return renderTextWithInputs(block.text);
      return renderRichContent([block], App.deck&&App.deck.assets);
    }).join('');
  }
  const parts = Utils.escapeHtml(card.question).split(/_{2,}/);
  let html = parts[0] || '';
  for (let i=0; i<count; i++){
    html += inputAt(i) + (parts[i+1] || '');
  }
  return html;
}
function renderSingleBlankQuestionHtml(card, inputHtml){
  let inserted=false;
  const renderText=text=>String(text||'').split(/_{2,}/g).map((part,index)=>{
    const field=index&&!inserted ? (inserted=true,inputHtml) : '';
    return field+renderQuestionFormula(part);
  }).join('');
  if(Array.isArray(card.content)&&card.content.length){
    return card.content.map(block=>{
      if(block.type==='blank'){
        if(inserted) return '';
        inserted=true;
        return inputHtml;
      }
      if(block.type==='text') return renderText(block.text);
      return renderRichContent([block],App.deck&&App.deck.assets);
    }).join('');
  }
  return renderText(card.question);
}
function renderInteractiveFace(sess, card){
  const mode = sess.mode;
  let body = '', actions = '';
  if (card._perBlankChoice){
    const sel = sess.selectedPerBlank || new Array(card._blankOptions.length).fill(null);
    const active = Utils.clamp(sess.activeBlankIdx||0, 0, card._blankOptions.length-1);
    const activeOpts = card._blankOptions[active] || [];
    const optsHtml = activeOpts.map((o,oi)=>{
      let cls = sel[active]===oi ? 'selected' : '';
      return `<button type="button" class="opt-btn ${cls}" data-blank-option="${oi}" ${sess.revealed?'disabled':''}>
        <span class="opt-key">${String.fromCharCode(65+oi)}</span><span class="opt-text">${renderOptionContent(o)}</span></button>`;
    }).join('');
    if (!sess.revealed){
      body += `<div class="per-blank-sheet" role="dialog" aria-label="第 ${active+1} 空选项">
        <div class="per-blank-sheet-head"><strong>第 ${active+1} / ${card._blankOptions.length} 空</strong><span>请选择一个答案</span></div>
        <div class="opt-list opt-list-free per-blank-options">${optsHtml}</div>
      </div>`;
    }
    if (!sess.revealed){
      const allPicked = sel.every(v=>v!=null);
      const showConfirm = allPicked && active===card._blankOptions.length-1;
      const prevBtn = active>0 ? `<button type="button" class="btn btn-secondary" id="prev-blank-btn">上一空</button>` : '';
      const nextBtn = active<card._blankOptions.length-1 && sel[active]!=null ? `<button type="button" class="btn btn-secondary" id="next-blank-btn">下一空</button>` : '';
      const confirmBtn = showConfirm ? `<button type="button" class="btn btn-primary" id="confirm-btn">确认 <span class="kbd">⏎</span></button>` : '';
      actions = (prevBtn || nextBtn || confirmBtn) ? `<div class="qcard-actions">${prevBtn}${nextBtn}${confirmBtn}</div>` : '';
    }
  } else if (card.type==='multipleChoice' || card._multiSelect){
    const selIdxs = sess.selectedOptionIdxs || [];
    body = `<div class="opt-list opt-list-free">` + card.options.map((o,i)=>{
      const isSel = selIdxs.includes(i);
      let cls = isSel ? 'selected' : '';
      if (sess.revealed){ if (o.correct) cls='correct'; else if (isSel) cls='wrong'; }
      return `<button type="button" class="opt-btn ${cls}" data-opt="${i}" ${sess.revealed?'disabled':''}>
        <span class="opt-key"><span class="icon-symbol">${isSel?'✓':String.fromCharCode(65+i)}</span></span><span class="opt-text">${renderOptionContent(o)}</span></button>`;
    }).join('') + `</div>`;
    if (!sess.revealed) actions = `<div class="qcard-actions"><button type="button" class="btn btn-primary" id="confirm-btn" ${selIdxs.length===0?'disabled':''}>确认 <span class="kbd">⏎</span></button></div>`;
  } else if ((card.type==='singleChoice' || card.type==='reading' || card._dynamicChoice)){
    const optListClass = card._dynamicChoice ? 'opt-list opt-list-free' : 'opt-list';
    body = `<div class="${optListClass}">` + card.options.map((o,i)=>{
      let cls = sess.selectedOptionIdx===i ? 'selected' : '';
      if (sess.revealed){ if (o.correct) cls='correct'; else if (sess.selectedOptionIdx===i) cls='wrong'; }
      return `<button type="button" class="opt-btn ${cls}" data-opt="${i}" ${sess.revealed?'disabled':''}>
        <span class="opt-key">${String.fromCharCode(65+i)}</span><span class="opt-text">${renderOptionContent(o)}</span></button>`;
    }).join('') + `</div>`;
    if (!sess.revealed) actions = `<div class="qcard-actions"><button type="button" class="btn btn-primary" id="confirm-btn" ${sess.selectedOptionIdx==null?'disabled':''}>确认 <span class="kbd">⏎</span></button></div>`;
  } else if (card.type==='trueFalse'){
    body = `<div class="tf-row">` + [true,false].map(v=>{
      let cls = sess.selectedTF===v ? 'selected' : '';
      if (sess.revealed){ if (card.answer===v) cls='correct'; else if (sess.selectedTF===v) cls='wrong'; }
      return `<button type="button" class="tf-btn ${cls}" data-tf="${v}" ${sess.revealed?'disabled':''}>${v?'对':'错'}<span class="kbd">${v?'1':'2'}</span></button>`;
    }).join('') + `</div>`;
    if (!sess.revealed) actions = `<div class="qcard-actions"><button type="button" class="btn btn-primary" id="confirm-btn" ${sess.selectedTF==null?'disabled':''}>确认 <span class="kbd">⏎</span></button></div>`;
  } else if (card.type==='fillInTheBlank'){
    const multiBlank = isManualMultiBlank(card);
    if (multiBlank){
      const values = ensureManualBlankInputs(sess, card);
      body = `<div class="qcard-question">${renderManualFillQuestionHtml(sess, card)}</div>`;
      if (!sess.revealed){
        const tabIcon = '<span class="kbd" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 7v10"></path><path d="M20 12H8"></path><path d="m12 8-4 4 4 4"></path></svg></span>';
        const tabBtn = isMobileViewport() ? '' : `<button type="button" class="btn btn-secondary" id="tab-blank-btn">切换 ${tabIcon}</button>`;
        actions = `<div class="qcard-actions"><button type="button" class="btn btn-secondary self-eval-btn" id="self-eval-btn">自评</button>${tabBtn}<button type="button" class="btn btn-primary" id="confirm-btn">确认 <span class="kbd">⏎</span></button></div>`;
      }
    } else {
      const inputCls = sess.revealed ? (manualAnswerMatchesReference(card, sess.userTextAnswer) ? 'correct' : 'wrong') : '';
      const inputHtml = `<span class="blank-wrap" style="--blank-chars:${blankInputChars(sess.userTextAnswer||'')}"><input type="text" class="qcard-blank-input ${inputCls}" id="blank-input" value="${Utils.escapeHtml(sess.userTextAnswer||'')}" ${sess.revealed?'disabled':''} placeholder="" autocomplete="off" autocapitalize="off" spellcheck="false"><span class="blank-underline"></span></span>`;
      const questionHtml = renderSingleBlankQuestionHtml(card,inputHtml);
      body = `<div class="qcard-question">${questionHtml}</div>`;
      if (!sess.revealed){
        actions = `<div class="qcard-actions"><button type="button" class="btn btn-secondary self-eval-btn" id="self-eval-btn">自评</button><button type="button" class="btn btn-primary" id="confirm-btn">确认 <span class="kbd">⏎</span></button></div>`;
      }
    }
    if (sess.revealed){
      body += `<div class="reveal-divider"></div><div class="reveal-label">正确答案</div><div class="reveal-answer">${Utils.escapeHtml(card.answers.join(' / '))}</div>`;
      if (sess.manualSelfEval) actions = renderSelfGradeGrid(App.settings.points[card.type], sess.selfGradeSelection, sess.selfGradeReviewing);
    }
  } else { // shortAnswer / essay
    if (!sess.revealed){
      body = `<textarea class="essay-input" id="essay-input" placeholder="写下你的回答……（也可留空直接查看参考答案）">${Utils.escapeHtml(sess.userTextAnswer||'')}</textarea>`;
      const btnLabel = mode==='test' ? '确认' : '提交并查看参考答案';
      const shiftIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4 5 11h4v8h6v-8h4L12 4z"></path></svg>';
      const confirmKbd = isMobileViewport() ? '⏎' : `${shiftIcon} + ⏎`;
      actions = `<div class="qcard-actions"><button type="button" class="btn btn-secondary self-eval-btn" id="self-eval-btn">自评</button><button type="button" class="btn btn-primary" id="confirm-btn">${btnLabel} <span class="kbd">${confirmKbd}</span></button></div>`;
    } else {
      const answerCls = manualAnswerMatchesReference(card, sess.userTextAnswer) ? ' correct' : ((sess.userTextAnswer&&sess.userTextAnswer.trim()) ? ' wrong' : '');
      body = `<div class="reveal-label">你的回答</div><div class="your-answer-box${answerCls}">${(sess.userTextAnswer&&sess.userTextAnswer.trim())?Utils.escapeHtml(sess.userTextAnswer):'（未作答）'}</div>
        <div class="reveal-divider"></div><div class="reveal-label">参考答案</div><div class="reveal-answer">${card.explanation ? renderRichContent(card.explanation, App.deck&&App.deck.assets) : Utils.escapeHtml(plainAnswer(card.reference))}</div>`;
      actions = renderSelfGradeGrid(App.settings.points[card.type], sess.selfGradeSelection, sess.selfGradeReviewing);
    }
  }
  const isChoiceStyled = card._dynamicChoice || card._perBlankChoice;
  const topQuestionHtml = card._perBlankChoice
    ? renderPerBlankQuestionHtml(card, sess.selectedPerBlank || new Array(card._blankOptions.length).fill(null), Utils.clamp(sess.activeBlankIdx||0, 0, card._blankOptions.length-1), sess.revealed)
    : (isChoiceStyled ? renderQuestionFormula(card.question).replace(/_{2,}/g,'<span class="blank" aria-hidden="true"></span>') : renderQuestionText(card));
  const showTopQuestion = card._perBlankChoice || (card.type!=='fillInTheBlank' || isChoiceStyled);
  const modeLabel = (mode==='learn'?'学习模式':'测试模式') + (isChoiceStyled?(card._perBlankChoice?' · 选择模式':((card.type==='multipleChoice'||card._multiSelect)?' · 选择模式(可多选)':' · 选择模式')):(card.type==='multipleChoice'?' · 可多选':''));
  const bodyClass = `qcard-body${card._perBlankChoice ? ' per-blank-body' : (isChoiceStyled ? ' choice-mode-body' : '')}`;
  return `<div class="${cardClasses(sess)}" id="qcard-el">
    ${renderQuestionTools(card)}
    ${typeLabelHtml(card, modeLabel)}
    ${showTopQuestion ? `<div class="qcard-question">${topQuestionHtml}</div>` : ''}
    <div class="${bodyClass}">${body}</div>
    ${actions}
  </div>`;
}
function updateOptionSelectionUI(){
  const sess = App.session;
  document.querySelectorAll('[data-opt]').forEach(b=>b.classList.toggle('selected', +b.dataset.opt===sess.selectedOptionIdx));
  const cb = document.getElementById('confirm-btn');
  if (cb) cb.disabled = (sess.selectedOptionIdx==null);
}
function updateTFSelectionUI(){
  const sess = App.session;
  document.querySelectorAll('[data-tf]').forEach(b=>b.classList.toggle('selected', (b.dataset.tf==='true')===sess.selectedTF));
  const cb = document.getElementById('confirm-btn');
  if (cb) cb.disabled = (sess.selectedTF==null);
}
function updateMultiSelectUI(){
  const sess = App.session;
  const idxs = sess.selectedOptionIdxs || [];
  document.querySelectorAll('[data-opt]').forEach(btn=>{
    const i = +btn.dataset.opt;
    const isSel = idxs.includes(i);
    btn.classList.toggle('selected', isSel);
    const keyEl = btn.querySelector('.opt-key');
    if (keyEl) keyEl.textContent = isSel ? '✓' : String.fromCharCode(65+i);
  });
  const cb = document.getElementById('confirm-btn');
  if (cb) cb.disabled = (idxs.length===0);
}
function updatePerBlankUI(){
  const sess = App.session;
  const sel = sess.selectedPerBlank || [];
  const active = sess.activeBlankIdx || 0;
  document.querySelectorAll('[data-blank-option]').forEach(btn=>{
    const oi = +btn.dataset.blankOption;
    btn.classList.toggle('selected', sel[active]===oi);
  });
  const cb = document.getElementById('confirm-btn');
  if (cb) cb.disabled = !sel.every(v=>v!=null);
}
function choosePerBlankOption(oi){
  const sess = App.session, card = sess.queue[0];
  if (!card || !card._perBlankChoice || sess.revealed) return;
  sess.selectedPerBlank = sess.selectedPerBlank || new Array(card._blankOptions.length).fill(null);
  const active = Utils.clamp(sess.activeBlankIdx||0, 0, card._blankOptions.length-1);
  sess.selectedPerBlank[active] = oi;
  if (active < card._blankOptions.length-1){
    sess.activeBlankIdx = active+1;
  }
  sess.suppressCardEnterOnce = true;
  persistActiveSession();
  render();
}
function bindCardEvents(sess, card){
  document.querySelectorAll('[data-card-annotation]').forEach(btn=>btn.addEventListener('click', async e=>{
    e.preventDefault(); e.stopPropagation(); await toggleCardAnnotationFace();
  }));
  const annotationInput=document.getElementById('card-annotation-input');
  if (annotationInput){
    annotationInput.addEventListener('input', async ()=>{ sess.annotationDraft=annotationInput.value; await saveCardAnnotation(card.uid,annotationInput.value); const active=Boolean(annotationInput.value.trim()) || Boolean(sess.annotationOpen); const clear=document.querySelector('[data-card-annotation-clear]'); if(clear) clear.hidden=!Boolean(annotationInput.value.trim()); document.querySelectorAll('[data-card-annotation]').forEach(btn=>{ btn.classList.toggle('on',active); btn.setAttribute('aria-pressed',String(active)); btn.title=active?'编辑注释':'添加注释'; btn.setAttribute('aria-label',btn.title); const icon=btn.querySelector('.icon-symbol'); if(icon) icon.textContent=active?'􀌳':'􀌲'; }); });
    const clearAnnotation=document.querySelector('[data-card-annotation-clear]');
    if (clearAnnotation) clearAnnotation.addEventListener('click', ()=>{ annotationInput.value=''; annotationInput.dispatchEvent(new Event('input',{bubbles:true})); annotationInput.focus(); });
    // Annotation is the card back: any click outside the editor or its tools saves and returns to the question face.
    if (sess.annotationOutsideClickHandler) document.removeEventListener('click', sess.annotationOutsideClickHandler);
    sess.annotationOutsideClickHandler=async e=>{
      if (!sess.annotationOpen || e.target.closest('#qcard-el')) return;
      document.removeEventListener('click', sess.annotationOutsideClickHandler);
      sess.annotationOutsideClickHandler=null;
      await toggleCardAnnotationFace();
    };
    document.addEventListener('click', sess.annotationOutsideClickHandler);
  }
  document.querySelectorAll('[data-bookmark]').forEach(btn=>btn.addEventListener('click', e=>{
    e.stopPropagation();
    toggleReviewBook(btn.dataset.bookmark);
  }));
  if (sess.mode==='flashcard'){
    if (!sess.revealed){
      const el = document.getElementById('qcard-el');
      if (el) el.addEventListener('click', flipCurrentCard);
    } else {
      document.querySelectorAll('[data-rate]').forEach(btn=>btn.addEventListener('click', e=>{ e.stopPropagation(); submitFlashcardRating(btn.dataset.rate); }));
    }
    return;
  }
  if (card._perBlankChoice){
    if (!sess.revealed){
      sess.selectedPerBlank = sess.selectedPerBlank || new Array(card._blankOptions.length).fill(null);
      document.querySelectorAll('[data-blank-nav]').forEach(btn=>btn.addEventListener('click', ()=>{
        sess.activeBlankIdx = +btn.dataset.blankNav;
        sess.suppressCardEnterOnce = true;
        persistActiveSession();
        render();
      }));
      document.querySelectorAll('[data-blank-option]').forEach(btn=>btn.addEventListener('click', ()=>choosePerBlankOption(+btn.dataset.blankOption)));
      const prevBlankBtn = document.getElementById('prev-blank-btn');
      if (prevBlankBtn) prevBlankBtn.onclick = ()=>{
        sess.activeBlankIdx = Math.max(0, (sess.activeBlankIdx||0)-1);
        sess.suppressCardEnterOnce = true;
        persistActiveSession();
        render();
      };
      const nextBlankBtn = document.getElementById('next-blank-btn');
      if (nextBlankBtn) nextBlankBtn.onclick = ()=>{
        sess.activeBlankIdx = Math.min(card._blankOptions.length-1, (sess.activeBlankIdx||0)+1);
        sess.suppressCardEnterOnce = true;
        persistActiveSession();
        render();
      };
      const cb = document.getElementById('confirm-btn');
      if (cb) cb.onclick = ()=>{ if (sess.selectedPerBlank.every(v=>v!=null)) submitObjectiveAnswer(sess.selectedPerBlank.slice()); };
    }
  } else if (card.type==='multipleChoice' || card._multiSelect){
    if (!sess.revealed){
      document.querySelectorAll('[data-opt]').forEach(btn=>btn.addEventListener('click', ()=>{
        const idx = +btn.dataset.opt;
        sess.selectedOptionIdxs = sess.selectedOptionIdxs || [];
        const pos = sess.selectedOptionIdxs.indexOf(idx);
        if (pos>=0) sess.selectedOptionIdxs.splice(pos,1); else sess.selectedOptionIdxs.push(idx);
        updateMultiSelectUI();
        persistActiveSession();
      }));
      const cb = document.getElementById('confirm-btn');
      if (cb) cb.onclick = ()=>{ if ((sess.selectedOptionIdxs||[]).length) submitObjectiveAnswer(sess.selectedOptionIdxs); };
    }
  } else if ((card.type==='singleChoice' || card.type==='reading' || card._dynamicChoice)){
    if (!sess.revealed){
      document.querySelectorAll('[data-opt]').forEach(btn=>btn.addEventListener('click', ()=>{ sess.selectedOptionIdx=+btn.dataset.opt; updateOptionSelectionUI(); persistActiveSession(); }));
      const cb = document.getElementById('confirm-btn');
      if (cb) cb.onclick = ()=>{ if (sess.selectedOptionIdx!=null) submitObjectiveAnswer(sess.selectedOptionIdx); };
    }
  } else if (card.type==='trueFalse'){
    if (!sess.revealed){
      document.querySelectorAll('[data-tf]').forEach(btn=>btn.addEventListener('click', ()=>{ sess.selectedTF = btn.dataset.tf==='true'; updateTFSelectionUI(); persistActiveSession(); }));
      const cb = document.getElementById('confirm-btn');
      if (cb) cb.onclick = ()=>{ if (sess.selectedTF!=null) submitObjectiveAnswer(sess.selectedTF); };
    }
  } else if (card.type==='fillInTheBlank'){
    if (isManualMultiBlank(card)){
      const values = ensureManualBlankInputs(sess, card);
      const inputs = [...document.querySelectorAll('[data-blank-input]')];
      const focusBlank = idx=>{
        const count = values.length || 1;
        const nextIdx = ((idx % count) + count) % count;
        sess.activeBlankIdx = nextIdx;
        persistActiveSession();
        const target = document.querySelector(`[data-blank-input="${nextIdx}"]`);
        if (target) target.focus();
      };
      inputs.forEach(input=>{
        syncBlankInputWidth(input);
        if (!sess.revealed){
          input.addEventListener('focus', ()=>{
            const idx = +input.dataset.blankInput;
            sess.activeBlankIdx = idx;
            persistActiveSession();
          });
          input.addEventListener('input', ()=>{
            const idx = +input.dataset.blankInput;
            values[idx] = input.value;
            sess.blankInputs = values;
            syncBlankInputWidth(input);
            persistActiveSession();
          });
          input.addEventListener('keydown', e=>{
            const idx = +input.dataset.blankInput;
            if (e.key==='Tab'){
              e.preventDefault();
              focusBlank(idx + (e.shiftKey ? -1 : 1));
            } else advanceManualBlankOnEnter(e,idx,values.length,focusBlank,()=>submitObjectiveAnswer(values.slice()));
          });
        }
      });
      const activeInput = document.querySelector(`[data-blank-input="${sess.activeBlankIdx||0}"]`);
      if (activeInput && !sess.revealed) activeInput.focus();
      const tabBlankBtn = document.getElementById('tab-blank-btn');
      if (tabBlankBtn) tabBlankBtn.onclick = ()=>focusBlank((sess.activeBlankIdx||0)+1);
      const selfEvalBtn = document.getElementById('self-eval-btn');
      if (selfEvalBtn) selfEvalBtn.onclick = beginManualSelfEval;
      const cb = document.getElementById('confirm-btn');
      if (cb) cb.onclick = ()=>submitObjectiveAnswer(values.slice());
    } else {
      const input = document.getElementById('blank-input');
      if (input) syncBlankInputWidth(input);
      if (input && !sess.revealed){
        input.focus();
        input.addEventListener('input', ()=>{ syncBlankInputWidth(input); sess.userTextAnswer = input.value; persistActiveSession(); });
        input.addEventListener('keydown', e=>{ if (e.key==='Enter'){ e.preventDefault(); submitObjectiveAnswer(sess.userTextAnswer); } });
      }
      const selfEvalBtn = document.getElementById('self-eval-btn');
      if (selfEvalBtn) selfEvalBtn.onclick = beginManualSelfEval;
      const cb = document.getElementById('confirm-btn');
      if (cb) cb.onclick = ()=>submitObjectiveAnswer(sess.userTextAnswer);
    }
    if (sess.revealed && sess.manualSelfEval){
      document.querySelectorAll('[data-sg]').forEach(btn=>btn.addEventListener('click', ()=>chooseManualSelfRating(btn.dataset.sg)));
      const sgConfirm = document.getElementById('self-grade-confirm-btn');
      if (sgConfirm) sgConfirm.onclick = ()=>submitManualSelfRating(sess.selfGradeSelection);
    }
  } else { // shortAnswer / essay
    if (!sess.revealed){
      const ta = document.getElementById('essay-input');
      if (ta){
        ta.addEventListener('input', ()=>{ sess.userTextAnswer = ta.value; persistActiveSession(); });
        ta.addEventListener('keydown', e=>{ if (!isMobileViewport() && e.shiftKey && e.key==='Enter'){ e.preventDefault(); submitEssayAnswer(); } });
      }
      const selfEvalBtn = document.getElementById('self-eval-btn');
      if (selfEvalBtn) selfEvalBtn.onclick = beginManualSelfEval;
      const cb = document.getElementById('confirm-btn');
      if (cb) cb.onclick = submitEssayAnswer;
    } else {
      document.querySelectorAll('[data-sg]').forEach(btn=>btn.addEventListener('click', ()=>sess.manualSelfEval ? chooseManualSelfRating(btn.dataset.sg) : submitLearnSubjective(btn.dataset.sg)));
      const sgConfirm = document.getElementById('self-grade-confirm-btn');
      if (sgConfirm) sgConfirm.onclick = ()=>submitManualSelfRating(sess.selfGradeSelection);
    }
  }
}
function flashFeedback(kind){
  const el = document.createElement('div');
  el.className = `feedback-flash show ${kind}`;
  el.innerHTML = kind==='good' ? '<span class="icon-symbol">✓</span> 答对了' : '<span class="icon-symbol">✗</span> 答错了';
  document.body.appendChild(el);
  setTimeout(()=>el.remove(), 850);
}
function flipCurrentCard(){
  const sess = App.session;
  if (!sess || sess.mode!=='flashcard' || sess.revealed) return;
  sess.revealed = true;
  persistActiveSession();
  sess.cardFlipAnimating='forward';
  render();
  setTimeout(()=>{ if(App.session===sess) sess.cardFlipAnimating=''; }, 460);
}
function submitFlashcardRating(ratingKey){
  const sess = App.session, card = sess.queue[0];
  if (cardInteractionLocked(sess)) return;
  const g = gradeFlashcardRating(card, ratingKey);
  recordResult(card, g);
  const newSrsState = applySrsRating(App.srs[card.uid], ratingKey);
  App.srs[card.uid] = newSrsState;
  completeCurrentCard({ requeue:newSrsState.requeue, requeueDelay:3 });
}
function stashAnswerForCard(sess, card, input){
  sess.answersByUid = sess.answersByUid || {};
  sess.answersByUid[card.uid] = input;
}
function resetAnswerStateForCard(sess, card){
  sess.revealed=false;
  sess.annotationOpen=false;
  sess.annotationClosing=false;
  sess.cardFlipAnimating='';
  sess.annotationDraft='';
  sess.selectedOptionIdx=null;
  sess.selectedOptionIdxs=[];
  sess.selectedTF=null;
  sess.userTextAnswer='';
  sess.blankInputs = isManualMultiBlank(card) ? new Array(fillBlankCount(card)).fill('') : null;
  sess.activeBlankIdx=0;
  sess.manualSelfEval=false;
  sess.selfGradeSelection=null;
  sess.selfGradeReviewing=false;
  sess.selectedPerBlank = card && card._perBlankChoice ? new Array(card._blankOptions.length).fill(null) : null;
}
function currentDraftAnswer(sess, card){
  if (!sess || !card) return undefined;
  if (card._perBlankChoice) return Array.isArray(sess.selectedPerBlank) ? sess.selectedPerBlank.slice() : undefined;
  if (isManualMultiBlank(card)) return Array.isArray(sess.blankInputs) ? sess.blankInputs.slice() : new Array(fillBlankCount(card)).fill('');
  if (card.type==='multipleChoice' || card._multiSelect) return Array.isArray(sess.selectedOptionIdxs) ? sess.selectedOptionIdxs.slice() : [];
  if ((card.type==='singleChoice' || card.type==='reading' || card._dynamicChoice)) return sess.selectedOptionIdx;
  if (card.type==='trueFalse') return sess.selectedTF;
  return sess.userTextAnswer || '';
}
function hasMeaningfulDraft(card, draft){
  if (draft===undefined || draft===null) return false;
  if (Array.isArray(draft)) return card && card._perBlankChoice ? draft.some(v=>v!=null) : draft.length>0;
  if (typeof draft==='string') return draft.length>0;
  return true;
}
function saveCurrentDraftAnswer(sess, card){
  if (!sess || !card || sess.mode==='flashcard') return;
  const draft = currentDraftAnswer(sess, card);
  if (hasMeaningfulDraft(card, draft)) stashAnswerForCard(sess, card, draft);
}
function prepareCardState(sess, card){
  resetAnswerStateForCard(sess, card);
  if (sess.mode==='test') restoreAnswerForCard(sess, card);
  applySelfGradeReviewState(sess, card);
}
function restoreAnswerForCard(sess, card){
  const saved = (sess.answersByUid||{})[card.uid];
  resetAnswerStateForCard(sess, card);
  if (saved===undefined) return;
  if (card._perBlankChoice) sess.selectedPerBlank = Array.isArray(saved) ? saved.slice() : sess.selectedPerBlank;
  else if (isManualMultiBlank(card)) sess.blankInputs = Array.isArray(saved) ? saved.slice() : new Array(fillBlankCount(card)).fill('');
  else if (card.type==='multipleChoice' || card._multiSelect) sess.selectedOptionIdxs = Array.isArray(saved) ? saved.slice() : [];
  else if ((card.type==='singleChoice' || card.type==='reading' || card._dynamicChoice)) sess.selectedOptionIdx = saved;
  else if (card.type==='trueFalse') sess.selectedTF = saved;
  else sess.userTextAnswer = saved || '';
}
function submitObjectiveAnswer(userInput){
  const sess = App.session;
  if (cardInteractionLocked(sess)) return;
  if (sess.mode==='test'){
    const card = sess.queue[0];
    stashAnswerForCard(sess, card, userInput);
    const g = gradeObjective(card, userInput);
    recordResult(card, g);
    completeCurrentCard({ requeue:false });
  } else {
    submitLearnObjective(userInput);
  }
}
function submitLearnObjective(userInput){
  const sess = App.session, card = sess.queue[0];
  if (cardInteractionLocked(sess)) return;
  const g = gradeObjective(card, userInput);
  recordResult(card, g);
  sess.feedbackFlash = g.isCorrect ? 'good' : 'bad';
  sess.revealed = true;
  sess.lastUserInput = userInput;
  sess.lastGradeCorrect = g.isCorrect;
  const requeueNeeded = !g.isCorrect && (sess.requeueCounts[card.uid]||0) < 1;
  sess.pendingCompletion = { requeue:requeueNeeded, requeueDelay:3, dueAt:Date.now()+(g.isCorrect ? 750 : 1150) };
  persistActiveSession();
  render();
  flashFeedback(g.isCorrect ? 'good' : 'bad');
}
function submitLearnSubjective(ratingKey){
  const sess = App.session, card = sess.queue[0];
  if (cardInteractionLocked(sess)) return;
  const g = gradeSubjective(card, sess.userTextAnswer, ratingKey);
  recordResult(card, g);
  const requeueNeeded = g.pct<80 && (sess.requeueCounts[card.uid]||0) < 1;
  if (requeueNeeded) sess.requeueCounts[card.uid] = (sess.requeueCounts[card.uid]||0)+1;
  completeCurrentCard({ requeue:requeueNeeded, requeueDelay:3 });
}
function beginManualSelfEval(){
  const sess = App.session, card = sess && sess.queue[0];
  if (!sess || !card || cardInteractionLocked(sess)) return;
  sess.manualSelfEval = true;
  sess.revealed = true;
  sess.selfGradeSelection = null;
  sess.selfGradeReviewing = false;
  persistActiveSession();
  render();
}
function chooseManualSelfRating(ratingKey){
  const sess = App.session;
  if (!sess || cardInteractionLocked(sess)) return;
  if (sess.selfGradeReviewing){
    sess.selfGradeSelection = ratingKey;
    persistActiveSession();
    render();
    return;
  }
  submitManualSelfRating(ratingKey);
}
function submitManualSelfRating(ratingKey){
  const sess = App.session, card = sess && sess.queue[0];
  if (!sess || !card || cardInteractionLocked(sess)) return;
  ratingKey = ratingKey || sess.selfGradeSelection;
  if (!ratingKey) return;
  const points = Number(App.settings.points[card.type])||0;
  const pct = selfGradePct(ratingKey);
  const g = {
    pct,
    ratingKey,
    scoreEarned:selfGradeScore(points, ratingKey),
    maxScore:points,
    userAnswerDisplay:fillAnswerDisplay(manualInputForCard(sess, card)),
    correctAnswerDisplay:referenceForManualCard(card)
  };
  recordResult(card, g);
  completeCurrentCard({ requeue:false });
}
function submitEssayAnswer(){
  const sess = App.session, card = sess.queue[0];
  if (cardInteractionLocked(sess)) return;
  if (sess.mode==='test'){
    stashAnswerForCard(sess, card, sess.userTextAnswer);
    if (manualTextMatchesReference(sess.userTextAnswer, card.reference)) recordResult(card, gradeSubjectiveExact(card, sess.userTextAnswer));
    else recordPendingSubjective(card, sess.userTextAnswer);
    completeCurrentCard({ requeue:false });
  } else {
    sess.revealed = true;
    persistActiveSession();
    render();
  }
}
async function exitSessionNow(){
  const sess = App.session;
  if (!sess){ App.view='setup'; render(); return; }
  if (sess._pendingTimer) clearTimeout(sess._pendingTimer);
  if (sess.baseSrs) App.srs = Utils.deepClone(sess.baseSrs);
  const hasAnswered = sess.results.some(r=>r.graded!==false);
  const partial = hasAnswered ? buildRecordFromSession(sess, {partial:true, id:Utils.uid('exit')}) : null;
  await clearActiveSessionDraft();
  App.session = null;
  if (partial && partial.totalQuestions>0){
    App.lastReport = partial;
    App.view = 'report';
  } else {
    App.view = 'setup';
  }
  render();
}
function confirmExitSession(){
  const sess = App.session;
  if (!sess){ App.view='setup'; render(); return; }
  confirmModal(
    '退出本轮测试？',
    '本轮未完成，退出后不会保存进度，也不会计入统计；已作答内容仅用于显示本次临时结果。',
    exitSessionNow,
    { danger:true, confirmLabel:'退出' }
  );
}

/* ============================================================
   §14. 视图：主观题自评（测试模式统一判分阶段）
   ============================================================ */
function renderGradingView(container){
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

/* ============================================================
   §15. 全局键盘快捷键
   ============================================================ */
function handleGlobalKeydown(e){
  if (document.getElementById('modal-overlay')){
    if (e.key==='Escape'){ e.preventDefault(); closeModal(); }
    return;
  }
  if (App.view==='grading'){
    if (['1','2','3','4'].includes(e.key)){
      const map={'1':'again','2':'hard','3':'good','4':'easy'};
      const btn = document.querySelector(`[data-sg="${map[e.key]}"]`);
      if (btn){ e.preventDefault(); btn.click(); }
    }
    return;
  }
  if (App.view!=='quiz') return;
  const sess = App.session;
  if (!sess) return;
  const card = sess.queue[0];
  if (!card) return;
  const activeTag = document.activeElement && document.activeElement.tagName;
  const inTextField = activeTag==='INPUT' || activeTag==='TEXTAREA';
  const currentAnswered = hasSessionResultForCard(sess, card);

  // The annotation face is not a self-rating page; disable navigation and rating shortcuts everywhere on it.
  if (sess.annotationOpen && e.key !== 'Escape') return;

  if (e.key==='Escape'){ e.preventDefault(); confirmExitSession(); return; }
  if (e.key==='ArrowLeft' && sess.mode==='test' && sess.answeredStack && sess.answeredStack.length && (!inTextField || currentAnswered)){
    e.preventDefault(); goToPreviousQuestion(); return;
  }
  if (e.key==='ArrowRight' && sess.mode==='test' && currentAnswered){
    e.preventDefault(); goToNextAnsweredQuestion(); return;
  }

  // Never let quiz self-rating shortcuts consume digits typed into annotation/answer fields.
  if (inTextField) return;

  if (sess.mode==='flashcard'){
    if (!sess.revealed){ if (e.key===' '){ e.preventDefault(); flipCurrentCard(); } return; }
    if (['1','2','3','4'].includes(e.key)){
      e.preventDefault();
      submitFlashcardRating({'1':'again','2':'hard','3':'good','4':'easy'}[e.key]);
    }
    return;
  }
  if (sess.revealed){
    if (sess.manualSelfEval && ['1','2','3','4'].includes(e.key)){
      e.preventDefault();
      chooseManualSelfRating({'1':'again','2':'hard','3':'good','4':'easy'}[e.key]);
    } else if (sess.manualSelfEval && e.key==='Enter' && sess.selfGradeReviewing && sess.selfGradeSelection){
      e.preventDefault();
      submitManualSelfRating(sess.selfGradeSelection);
    } else if ((card.type==='shortAnswer'||card.type==='essay') && ['1','2','3','4'].includes(e.key)){
      e.preventDefault();
      submitLearnSubjective({'1':'again','2':'hard','3':'good','4':'easy'}[e.key]);
    }
    return;
  }
  if (inTextField) return; // 交给输入框自身的 keydown 处理 Enter / Shift+Enter
  if (card._perBlankChoice){
    const active = Utils.clamp(sess.activeBlankIdx||0, 0, card._blankOptions.length-1);
    const idx = +e.key-1;
    if (e.key>='1' && e.key<='8' && idx<(card._blankOptions[active]||[]).length){
      e.preventDefault();
      choosePerBlankOption(idx);
    } else if (e.key==='Enter' && (sess.selectedPerBlank||[]).every(v=>v!=null)){
      e.preventDefault();
      submitObjectiveAnswer(sess.selectedPerBlank.slice());
    }
  } else if (card.type==='multipleChoice' || card._multiSelect){
    const idx = +e.key-1;
    if (e.key>='1' && e.key<='8' && idx<card.options.length){
      e.preventDefault();
      sess.selectedOptionIdxs = sess.selectedOptionIdxs || [];
      const pos = sess.selectedOptionIdxs.indexOf(idx);
      if (pos>=0) sess.selectedOptionIdxs.splice(pos,1); else sess.selectedOptionIdxs.push(idx);
      updateMultiSelectUI();
      persistActiveSession();
    } else if (e.key==='Enter' && (sess.selectedOptionIdxs||[]).length){ e.preventDefault(); submitObjectiveAnswer(sess.selectedOptionIdxs); }
  } else if ((card.type==='singleChoice' || card.type==='reading' || card._dynamicChoice)){
    if (['1','2','3','4'].includes(e.key)){
      const idx = +e.key-1;
      if (idx<card.options.length){ e.preventDefault(); sess.selectedOptionIdx=idx; updateOptionSelectionUI(); persistActiveSession(); }
    } else if (e.key==='Enter' && sess.selectedOptionIdx!=null){ e.preventDefault(); submitObjectiveAnswer(sess.selectedOptionIdx); }
  } else if (card.type==='trueFalse'){
    if (e.key==='1'){ e.preventDefault(); sess.selectedTF=true; updateTFSelectionUI(); persistActiveSession(); }
    else if (e.key==='2'){ e.preventDefault(); sess.selectedTF=false; updateTFSelectionUI(); persistActiveSession(); }
    else if (e.key==='Enter' && sess.selectedTF!=null){ e.preventDefault(); submitObjectiveAnswer(sess.selectedTF); }
  }
}
document.addEventListener('keydown', handleGlobalKeydown);
setupMobileViewSwipe();

/* ============================================================
   §16. 视图：结果报告
   ============================================================ */
/* ============================================================
   §15b. 视图：浏览整卷（原始顺序，侧栏导航）
   ============================================================ */
function hasRelatedNotesForDeck(deck){
  if(!deck||!App.notesPackage) return false;
  return App.notesPackage.deckId===deck.id || (App.notesPackage.sections||[]).some(section=>section.sourceDeckId===deck.id || (section.articles||[]).some(article=>(deck.questions||[]).some(q=>noteArticleMatchesQuestion(article,q))));
}
function renderBrowseView(container){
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
function renderPreviewSidebar(grouped, idPrefix, opts={}){
  const detailMap = opts.detailMap || null;
  const statusLegend = detailMap ? (()=>{
    const present = new Set();
    grouped.forEach(g=>{
      const entries = g.questions ? g.questions.map(q=>({question:q})) : g.items;
      entries.forEach(entry=>{
        const q = entry.question;
        const d = q ? detailMap.get(q.uid) : null;
        if (!d){
          present.add('empty');
          return;
        }
        present.add(previewDetailState(d, opts.mode).navStatus);
      });
    });
    const items = opts.mode==='flashcard'
      ? [['no','未掌握'],['mid','部分掌握'],['good','基本掌握'],['ok','完全掌握']]
      : [['ok','正确'],['mid','部分正确'],['good','基本正确'],['no','错误'],['unanswered','未作答']];
    const html = items.filter(([key])=>present.has(key)).map(([key,label])=>`<span><i class="status-${key}"></i>${label}</span>`).join('');
    return html ? `<div class="sidebar-legend">${html}</div>` : '';
  })() : '';
  const body = grouped.map(g=>{
    const entries = g.questions ? g.questions.map(q=>({question:q})) : g.items;
    let lastChapter = null;
    const cells = entries.map((entry,i)=>{
      const q = entry.question;
      const d = detailMap ? detailMap.get(q.uid) : null;
      let statusClass = '';
      if (detailMap){
        const heatStatus = d ? previewDetailState(d, opts.mode).navStatus : 'empty';
        statusClass = ` status-${['ok','good','mid','no','empty','unanswered'].includes(heatStatus)?heatStatus:'no'}`;
      }
      const chapter = opts.showChapters ? (q.chapter || (entry.detail && entry.detail.chapter) || (d && d.chapter) || '') : '';
      const chapterLabel = chapter && chapter!==lastChapter ? `<div class="nav-chapter-label">${Utils.escapeHtml(chapter)}</div>` : '';
      if (chapter) lastChapter = chapter;
      const navNumber = Number.isInteger(entry.navNumber) ? entry.navNumber : i+1;
      return `${chapterLabel}<a href="#${idPrefix}-${q.uid}" class="nav-cell${statusClass}" data-jump="${Utils.escapeHtml(q.uid)}" title="${Utils.escapeHtml(q.question.slice(0,30))}"><span class="nav-cell-num">${navNumber}</span></a>`;
    }).join('');
    return `<h5>${g.type==='paper'?'整卷':QuestionTypes[g.type].label} (${entries.length})</h5><div class="nav-grid">${cells}</div>`;
  }).join('');
  return statusLegend + body;
}
function buildBrowseSidebarGroups(questions){
  if (!questions.length) return [];
  const typeRank = new Map([['singleChoice',0],['multipleChoice',1],['trueFalse',2]]);
  let previousRank = -1;
  for (const q of questions){
    const rank = typeRank.get(q.type);
    if (rank===undefined || rank<previousRank) return [{type:'paper',questions}];
    previousRank = rank;
  }
  const groups = [];
  for (const type of ['singleChoice','multipleChoice','trueFalse']){
    const items = [];
    questions.forEach((question,index)=>{ if(question.type===type) items.push({question,navNumber:index+1}); });
    if(items.length) groups.push({type,items});
  }
  return groups;
}
function flashcardHeatStatus(detail){
  if (!detail) return 'empty';
  let pct = typeof detail.pct==='number' ? detail.pct : null;
  if (pct==null && Number(detail.maxScore)>0) pct = (Number(detail.scoreEarned)||0) / Number(detail.maxScore) * 100;
  if (pct==null) return detail.status || 'empty';
  if (pct>=99.5) return 'ok';
  if (pct>=80) return 'good';
  if (pct>=50) return 'mid';
  return 'no';
}
function normalizedPreviewStatus(status){
  return ['ok','good','mid','no','unanswered','empty'].includes(status) ? status : 'no';
}
function previewDetailState(detail, mode){
  if (!detail) return { cardStatus:'empty', navStatus:'empty', badges:['empty'] };
  const gradedStatus = normalizedPreviewStatus(mode==='flashcard' ? flashcardHeatStatus(detail) : detail.status);
  const unanswered = !!detail.unanswered;
  if (unanswered && detail.ratingKey){
    return { cardStatus:gradedStatus, navStatus:gradedStatus, badges:['unanswered', gradedStatus] };
  }
  if (unanswered){
    return { cardStatus:'no', navStatus:'unanswered', badges:['unanswered', 'no'] };
  }
  return { cardStatus:gradedStatus, navStatus:gradedStatus, badges:[gradedStatus] };
}
function previewStatusLabel(status, mode){
  if (mode==='flashcard'){
    return ({ok:'完全掌握', good:'基本掌握', mid:'部分掌握', no:'未掌握', unanswered:'未作答', empty:'未学习'}[status] || '未掌握');
  }
  return ({ok:'正确', good:'基本正确', mid:'部分正确', no:'错误', unanswered:'未作答', empty:'未作答'}[status] || '错误');
}
function fmtFixed2(n){
  const num = Number(n);
  if (!Number.isFinite(num)) return '0.00';
  return (Math.round((num + Number.EPSILON)*100)/100).toFixed(2);
}
function detailScoreText(detail){
  if (!detail) return '';
  const forceFixed = detail.blankTotal>1 && detail.blankCorrectCount>0 && detail.blankCorrectCount<detail.blankTotal;
  const earned = forceFixed ? fmtFixed2(detail.scoreEarned) : Utils.fmtScore(detail.scoreEarned);
  return `${earned}/${Utils.fmtScore(detail.maxScore)}`;
}
function renderInlineFillQuestion(q, showAns){
  let i = 0;
  const answers = q.answers || [];
  const renderText = text=>String(text||'').split(/_{2,}/g).map((part,index)=>{
    if(index===0) return renderQuestionFormula(part);
    const ans = answers[i] != null ? answers[i] : answers[answers.length-1]; i++;
    const blank=!showAns ? '<span class="browse-blank-line" aria-hidden="true"></span>' : `<span class="browse-inline-answer">${Utils.escapeHtml(String(ans||''))}</span>`;
    return blank + renderQuestionFormula(part);
  }).join('');
  if (Array.isArray(q.content) && q.content.length){
    return normalizeContent(q.content).map(block=>{
      if (block.type==='text') return renderText(block.text);
      // V2题库把填空位作为独立 block；整卷预览必须在这里补回答案或空线。
      if (block.type==='blank'){
        const ans = answers[i] != null ? answers[i] : answers[answers.length-1];
        i++;
        return !showAns
          ? '<span class="browse-blank-line" aria-hidden="true"></span>'
          : `<span class="browse-inline-answer">${renderQuestionFormula(String(ans||''))}</span>`;
      }
      return renderRichContent([block], App.deck&&App.deck.assets);
    }).join('');
  }
  return renderText(q.question);
}
function userAnswerParts(detail){
  if (!detail || !detail.userAnswer) return [];
  return String(detail.userAnswer).split(/[、/]/).map(s=>s.trim()).filter(Boolean);
}
function previewAnnotationEditorKey(uid){ return `${App.deck?.id||''}:${uid}`; }
function capturePreviewAnnotationEditors(){
  if (App.view!=='browse') return;
  const state={};
  document.querySelectorAll('[data-preview-annotation-slot]').forEach(slot=>{
    const uid=slot.dataset.previewAnnotationSlot, input=slot.querySelector('[data-preview-annotation-input]');
    if (!uid || !input) return;
    state[previewAnnotationEditorKey(uid)]={editing:slot.classList.contains('editing'), value:input.value};
    if (document.activeElement===input) App.restorePreviewAnnotationFocus=uid;
  });
  App.previewAnnotationEditors=state;
}
function renderPreviewQuestion(q, num, opts={}){
  const showAns = !!opts.showAns;
  const detail = opts.detail || null;
  const idPrefix = opts.idPrefix || 'bq';
  const deckId = opts.deckId || App.deck?.id;
  const annotation = getCardAnnotation(q.uid, opts.deckId || App.deck?.id).trim();
  const editorState = App.previewAnnotationEditors?.[previewAnnotationEditorKey(q.uid)];
  const editorValue = editorState?.editing && typeof editorState.value==='string' ? editorState.value : annotation;
  const detailState = previewDetailState(detail, opts.mode);
  const status = detail ? detailState.cardStatus : '';
  const starred = App.deck && isInNotebook('review', q.uid, App.deck.id);
  const wrong = App.deck && isInNotebook('wrong', q.uid, App.deck.id);
  const previewNumber=Number(String(q.rawId??'').match(/\d+/)?.[0])||num;
  const actions = opts.actions ? `<div class="preview-actions">
    ${wrong ? `<button type="button" class="mini-remove-btn" data-wrong-remove="${Utils.escapeHtml(q.uid)}">移出错题本</button>` : ''}
    <button type="button" class="preview-annotation-btn ${annotation?'on':''}" data-preview-annotation="${q.uid}" title="${annotation?'编辑注释':'添加注释'}" aria-label="${annotation?'编辑注释':'添加注释'}"><span class="icon-symbol">${annotation?'􀌳':'􀌲'}</span></button>
    <button type="button" class="bookmark-btn ${starred?'on':''}" data-review-toggle="${q.uid}" title="${starred?'移出复习本':'加入复习本'}" aria-label="${starred?'移出复习本':'加入复习本'}" aria-pressed="${starred?'true':'false'}"><span class="icon-symbol">${starred?'★':'☆'}</span></button>
  </div>` : '';
  let bodyHtml = '';
  if (((q.type==='singleChoice' || q.type==='reading' || q.type==='multipleChoice')) && Array.isArray(q.options)){
    const parts = userAnswerParts(detail);
    bodyHtml = `<div class="browse-q-opts">` + q.options.map((o,i)=>{
      const userPicked = parts.includes(o.text);
      const cls = `${showAns && o.correct?'is-correct':''} ${detail && userPicked && !o.correct?'is-wrong':''} ${detail && userPicked?'is-picked':''}`;
      return `<div class="opt-row ${cls}"><span>${String.fromCharCode(65+i)}.</span> ${renderOptionContent(o)}${showAns && o.correct?' <span class="icon-symbol">✓</span>':''}${detail && userPicked?' · 你的选择':''}</div>`;
    }).join('') + `</div>`;
  } else if (q.type==='trueFalse'){
    const choices = [true,false].map(v=>{
      const correct = showAns && q.answer===v;
      const picked = detail && detail.userAnswer===(v?'对':'错');
      return `<div class="tf-mini ${correct?'is-correct':''} ${picked&&!correct?'is-wrong':''} ${picked?'is-picked':''}">${v?'对':'错'}${correct?' <span class="icon-symbol">✓</span>':''}${picked?' · 你的选择':''}</div>`;
    }).join('');
    bodyHtml = `<div class="tf-mini-row">${choices}</div>${showAns ? `<div class="browse-answer">正确答案：${q.answer ? '对' : '错'}</div>` : ''}`;
  } else if (q.type==='fillInTheBlank'){
    if (detail) bodyHtml = `<div class="preview-user-line ${status==='ok'?'ok':(status==='mid'?'mid':(status==='good'?'good':(status==='unanswered'?'unanswered':'no')))}">你的答案：${renderFillAnswerPartsHtml(detail.userAnswer||'（未作答）', q.answers)}</div>`;
  } else if (q.type==='shortAnswer' || q.type==='essay'){
    if (detail) bodyHtml = `<div class="preview-user-line ${status==='ok'?'ok':(status==='mid'?'mid':(status==='good'?'good':'no'))}">你的答案：${Utils.escapeHtml(detail.userAnswer || '（未作答）')}</div>`;
    if (showAns) bodyHtml += `<div class="browse-answer">${Utils.escapeHtml(plainAnswer(q.reference || q.answer || (detail&&detail.correctAnswer) || ''))}</div>`;
  } else if (showAns){
    bodyHtml = `<div class="browse-answer">${Utils.escapeHtml(plainAnswer(q.reference || q.answer || (detail&&detail.correctAnswer) || ''))}</div>`;
  }
  if (!bodyHtml && showAns && detail && detail.correctAnswer){
    bodyHtml = `<div class="browse-answer">${Utils.escapeHtml(plainAnswer(detail.correctAnswer))}</div>`;
  }
  const annotationHtml = opts.actions ? `<div class="preview-annotation-slot ${annotation?'has-note':''} ${editorState?.editing?'editing':''}" data-preview-annotation-slot="${q.uid}">
    <div class="question-annotation"><span class="question-annotation-label">我的注释：</span><span class="question-annotation-quote">“</span><strong class="question-annotation-text">${Utils.escapeHtml(annotation).replace(/\n/g,'<br>')}</strong><span class="question-annotation-quote">”</span></div>
    <textarea class="preview-annotation-input" data-preview-annotation-input="${q.uid}" placeholder="记录理解、疑问或复习提示…">${Utils.escapeHtml(editorValue)}</textarea>
  </div>` : (annotation ? `<div class="question-annotation"><span class="question-annotation-label">我的注释：</span><span class="question-annotation-quote">“</span><strong class="question-annotation-text">${Utils.escapeHtml(annotation).replace(/\n/g,'<br>')}</strong><span class="question-annotation-quote">”</span></div>` : '');
  const qText = q.type==='fillInTheBlank' ? renderInlineFillQuestion(q, showAns) : (q.content ? renderRichContent(q.content, App.deck&&App.deck.assets) : renderQuestionFormula(q.question));
  const readingHtml = q.type==='reading' && q.readingArticle && !opts.readingArticleShown ? `<div class=\"reading-article\">${renderQuestionFormula(q.readingArticle)}</div>` : '';
  const statusBadge = detail ? detailState.badges.map(s=>`<span class="preview-status ${s}">${previewStatusLabel(s, opts.mode)}</span>`).join('') : '';
  return `<div class="browse-q ${detail?'with-status status-'+status:''}" id="${idPrefix}-${q.uid}">
    <div class="preview-q-head">
      <div class="browse-q-text">${readingHtml}<span class="browse-q-num">${previewNumber}.</span>${qText}${q.type==='reading'?actions:''}</div>
      ${q.type==='reading'?'':actions}
    </div>
    <div class="preview-meta">
      ${q.chapter ? `<span class="chapter-pill">${Utils.escapeHtml(q.chapter)}</span>` : ''}
      ${statusBadge}
      ${detail ? `<span class="preview-score">${detailScoreText(detail)} 分</span>` : ''}
    </div>
      ${bodyHtml}
    ${annotationHtml}
  </div>`;
}
function bindPreviewQuestionActions(container){
  container.querySelectorAll('[data-review-toggle]').forEach(btn=>btn.onclick=()=>toggleReviewBook(btn.dataset.reviewToggle));
  container.querySelectorAll('[data-wrong-remove]').forEach(btn=>btn.onclick=()=>removeFromNotebook('wrong', btn.dataset.wrongRemove, {toast:true}));
  container.querySelectorAll('[data-preview-annotation]').forEach(btn=>btn.onclick=async ()=>{
    const slot=container.querySelector(`[data-preview-annotation-slot="${btn.dataset.previewAnnotation}"]`);
    if (!slot) return;
    // One editing surface at a time: save and close any other question's editor first.
    for (const other of [...container.querySelectorAll('[data-preview-annotation-slot].editing')]){
      if (other===slot) continue;
      const otherInput=other.querySelector('[data-preview-annotation-input]');
      const otherUid=otherInput?.dataset.previewAnnotationInput;
      if (!otherUid) continue;
      const otherText=otherInput.value.trim();
      await saveCardAnnotation(otherUid, otherText);
      other.classList.remove('editing');
      other.classList.toggle('has-note', Boolean(otherText));
      App.previewAnnotationEditors[previewAnnotationEditorKey(otherUid)]={editing:false,value:otherInput.value};
      const otherDisplay=other.querySelector('.question-annotation-text');
      if (otherDisplay) otherDisplay.innerHTML=Utils.escapeHtml(otherText).replace(/\n/g,'<br>');
      const otherButton=container.querySelector(`[data-preview-annotation="${otherUid}"]`);
      if (otherButton){ otherButton.classList.toggle('on',Boolean(otherText)); otherButton.title=otherText?'编辑注释':'添加注释'; otherButton.setAttribute('aria-label',otherButton.title); const otherIcon=otherButton.querySelector('.icon-symbol'); if(otherIcon) otherIcon.textContent=otherText?'􀌳':'􀌲'; }
    }
    const editing=slot.classList.toggle('editing');
    const input=slot.querySelector('[data-preview-annotation-input]');
    if (editing && input) input.value=getCardAnnotation(btn.dataset.previewAnnotation).trim();
    App.previewAnnotationEditors[previewAnnotationEditorKey(btn.dataset.previewAnnotation)]={editing,value:input?.value||''};
    if (editing) input?.focus();
  });
  container.querySelectorAll('[data-preview-annotation-input]').forEach(input=>input.addEventListener('input', async ()=>{
    const uid=input.dataset.previewAnnotationInput, slot=input.closest('[data-preview-annotation-slot]');
    const text=input.value.trim();
    App.previewAnnotationEditors[previewAnnotationEditorKey(uid)]={editing:!!slot?.classList.contains('editing'),value:input.value};
    await saveCardAnnotation(uid, text);
    if (!slot) return;
    slot.classList.toggle('has-note', Boolean(text));
    const display=slot.querySelector('.question-annotation-text');
    if (display) display.innerHTML=Utils.escapeHtml(text).replace(/\n/g,'<br>');
    const button=container.querySelector(`[data-preview-annotation="${uid}"]`);
    if (button){ button.classList.toggle('on',Boolean(text)); button.title=text?'编辑注释':'添加注释'; button.setAttribute('aria-label',button.title); const icon=button.querySelector('.icon-symbol'); if(icon) icon.textContent=text?'􀌳':'􀌲'; }
  }));
  container.addEventListener('click', async e=>{
    if (e.target.closest('[data-preview-annotation-input]') || e.target.closest('[data-preview-annotation]')) return;
    const editingSlots=[...container.querySelectorAll('[data-preview-annotation-slot].editing')];
    for (const slot of editingSlots){
      const input=slot.querySelector('[data-preview-annotation-input]');
      const uid=input?.dataset.previewAnnotationInput;
      if (!uid) continue;
      const text=input.value.trim();
      await saveCardAnnotation(uid, text);
      slot.classList.remove('editing');
      slot.classList.toggle('has-note', Boolean(text));
      App.previewAnnotationEditors[previewAnnotationEditorKey(uid)]={editing:false,value:input.value};
      const display=slot.querySelector('.question-annotation-text');
      if (display) display.innerHTML=Utils.escapeHtml(text).replace(/\n/g,'<br>');
      const button=container.querySelector(`[data-preview-annotation="${uid}"]`);
      if (button){ button.classList.toggle('on',Boolean(text)); button.title=text?'编辑注释':'添加注释'; button.setAttribute('aria-label',button.title); const icon=button.querySelector('.icon-symbol'); if(icon) icon.textContent=text?'􀌳':'􀌲'; }
    }
  });
  if (App.restorePreviewAnnotationFocus){
    const input=container.querySelector(`[data-preview-annotation-input="${App.restorePreviewAnnotationFocus}"]`);
    if (input){ requestAnimationFrame(()=>{ input.focus(); input.setSelectionRange(input.value.length,input.value.length); }); }
    App.restorePreviewAnnotationFocus='';
  }
}
function setupBrowseScrollSpy(container, idPrefix='bq'){
  const cells = container.querySelectorAll('[data-jump]');
  const targets = [...container.querySelectorAll('.browse-q')];
  if (!('IntersectionObserver' in window) || !targets.length) return;
  const obs = new IntersectionObserver((entries)=>{
    entries.forEach(entry=>{
      if (entry.isIntersecting){
        const uid = entry.target.id.replace(idPrefix+'-','');
        cells.forEach(c=>c.classList.toggle('active', c.dataset.jump===uid));
      }
    });
  }, { rootMargin:'-15% 0px -70% 0px' });
  targets.forEach(t=>obs.observe(t));
}


function renderReportView(container){
  const r = App.lastReport;
  if (!r){ App.view='setup'; render(); return; }
  container.className = 'view-pad fade-in';

  const typeBreakdownHtml = buildTypeBarChart(
    TYPE_ORDER.filter(t=>r.byType[t] && r.byType[t].total>0)
      .map(t=>({ type:t, pct: r.byType[t].maxScore>0 ? Math.round((r.byType[t].score/r.byType[t].maxScore)*100) : 0, sub:`${Utils.fmtScore(r.byType[t].score)}/${Utils.fmtScore(r.byType[t].maxScore)}分` }))
  );

  const snapshotMap = new Map((r.questionSnapshots || []).map(q=>[q.uid, q]));
  const qaListHtml = r.details.map((d,i)=>{
    const snapshot = snapshotMap.get(d.uid);
    const userAnswerHtml = d.type==='fillInTheBlank'
      ? renderFillAnswerPartsHtml(d.userAnswer, snapshot && snapshot.answers)
      : Utils.escapeHtml(plainAnswer(d.userAnswer) || '（未作答）');
    const statusIcon = (d.status==='mid' || d.status==='good') ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12"></path></svg>' : {ok:'<span class="icon-symbol">✓</span>',no:'<span class="icon-symbol">✗</span>'}[d.status];
    const annotation = getCardAnnotation(d.uid, r.deckId).trim();
    const annotationHtml = annotation ? `<div class="row question-annotation-row"><div class="k">我的注释</div><div class="v question-annotation-text"><strong>“${Utils.escapeHtml(annotation).replace(/\n/g,'<br>')}”</strong></div></div>` : '';
    return `<div class="qa-item" data-qa="${i}">
      <div class="qa-head" tabindex="0" role="button" aria-expanded="false">
        <div class="qa-status ${d.status}">${statusIcon}</div>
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
function animateScoreCounter(target){
  const el = document.getElementById('score-counter');
  if (!el) return;
  const dur=700, start=performance.now();
  function step(now){
    const p = Utils.clamp((now-start)/dur,0,1);
    const eased = 1-Math.pow(1-p,3);
    el.textContent = Utils.fmtScore(target*eased);
    if (p<1) requestAnimationFrame(step); else el.textContent = Utils.fmtScore(target);
  }
  requestAnimationFrame(step);
}
function buildTypeBarChart(items){
  if (!items.length) return `<div class="chart-empty">暂无数据</div>`;
  return `<div class="type-breakdown">` + items.map(a=>`
    <div class="tb-row">
      <div class="tb-label">${QuestionTypes[a.type].label}</div>
      <div class="tb-bar-track"><div class="tb-bar-fill" style="width:${a.pct}%"></div></div>
      <div class="tb-pct">${a.sub||(a.pct+'%')}</div>
    </div>`).join('') + `</div>`;
}
function buildSparkline(values){
  if (!values.length) return `<div class="chart-empty">还没有学习记录</div>`;
  const mobileChart = isMobileViewport();
  const mobileH = 168;
  const w=600,h=mobileChart?mobileH:150,padL=58,padR=8,padY=mobileChart?24:22;
  const cssWidthPx = Math.max(260, Math.round((Math.max(1, values.length-1) * 42) + 148));
  const n=values.length, stepX = n>1 ? (w-padL-padR)/(n-1) : 0;
  const points = values.map((v,i)=>[ padL+i*stepX, padY+(1-Utils.clamp(v,0,100)/100)*(h-2*padY) ]);
  const pathD = points.map((p,i)=>(i===0?'M':'L')+p[0].toFixed(1)+','+p[1].toFixed(1)).join(' ');
  const areaD = pathD+` L${points[points.length-1][0].toFixed(1)},${h-padY} L${points[0][0].toFixed(1)},${h-padY} Z`;
  const dots = points.map(p=>`<circle class="sparkline-dot" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3.5" fill="var(--accent)"/>`).join('');
  const gridLines = [0,50,100].map(v=>{
    const y=padY+(1-v/100)*(h-2*padY);
    return `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${w-padR}" y2="${y.toFixed(1)}" stroke="var(--border-soft)" stroke-width="1"/><text x="4" y="${(y+(mobileChart?7:4)).toFixed(1)}" font-size="${mobileChart?20:12}" fill="var(--text-faint)">${v}</text>`;
  }).join('');
  const heightStyle = mobileChart ? '' : 'height:auto;';
  return `<div class="sparkline-scroll"><svg class="sparkline-chart" viewBox="0 0 ${w} ${h}" style="width:max(100%, ${cssWidthPx}px);min-width:100%;aspect-ratio:${w}/${h};${heightStyle}overflow:visible;display:block;">
    ${gridLines}
    <path d="${areaD}" fill="var(--accent-glow)" stroke="none"/>
    <path class="sparkline-line" d="${pathD}" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
    ${dots}
  </svg></div>`;
}
function aggregateByType(sessions){
  const agg = {}; TYPE_ORDER.forEach(t=>agg[t]={score:0,maxScore:0});
  sessions.forEach(s=>TYPE_ORDER.forEach(t=>{ const b=s.byType&&s.byType[t]; if(b){ agg[t].score+=b.score; agg[t].maxScore+=b.maxScore; } }));
  return TYPE_ORDER.filter(t=>agg[t].maxScore>0).map(t=>({ type:t, pct:Math.round((agg[t].score/agg[t].maxScore)*100) }));
}
function findSessionRecord(id){
  return (App.progress.sessions||[]).find(s=>s.id===id) || (App.lastReport && App.lastReport.id===id ? App.lastReport : null);
}
function questionFromRecord(record, uid, detail){
  const snap = (record.questionSnapshots||[]).find(q=>q.uid===uid);
  if (snap) return Object.assign({}, snap, { chapter:snap.chapter || (detail&&detail.chapter) || '', _sourceOrder:snap.rawOrder });
  if (App.deck && App.deck.id===record.deckId){
    const q = findDeckQuestion(uid);
    if (q) return Object.assign({}, q, { chapter:q.chapter || (detail&&detail.chapter) || '' });
  }
  if (detail){
    return {
      uid:detail.uid, type:detail.type, chapter:detail.chapter||'', question:detail.question,
      objective:QuestionTypes[detail.type] ? QuestionTypes[detail.type].objective : true,
      reference:detail.correctAnswer,
      answers:detail.type==='fillInTheBlank' ? [detail.correctAnswer] : undefined
    };
  }
  return null;
}
function recordQuestionList(record){
  const detailMap = new Map((record.details||[]).map(d=>[d.uid,d]));
  const uids = (record.paperUids&&record.paperUids.length) ? record.paperUids : (record.details||[]).map(d=>d.uid);
  return uids.map(uid=>{
    const detail = detailMap.get(uid);
    const question = questionFromRecord(record, uid, detail);
    return question ? { question, detail:detail||null } : null;
  }).filter(Boolean);
}
function renderRecordDetailView(container){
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

function dataManagementHtml(){
  return `<div class="section-title" style="margin-top:26px;">数据管理<span class="line"></span></div>
    <div class="panel">
      <p class="muted" style="font-size:12.5px;margin:0 0 12px;">当前存储方式：${Store.backend()==='cloud'?'Claude 云端会话存储（随本次对话保存）':'本机浏览器本地存储（保存在这台设备上，下次打开同一文件仍可读取）'}</p>
      <div class="settings-actions">
        <button class="btn btn-secondary" id="import-data-btn" type="button">导入数据</button>
        <button class="btn btn-secondary" id="export-data-btn" type="button">导出数据</button>
        <button class="btn btn-danger" id="clear-history-btn" type="button">清空数据</button>
        <input type="file" id="import-data-input" class="hidden-input" accept="application/json,.json">
      </div>
      <p class="muted" style="font-size:11.5px;margin:10px 0 0;">导入/导出包含学习设置、错题本、复习本、学习记录、逐题统计与复习进度；导入时自动合并已有数据。清空数据只删除学习数据，不影响应用设置、当前题库与缓存。</p>
    </div>`;
}
function bindDataManagement(container){
  const exportBtn=container.querySelector('#export-data-btn'), importBtn=container.querySelector('#import-data-btn'), input=container.querySelector('#import-data-input'), clearBtn=container.querySelector('#clear-history-btn');
  if (exportBtn) exportBtn.onclick = exportAllData;
  if (importBtn && input) importBtn.onclick = ()=>input.click();
  if (input) input.onchange = (e)=>{ if (e.target.files[0]) importData(e.target.files[0]); e.target.value=''; };
  if (clearBtn) clearBtn.onclick = ()=>{
    confirmModal('清空数据？', '此操作会删除连续学习天数、历史轮次、复习本、错题本、逐题统计与复习进度，不影响应用设置、当前题库与缓存；且无法恢复。', async ()=>{
      await clearKnownSrs();
      App.progress = defaultProgress(); App.srs = {}; App.session = null;
      await saveProgress();
      App.recordDetailId = null;
      toast('已清空数据', {icon:'🗑️'}); render();
    }, { danger:true, confirmLabel:'清空' });
  };
}
function deckLibraryManagementHtml(){
  const count=(App.localDecks||[]).length;
  return `<div class="section-title settings-section-title" style="margin-top:26px;">题库管理<span class="line"></span></div><div class="panel deck-library-panel"><div class="settings-panel-heading"><div><h3>导出全部题库</h3><p class="muted">将本机已导入的 ${count} 个题库原始 JSON / JS 文件无损打包为 ZIP；同一唯一 ID 的多个来源文件会一并保留。ZIP 可从学习页导入并按题库 ID 合并。</p></div></div><div class="settings-actions"><button class="btn btn-secondary" id="settings-export-decks-btn" type="button">导出全部题库</button></div></div>`;
}
function bindDeckLibraryManagement(container){ const btn=container.querySelector('#settings-export-decks-btn'); if(btn) btn.onclick=exportAllDecksZip; }
function cacheManagementHtml(){
  return `<div class="section-title settings-section-title" style="margin-top:26px;">缓存管理<span class="line"></span></div>
    <div class="panel cache-management-panel"><div class="settings-panel-heading"><div><h3>清空缓存</h3><p class="muted">清空上次打开的题库、已导入题库源、题库索引、已导入笔记与未完成答题草稿，并恢复应用设置默认值；不影响学习记录、复习本和错题本。</p></div></div>
      <div class="settings-actions">
        <button class="btn btn-danger" id="clear-cache-btn" type="button">清空缓存</button>
      </div>
    </div>`;
}
function bindCacheManagement(container){
  const clearBtn=container.querySelector('#clear-cache-btn');
  if (clearBtn) clearBtn.onclick = ()=>{
    confirmModal('清空缓存？', '此操作会删除上次打开的题库、已导入题库源、题库索引、已导入笔记与未完成答题草稿，并恢复应用设置默认值；不会影响学习记录、复习本或错题本。', async ()=>{
      await Store.remove(STORAGE_KEYS.lastDeck);
      await Store.remove(STORAGE_KEYS.deckLibrary);
      await Store.remove(STORAGE_KEYS.deckRegistry);
      await Store.remove(STORAGE_KEYS.notesPackage);
      await Store.remove(STORAGE_KEYS.notesBookmarks);
      await Store.remove(STORAGE_KEYS.notesScrollY);
      await clearActiveSessionDraft();
      App.settings = defaultSettings();
      await saveSettings();
      App.session = null;
      App.deck = null;
      App.localDecks = [];
      App.notesPackage = null;
      App.notesScrollY = 0;
      App.notesBookmarks = new Set();
      App.notesHighlights = {};
      App.notesImageZoom = {};
      App.notesTocFavoritesOnly = false;
      App.recordDetailId = null;
      App.view = 'load';
      try { localStorage.removeItem(VIEW_CACHE_KEY); localStorage.removeItem(STORAGE_KEYS.currentView); } catch(e) {}
      applyTheme();
      toast('已清空缓存并返回导入页', {icon:'🧹'}); render();
    }, { danger:true, confirmLabel:'清空' });
  };
}
function typographySettingsHtml(){
  const size = App.settings.uiFontSize || 'default';
  const family = App.settings.uiFontFamily || 'default';
  const slider = (name, options, value)=>`<div class="setting-slider" data-setting-slider="${name}" role="group" aria-label="${name==='fontSize'?'全局字号':'全局字体'}">
    ${options.map(([key,label])=>`<button type="button" class="setting-slider-option ${value===key?'active':''}" data-setting="${name}" data-value="${key}" aria-pressed="${value===key?'true':'false'}">${label}</button>`).join('')}
  </div>`;
  return `<div class="panel typography-panel">
    <div class="settings-panel-heading"><div><h3>全局字体</h3><p class="muted">调整整个应用的显示大小和字体风格，题目内容与设置页同步变化。</p></div><span class="settings-panel-symbol" aria-hidden="true">Aa</span></div>
    <div class="typography-setting"><div class="typography-setting-label"><b>字体大小</b><span class="muted">小 · 默认 · 大</span></div>${slider('fontSize',[['small','小'],['default','默认'],['large','大']],size)}</div>
    <div class="typography-setting"><div class="typography-setting-label"><b>字体样式</b><span class="muted">默认 · 衬线 · 无衬线</span></div>${slider('fontFamily',[['default','默认'],['serif','衬线'],['sans','无衬线']],family)}</div>
  </div>`;
}
function bindTypographySettings(container){
  container.querySelectorAll('[data-setting][data-value]').forEach(btn=>btn.addEventListener('click', async ()=>{
    const key = btn.dataset.setting==='fontSize' ? 'uiFontSize' : 'uiFontFamily';
    App.settings[key] = btn.dataset.value;
    applyTypography();
    await saveSettings();
    renderSettingsView(container);
  }));
}
function noteCalendarDate(value){
  const raw=String(value??'').trim();
  const d=value instanceof Date?value:/^\d{10,13}$/.test(raw)?new Date(Number(raw)):new Date(value);
  return Number.isNaN(d.getTime())?null:d;
}
function noteCalendarKey(value){
  const d=noteCalendarDate(value); if(!d) return '';
  const calendarDate=new Date(d.getTime()+8*60*60*1000);
  return `${calendarDate.getUTCFullYear()}-${String(calendarDate.getUTCMonth()+1).padStart(2,'0')}-${String(calendarDate.getUTCDate()).padStart(2,'0')}`;
}
function buildNotesCalendar(pack){
  const days=new Map();
  (pack?.sections||[]).forEach(section=>{
    const key=noteCalendarKey(section.noteDate||section.sourceTimestamp||pack.importedAt); if(!key) return;
    const items=days.get(key)||[]; items.push(section.id); days.set(key,items);
  });
  return days;
}
function currentNotesReadingDate(pack){
  const sections=[...document.querySelectorAll('.notes-document .note-section')];
  const reading=sections.reduce((best,section)=>{
    const top=section.getBoundingClientRect().top;
    return top<=120 && (!best || top>best.getBoundingClientRect().top) ? section : best;
  },null) || sections[0];
  const source=(pack?.sections||[]).find(section=>`notes-section-${section.id}`===reading?.id);
  return noteCalendarKey(source?.noteDate||source?.sourceTimestamp||pack?.importedAt);
}
function notesCalendarModal(container,days,monthKey,readingKey=''){
  const months=[...new Set([...days.keys()].map(key=>key.slice(0,7)))].sort(); if(!months.length) return;
  const current=months.includes(monthKey)?monthKey:months[months.length-1], index=months.indexOf(current);
  const [year,month]=current.split('-').map(Number), first=new Date(year,month-1,1), last=new Date(year,month,0), today=noteCalendarKey(Date.now());
  const cells=[]; for(let i=0;i<first.getDay();i++) cells.push('<span class="notes-calendar-day blank" aria-hidden="true"></span>');
  for(let day=1;day<=last.getDate();day++){
    const key=`${current}-${String(day).padStart(2,'0')}`, ids=days.get(key), enabled=!!ids?.length, classes=['notes-calendar-day']; if(enabled) classes.push('has-notes'); if(key===readingKey) classes.push('is-reading');
    cells.push(enabled?`<button type="button" class="${classes.join(' ')}" data-notes-calendar-target="notes-section-${Utils.escapeHtml(ids[0])}" aria-label="${key}，${ids.length} 个章节">${day}</button>`:`<span class="${classes.join(' ')}" aria-disabled="true">${day}</span>`);
  }
  const previous=months.length>1?`<button type="button" class="notes-calendar-nav" data-notes-calendar-month="${months[index-1]||''}" ${index===0?'disabled':''} aria-label="上一个有笔记的月份">􀆉</button>`:'';
  const next=months.length>1?`<button type="button" class="notes-calendar-nav" data-notes-calendar-month="${months[index+1]||''}" ${index===months.length-1?'disabled':''} aria-label="下一个有笔记的月份">􀆊</button>`:'';
  const todayTarget=days.get(today)?.[0] || '';
  const overlay=document.createElement('div'); overlay.className='notes-calendar-overlay'; overlay.innerHTML=`<section class="notes-calendar-modal" role="dialog" aria-modal="true" aria-label="笔记日历"><header><div class="notes-calendar-title"><span>${year}年 ${month}月</span><span class="notes-calendar-prev">${previous}</span><button type="button" class="notes-calendar-today" data-notes-calendar-today="${Utils.escapeHtml(todayTarget)}">今天</button><span class="notes-calendar-next">${next}</span></div><button type="button" class="notes-calendar-close" aria-label="关闭日历">􀆄</button></header><div class="notes-calendar-week">${['日','一','二','三','四','五','六'].map(day=>`<span>${day}</span>`).join('')}</div><div class="notes-calendar-grid">${cells.join('')}</div></section>`;
  const close=()=>overlay.remove();
  overlay.addEventListener('click',event=>{ if(event.target===overlay) close(); });
  overlay.querySelector('.notes-calendar-close').onclick=close;
  overlay.querySelectorAll('[data-notes-calendar-month]').forEach(btn=>btn.onclick=()=>{ if(btn.disabled) return; overlay.remove(); notesCalendarModal(container,days,btn.dataset.notesCalendarMonth,readingKey); });
  overlay.querySelector('[data-notes-calendar-today]').onclick=()=>{
    const targetId=overlay.querySelector('[data-notes-calendar-today]').dataset.notesCalendarToday;
    if(!targetId) return;
    App.notesCalendarMonth=today.slice(0,7);
    App.notesCalendarFocusKey=today;
    overlay.remove();
    notesCalendarModal(container,days,today.slice(0,7),today);
    const target=document.getElementById(`notes-section-${targetId}`) || document.getElementById(targetId);
    if(target){ window.scrollTo({top:Math.max(0,target.getBoundingClientRect().top+window.scrollY-90),behavior:'auto'}); }
  };
  overlay.querySelectorAll('[data-notes-calendar-target]').forEach(btn=>btn.onclick=()=>{ const target=document.getElementById(btn.dataset.notesCalendarTarget); close(); if(target) window.scrollTo({top:Math.max(0,target.getBoundingClientRect().top+window.scrollY-90),behavior:'auto'}); });
  document.body.appendChild(overlay);
}

function renderNotesView(container){
  container.className='view-pad';
  const pack=App.notesPackage;
  if (!pack){
    container.innerHTML=`<div class="center-col" style="min-height:72vh;"><div class="dropzone" id="notes-dropzone" tabindex="0"><div class="dz-icon">🗒️</div><h3>拖拽笔记文件到这里</h3><p>支持结构化 .html / .htm 与应用导出的笔记 .zip<br>将按 main h1、section.sec、article.kp 与 .md 结构导入笔记<br>包内脚本和样式不会执行，内容将套用本地界面</p><button class="btn btn-primary" id="pick-notes-file-btn" type="button">选择文件</button><input type="file" id="notes-file-input" class="hidden-input" multiple accept=".html,.htm,.zip,text/html,application/zip"><div class="dz-hint">或直接将文件拖入此区域</div></div><details class="format-guide notes-format-guide"><summary><h4>笔记数据格式</h4></summary><div class="format-guide-body"><p>推荐使用 <code>main h1</code> 作为标题，使用 <code>section.sec</code> 表示小节，使用 <code>article.kp</code> 表示知识点；知识点正文放在 <code>.md</code>，来源信息放在 <code>.src</code>。</p><div class="format-item"><b>示例结构</b><span><code>&lt;main&gt; &lt;h1&gt;标题&lt;/h1&gt; &lt;section class="sec"&gt;...&lt;article class="kp"&gt;&lt;div class="md"&gt;正文&lt;/div&gt;&lt;/article&gt;&lt;/section&gt; &lt;/main&gt;</code></span></div></div></details></div>`;
    bindNotesImport(container); return;
  }
  let toc='';
  const notesFilter=App.notesFilter||{subject:'all',type:'all',bookmarked:false,search:'',sourceName:'all'};
  const sourceFilter=notesFilter.sourceName||'all';
  const noteSources=[...new Map((pack.sections||[]).map(section=>{ const sourceName=section.sourceName||pack.sourceName||''; const sourceSubject=section.sourceSubject||pack.subject||''; const label=section.sourceLabel||String(sourceSubject).trim()||sourceName.replace(/\.html?$/i,''); const key=section.sourceKey||(String(sourceSubject).trim()?`subject:${String(sourceSubject).trim()}`:`file:${label}`); return [key,{key,label}]; })).values()];
  const subjects=[...new Set((pack.sections||[]).map(section=>section.sourceSubject||pack.subject).filter(Boolean))];
  const types=[...new Set((pack.sections||[]).flatMap(section=>(section.articles||[]).map(article=>article.type||'concept')))];
  const selectedTypes=Array.isArray(notesFilter.type)?notesFilter.type:(notesFilter.type==='all'||!notesFilter.type?types:[notesFilter.type]);
  const query=(notesFilter.search||'').trim().toLocaleLowerCase();
  /*
   * 暂时注释：笔记页面筛选逻辑。
   * 恢复筛选时，将下方全量 sections 替换回原来的 subject/type/bookmarked/search 条件。
   */
  const tocFavoritesOnly=Boolean(App.notesTocFavoritesOnly);
  const filteredSections=(pack.sections||[])
    .filter(section=>{ const key=section.sourceKey||(String(section.sourceSubject||pack.subject||'').trim()?`subject:${String(section.sourceSubject||pack.subject||'').trim()}`:`file:${(section.sourceLabel||section.sourceName||'').replace(/\.html?$/i,'')}`); return sourceFilter==='all'||key===sourceFilter; })
    .map(section=>({...section,articles:[...(section.articles||[])].filter(article=>!tocFavoritesOnly||App.notesBookmarks.has(article.id))}))
    .filter(section=>section.articles.length);
  const visibleTocGroups=[];
  filteredSections.forEach(section=>{
    const title=section.chapterTitle||'笔记';
    let group=visibleTocGroups.find(item=>item.title===title);
    if(!group){ group={title,sections:[]}; visibleTocGroups.push(group); }
    group.sections.push(section);
  });
  toc=visibleTocGroups.map(group=>`<details open class="notes-toc-chapter"><summary data-note-target="notes-section-${Utils.escapeHtml(group.sections[0]?.id||'')}">${Utils.escapeHtml(noteTocTitle(group.title))}</summary><div class="notes-toc-chapter-body">${group.sections.map(section=>`<details open class="notes-toc-section"><summary data-note-target="notes-section-${Utils.escapeHtml(section.id)}">${Utils.escapeHtml(noteTocTitle(section.title))}</summary><div class="notes-toc-section-body">${section.articles.map(article=>{ const starred=App.notesBookmarks.has(article.id); const bookmark=starred ? `<span class="notes-toc-bookmark on" data-note-bookmark="${Utils.escapeHtml(article.id)}" role="button" tabindex="0" title="取消收藏" aria-label="取消收藏：${Utils.escapeHtml(article.title)}" aria-pressed="true">${noteBookmarkIcon()}</span>` : ''; return `<button type="button" class="notes-toc-link" data-note-target="note-${Utils.escapeHtml(article.id)}">${bookmark}${Utils.escapeHtml(noteTocTitle(article.title))}</button>`; }).join('')}</div></details>`).join('')}</div></details>`).join('');
  const content=filteredSections.length ? filteredSections.map(section=>{
    const sectionTestArticle=section.articles.find(article=>article.testConfig && isNoteArticleLinked(article));
    return `<section class="note-section" id="notes-section-${Utils.escapeHtml(section.id)}"><header class="note-section-heading"><div><h2>${Utils.escapeHtml(section.title)}</h2><p class="note-section-description">${section.articles.length} 条${section.description?` ｜ ${Utils.escapeHtml(section.description)}`:''}</p></div><div class="note-section-tools">${sectionTestArticle?`<button type="button" class="btn btn-primary note-test-btn" data-note-test="${Utils.escapeHtml(sectionTestArticle.id)}" title="本节测试">本节测试</button>`:''}</div></header>${section.articles.map(article=>{ const starred=App.notesBookmarks.has(article.id); return `<article class="note-card" id="note-${Utils.escapeHtml(article.id)}"><header class="note-card-heading"><div><h3>${Utils.escapeHtml(article.title)}</h3></div><div class="note-card-tools">${noteTagHtml(article)}<button type="button" class="note-bookmark-btn ${starred?'on':''}" data-note-bookmark="${Utils.escapeHtml(article.id)}" title="${starred?'取消收藏':'收藏'}" aria-label="${starred?'取消收藏':'收藏'}：${Utils.escapeHtml(article.title)}" aria-pressed="${starred?'true':'false'}">${noteBookmarkIcon()}</button><button type="button" class="note-highlight-btn" title="高亮选中内容" aria-label="高亮选中内容" aria-pressed="false"><span aria-hidden="true">􀦇</span></button></div></header><div class="note-rich">${article.body}</div></article>`; }).join('')}</section>`;
  }).join('') : '<div class="notes-empty-filter">暂无收藏内容</div>';
  const tocCollapsed=Boolean(App.notesTocCollapsed);
  const documentTitle=visibleTocGroups[0]?.title || pack.title;
  const chapterArticles=filteredSections.flatMap(section=>section.articles||[]);
  const hasSectionTest=chapterArticles.some(article=>article.testConfig && isNoteArticleLinked(article));
  const chapterTestArticle=hasSectionTest ? null : chapterArticles.find(isNoteArticleLinked);
  const typeFilterCount=selectedTypes.length===types.length?0:Math.max(1,selectedTypes.length);
  const activeFilterCount=(notesFilter.subject==='all'?0:1)+(notesFilter.bookmarked?1:0)+typeFilterCount;
  const filterLabel=activeFilterCount?`已筛选 ${activeFilterCount} 项`:'全部笔记';
  const notesFilterMenu=`<div class="notes-filter-menu"><button type="button" class="notes-filter-menu-all" data-notes-heading-filter-reset>全部笔记</button><strong>范围</strong><label class="notes-filter-check"><input type="checkbox" data-notes-heading-bookmarked ${notesFilter.bookmarked?'checked':''}><span>仅收藏内容</span></label><strong>笔记本（学科）</strong><div class="notes-filter-choice-list">${[['all','全部笔记本'],...subjects.map(subject=>[subject,subject])].map(([value,label])=>`<label class="notes-filter-check"><input type="radio" name="notes-subject" value="${Utils.escapeHtml(value)}" data-notes-heading-subject ${notesFilter.subject===value?'checked':''}><span>${Utils.escapeHtml(label)}</span></label>`).join('')}</div><strong>分类</strong><div class="notes-filter-choice-list"><label class="notes-filter-check"><input type="checkbox" data-notes-heading-types-all ${selectedTypes.length===types.length?'checked':''}><span>全部类型</span></label>${types.map(type=>`<label class="notes-filter-check"><input type="checkbox" value="${Utils.escapeHtml(type)}" data-notes-heading-type ${selectedTypes.includes(type)?'checked':''}><span>${Utils.escapeHtml(NOTE_TYPE_LABELS[type]||type)}</span></label>`).join('')}</div></div>`;
  container.innerHTML=`<div class="container notes-shell notes-has-package${!tocCollapsed?' notes-toc-expanded':''}"><div class="notes-package-toolbar"><span>${Utils.escapeHtml(pack.subject||'')}</span><button type="button" class="notes-calendar-btn" aria-label="笔记日历" title="笔记日历">􀉉</button><button type="button" class="notes-more-btn" aria-label="更多" aria-expanded="false"><svg class="notes-more-icon" viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="M4.166 8.501a1.499 1.499 0 1 1 0 2.998 1.499 1.499 0 0 1 0-2.998M10 8.501a1.499 1.499 0 1 1 0 2.998 1.499 1.499 0 0 1 0-2.998M15.833 8.501a1.5 1.5 0 1 1 0 2.999 1.5 1.5 0 0 1 0-2.999"></path></svg></button><div class="notes-more-menu" hidden><div class="notes-filter-group"><strong>筛选笔记本（学科）</strong>${[['all','全部笔记本'],...subjects.map(subject=>[subject,subject])].map(([value,label])=>`<button type="button" class="${notesFilter.subject===value?'active':''}" data-notes-filter-subject="${Utils.escapeHtml(value)}">${Utils.escapeHtml(label)}</button>`).join('')}</div><div class="notes-filter-group"><strong>筛选类型</strong>${[['all','全部类型'],...types.map(type=>[type,NOTE_TYPE_LABELS[type]||type])].map(([value,label])=>`<button type="button" class="${notesFilter.type===value?'active':''}" data-notes-filter-type="${Utils.escapeHtml(value)}">${Utils.escapeHtml(label)}</button>`).join('')}</div></div></div><div class="notes-layout${tocCollapsed?' toc-collapsed':''}"><aside class="notes-toc${tocCollapsed?' collapsed':''}" aria-label="笔记目录"><div class="notes-toc-head"><h2>目录</h2><div class="notes-toc-controls"><button type="button" class="notes-toc-action" aria-label="${tocCollapsed?'展开目录':'收起目录'}" title="${tocCollapsed?'展开目录':'收起目录'}" aria-expanded="${tocCollapsed?'false':'true'}"><svg data-no-autosize="true" aria-hidden="true" class="Icon-X4VkKC" focusable="false" height="20" viewBox="0 0 20 20" width="20" xmlns="http://www.w3.org/2000/svg" fill="currentColor" fill-rule="evenodd" clip-rule="evenodd"><path d="M14.5 2.877a3.665 3.665 0 0 1 3.665 3.665v6.917a3.665 3.665 0 0 1-3.665 3.665h-9a3.665 3.665 0 0 1-3.665-3.665V6.542A3.665 3.665 0 0 1 5.5 2.877zM8.165 15.794H14.5a2.335 2.335 0 0 0 2.335-2.335V6.542A2.335 2.335 0 0 0 14.5 4.207H8.165zM5.5 4.207a2.335 2.335 0 0 0-2.335 2.335v6.917A2.335 2.335 0 0 0 5.5 15.794h1.335V4.207z"></path></svg></button><button type="button" class="notes-toc-search" aria-label="搜索笔记" title="搜索笔记"><span class="icon-symbol">􀊫</span></button><button type="button" class="notes-toc-favorites-filter${tocFavoritesOnly?' on':''}" aria-label="${tocFavoritesOnly?'显示全部笔记':'仅显示收藏'}" title="${tocFavoritesOnly?'显示全部笔记':'仅显示收藏'}" aria-pressed="${tocFavoritesOnly?'true':'false'}">${noteBookmarkIcon()}</button></div></div><div class="notes-toc-body">${toc}</div></aside><main class="notes-document"><header class="notes-document-heading"><h1 class="notes-document-title">${Utils.escapeHtml(documentTitle)}</h1><div class="notes-heading-actions">${chapterTestArticle?`<button type="button" class="btn btn-primary note-test-btn" data-note-test="${Utils.escapeHtml(chapterTestArticle.id)}" title="开始测试">开始测试</button>`:''}</div></header>${content}</main></div></div><button type="button" class="notes-back-to-top" aria-label="返回顶部" title="返回顶部"><span class="icon-symbol" aria-hidden="true">􀄨</span></button>`;
  const notesBackToTop=container.querySelector('.notes-back-to-top');
  if(notesBackToTop){
    const updateNotesBackToTop=()=>notesBackToTop.classList.toggle('is-visible',(window.scrollY||0)>=480);
    App.notesBackToTopAbort?.abort();
    App.notesBackToTopAbort=new AbortController();
    window.addEventListener('scroll',updateNotesBackToTop,{passive:true,signal:App.notesBackToTopAbort.signal});
    updateNotesBackToTop();
    notesBackToTop.onclick=()=>window.scrollTo({top:0,behavior:'smooth'});
  }
  container.querySelectorAll('.note-rich').forEach(bindNoteMathPunctuation);
  restoreNoteHighlights(container);
  container.querySelectorAll('.note-rich :where(figure.note-image,figure:has(> img),figure:has(> svg))').forEach(figure=>{
    const card=figure.closest('.note-card'); figure.dataset.imageZoomKey=`${card?.id||'notes'}:${[...container.querySelectorAll('.note-card')].indexOf(card)}:${[...card?.querySelectorAll('figure,img,svg')||[]].indexOf(figure)}`;
    const zoom=document.createElement('button'); zoom.type='button'; zoom.className='note-image-zoom'; zoom.setAttribute('aria-label','放大图片'); zoom.title='放大图片'; zoom.innerHTML='<span aria-hidden="true">􀊬</span>';
    const figureExpanded=window.matchMedia?.('(max-width: 640px)').matches ? App.notesImageZoom[figure.dataset.imageZoomKey]!==false : Boolean(App.notesImageZoom[figure.dataset.imageZoomKey]);
    if(figureExpanded) figure.classList.add('is-expanded');
    zoom.setAttribute('aria-label',figureExpanded?'缩小图片':'放大图片'); zoom.title=figureExpanded?'缩小图片':'放大图片'; zoom.innerHTML=`<span aria-hidden="true">${figureExpanded?'􀊭':'􀊬'}</span>`;
    zoom.onclick=event=>{ event.preventDefault(); event.stopPropagation(); const expanded=figure.classList.toggle('is-expanded'); App.notesImageZoom[figure.dataset.imageZoomKey]=expanded; Store.setJSON(STORAGE_KEYS.notesImageZoom,App.notesImageZoom); zoom.setAttribute('aria-label',expanded?'还原图片':'放大图片'); zoom.title=expanded?'还原图片':'放大图片'; zoom.innerHTML=`<span aria-hidden="true">${expanded?'􀊭':'􀊬'}</span>`; };
    figure.appendChild(zoom);
  });
  container.querySelectorAll('.note-rich > p,.note-rich > div').forEach(media=>{
    if(!media.querySelector(':scope > img,:scope > svg')) return;
    const card=media.closest('.note-card'); media.dataset.imageZoomKey=`${card?.id||'notes'}:${[...container.querySelectorAll('.note-card')].indexOf(card)}:${[...card?.querySelectorAll('p,div,img,svg')||[]].indexOf(media)}`;
    if(media.querySelector('.note-image-zoom')) return;
    media.classList.add('note-media-frame');
    const zoom=document.createElement('button'); zoom.type='button'; zoom.className='note-image-zoom'; zoom.setAttribute('aria-label','放大图片'); zoom.title='放大图片'; zoom.innerHTML='<span aria-hidden="true">􀊬</span>';
    const mediaExpanded=window.matchMedia?.('(max-width: 640px)').matches ? App.notesImageZoom[media.dataset.imageZoomKey]!==false : Boolean(App.notesImageZoom[media.dataset.imageZoomKey]);
    if(mediaExpanded) media.classList.add('is-expanded');
    zoom.setAttribute('aria-label',mediaExpanded?'缩小图片':'放大图片'); zoom.title=mediaExpanded?'缩小图片':'放大图片'; zoom.innerHTML=`<span aria-hidden="true">${mediaExpanded?'􀊭':'􀊬'}</span>`;
    zoom.onclick=event=>{ event.preventDefault(); event.stopPropagation(); const expanded=media.classList.toggle('is-expanded'); App.notesImageZoom[media.dataset.imageZoomKey]=expanded; Store.setJSON(STORAGE_KEYS.notesImageZoom,App.notesImageZoom); zoom.setAttribute('aria-label',expanded?'还原图片':'放大图片'); zoom.title=expanded?'还原图片':'放大图片'; zoom.innerHTML=`<span aria-hidden="true">${expanded?'􀊭':'􀊬'}</span>`; };
    media.appendChild(zoom);
  });
  container.querySelectorAll('.note-rich .note-image-zoom').forEach(zoom=>{
    zoom.onclick=event=>{
      event.preventDefault(); event.stopPropagation();
      const media=zoom.closest('figure,.note-media-frame'); if(!media) return;
    const expanded=media.classList.toggle('is-expanded');
      App.notesImageZoom[media.dataset.imageZoomKey]=expanded; Store.setJSON(STORAGE_KEYS.notesImageZoom,App.notesImageZoom);
      zoom.setAttribute('aria-label',expanded?'还原图片':'放大图片');
      zoom.title=expanded?'还原图片':'放大图片';
      zoom.innerHTML=`<span aria-hidden="true">${expanded?'􀊭':'􀊬'}</span>`;
    };
  });
  container.insertAdjacentHTML('afterbegin','<div class="notes-drag-overlay" aria-hidden="true"><div class="notes-drag-frame"><strong>松手以导入</strong><span>导入 HTML 笔记并合并内容</span></div></div>');
  bindNotesPageDrop(container);
  const moreBtn=container.querySelector('.notes-more-btn'), moreMenu=container.querySelector('.notes-more-menu'); if(moreBtn&&moreMenu){
    const sourceMenu=noteSources.length?`<div class="notes-menu-divider" role="separator"></div><div class="notes-menu-sources">${noteSources.length>1?`<button type="button" class="${sourceFilter==='all'?'active':''}" data-notes-source="all">显示全部</button>`:''}${noteSources.map(source=>`<button type="button" class="${sourceFilter===source.key||(noteSources.length===1&&sourceFilter==='all')?'active':''}" data-notes-source="${Utils.escapeHtml(source.key)}">${Utils.escapeHtml(source.label)}</button>`).join('')}</div>`:'';
    moreMenu.innerHTML=`<div class="notes-menu-actions"><button type="button" data-menu-import>导入笔记</button><button type="button" data-menu-export>导出笔记</button></div>${sourceMenu}<div class="notes-menu-detail" hidden></div>`;
    moreMenu.style.width='max-content';
    moreBtn.onclick=event=>{event.stopPropagation(); moreMenu.hidden=!moreMenu.hidden; moreBtn.setAttribute('aria-expanded',String(!moreMenu.hidden));};
    const detail=moreMenu.querySelector('.notes-menu-detail');
    moreMenu.querySelectorAll('[data-notes-source]').forEach(btn=>btn.onclick=()=>{App.notesFilter={...notesFilter,sourceName:btn.dataset.notesSource};render();});
    moreMenu.querySelector('[data-menu-import]').onclick=()=>{const input=document.createElement('input');input.type='file';input.multiple=true;input.accept='.html,.htm,.zip,text/html,application/zip';input.onchange=e=>{if(e.target.files.length) Promise.all(Array.from(e.target.files).map(handleNotesImportFile));};input.click();};const exportNotesBtn=moreMenu.querySelector('[data-menu-export]');if(exportNotesBtn) exportNotesBtn.onclick=exportNotesHtml;

  }
  container.querySelectorAll('[data-notes-filter-subject]').forEach(btn=>btn.onclick=()=>{App.notesFilter={...notesFilter,subject:btn.dataset.notesFilterSubject};render();});
  const resetNotesHeadingFilter=()=>{App.notesFilter={...notesFilter,subject:'all',type:types,bookmarked:false,search:''};render();};
  container.querySelectorAll('[data-notes-heading-filter-reset]').forEach(btn=>btn.onclick=resetNotesHeadingFilter);
  const favoriteToggle=container.querySelector('[data-notes-heading-bookmarked]'); if(favoriteToggle) favoriteToggle.onchange=()=>{App.notesFilter={...notesFilter,bookmarked:favoriteToggle.checked};render();};
  container.querySelectorAll('[data-notes-heading-subject]').forEach(input=>input.onchange=()=>{App.notesFilter={...notesFilter,subject:input.value};render();});
  const allTypesToggle=container.querySelector('[data-notes-heading-types-all]'); if(allTypesToggle) allTypesToggle.onchange=()=>{App.notesFilter={...notesFilter,type:allTypesToggle.checked?types:[]};render();};
  container.querySelectorAll('[data-notes-heading-type]').forEach(input=>input.onchange=()=>{const next=new Set(selectedTypes); input.checked?next.add(input.value):next.delete(input.value); App.notesFilter={...notesFilter,type:[...next]};render();});

  container.querySelectorAll('[data-notes-filter-type]').forEach(btn=>btn.onclick=()=>{App.notesFilter={...notesFilter,type:btn.dataset.notesFilterType};render();});
  const bookmarkFilter=container.querySelector('[data-notes-filter-bookmarked]'); if(bookmarkFilter) bookmarkFilter.onclick=()=>{App.notesFilter={...notesFilter,bookmarked:!notesFilter.bookmarked};render();};
  const reimport=container.querySelector('#notes-reimport-btn'), input=container.querySelector('#notes-reimport-input');
  if (reimport&&input) reimport.onclick=()=>input.click();
  if (input) input.onchange=e=>{ if(e.target.files.length) Promise.all(Array.from(e.target.files).map(handleNotesHtmlFile)); e.target.value=''; };
  const calendarBtn=container.querySelector('.notes-calendar-btn'); if(calendarBtn) calendarBtn.onclick=()=>{ const days=buildNotesCalendar(pack), readingKey=currentNotesReadingDate(pack); const activeMonth=days.has(readingKey)?readingKey.slice(0,7):(App.notesCalendarMonth||[...days.keys()].sort().at(-1)?.slice(0,7)||''); App.notesCalendarMonth=activeMonth; App.notesCalendarFocusKey=readingKey; notesCalendarModal(container,days,activeMonth,readingKey); };
  const tocFavoritesFilter=container.querySelector('.notes-toc-favorites-filter'); if(tocFavoritesFilter) tocFavoritesFilter.onclick=()=>{ App.notesTocFavoritesOnly=!App.notesTocFavoritesOnly; Store.setJSON(STORAGE_KEYS.notesTocFavoritesOnly,App.notesTocFavoritesOnly); render(); };
  const notesLayout=container.querySelector('.notes-layout'), tocBox=container.querySelector('.notes-toc'), tocAction=container.querySelector('.notes-toc-action');
  const tocSearch=container.querySelector('.notes-toc-search'); if(tocSearch) tocSearch.onclick=()=>openNotesSearchModal();
  if (notesLayout&&tocBox&&tocAction) tocAction.onclick=()=>{ const opening=tocBox.classList.contains('collapsed'); App.notesTocCollapsed=!opening; Store.setJSON(STORAGE_KEYS.notesTocCollapsed,!opening); notesLayout.classList.toggle('toc-collapsed',!opening); tocBox.classList.toggle('collapsed',!opening); container.querySelector('.notes-shell')?.classList.toggle('notes-toc-expanded',opening); tocAction.setAttribute('aria-expanded',String(opening)); tocAction.setAttribute('aria-label',opening?'收起目录':'展开目录'); tocAction.title=opening?'收起目录':'展开目录'; const favorite=container.querySelector('.notes-toc-favorites-filter'); if(favorite) favorite.hidden=!opening; };
  const collapseMobileToc=()=>{ if(!window.matchMedia?.('(max-width:760px)').matches||tocBox.classList.contains('collapsed')) return; App.notesTocReturnY=Math.max(0,window.scrollY); App.notesTocCollapsed=true; Store.setJSON(STORAGE_KEYS.notesTocCollapsed,true); notesLayout.classList.add('toc-collapsed'); tocBox.classList.add('collapsed'); container.querySelector('.notes-shell')?.classList.remove('notes-toc-expanded'); tocAction.setAttribute('aria-expanded','false'); tocAction.setAttribute('aria-label','展开目录'); tocAction.title='展开目录'; };
  if (notesLayout&&tocBox){ let touchStart=null; tocBox.addEventListener('touchmove',event=>event.stopPropagation(),{passive:true}); notesLayout.addEventListener('click',event=>{ if(!tocBox.contains(event.target)) collapseMobileToc(); }); notesLayout.addEventListener('touchstart',event=>{ if(event.target.closest?.('.notes-document')){ const point=event.touches[0]; touchStart={x:point.clientX,y:point.clientY}; } else touchStart=null; },{passive:true,capture:true}); notesLayout.addEventListener('touchend',event=>{ if(!touchStart) return; const point=event.changedTouches[0]; if(Math.hypot(point.clientX-touchStart.x,point.clientY-touchStart.y)>12) collapseMobileToc(); touchStart=null; },{passive:true,capture:true}); }
  const clearNotesBtn=container.querySelector('#notes-clear-btn');
  if (clearNotesBtn) clearNotesBtn.onclick=()=>confirmModal('清空笔记？','这会删除已导入的 HTML 笔记包和收藏，不影响题库和学习记录。',async()=>{ await Store.remove(STORAGE_KEYS.notesPackage); await Store.remove(STORAGE_KEYS.notesBookmarks); await Store.remove(STORAGE_KEYS.notesHighlights); await Store.remove(STORAGE_KEYS.notesScrollY); App.notesPackage=null; App.notesScrollY=0; App.notesBookmarks=new Set(); App.notesHighlights={}; toast('已清空笔记',{icon:'🗑️'}); render(); },{danger:true,confirmLabel:'清空'});
  const highlightButtons=container.querySelectorAll('.note-highlight-btn');
  const syncHighlightMode=()=>highlightButtons.forEach(btn=>{ const on=App.notesHighlightMode && btn.closest('.note-card')?.id===App.notesHighlightCardId; btn.classList.toggle('on',on); btn.setAttribute('aria-pressed',String(on)); btn.title=on?'退出高亮模式':'高亮选中内容'; btn.setAttribute('aria-label',btn.title); });
  highlightButtons.forEach(btn=>{
    let pendingRange=null;
    const captureHighlightRange=event=>{ const selection=window.getSelection(); if(selection?.rangeCount&&!selection.isCollapsed){ pendingRange=selection.getRangeAt(0).cloneRange(); event.preventDefault(); } };
    btn.onpointerdown=captureHighlightRange;
    btn.onmousedown=captureHighlightRange;
    btn.onclick=event=>{ event.preventDefault(); event.stopPropagation(); const card=btn.closest('.note-card'), cardId=card?.id||'', cardBody=card?.querySelector('.note-rich'); const sameCard=App.notesHighlightMode&&App.notesHighlightCardId===cardId; const range=pendingRange||(()=>{ const selection=window.getSelection(); return selection?.rangeCount&&!selection.isCollapsed?selection.getRangeAt(0).cloneRange():null; })(); if(range&&cardBody){ const start=range.startContainer.nodeType===Node.ELEMENT_NODE?range.startContainer:range.startContainer.parentElement; const end=range.endContainer.nodeType===Node.ELEMENT_NODE?range.endContainer:range.endContainer.parentElement; if(cardBody.contains(start)&&cardBody.contains(end)) toggleNoteSelectionHighlight(cardBody,range); } if(sameCard){ App.notesHighlightMode=false; App.notesHighlightCardId=''; }else{ App.notesHighlightMode=true; App.notesHighlightCardId=cardId; } pendingRange=null; syncHighlightMode(); };
  });
  syncHighlightMode();
  container.querySelectorAll('.note-rich').forEach(body=>body.onmouseup=()=>{
    if(!App.notesHighlightMode) return;
    App.notesHighlightCardId=body.closest('.note-card')?.id||'';
    syncHighlightMode();
    const selection=window.getSelection();
    if(!selection?.rangeCount || selection.isCollapsed) return;
    toggleNoteSelectionHighlight(body,selection.getRangeAt(0));
  });
  container.querySelectorAll('[data-note-bookmark]').forEach(bindNotesBookmarkControl);
  container.querySelectorAll('[data-note-test]').forEach(btn=>btn.onclick=event=>{ event.preventDefault(); event.stopPropagation(); startNoteTest(btn.dataset.noteTest); });
  container.querySelectorAll('[data-note-target]').forEach(link=>link.onclick=(event)=>{ event.preventDefault(); event.stopPropagation(); clearPendingNotesTocBookmarks(); const target=document.getElementById(link.dataset.noteTarget); if(target) window.scrollTo({top:Math.max(0, target.getBoundingClientRect().top + window.scrollY - 90), behavior:'auto'}); });
  const tocTargets=[...container.querySelectorAll('.note-card')], tocLinks=[...container.querySelectorAll('[data-note-target]')];
  if (window.IntersectionObserver && tocTargets.length){ const observer=new IntersectionObserver(entries=>{ entries.filter(entry=>entry.isIntersecting).forEach(entry=>{ const id=entry.target.id; tocLinks.forEach(link=>link.classList.remove('active')); const activeLink=tocLinks.find(link=>link.dataset.noteTarget===id); if(activeLink){ activeLink.classList.add('active'); const tocBox=container.querySelector('.notes-toc-body'); if(tocBox){ const linkRect=activeLink.getBoundingClientRect(), boxRect=tocBox.getBoundingClientRect(); if(linkRect.top<boxRect.top) tocBox.scrollTop-=boxRect.top-linkRect.top+8; else if(linkRect.bottom>boxRect.bottom) tocBox.scrollTop+=linkRect.bottom-boxRect.bottom+8; } } }); },{rootMargin:'-18% 0px -68% 0px',threshold:0}); tocTargets.forEach(target=>observer.observe(target)); }
  restoreNotesScrollPosition();
  requestAnimationFrame(updateNotesHeadingClearance);
}
function bindNotesBookmarkControl(btn){ btn.onclick=event=>{ event.preventDefault(); event.stopPropagation(); toggleNotesBookmark(btn.dataset.noteBookmark, btn); }; btn.onkeydown=event=>{ if(event.key==='Enter'||event.key===' '){ event.preventDefault(); event.stopPropagation(); toggleNotesBookmark(btn.dataset.noteBookmark, btn); } }; }
function clearPendingNotesTocBookmarks(exceptId=''){ document.querySelectorAll('.notes-toc-bookmark[data-note-pending-cancel="true"]').forEach(marker=>{ if (exceptId && marker.dataset.noteBookmark===exceptId) return; marker.remove(); }); }
function updateNotesHeadingClearance(){
  const layout=document.querySelector('.notes-layout'), button=document.querySelector('.notes-toc.collapsed .notes-toc-action'), more=document.querySelector('.notes-more-btn');
  if(!layout) return;
  // Keep the fixed section title on the same vertical centerline as the floating directory/more controls.
  const topnav=document.getElementById('topnav');
  const navHeight=topnav && getComputedStyle(topnav).display!=='none' ? Math.ceil(topnav.getBoundingClientRect().height) : 0;
  const stickyHeading=layout.querySelector('.note-section-heading');
  const referenceControl=button||more;
  const referenceRect=referenceControl?.getBoundingClientRect();
  const headingHeight=Math.ceil(stickyHeading?.getBoundingClientRect().height||52);
  const controlAlignedTop=referenceRect ? Math.round(referenceRect.top+(referenceRect.height-headingHeight)/2) : navHeight;
  const stickyTopPx=Math.max(navHeight,controlAlignedTop);
  const stickyTop=`${stickyTopPx}px`;
  if(layout.style.getPropertyValue('--notes-sticky-top')!==stickyTop) layout.style.setProperty('--notes-sticky-top',stickyTop);
  const headings=layout.querySelectorAll('.note-section-heading,.notes-document-heading');
  if(!button){ headings.forEach(heading=>heading.classList.remove('needs-toc-clearance')); }
  if(button){ const buttonRect=button.getBoundingClientRect(); headings.forEach(heading=>{ const rect=heading.getBoundingClientRect(); heading.classList.toggle('needs-toc-clearance', buttonRect.right>rect.left && buttonRect.left<rect.right && buttonRect.bottom>rect.top && buttonRect.top<rect.bottom); }); }
  const moreRect=more?.getBoundingClientRect();
  const calendar=document.querySelector('.notes-calendar-btn');
  const calendarRect=calendar?.getBoundingClientRect();
  headings.forEach(heading=>{
    const rect=heading.getBoundingClientRect();
    const moreOverlap=!!moreRect && moreRect.right>rect.left && moreRect.left<rect.right && moreRect.bottom>rect.top && moreRect.top<rect.bottom;
    const calendarOverlap=!!calendarRect && calendarRect.right>rect.left && calendarRect.left<rect.right && calendarRect.bottom>rect.top && calendarRect.top<rect.bottom;
    heading.classList.toggle('needs-more-clearance',moreOverlap);
    heading.classList.toggle('needs-calendar-clearance',calendarOverlap);
  });
}
if (!window.__smcNotesClearanceBound){
  window.__smcNotesClearanceBound=true;
  let notesClearanceFrame=0;
  const scheduleNotesHeadingClearance=()=>{
    if (notesClearanceFrame) return;
    notesClearanceFrame=requestAnimationFrame(()=>{ notesClearanceFrame=0; updateNotesHeadingClearance(); });
  };
  window.addEventListener('resize',scheduleNotesHeadingClearance,{passive:true});
  window.addEventListener('scroll',scheduleNotesHeadingClearance,{passive:true});
}
function alignNotesTocToActive(){ const body=document.querySelector('.notes-toc-body'), active=document.querySelector('.notes-toc-link.active'); if(!body||!active) return; const bodyRect=body.getBoundingClientRect(), activeRect=active.getBoundingClientRect(); if(activeRect.top<bodyRect.top) body.scrollTop-=bodyRect.top-activeRect.top+8; else if(activeRect.bottom>bodyRect.bottom) body.scrollTop+=activeRect.bottom-bodyRect.bottom+8; }
function alignNotesTocToItem(id){ const body=document.querySelector('.notes-toc-body'), item=[...document.querySelectorAll('.notes-toc-link')].find(link=>link.dataset.noteTarget===`note-${id}`); if(!body||!item) return; item.scrollIntoView({block:'nearest',inline:'nearest'}); }
async function toggleNotesBookmark(id, button){
  if (!id) return;
  clearPendingNotesTocBookmarks(id);
  if (App.notesBookmarks.has(id)) App.notesBookmarks.delete(id); else App.notesBookmarks.add(id);
  await Store.setJSON(STORAGE_KEYS.notesBookmarks, [...App.notesBookmarks]);
  const on=App.notesBookmarks.has(id);
  if (App.notesTocFavoritesOnly&&!on){ render(); return; }
  const fromToc=Boolean(button?.classList?.contains('notes-toc-bookmark'));
  document.querySelectorAll('[data-note-bookmark]').forEach(control=>{ if(control.dataset.noteBookmark!==id) return; control.classList.toggle('on',on); control.setAttribute('aria-pressed',String(on)); control.setAttribute('title',on?'取消收藏':'收藏'); if(control.classList.contains('note-bookmark-btn')){ const title=control.closest('.note-card')?.querySelector('h3')?.textContent?.trim()||''; control.setAttribute('aria-label',`${on?'取消收藏':'收藏'}：${title}`); } });
  requestAnimationFrame(()=>{ alignNotesTocToActive(); alignNotesTocToItem(id); });
  const tocLink=[...document.querySelectorAll('.notes-toc-link')].find(link=>link.dataset.noteTarget===`note-${id}`);
  if (tocLink){ const marker=tocLink.querySelector('.notes-toc-bookmark'); if (on&&!marker){ const next=document.createElement('span'); next.className='notes-toc-bookmark on'; next.dataset.noteBookmark=id; next.setAttribute('role','button'); next.tabIndex=0; next.title='取消收藏'; next.setAttribute('aria-label',`取消收藏：${tocLink.textContent.trim()}`); next.setAttribute('aria-pressed','true'); next.innerHTML=noteBookmarkIcon(); bindNotesBookmarkControl(next); tocLink.prepend(next); } else if (on&&marker){ marker.classList.add('on'); marker.removeAttribute('data-note-pending-cancel'); marker.setAttribute('aria-pressed','true'); marker.setAttribute('title','取消收藏'); } else if (!on&&marker){ if (fromToc){ marker.classList.remove('on'); marker.dataset.notePendingCancel='true'; marker.setAttribute('aria-pressed','false'); marker.setAttribute('title','收藏'); } else marker.remove(); } }
}
function noteRangeAtTextOffset(root,start,length){
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
  let node,offset=0;
  while(node=walker.nextNode()){
    const end=offset+node.nodeValue.length;
    if(start>=offset&&start<=end){
      const range=document.createRange(); range.setStart(node,Math.max(0,start-offset));
      let endNode=node,endOffset=Math.min(node.nodeValue.length,Math.max(0,start-offset)+length),remaining=length-(endOffset-(start-offset));
      while(remaining>0&&(endNode=walker.nextNode())){ const take=Math.min(endNode.nodeValue.length,remaining); endOffset=take; remaining-=take; }
      if(remaining<=0){ range.setEnd(endNode,endOffset); return range; }
    }
    offset=end;
  }
  return null;
}
function noteTextOffset(root,container,offset){ const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT); let node,total=0; while(node=walker.nextNode()){ if(node===container) return total+offset; total+=node.nodeValue.length; } return total; }
function noteSelectedTextLength(root,range){ const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT); let node,total=0; while(node=walker.nextNode()){ try{ if(!range.intersectsNode(node)) continue; let start=node===range.startContainer?range.startOffset:0, end=node===range.endContainer?range.endOffset:node.nodeValue.length; if(end>start) total+=end-start; }catch(error){} } return total; }
function restoreNoteHighlights(container){
  Object.entries(App.notesHighlights||{}).forEach(([id,records])=>{
    const root=container.querySelector(`#note-${CSS.escape(id)} .note-rich`); if(!root) return;
    (Array.isArray(records)?records:[]).forEach(record=>{
      const text=typeof record==='string'?record:String(record?.text||''); if(!text) return;
      let range=Number.isFinite(record?.offset)?noteRangeAtTextOffset(root,record.offset,Number.isFinite(record?.length)?record.length:text.length):null;
      if(!range){ const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT); let node; while(node=walker.nextNode()){ const index=node.nodeValue.lastIndexOf(text); if(index>=0&&!node.parentElement?.closest('mark.note-user-highlight')){ range=document.createRange(); range.setStart(node,index); range.setEnd(node,index+text.length); break; } } }
      if(range) highlightSelectedNoteText(range);
    });
    root.querySelectorAll('.note-math').forEach(formula=>{ const marks=formula.querySelectorAll('mark.note-user-highlight'); const outer=formula.parentElement?.closest('mark.note-user-highlight'); if(!marks.length&&!outer) return; marks.forEach(mark=>mark.replaceWith(...mark.childNodes)); if(outer&&outer.textContent.trim()===formula.textContent.trim()) outer.replaceWith(formula); formula.classList.add('note-user-highlight'); });
  });
}
function highlightSelectedNoteText(range){
  if(!range || range.collapsed) return false;
  const startRoot=range.startContainer.nodeType===Node.ELEMENT_NODE ? range.startContainer : range.startContainer.parentElement;
  const endRoot=range.endContainer.nodeType===Node.ELEMENT_NODE ? range.endContainer : range.endContainer.parentElement;
  const startBody=startRoot?.closest('.note-rich'), endBody=endRoot?.closest('.note-rich');
  if(!startBody || startBody!==endBody) return false;
  startBody.querySelectorAll('mark.note-user-highlight').forEach(mark=>{ if(mark.querySelector('.note-math')) mark.replaceWith(...mark.childNodes); });
  const formulaNodes=[...startBody.querySelectorAll('.note-math')].filter(formula=>{ try{return range.intersectsNode(formula)&&!formula.closest('mark.note-user-highlight');}catch(error){return false;} });
  for(let i=formulaNodes.length-1;i>=0;i--){
    const formula=formulaNodes[i];
    formula.querySelectorAll('mark.note-user-highlight').forEach(mark=>mark.replaceWith(...mark.childNodes));
    formula.classList.add('note-user-highlight');
  }
  const walker=document.createTreeWalker(startBody,NodeFilter.SHOW_TEXT);
  const nodes=[]; let node;
  while(node=walker.nextNode()){
    if(!node.nodeValue.trim()) continue;
    if(node.parentElement?.closest('mark.note-user-highlight,.note-math')) continue;
    try{ if(range.intersectsNode(node)) nodes.push(node); }catch(error){}
  }
  let applied=formulaNodes.length>0;
  for(let i=nodes.length-1;i>=0;i--){
    const textNode=nodes[i], length=textNode.nodeValue.length;
    let start=0,end=length;
    if(textNode===range.startContainer) start=range.startOffset;
    if(textNode===range.endContainer) end=range.endOffset;
    if(end<=start) continue;
    const subrange=document.createRange(); subrange.setStart(textNode,start); subrange.setEnd(textNode,end);
    const mark=document.createElement('mark'); mark.className='note-user-highlight';
    try{ mark.appendChild(subrange.extractContents()); subrange.insertNode(mark); applied=true; }catch(error){}
  }
  if(applied) window.getSelection()?.removeAllRanges();
  return applied;
}
function toggleNoteSelectionHighlight(body,range){
  if(!body||!range||range.collapsed) return false;
  const start=range.startContainer.nodeType===Node.ELEMENT_NODE?range.startContainer:range.startContainer.parentElement;
  const end=range.endContainer.nodeType===Node.ELEMENT_NODE?range.endContainer:range.endContainer.parentElement;
  if(!body.contains(start)||!body.contains(end)) return false;
  const selectedMarks=[...body.querySelectorAll('mark.note-user-highlight,.note-math.note-user-highlight')].filter(mark=>{ try{return range.intersectsNode(mark);}catch(error){return false;} });
  const selectedFormulas=selectedMarks.filter(node=>node.classList.contains('note-math'));
  selectedFormulas.forEach(formula=>formula.querySelectorAll('mark.note-user-highlight').forEach(mark=>{ if(!selectedMarks.includes(mark)) selectedMarks.push(mark); }));
  const card=body.closest('.note-card'), id=card?.id?.replace(/^note-/,'');
  if(selectedMarks.length){
    const removedTexts=selectedMarks.map(mark=>mark.textContent||'');
    const selectedText=range.toString();
    const normalizedSelected=selectedText.replace(/\s+/g,'');
    const normalizedMarks=removedTexts.map(text=>String(text||'').replace(/\s+/g,''));
    const cancelOffset=noteTextOffset(body,range.startContainer,range.startOffset), cancelLength=selectedText.length, cancelEnd=cancelOffset+cancelLength;
    selectedMarks.forEach(mark=>{ if(mark.classList.contains('note-math')) mark.classList.remove('note-user-highlight'); else mark.replaceWith(...mark.childNodes); });
    if(id){ App.notesHighlights[id]=(App.notesHighlights[id]||[]).filter(record=>{ const text=typeof record==='string'?record:String(record?.text||''); const offset=Number(record?.offset), length=Number(record?.length), end=offset+length; const overlaps=Number.isFinite(offset)&&Number.isFinite(length)&&cancelLength>0&&offset<cancelEnd&&end>cancelOffset; const normalizedText=text.replace(/\s+/g,''); const textMatches=removedTexts.includes(text)||normalizedMarks.some(markText=>markText&& (markText.includes(normalizedText)||normalizedText.includes(markText)))||normalizedSelected.includes(normalizedText)||normalizedText.includes(normalizedSelected); return !overlaps && (!text || !textMatches); }); Store.setJSON(STORAGE_KEYS.notesHighlights,App.notesHighlights); }
    window.getSelection()?.removeAllRanges();
    return true;
  }
  const selectedText=range.toString();
  if(!selectedText.trim()) return false;
  const startOffset=noteTextOffset(body,range.startContainer,range.startOffset);
  const selectedLength=noteSelectedTextLength(body,range);
  if(!highlightSelectedNoteText(range)) return false;
  if(id){ App.notesHighlights[id]=[...(App.notesHighlights[id]||[]),{text:selectedText,offset:startOffset,length:selectedLength}]; Store.setJSON(STORAGE_KEYS.notesHighlights,App.notesHighlights); }
  return true;
}
function highlightNoteSearchMatch(target,query){
  const root=target?.querySelector('.note-rich')||target;
  if(!root) return;
  root.querySelectorAll('.note-search-highlight').forEach(mark=>mark.replaceWith(document.createTextNode(mark.textContent||'')));
  const value=String(query||'').trim();
  if(!value) return;
  const escaped=value.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  const matcher=new RegExp(escaped,'ig');
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
  const nodes=[];
  let node;
  while(node=walker.nextNode()){
    if(node.parentElement?.closest('mark,code,pre,.note-card-actions')) continue;
    matcher.lastIndex=0;
    if(matcher.test(node.nodeValue||'')) nodes.push(node);
  }
  nodes.forEach(textNode=>{
    const fragment=document.createDocumentFragment();
    const text=textNode.nodeValue||'';
    let last=0;
    matcher.lastIndex=0;
    text.replace(matcher,(match,offset)=>{
      fragment.append(text.slice(last,offset));
      const mark=document.createElement('mark');
      mark.className='note-search-highlight';
      mark.textContent=match;
      fragment.append(mark);
      last=offset+match.length;
      return match;
    });
    fragment.append(text.slice(last));
    textNode.replaceWith(fragment);
    matcher.lastIndex=0;
  });
  const first=root.querySelector('.note-search-highlight');
  if(first){
    first.scrollIntoView({block:'center',inline:'nearest',behavior:'auto'});
    target.classList.add('note-search-target-highlight');
    window.setTimeout(()=>{
      target.classList.remove('note-search-target-highlight');
      root.querySelectorAll('.note-search-highlight').forEach(mark=>mark.replaceWith(document.createTextNode(mark.textContent||'')));
    },3200);
  }
}

function openNotesSearchModal(){
  const root=document.getElementById('modal-root'); if(!root) return;
  const current=App.notesFilter?.search||'';
  const rows=()=>{const q=(root.querySelector('[data-notes-modal-search]')?.value||'').trim().toLocaleLowerCase(); if(!q) return []; return (App.notesPackage?.sections||[]).flatMap(section=>(section.articles||[]).map(article=>({article,section}))).filter(({article})=>`${article.title} ${article.body}`.toLocaleLowerCase().includes(q)).slice(0,20);};
  root.innerHTML=`<div class="modal-overlay notes-search-overlay" id="modal-overlay"><div class="modal-box notes-search-modal" role="dialog" aria-modal="true" aria-labelledby="notes-search-title"><button type="button" class="notes-filter-close" aria-label="关闭">􀆄</button><h3 id="notes-search-title">搜索笔记</h3><div class="notes-search-field"><span aria-hidden="true">􀊫</span><input type="search" autofocus placeholder="搜索笔记标题或内容" value="${Utils.escapeHtml(current)}" data-notes-modal-search></div><div class="notes-search-results" data-notes-search-results></div></div></div>`;
  const input=root.querySelector('[data-notes-modal-search]'); const results=root.querySelector('[data-notes-search-results]');
  const paint=()=>{const found=rows(); results.innerHTML=found.map(({article,section})=>{const body=String(article.body||'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim(); const lowerBody=body.toLocaleLowerCase(); const matchAt=lowerBody.indexOf((input.value||'').trim().toLocaleLowerCase()); const snippetStart=matchAt>48?matchAt-48:0; const snippet=body.length>120?`${snippetStart?'…':''}${body.slice(snippetStart,snippetStart+120)}${snippetStart+120<body.length?'…':''}`:body; return `<button type="button" class="notes-search-result" data-notes-search-target="${Utils.escapeHtml(article.id)}"><strong>${Utils.escapeHtml(article.title)}</strong><span>${Utils.escapeHtml(snippet)}</span><small>${Utils.escapeHtml(section.title)}</small></button>`;}).join(''); results.querySelectorAll('[data-notes-search-target]').forEach(btn=>btn.onclick=()=>{const id=btn.dataset.notesSearchTarget;const q=input.value.trim();closeModal();const jump=()=>{const target=document.getElementById(`note-${id}`);if(!target){App.notesFilter={...App.notesFilter,subject:'all',type:'all',bookmarked:false,search:''};render();requestAnimationFrame(()=>requestAnimationFrame(jump));return;} window.scrollTo({top:Math.max(0,target.getBoundingClientRect().top+window.scrollY-90),behavior:'auto'});if(q) requestAnimationFrame(()=>highlightNoteSearchMatch(target,q));};requestAnimationFrame(jump);});};
  input.addEventListener('input',event=>{event.stopPropagation(); paint();}); paint();
  root.querySelector('.notes-filter-close').onclick=closeModal; root.querySelector('.notes-search-overlay').onclick=event=>{if(event.target===event.currentTarget) closeModal();}; requestAnimationFrame(()=>input.focus());
}
function openNotesFilterModal(subjects,types){
  const root=document.getElementById('modal-root'); if(!root) return;
  const filter=App.notesFilter||{subject:'all',type:'all',bookmarked:false,search:''};
  const button=(kind,value,label,active)=>`<button type="button" class="notes-filter-choice${active?' active':''}" data-modal-filter-${kind}="${Utils.escapeHtml(value)}">${Utils.escapeHtml(label)}</button>`;
  root.innerHTML=`<div class="modal-overlay notes-filter-overlay" id="modal-overlay"><div class="modal-box notes-filter-modal" role="dialog" aria-modal="true" aria-labelledby="notes-filter-title"><button type="button" class="notes-filter-close" aria-label="关闭">􀆄</button><h3 id="notes-filter-title">更多</h3><div class="notes-more-actions"><button type="button" data-modal-open-import>导入笔记</button><button type="button" data-modal-open-filter>筛选</button><button type="button" data-modal-open-search>搜索</button></div><button type="button" class="notes-filter-import" data-modal-import-notes>导入笔记</button><input class="hidden-input" type="file" multiple accept=".html,.htm,text/html" data-modal-notes-input><div class="notes-filter-search"><input type="search" placeholder="搜索笔记标题或内容" value="${Utils.escapeHtml(filter.search||'')}" data-modal-notes-search><button type="button" data-modal-search-apply>搜索</button></div><div class="notes-filter-section"><h4>笔记本（学科）</h4><div class="notes-filter-choices">${button('subject','all','全部笔记本',filter.subject==='all')}${subjects.map(value=>button('subject',value,value,filter.subject===value)).join('')}</div></div><div class="notes-filter-section"><h4>类型</h4><div class="notes-filter-choices">${button('type','all','全部类型',filter.type==='all')}${types.map(value=>button('type',value,NOTE_TYPE_LABELS[value]||value,filter.type===value)).join('')}</div></div></div></div>`;
  root.querySelector('.notes-more-actions')?.remove(); root.querySelector('.notes-filter-import')?.remove(); root.querySelector('.notes-filter-search')?.remove(); root.querySelectorAll('.notes-filter-section,.notes-filter-favorite').forEach(el=>el.classList.add('is-visible')); const favoriteFilter=root.querySelector('.notes-filter-favorite'); const firstSection=root.querySelector('.notes-filter-section'); if(favoriteFilter&&firstSection) firstSection.parentNode.insertBefore(favoriteFilter,firstSection);
  root.querySelector('.notes-filter-close').onclick=closeModal;
  const filterOpen=root.querySelector('[data-modal-open-filter]'), searchOpen=root.querySelector('[data-modal-open-search]'); if(filterOpen) filterOpen.onclick=()=>{root.querySelectorAll('.notes-filter-section,.notes-filter-favorite').forEach(el=>el.classList.add('is-visible'));}; if(searchOpen) searchOpen.onclick=()=>{root.querySelector('.notes-filter-search').classList.add('is-visible');root.querySelector('[data-modal-notes-search]').focus();};
  const searchInput=root.querySelector('[data-modal-notes-search]'); const searchApply=root.querySelector('[data-modal-search-apply]'); if(searchApply) searchApply.onclick=()=>{App.notesFilter={...filter,search:searchInput.value};closeModal();render();};
  const importButton=root.querySelector('[data-modal-import-notes]'), importInput=root.querySelector('[data-modal-notes-input]');
  const importOpen=root.querySelector('[data-modal-open-import]'); if(importOpen&&importInput) importOpen.onclick=()=>importInput.click();
  if(importButton&&importInput){ importButton.onclick=()=>importInput.click(); importInput.onchange=event=>{const files=Array.from(event.target.files||[]); if(files.length){closeModal();Promise.all(files.map(handleNotesHtmlFile));} event.target.value='';}; }
  root.querySelectorAll('[data-modal-filter-subject]').forEach(btn=>btn.onclick=()=>{App.notesFilter={...filter,subject:btn.dataset.modalFilterSubject};closeModal();render();});
  root.querySelectorAll('[data-modal-filter-type]').forEach(btn=>btn.onclick=()=>{App.notesFilter={...filter,type:btn.dataset.modalFilterType};closeModal();render();});
  const fav=root.querySelector('[data-modal-filter-bookmarked]'); if(fav) fav.onclick=()=>{App.notesFilter={...filter,bookmarked:!filter.bookmarked};closeModal();render();};
  root.querySelector('.notes-filter-overlay').onclick=e=>{if(e.target===e.currentTarget) closeModal();};
}
function bindNotesPageDrop(container){
  if (window.__smcNotesPageDropCleanup) window.__smcNotesPageDropCleanup();
  const overlay=container.querySelector('.notes-drag-overlay');
  if(!overlay) return;
  let depth=0;
  const isHtmlFile=file=>/\.(html?|zip)$/i.test(file?.name||'') || file?.type==='text/html' || file?.type==='application/zip';
  const hasFiles=e=>Array.from(e.dataTransfer?.types||[]).includes('Files') || !!e.dataTransfer?.files?.length;
  const hide=()=>{ depth=0; container.classList.remove('notes-dragging'); overlay.setAttribute('aria-hidden','true'); };
  const enter=e=>{ if(!hasFiles(e)) { hide(); return; } e.preventDefault(); e.stopPropagation(); depth++; container.classList.add('notes-dragging'); overlay.setAttribute('aria-hidden','false'); };
  const leave=e=>{ if(!hasFiles(e)) { hide(); return; } e.preventDefault(); e.stopPropagation(); depth=Math.max(0,depth-1); if(depth===0) hide(); };
  const end=()=>hide();
  const drop=e=>{ if(!hasFiles(e)) { hide(); return; } e.preventDefault(); e.stopPropagation(); hide(); const files=Array.from(e.dataTransfer.files||[]).filter(isHtmlFile); if(files.length) Promise.all(files.map(handleNotesImportFile)); else toast('请导入 HTML 或笔记 ZIP 文件',{icon:'⚠️'}); };
  window.addEventListener('dragenter',enter); window.addEventListener('dragover',enter); window.addEventListener('dragleave',leave); window.addEventListener('dragend',end); window.addEventListener('drop',drop); window.addEventListener('pointerup',end); window.addEventListener('blur',end); window.addEventListener('visibilitychange',end);
  window.__smcNotesPageDropCleanup=()=>{ window.removeEventListener('dragenter',enter); window.removeEventListener('dragover',enter); window.removeEventListener('dragleave',leave); window.removeEventListener('dragend',end); window.removeEventListener('drop',drop); window.removeEventListener('pointerup',end); window.removeEventListener('blur',end); window.removeEventListener('visibilitychange',end); hide(); };
}
function normalizeStoredNoteSvgs(pack){
  if(!pack?.sections) return false;
  let changed=false;
  for(const section of pack.sections) for(const article of section.articles||[]){
    const wrapper=document.createElement('div'); wrapper.innerHTML=article.body||'';
    const svgs=[...wrapper.querySelectorAll('svg')];
    if(!svgs.length) continue;
    svgs.forEach(svg=>{
      const source=document.createDocumentFragment(); source.appendChild(svg.cloneNode(true));
      const clean=sanitizeNoteFragment(source), holder=document.createElement('div'); holder.appendChild(clean);
      const next=holder.querySelector('svg');
      if(next) svg.replaceWith(next); else svg.remove();
    });
    const body=wrapper.innerHTML;
    if(body!==article.body){article.body=body;changed=true;}
  }
  return changed;
}
function bindNotesImport(container){
  const dz=container.querySelector('#notes-dropzone'), input=container.querySelector('#notes-file-input');
  if (!dz||!input) return;
  const choose=()=>input.click();
  const pick=container.querySelector('#pick-notes-file-btn');
  if (pick) pick.onclick=e=>{ e.stopPropagation(); choose(); };
  dz.onclick=e=>{ if(e.target!==input) choose(); };
  dz.onkeydown=e=>{ if(e.key==='Enter'||e.key===' '){e.preventDefault(); choose();} };
  input.onchange=e=>{ if(e.target.files.length) Promise.all(Array.from(e.target.files).map(handleNotesImportFile)); e.target.value=''; };
  ['dragenter','dragover'].forEach(type=>dz.addEventListener(type,e=>{e.preventDefault(); dz.classList.add('dragover');}));
  ['dragleave','drop'].forEach(type=>dz.addEventListener(type,e=>{e.preventDefault(); dz.classList.remove('dragover');}));
  dz.addEventListener('drop',e=>{ if(e.dataTransfer.files?.length) Promise.all(Array.from(e.dataTransfer.files).filter(file=>/\.(html?|zip)$/i.test(file.name||'')).map(handleNotesImportFile)); });
}
function renderSettingsView(container){
  container.className='view-pad fade-in';
  container.innerHTML=`<div class="container"><div class="section-title settings-section-title">设置<span class="line"></span></div><div class="panel settings-summary"><div class="settings-panel-heading"><div><h3>应用设置</h3><p class="muted">主题可通过顶部右侧按钮切换；学习参数在学习页面中调整。</p></div></div></div>${typographySettingsHtml()}${deckLibraryManagementHtml()}${cacheManagementHtml()}</div>`;
  bindTypographySettings(container);
  bindDeckLibraryManagement(container);
  bindCacheManagement(container);
}

/* ============================================================
   §17. 视图：统计仪表盘
   ============================================================ */
function renderStatsView(container){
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
function sanitizeProgressForExport(progress){
  const out = Utils.deepClone(progress || defaultProgress());
  const deleted = new Set(out.deletedSessionIds || []);
  out.sessions = (out.sessions || []).filter(s=>s && s.id && !deleted.has(s.id));
  const totals = { totalSessions:0, totalQuestionsAnswered:0, totalScorePoints:0, totalMaxPoints:0, totalTimeMs:0 };
  const questionStats = {};
  out.sessions.forEach(s=>{
    totals.totalSessions++;
    totals.totalQuestionsAnswered += s.totalQuestions||0;
    totals.totalScorePoints += s.score||0;
    totals.totalMaxPoints += s.maxScore||0;
    totals.totalTimeMs += s.durationMs||0;
    const deckStats = questionStats[s.deckId] || (questionStats[s.deckId] = {});
    (s.details||[]).forEach(d=>{
      const cur = deckStats[d.uid] || (deckStats[d.uid] = {attempts:0, correct:0, wrong:0, mid:0});
      cur.attempts++;
      if (d.status==='ok') cur.correct++;
      else if (d.status==='mid' || d.status==='good') cur.mid++;
      else cur.wrong++;
      cur.lastStatus = d.status;
      cur.lastAt = Math.max(cur.lastAt||0, s.endedAt||s.startedAt||0);
    });
  });
  out.totals = totals;
  out.streak = recomputeStreakFromSessions(out.sessions);
  out.questionStats = questionStats;
  out.reviewBook = normalizeNotebookMap(out.reviewBook);
  out.wrongBook = deriveWrongBookFromSessions(out.sessions, out.wrongBook);
  return out;
}
function zipCrc32(bytes){ let c=~0; for(const b of bytes){ c^=b; for(let i=0;i<8;i++) c=(c>>>1)^((c&1)?0xEDB88320:0); } return (~c)>>>0; }
function zipU16(view,offset,value){ view.setUint16(offset,value,true); }
function zipU32(view,offset,value){ view.setUint32(offset,value>>>0,true); }
function makeStoredZip(files){
  const enc=new TextEncoder(), parts=[], central=[]; let offset=0;
  for(const file of files){ const name=enc.encode(file.name), data=typeof file.text==='string'?enc.encode(file.text):file.data, crc=zipCrc32(data), head=new Uint8Array(30+name.length); const v=new DataView(head.buffer); zipU32(v,0,0x04034b50); zipU16(v,4,20); zipU16(v,8,0); zipU32(v,14,crc); zipU32(v,18,data.length); zipU32(v,22,data.length); zipU16(v,26,name.length); head.set(name,30); parts.push(head,data); const cd=new Uint8Array(46+name.length); const cv=new DataView(cd.buffer); zipU32(cv,0,0x02014b50); zipU16(cv,4,20); zipU16(cv,6,20); zipU32(cv,16,crc); zipU32(cv,20,data.length); zipU32(cv,24,data.length); zipU16(cv,28,name.length); zipU32(cv,42,offset); cd.set(name,46); central.push(cd); offset+=head.length+data.length; }
  const centralSize=central.reduce((n,x)=>n+x.length,0), end=new Uint8Array(22), ev=new DataView(end.buffer); zipU32(ev,0,0x06054b50); zipU16(ev,8,files.length); zipU16(ev,10,files.length); zipU32(ev,12,centralSize); zipU32(ev,16,offset); return new Blob([...parts,...central,end],{type:'application/zip'});
}
async function exportAllDecksZip(){
  const library=await Store.getJSON(STORAGE_KEYS.deckLibrary, []), files=[], manifestFiles=[];
  for(const entry of Array.isArray(library)?library:[]) (entry.sources||[]).forEach((source,index)=>{
    const archive=`decks/${entry.id}/${String(index+1).padStart(3,'0')}-${String(source.name||'deck.json').replace(/[^\w.-]/g,'_')}`;
    files.push({name:archive,text:source.text}); manifestFiles.push({archive,name:source.name||'deck.json',sourceId:source.sourceId||'',deckId:entry.id});
  });
  if(!files.length){ toast('没有可导出的已导入题库',{icon:'⚠️'}); return; }
  files.push({name:'manifest.json',text:JSON.stringify({type:'smc-deck-library',version:2,exportedAt:Date.now(),files:manifestFiles,decks:(library||[]).map(x=>({id:x.id,title:x.title,sources:(x.sources||[]).map(s=>({name:s.name,sourceId:s.sourceId||''}))}))},null,2)});
  Utils.downloadBlob(`SpacedMemoryCards_题库_${Utils.todayStr()}.zip`,makeStoredZip(files)); toast('题库 ZIP 已导出',{icon:'⬇️'});
}
async function exportAllData(){
  const progress = sanitizeProgressForExport(App.progress);
  const deckRegistry = await Store.getJSON(STORAGE_KEYS.deckRegistry, []);
  Utils.downloadJSON(`SpacedMemoryCards_数据_${Utils.todayStr()}.json`, {
    _type:'smc-data',
    version:2,
    exportedAt:Date.now(),
    settings:App.settings,
    progress,
    notebooks:{ reviewBook:progress.reviewBook, wrongBook:progress.wrongBook },
    deckRegistry:Array.isArray(deckRegistry) ? deckRegistry : [],
    deck:App.deck ? {id:App.deck.id, title:App.deck.meta.title} : null,
    srs:await exportAllSrs()
  });
  toast('数据已导出', {icon:'⬇️'});
}
function recomputeStreakFromSessions(sessions){
  const days = [...new Set(sessions.map(s=>Utils.todayStr(s.endedAt||s.startedAt)))].sort();
  let current=0, longest=0, prev=null;
  days.forEach(d=>{
    if (prev){
      const diffDays = Math.round((new Date(d)-new Date(prev))/86400000);
      current = diffDays===1 ? current+1 : 1;
    } else current = 1;
    longest = Math.max(longest, current);
    prev = d;
  });
  const today = Utils.todayStr(), yesterday = Utils.todayStr(Date.now()-86400000);
  const lastDay = days[days.length-1]||null;
  if (lastDay!==today && lastDay!==yesterday) current = 0;
  return { current, longest, lastDate:lastDay };
}
function rebuildProgressDerivedState(){
  const sessions = App.progress.sessions || [];
  const totals = { totalSessions:0, totalQuestionsAnswered:0, totalScorePoints:0, totalMaxPoints:0, totalTimeMs:0 };
  const questionStats = {};
  sessions.forEach(s=>{
    totals.totalSessions++;
    totals.totalQuestionsAnswered += s.totalQuestions||0;
    totals.totalScorePoints += s.score||0;
    totals.totalMaxPoints += s.maxScore||0;
    totals.totalTimeMs += s.durationMs||0;
    const deckStats = questionStats[s.deckId] || (questionStats[s.deckId] = {});
    (s.details||[]).forEach(d=>{
      const cur = deckStats[d.uid] || (deckStats[d.uid] = {attempts:0, correct:0, wrong:0, mid:0});
      cur.attempts++;
      if (d.status==='ok') cur.correct++;
      else if (d.status==='mid' || d.status==='good') cur.mid++;
      else cur.wrong++;
      cur.lastStatus = d.status;
      cur.lastAt = Math.max(cur.lastAt||0, s.endedAt||s.startedAt||0);
    });
  });
  App.progress.totals = totals;
  App.progress.streak = recomputeStreakFromSessions(sessions);
  App.progress.questionStats = questionStats;
}
function normalizeNotebookMap(book){
  const out = {};
  if (!book || typeof book!=='object') return out;
  Object.keys(book).forEach(deckId=>{
    out[deckId] = normalizeUidList(book[deckId]);
  });
  return out;
}
function deriveWrongBookFromSessions(sessions, baseBook={}){
  const out = normalizeNotebookMap(baseBook);
  const ordered = (Array.isArray(sessions) ? sessions : [])
    .filter(s=>s && s.deckId)
    .slice()
    .sort((a,b)=>(a.startedAt||a.endedAt||0) - (b.startedAt||b.endedAt||0));
  ordered.forEach(s=>{
    const list = out[s.deckId] || (out[s.deckId] = []);
    (s.details || []).forEach(d=>{
      if (!d || !d.uid) return;
      if (d.status==='no' && !list.includes(d.uid)) list.push(d.uid);
      if (s.sourceScope==='wrong' && d.status==='ok'){
        const idx = list.indexOf(d.uid);
        if (idx>=0) list.splice(idx, 1);
      }
    });
  });
  return out;
}
async function deleteSessionRecord(id){
  App.progress.deletedSessionIds = Array.from(new Set([...(App.progress.deletedSessionIds||[]), id]));
  App.progress.sessions = (App.progress.sessions||[]).filter(s=>s.id!==id);
  rebuildProgressDerivedState();
  await saveProgress();
  toast('学习记录已删除', {icon:'−'});
  render();
}
async function importConfigObj(incoming, opts={}){
  if (!incoming || typeof incoming!=='object') throw new Error('文件内容不是合法的配置对象');
  App.settings = normalizeSettings(incoming);
  await saveSettings();
  applyTheme();
  if (!opts.silent) toast('配置已导入', {icon:'✅'});
}
async function importHistoryObj(progressObj, opts={}){
  if (!progressObj || !Array.isArray(progressObj.sessions)) throw new Error('文件内容不是合法的学习记录');
  const deletedIds = new Set([...(App.progress.deletedSessionIds||[]), ...(progressObj.deletedSessionIds||[])]);
  App.progress.deletedSessionIds = [...deletedIds];
  const incomingSessions = progressObj.sessions;
  const existingIds = new Set(App.progress.sessions.map(s=>s.id));
  const newOnes = incomingSessions.filter(s=>s && s.id && !deletedIds.has(s.id) && !existingIds.has(s.id));
  const merged = App.progress.sessions
    .filter(s=>s && s.id && !deletedIds.has(s.id))
    .concat(newOnes)
    .sort((a,b)=>b.startedAt-a.startedAt)
    .slice(0,300);
  App.progress.sessions = merged;
  const notebookFallback = progressObj.notebooks || {};
  const reviewSource = Object.assign({}, notebookFallback.reviewBook || {}, progressObj.reviewBook || {});
  const wrongSource = Object.assign({}, notebookFallback.wrongBook || {}, progressObj.wrongBook || {});
  const incomingBooks = {
    reviewBook:normalizeNotebookMap(reviewSource),
    wrongBook:deriveWrongBookFromSessions(progressObj.sessions, wrongSource)
  };
  ['reviewBook','wrongBook'].forEach(k=>{
    App.progress[k] = App.progress[k] || {};
    const incoming = incomingBooks[k] || {};
    Object.keys(incoming).forEach(deckId=>{
      const set = new Set(normalizeUidList(App.progress[k][deckId]).concat(normalizeUidList(incoming[deckId])));
      App.progress[k][deckId] = [...set];
    });
  });
  const incomingAnnotations=progressObj.cardAnnotations && typeof progressObj.cardAnnotations==='object' ? progressObj.cardAnnotations : {};
  App.progress.cardAnnotations=App.progress.cardAnnotations||{};
  Object.entries(incomingAnnotations).forEach(([deckId,notes])=>{
    if(!notes || typeof notes!=='object') return;
    App.progress.cardAnnotations[deckId]=Object.assign({},App.progress.cardAnnotations[deckId]||{},notes);
  });
  rebuildProgressDerivedState();
  await saveProgress();
  if (!opts.silent) toast(`已导入并合并 ${newOnes.length} 条新记录`, {icon:'✅'});
}
async function importDeckRegistry(registry){
  if (!Array.isArray(registry)) return;
  const existing = await Store.getJSON(STORAGE_KEYS.deckRegistry, []);
  const byId = new Map();
  if (Array.isArray(existing)){
    existing.forEach(d=>{ if (d && d.id) byId.set(d.id, d); });
  }
  registry.forEach(d=>{
    if (!d || !d.id) return;
    const prev = byId.get(d.id) || {};
    byId.set(d.id, Object.assign({}, prev, d, {
      lastUsed:Math.max(prev.lastUsed || 0, d.lastUsed || 0)
    }));
  });
  await Store.setJSON(STORAGE_KEYS.deckRegistry, [...byId.values()]);
}
async function importAllDataObj(obj){
  if (obj.settings) await importConfigObj(obj.settings, {silent:true});
  if (obj.progress) await importHistoryObj(Object.assign({}, obj.progress, {notebooks:obj.notebooks || obj.progress.notebooks}), {silent:true});
  if (obj.deckRegistry) await importDeckRegistry(obj.deckRegistry);
  if (obj.srs) await importAllSrs(obj.srs);
  toast('数据导入完成', {icon:'✅'});
}
async function importData(file){
  try{
    const text = await Utils.readFileAsText(file);
    const obj = JSON.parse(text);
    if (obj && obj._type==='smc-data') await importAllDataObj(obj);
    else if (obj && obj._type==='yika-config') await importConfigObj(obj.settings);
    else if (obj && obj._type==='yika-history') await importHistoryObj(obj.progress);
    else if (obj && obj.settings && obj.progress) await importAllDataObj(obj);
    else if (obj && obj.settings && !obj.progress) await importConfigObj(obj.settings); // 兼容无 _type 标记的旧配置文件
    else if (obj && obj.progress && Array.isArray(obj.progress.sessions)) await importHistoryObj(obj.progress); // 兼容无 _type 标记的旧记录文件
    else throw new Error('无法识别该文件，请确认选择的是本应用导出的数据 JSON。');
    render();
  }catch(e){ toast('导入失败：'+e.message, {icon:'⚠️', duration:3600}); }
}


/* ============================================================
   §18. 启动初始化
   ============================================================ */
async function initApp(){
  // 先绘制可操作的导入页，后台再恢复本地状态；刷新不再停留在空白根节点。
  document.body.classList.add('no-initial-view-transition');
  App.settings = defaultSettings();
  App.progress = defaultProgress();
  App.view = 'load';
  applyTheme();
  document.documentElement.classList.remove('app-booting');
  try{ render(); }catch(e){}
  try{
    App.settings = await loadSettings();
    App.progress = await loadProgress();
    App.notesPackage = await Store.getJSON(STORAGE_KEYS.notesPackage, null);
    if (hydrateNotesPackageTimestamps(App.notesPackage)) await Store.setJSON(STORAGE_KEYS.notesPackage, App.notesPackage);
    if (normalizeStoredNoteSvgs(App.notesPackage)) await Store.setJSON(STORAGE_KEYS.notesPackage, App.notesPackage);
    // 仅对可识别的旧版断裂 TeX 做一次迁移；正常笔记刷新不再整包解析并重绘公式。
    if (repairNotesPackageMath(App.notesPackage)) await Store.setJSON(STORAGE_KEYS.notesPackage, App.notesPackage);
    App.notesScrollY = await Store.getJSON(STORAGE_KEYS.notesScrollY, 0);
    App.notesReadingState = await Store.getJSON(STORAGE_KEYS.notesReadingState, {sourceName:'all',cardId:''});
    if (App.notesReadingState && typeof App.notesReadingState.sourceName==='string' && App.notesReadingState.sourceName !== 'all') App.notesFilter = {...App.notesFilter, sourceName:App.notesReadingState.sourceName};
    const savedTocCollapsed = await Store.getJSON(STORAGE_KEYS.notesTocCollapsed, null);
    if (typeof savedTocCollapsed === 'boolean') App.notesTocCollapsed = savedTocCollapsed;
    const savedTocFavoritesOnly = await Store.getJSON(STORAGE_KEYS.notesTocFavoritesOnly, null);
    if (typeof savedTocFavoritesOnly === 'boolean') App.notesTocFavoritesOnly = savedTocFavoritesOnly;
    App.notesBookmarks = new Set(await Store.getJSON(STORAGE_KEYS.notesBookmarks, []));
    App.notesHighlights = await Store.getJSON(STORAGE_KEYS.notesHighlights, {});
    App.notesImageZoom = await Store.getJSON(STORAGE_KEYS.notesImageZoom, {});
    applyTheme();
    if (window.matchMedia){
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      const onSystemThemeChange = ()=>{ if ((App.settings.themeMode||'auto')==='auto'){ applyTheme(); renderNav(); } };
      if (mq.addEventListener) mq.addEventListener('change', onSystemThemeChange);
      else if (mq.addListener) mq.addListener(onSystemThemeChange);
    }

    // 每次启动都检查部署包内声明的 JSON 题库；缓存的上次题库仍用于恢复当前学习位置。
    let cachedDeck = await Store.getJSON(STORAGE_KEYS.lastDeck, null);
    // 旧版曾把对象型简答答案缓存为字面量 "[object Object]"。直接沿用该
    // lastDeck 会让修正后的渲染器仍显示旧字符串，因此从原始题库源重建一次。
    const hasBrokenAnswerCache = hasLegacyObjectAnswer(cachedDeck);
    if (hasBrokenAnswerCache){
      const restored=(await loadDeckLibrary()).find(deck=>deck.id===cachedDeck.id);
      if (restored){
        cachedDeck=restored;
        await Store.setJSON(STORAGE_KEYS.lastDeck,cachedDeck);
      }
    }
    const hasCachedDeck = !!(cachedDeck && Array.isArray(cachedDeck.questions) && cachedDeck.questions.length);
    App.localDecks = await loadLocalDeckFiles();
    for (const localDeck of App.localDecks){
      if(localDeck.sourceText){ await saveDeckSource(localDeck,localDeck.sourceText,localDeck.sourceName||`${localDeck.meta.title}.json`); delete localDeck.sourceText; }
    }
    for (const storedDeck of await loadDeckLibrary()){ const idx=App.localDecks.findIndex(item=>item.id===storedDeck.id); if(idx>=0) App.localDecks[idx]=mergeDeckInstances(App.localDecks[idx],storedDeck); else App.localDecks.push(storedDeck); }
    if (hasCachedDeck && !App.localDecks.some(deck=>deck.id===cachedDeck.id)) App.localDecks.unshift(cachedDeck);
    // 已缓存笔记包时不在每次刷新中重复拉取并解析同目录 HTML。
    if (!App.notesPackage) await loadLocalAssociatedNotes(App.localDecks.map(deck=>deck.id));
    const activeDraft = await Store.getJSON(STORAGE_KEYS.activeSession, null);
    let initialDeck = null;
    if (activeDraft && activeDraft.deckId){
      initialDeck = App.localDecks.find(d=>d.id===activeDraft.deckId) || (cachedDeck && cachedDeck.id===activeDraft.deckId ? cachedDeck : null);
    }
    if (!initialDeck && cachedDeck && Array.isArray(cachedDeck.questions) && cachedDeck.questions.length){
      initialDeck = App.localDecks.find(d=>d.id===cachedDeck.id) || cachedDeck;
    }
    if (!initialDeck && App.localDecks.length===1){
      initialDeck = App.localDecks[0];
    }

    if (initialDeck && Array.isArray(initialDeck.questions) && initialDeck.questions.length){
      App.deck = Utils.deepClone(initialDeck);
      App.srs = await loadSrs(App.deck.id);
      TYPE_ORDER.forEach(t=>{
        if (App.deck.byType[t] && App.deck.byType[t].length && !(t in App.settings.includeTypes)) App.settings.includeTypes[t]=true;
      });
      App.settings.tfFilter = 'all';
      await registerDeck(App.deck);
      await Store.setJSON(STORAGE_KEYS.lastDeck, App.deck);
      if (activeDraft && activeDraft.deckId===App.deck.id && activeDraft.session && activeDraft.session.status==='active'){
        App.session = activeDraft.session;
        if (restoreMultiBlankTextInputs(App.session)) await persistActiveSession();
        App.srs = activeDraft.srs || App.srs || {};
        App.view = App.session.phase==='grading' ? 'grading' : 'quiz';
      } else {
        App.view = 'setup';
      }
    } else {
      App.view = 'load';
    }
    const rememberedView = cachedCurrentView() || await Store.getJSON(STORAGE_KEYS.currentView, null);
    const rememberedRecordId = await Store.getJSON(STORAGE_KEYS.recordDetailId, null);
    if (!activeDraft && ['notes','stats','settings','setup','browse'].includes(rememberedView) && (rememberedView!=='browse' || App.deck)) App.view = rememberedView;
    else if (!activeDraft && rememberedView==='record' && rememberedRecordId && App.progress.sessions.some(item=>item.id===rememberedRecordId)){ App.recordDetailId=rememberedRecordId; App.view='record'; }
  }catch(e){
    console.error('初始化失败，回退到默认状态', e);
    App.settings = App.settings || defaultSettings();
    App.progress = App.progress || defaultProgress();
    App.view = 'load';
  }
  // 本地字体使用 optional 策略，避免刷新后交换字体；状态恢复完成后直接更新页面。
  try{
    render();
  }catch(e){
    console.error('首屏渲染失败，回退到题库载入页', e);
    App.view='load';
    const view=document.getElementById('view');
    if (view) view.innerHTML='<div class="view-pad"><div class="container"><div class="empty-state"><h2>载入题库</h2><p>请重新选择或拖入题库文件。</p></div></div></div>';
  }
  requestAnimationFrame(()=>document.body.classList.remove('no-initial-view-transition'));
}
initApp();
