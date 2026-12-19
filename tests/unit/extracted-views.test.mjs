import test from 'node:test';
import assert from 'node:assert/strict';
import { renderGradingView } from '../../src/ui/grading-view.js';
import { renderReportView } from '../../src/ui/report-view.js';

test('grading view renders self-evaluation and advances through injected actions', () => {
  const listeners = [];
  const btn = { dataset: { sg: 'good' }, addEventListener: (_name, fn) => listeners.push(fn) };
  const container = { innerHTML: '', className: '' };
  let finalized = false;
  const session = { results: [{ graded:false, question:'Explain', pendingUserText:'A', reference:'B', maxScore:3 }], gradingTotal:1 };
  renderGradingView(container, {
    App: { session }, Utils: { escapeHtml:String }, typeLabelHtml:()=>'<label/>', renderSelfGradeGrid:()=>'<buttons/>',
    finalizeSession: async()=>{}, finalizeGradingEntry:()=>{ finalized=true; }, persistActiveSession(){}, transitionRender(fn){fn();}, render(){},
    document: { querySelectorAll:()=>[btn] },
  });
  assert.match(container.innerHTML, /自评判分 1 \/ 1/);
  listeners[0]();
  assert.equal(finalized, true);
});

test('report view renders report data and restarts from its bound action', () => {
  const handlers = new Map();
  const nodes = new Map(['report-restart-btn','report-study-btn','report-preview-btn'].map((id)=>[id,{onclick:null}]));
  const container = { innerHTML:'', className:'', querySelectorAll:()=>[], };
  let restarted = false;
  const report = { id:'r1', byType:{single:{total:1,maxScore:1,score:1}}, questionSnapshots:[], details:[],
    partial:true, score:1, maxScore:1, mode:'learn', percentage:100,totalQuestions:1,durationMs:1,endedAt:0 };
  renderReportView(container, { App:{lastReport:report}, Utils:{fmtScore:String,escapeHtml:String,fmtClock:String,fmtDateShort:String},
    TYPE_ORDER:['single'], buildTypeBarChart:()=>'<chart/>', animateScoreCounter(){}, recordContextLabel:()=> 'Demo',
    startSession(){restarted=true;}, render(){}, renderFillAnswerPartsHtml:()=>'', plainAnswer:String, getCardAnnotation:()=>'', detailScoreText:()=>'',
    document:{getElementById:(id)=>nodes.get(id)||null},
  });
  assert.match(container.innerHTML, /report-hero/);
  nodes.get('report-restart-btn').onclick();
  assert.equal(restarted,true);
});

test('report view constrains imported detail status before using it in a CSS class', () => {
  const nodes = new Map(['report-study-btn','report-restart-btn'].map((id)=>[id,{onclick:null}]));
  const container = { innerHTML:'', className:'', querySelectorAll:()=>[] };
  const report = { id:'r1', byType:{}, questionSnapshots:[], details:[{
    uid:'q1',type:'shortAnswer',status:'no"><img src=x onerror=alert(1)>',question:'Q',userAnswer:'',correctAnswer:'A'
  }], partial:true, score:0, maxScore:1, mode:'learn', percentage:0,totalQuestions:1,durationMs:1,endedAt:0 };
  const escapeHtml=(value)=>String(value??'').replace(/[&<>"']/g,(char)=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  renderReportView(container, { App:{lastReport:report}, Utils:{fmtScore:String,escapeHtml,fmtClock:String,fmtDateShort:String},
    TYPE_ORDER:[], buildTypeBarChart:()=>'<chart/>', animateScoreCounter(){}, recordContextLabel:()=> 'Demo', startSession(){}, render(){},
    renderFillAnswerPartsHtml:()=>'', plainAnswer:String, getCardAnnotation:()=>'', detailScoreText:()=>'',
    document:{getElementById:(id)=>nodes.get(id)||null},
  });
  assert.match(container.innerHTML,/class="qa-status no"/);
  assert.doesNotMatch(container.innerHTML,/<img src=x/);
});
