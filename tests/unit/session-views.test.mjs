import test from 'node:test';
import assert from 'node:assert/strict';
import { renderQuizView } from '../../src/ui/quiz-view.js';
import { renderSettingsView } from '../../src/ui/settings-view.js';
import { renderStatsView } from '../../src/ui/stats-view.js';
import { renderRecordDetailView } from '../../src/ui/record-view.js';
import { renderNotesView } from '../../src/ui/notes-view.js';

test('quiz view routes an absent session back to setup', () => {
  const app = { session:null, view:'quiz' };
  let rendered = false;
  renderQuizView({}, { App:app, render(){ rendered=true; } });
  assert.equal(app.view,'setup');
  assert.equal(rendered,true);
});

test('settings view composes sections and invokes their binders', () => {
  const container = { innerHTML:'', className:'' };
  const called=[];
  renderSettingsView(container, {
    typographySettingsHtml:()=>'<type/>', deckLibraryManagementHtml:()=>'<decks/>', cacheManagementHtml:()=>'<cache/>',
    bindTypographySettings:()=>called.push('typography'), bindDeckLibraryManagement:()=>called.push('decks'),
    bindCacheManagement:()=>called.push('cache'),
  });
  assert.match(container.innerHTML, /<type\/>.*<decks\/>.*<cache\/>/);
  assert.deepEqual(called,['typography','decks','cache']);
});

test('stats view renders empty-state dashboard from injected state', () => {
  const container = { innerHTML:'', className:'', querySelectorAll:()=>[] };
  const progress = { sessions:[], totals:{totalMaxPoints:0,totalScorePoints:0,totalSessions:0,totalQuestionsAnswered:0,totalTimeMs:0}, streak:{current:0,longest:0} };
  renderStatsView(container, { App:{progress}, Utils:{fmtClock:String}, aggregateByType:()=>[],
    buildTypeBarChart:()=>'<chart/>', buildSparkline:()=>'<spark/>', recordContextLabel:()=>'', findDeckTitle:()=>'',
    findSessionRecord:()=>null, dataManagementHtml:()=>'<data/>', confirmModal(){}, deleteSessionRecord(){}, bindDataManagement(){}, render(){},
  });
  assert.match(container.innerHTML,/总览/);
  assert.match(container.innerHTML,/还没有任何学习记录/);
});

test('stats history escapes imported session IDs before writing HTML attributes', () => {
  const container = { innerHTML:'', className:'', querySelectorAll:()=>[] };
  const id = 's1" onclick="alert(1)<script>';
  const progress = {
    sessions:[{id,startedAt:1,score:1,maxScore:1,percentage:100,durationMs:0}],
    totals:{totalMaxPoints:1,totalScorePoints:1,totalSessions:1,totalQuestionsAnswered:1,totalTimeMs:0},
    streak:{current:1,longest:1}
  };
  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  renderStatsView(container, {
    App:{progress}, Utils:{fmtClock:String,fmtDateTime:()=> 'date time',fmtScore:String,escapeHtml}, aggregateByType:()=>[],
    buildTypeBarChart:()=>'<chart/>', buildSparkline:()=>'<spark/>', recordContextLabel:()=>'<unsafe/>', findDeckTitle:()=>'',
    findSessionRecord:()=>null, dataManagementHtml:()=>'<data/>', confirmModal(){}, deleteSessionRecord(){}, bindDataManagement(){}, render(){},
  });
  assert.match(container.innerHTML,/data-session-id="s1&quot; onclick=&quot;alert\(1\)&lt;script&gt;"/);
  assert.match(container.innerHTML,/data-delete-session="s1&quot; onclick=&quot;alert\(1\)&lt;script&gt;"/);
  assert.doesNotMatch(container.innerHTML,/<script>/);
});

test('record detail returns to stats when the selected session has expired', () => {
  const app = { recordDetailId:'missing', view:'record' };
  let rendered = false;
  renderRecordDetailView({}, { App:app, findSessionRecord:()=>null, render(){ rendered=true; } });
  assert.equal(app.view,'stats');
  assert.equal(rendered,true);
});

test('notes view delegates rendering to the injected legacy adapter', () => {
  const root = {};
  let received;
  renderNotesView(root, { renderLegacyNotesView:(container)=>{ received=container; } });
  assert.equal(received,root);
});

test('notes view composes a package page from its view model and binds afterward', () => {
  const root = { innerHTML:'', className:'' };
  const section = { id:'s1', title:'第一节', articles:[{ id:'a1', title:'知识点', body:'内容', type:'concept' }] };
  const model = { filteredSections:[section], visibleTocGroups:[{ title:'第一章', sections:[section] }], tocCollapsed:false, favoritesOnly:false };
  let bound;
  renderNotesView(root, {
    App:{ notesPackage:{ subject:'数学', title:'笔记', sections:[section] }, notesBookmarks:new Set() },
    Utils:{ escapeHtml:(value)=>String(value).replaceAll('<','&lt;') },
    buildNotesPageModel:()=>model,
    isArticleLinked:()=>false, noteTocTitle:String, noteBookmarkIcon:()=>'<i/>', noteTagHtml:()=>'',
    bindAfterRender:(container, received)=>{ bound={container,received}; },
  });
  assert.match(root.innerHTML,/notes-shell/);
  assert.match(root.innerHTML,/第一章/);
  assert.match(root.innerHTML,/知识点/);
  assert.equal(bound.container,root);
  assert.equal(bound.received,model);
});
