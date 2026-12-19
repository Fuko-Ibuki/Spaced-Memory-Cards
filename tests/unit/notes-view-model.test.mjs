import test from 'node:test';
import assert from 'node:assert/strict';
import { buildNotesPageModel, buildNotesVisibleSections, filterNotesSections, toggleNoteBookmark } from '../../src/domain/notes/view-model.js';
import { applyNoteHighlight, bindNotesBackToTop, bindNotesBookmarkControl, bindNotesCalendarButton, bindNotesFilterControls, bindNotesHighlightControls, bindNotesHeadingClearance, bindNotesImageZoom, bindNotesImport, bindNotesMoreMenu, bindNotesPageDrop, bindNotesTocControls, bindNotesTocNavigation, buildNotesCalendar, clearPendingNotesTocBookmarks, createNotesScrollController, getNoteRangeAtTextOffset, getNoteSelectedTextLength, getNoteTextOffset, getNotesCalendarDateKey, getNotesReadingDate, highlightNoteSearchMatch, openNotesFilterModal, openNotesSearchModal, renderNotesFilterMenu, renderNotesMoreMenu, renderNotesPage, renderNotesSections, renderNotesToc, restoreNotesHighlights, showNotesCalendar, toggleNoteHighlightSelection, toggleNotesBookmark, updateNotesHeadingClearance } from '../../src/ui/notes-view.js';

const pack = { subject:'微分方程', sections:[
  { id:'s1', chapterTitle:'第一章', sourceSubject:'微分方程', title:'方程', articles:[{id:'a',title:'解法'},{id:'b',title:'存在性'}] },
  { id:'s2', chapterTitle:'第一章', sourceSubject:'微分方程', title:'习题', articles:[{id:'c',title:'练习'}] },
  { id:'s3', chapterTitle:'第二章', sourceSubject:'线性代数', title:'矩阵', articles:[{id:'d',title:'特征值'}] },
] };

test('notes view model filters sources, keeps only favorites, and groups sections in source order', () => {
  const result = buildNotesVisibleSections(pack, { sourceFilter:'subject:微分方程', favoritesOnly:true, bookmarks:new Set(['b','c']) });
  assert.deepEqual(result.sections.map((section)=>[section.id,section.articles.map((article)=>article.id)]), [['s1',['b']],['s2',['c']]]);
  assert.equal(result.groups.length,1);
  assert.equal(result.groups[0].title,'第一章');
  assert.deepEqual(result.groups[0].sections.map((section)=>section.id),['s1','s2']);
});

test('notes view model derives stable source keys and removes empty sections', () => {
  const sourcePack = { sections:[
    { id:'a', sourceName:'notes.html', articles:[{id:'1'}] },
    { id:'b', sourceName:'other.html', articles:[{id:'2'}] },
  ] };
  const sourceResult = buildNotesVisibleSections(sourcePack, { sourceFilter:'file:notes' });
  assert.deepEqual(sourceResult.sections.map((section)=>section.id),['a']);
  const result = buildNotesVisibleSections(sourcePack, { sourceFilter:'file:notes', favoritesOnly:true, bookmarks:new Set() });
  assert.deepEqual(result.sections,[]);
  assert.deepEqual(result.groups,[]);
});

test('notes view model tolerates malformed packages, article arrays, and bookmark state', () => {
  const model = buildNotesPageModel({ sections: [null, { sourceLabel: 'bad', articles: 'broken' }] }, {
    notesFilter: { bookmarked: true }, notesBookmarks: null, notesTocFavoritesOnly: true
  });
  assert.deepEqual(model.noteSources, [{ key: 'file:bad', label: 'bad' }]);
  assert.deepEqual(model.filteredSections, []);
  assert.deepEqual(model.visibleTocGroups, []);
  assert.deepEqual(buildNotesVisibleSections({ sections: 'broken' }, { bookmarks: null }), { sections: [], groups: [] });
  assert.deepEqual(filterNotesSections([null], { bookmarks: null }), []);
});

test('notes filters compose subject, type, bookmark, and body query without changing order', () => {
  const sections = [
    { id:'s1', sourceSubject:'数学', articles:[
      { id:'a', title:'矩阵', body:'线性变换', type:'concept' },
      { id:'b', title:'矩阵证明', body:'可逆', type:'proof' },
    ] },
    { id:'s2', sourceSubject:'物理', articles:[{ id:'c', title:'矩阵', body:'线性变换', type:'concept' }] },
  ];
  const filtered = filterNotesSections(sections, { subject:'数学', types:['concept','proof'], bookmarked:true, query:'线性', bookmarks:new Set(['a','c']) });
  assert.deepEqual(filtered.map((section)=>[section.id,section.articles.map((article)=>article.id)]),[['s1',['a']]]);
  const page = buildNotesPageModel({ sections }, { notesFilter:{subject:'数学',type:'concept',bookmarked:true,search:'线性'}, notesBookmarks:new Set(['a','c']) });
  assert.deepEqual(page.filteredSections.map((section)=>section.id),['s1']);
  assert.deepEqual(page.filteredSections[0].articles.map((article)=>article.id),['a']);
  assert.deepEqual(page.visibleTocGroups.map((group)=>group.title),['笔记']);
});

test('notes directory renderer escapes labels and places bookmark controls within links', () => {
  const html = renderNotesToc([{ title:'<第一章>', sections:[{ id:'s1', title:'小节', articles:[{ id:'a1', title:'收藏项' }] }] }], {
    escapeHtml:(value)=>String(value).replaceAll('<','&lt;').replaceAll('>','&gt;'),
    formatTitle:String, bookmarkIcon:()=>'<svg/>', bookmarks:new Set(['a1']),
  });
  assert.match(html,/&lt;第一章&gt;/);
  assert.match(html,/class="notes-toc-bookmark on"/);
  assert.match(html,/data-note-target="note-a1"/);
});

test('notes content renderer preserves section/article order and renders linked tests and bookmarks', () => {
  const html = renderNotesSections([{ id:'s1', title:'第一节', articles:[
    { id:'a1', title:'知识点', body:'<p>正文</p>', testConfig:{ id:'q1' } },
  ] }], { escapeHtml:String, isArticleLinked:()=>true, noteTag:()=>'<span>概念</span>', bookmarkIcon:()=>'<svg/>', bookmarks:new Set(['a1']) });
  assert.match(html,/data-note-test="a1"/);
  assert.match(html,/class="note-bookmark-btn on"/);
  assert.match(html,/<div class="note-rich"><p>正文<\/p><\/div>/);
});

test('bookmark state toggles by ID and button supports click and keyboard activation', () => {
  const bookmarks = new Set();
  assert.equal(toggleNoteBookmark(bookmarks,'n1'),true);
  assert.equal(toggleNoteBookmark(bookmarks,'n1'),false);
  assert.deepEqual([...bookmarks],[]);
  const handlers = {};
  const button = { dataset:{noteBookmark:'n2'}, onclick:null, onkeydown:null };
  const events=[];
  bindNotesBookmarkControl(button,(id)=>events.push(id));
  const event={preventDefault(){},stopPropagation(){},key:'Enter'};
  button.onclick(event);
  button.onkeydown(event);
  button.onkeydown({...event,key:'Escape'});
  assert.deepEqual(events,['n2','n2']);
});

test('notes page model derives filter choices, normalized query and favorite-only directory', () => {
  const model = buildNotesPageModel(pack, {
    notesFilter:{ subject:'线性代数', type:'concept', bookmarked:false, search:'  MATRIX  ', sourceName:'subject:线性代数' },
    notesTocFavoritesOnly:true, notesTocCollapsed:true, notesBookmarks:new Set(['d']),
  });
  assert.equal(model.query,'matrix');
  assert.equal(model.sourceFilter,'subject:线性代数');
  assert.deepEqual(model.types,['concept']);
  assert.deepEqual(model.selectedTypes,['concept']);
  assert.deepEqual(model.filteredSections,[]);
  assert.deepEqual(model.visibleTocGroups,[]);
  assert.equal(model.tocCollapsed,true);
});

test('notes filter and overflow menus preserve active state and escape labels', () => {
  const notesFilter={subject:'数学<',type:'concept',bookmarked:true};
  const escapeHtml=(value)=>String(value).replaceAll('<','&lt;').replaceAll('>','&gt;');
  const filter=renderNotesFilterMenu({notesFilter,subjects:['数学<'],types:['concept'],selectedTypes:['concept'],typeLabels:{concept:'概念'},escapeHtml});
  assert.match(filter,/checked/);
  assert.match(filter,/value="数学&lt;"/);
  assert.match(filter,/概念/);
  const more=renderNotesMoreMenu({noteSources:[{key:'subject:数学<',label:'数学<'},{key:'file:notes',label:'Notes'}],sourceFilter:'all',escapeHtml});
  assert.match(more,/data-menu-import/);
  assert.match(more,/data-notes-source="subject:数学&lt;"/);
  assert.match(more,/显示全部/);
});

test('notes filter controls emit immutable filter updates and request rerender', () => {
  const subjectButton={dataset:{notesFilterSubject:'線性代數'},onclick:null};
  const typeInput={value:'concept',checked:false,onchange:null};
  const resetButton={onclick:null};
  const selectors={
    '[data-notes-filter-subject]':[subjectButton],
    '[data-notes-heading-filter-reset]':[resetButton],
    '[data-notes-heading-subject]':[],
    '[data-notes-heading-type]':[typeInput],
    '[data-notes-filter-type]':[],
  };
  const container={querySelectorAll:(selector)=>selectors[selector]||[],querySelector:()=>null};
  const updates=[]; let renders=0;
  const notesFilter={subject:'all',type:['concept'],bookmarked:false,search:''};
  bindNotesFilterControls(container,{notesFilter,types:['concept','proof'],selectedTypes:['concept'],updateFilter:(next)=>updates.push(next),render:()=>renders++});
  subjectButton.onclick();
  typeInput.onchange();
  resetButton.onclick();
  assert.equal(updates[0].subject,'線性代數');
  assert.deepEqual(updates[1].type,[]);
  assert.deepEqual(updates[2].type,['concept','proof']);
  assert.equal(renders,3);
});

test('notes page shell renders collapsed and expanded states and escapes title fields', () => {
  const escapeHtml=(value)=>String(value).replaceAll('<','&lt;').replaceAll('>','&gt;');
  const html=renderNotesPage({subject:'<数学>',toc:'<nav/>',content:'<article/>',documentTitle:'<章>',tocCollapsed:true,favoritesOnly:true,chapterTestId:'test-1'}, {escapeHtml,bookmarkIcon:()=>'<svg/>'});
  assert.match(html,/notes-shell notes-has-package/);
  assert.match(html,/notes-layout toc-collapsed/);
  assert.match(html,/data-note-test="test-1"/);
  assert.match(html,/&lt;章&gt;/);
  assert.match(html,/aria-pressed="true"/);
  assert.match(html,/<nav\/><\/div><\/aside>/);
});

test('notes image zoom persists toggles for a figure media control', () => {
  const classes=new Set();
  const media={dataset:{},classList:{toggle(name,force){ const on=force??!classes.has(name); on?classes.add(name):classes.delete(name); return on; }},
    closest:()=>card,appendChild(button){this.button=button;}};
  const card={id:'note-a',querySelectorAll:(selector)=>selector==='figure,img,svg'?[media]:[]};
  const button={type:'',className:'',setAttribute(name,value){this[name]=value;},innerHTML:'',onclick:null};
  const container={querySelectorAll:(selector)=>selector==='.note-card'?[card]:selector.startsWith('.note-rich :where')?[media]:[]};
  const stored=[];
  bindNotesImageZoom(container,{App:{notesImageZoom:{}},Store:{setJSON:(key,value)=>stored.push([key,{...value}])},storageKey:'zoom',
    window:{matchMedia:()=>({matches:false})},document:{createElement:()=>button}});
  assert.equal(classes.has('is-expanded'),false);
  assert.equal(button['aria-label'],'放大图片');
  button.onclick({preventDefault(){},stopPropagation(){}});
  assert.equal(classes.has('is-expanded'),true);
  assert.deepEqual(stored,[['zoom',{'note-a:0:0':true}]]);
});

test('notes scroll controller debounces state persistence, flushes, restores and binds lifecycle events', () => {
  const events={}; const writes=[]; let pending;
  const target={getBoundingClientRect:()=>({top:150})};
  const card={id:'note-c',getBoundingClientRect:()=>({top:100,bottom:300})};
  const window={scrollY:200,addEventListener:(name,handler)=>{events[name]=handler;},scrollTo:(value)=>{window.restored=value.top;}};
  const document={querySelectorAll:()=>[card],getElementById:(id)=>id==='note-c'?target:null,fonts:{ready:Promise.resolve()}};
  const app={view:'notes',notesFilter:{sourceName:'subject:linear'},notesReadingState:{cardId:''},notesScrollY:0};
  const controller=createNotesScrollController({App:app,Store:{setJSON:(key,value)=>writes.push([key,value])},scrollKey:'scroll',readingKey:'reading',window,document,
    requestFrame:(fn)=>fn(),setTimer:(fn)=>{pending=fn;return 1;},clearTimer(){}});
  controller.bind();
  events.scroll();
  assert.equal(app.notesScrollY,200);
  assert.deepEqual(app.notesReadingState,{sourceName:'subject:linear',cardId:'note-c'});
  pending();
  assert.deepEqual(writes,[['scroll',200],['reading',app.notesReadingState]]);
  controller.flush();
  assert.equal(writes.length,4);
  controller.restore();
  return Promise.resolve().then(()=>Promise.resolve()).then(()=>{
    assert.equal(window.restored,260);
    events.pagehide();
    assert.equal(writes.length,6);
  });
});

test('notes overflow menu delegates source, import and export actions', () => {
  const calls=[];
  const source={dataset:{notesSource:'source-a'}};
  const importButton={}; const exportButton={};
  const menu={hidden:true,querySelectorAll:()=>[source],querySelector:(selector)=>selector==='[data-menu-import]'?importButton:exportButton};
  const button={setAttribute:(name,value)=>{button[name]=value;}};
  const container={querySelector:(selector)=>selector==='.notes-more-btn'?button:menu};
  assert.equal(bindNotesMoreMenu(container,{onSource:(value)=>calls.push(['source',value]),onImport:()=>calls.push(['import']),onExport:()=>calls.push(['export'])}),true);
  button.onclick({stopPropagation(){}});
  assert.equal(menu.hidden,false);
  assert.equal(button['aria-expanded'],'true');
  source.onclick(); importButton.onclick(); exportButton.onclick();
  assert.deepEqual(calls,[['source','source-a'],['import'],['export']]);
});

test('notes back-to-top control updates visibility, scrolls smoothly and can be aborted', () => {
  const listeners={}; const classes=new Set(); const scrolls=[];
  const button={classList:{toggle:(name,on)=>{on?classes.add(name):classes.delete(name);}},onclick:null};
  const window={scrollY:500,addEventListener:(name,handler,options)=>{listeners[name]={handler,options};},scrollTo:(value)=>scrolls.push(value)};
  class AbortControllerFake { constructor(){this.signal={};} abort(){this.aborted=true;} }
  const controller=bindNotesBackToTop({querySelector:()=>button},{window,AbortControllerClass:AbortControllerFake});
  assert.equal(classes.has('is-visible'),true);
  assert.equal(listeners.scroll.options.passive,true);
  window.scrollY=100; listeners.scroll.handler();
  assert.equal(classes.has('is-visible'),false);
  button.onclick();
  assert.deepEqual(scrolls,[{top:0,behavior:'smooth'}]);
  controller.abort();
  assert.equal(controller.aborted,true);
});

test('notes TOC controls persist expansion and favorite state and collapse after mobile navigation', () => {
  const handlers={}; const calls=[]; const classes={layout:new Set(),toc:new Set(['collapsed']),shell:new Set()};
  const makeClassList=(key)=>({contains:(name)=>classes[key].has(name),toggle:(name,on)=>{on?classes[key].add(name):classes[key].delete(name);},add:(name)=>classes[key].add(name),remove:(name)=>classes[key].delete(name)});
  const favorite={hidden:false,onclick:null};
  const action={classList:{},setAttribute:(name,value)=>{action[name]=value;},onclick:null};
  const toc={classList:makeClassList('toc'),contains:()=>false,addEventListener:(name,handler)=>{handlers[`toc:${name}`]=handler;}};
  const layout={classList:makeClassList('layout'),addEventListener:(name,handler)=>{handlers[`layout:${name}`]=handler;}};
  const shell={classList:makeClassList('shell')};
  const search={};
  const container={querySelector:(selector)=>({'.notes-layout':layout,'.notes-toc':toc,'.notes-toc-action':action,'.notes-toc-favorites-filter':favorite,'.notes-toc-search':search,'.notes-shell':shell}[selector])};
  const app={notesTocCollapsed:true,notesTocFavoritesOnly:false};
  const window={scrollY:240,matchMedia:()=>({matches:true})};
  bindNotesTocControls(container,{App:app,Store:{setJSON:(key,value)=>calls.push([key,value])},collapsedKey:'collapsed',favoritesKey:'favorites',window,onSearch:()=>calls.push(['search']),render:()=>calls.push(['render'])});
  action.onclick();
  assert.equal(app.notesTocCollapsed,false);
  assert.equal(classes.toc.has('collapsed'),false);
  favorite.onclick();
  assert.equal(app.notesTocFavoritesOnly,true);
  assert.deepEqual(calls,[['collapsed',false],['favorites',true],['render']]);
  handlers['layout:touchstart']({target:{closest:()=>true},touches:[{clientX:80,clientY:100}]});
  handlers['layout:touchend']({changedTouches:[{clientX:80,clientY:120}]});
  assert.equal(app.notesTocCollapsed,true);
  assert.equal(app.notesTocReturnY,240);
  assert.equal(classes.toc.has('collapsed'),true);
  assert.deepEqual(calls.at(-1),['collapsed',true]);
});

test('notes TOC navigation scrolls to targets and observes the active article', () => {
  const calls=[]; const activeClasses=new Map(); const observed=[];
  const target={getBoundingClientRect:()=>({top:300})};
  const card={id:'note-x'};
  const link={dataset:{noteTarget:'note-x'},classList:{add:(name)=>activeClasses.set(name,true),remove:(name)=>activeClasses.set(name,false)},onclick:null,getBoundingClientRect:()=>({top:140,bottom:160})};
  const body={scrollTop:0,getBoundingClientRect:()=>({top:100,bottom:150})};
  class Observer { constructor(callback,options){this.callback=callback;this.options=options;} observe(value){observed.push(value);} disconnect(){this.disconnected=true;} }
  const container={querySelectorAll:(selector)=>selector==='[data-note-target]'?[link]:[card],querySelector:()=>body};
  const window={scrollY:50,IntersectionObserver:Observer,scrollTo:(value)=>calls.push(['scroll',value])};
  const document={getElementById:(id)=>id==='note-x'?target:null};
  const beforeNavigate=()=>calls.push(['before']);
  const observer=bindNotesTocNavigation(container,{window,document,beforeNavigate});
  link.onclick({preventDefault(){},stopPropagation(){}});
  assert.deepEqual(calls,[['before'],['scroll',{top:260,behavior:'auto'}]]);
  assert.deepEqual(observed,[card]);
  assert.equal(observer.options.rootMargin,'-18% 0px -68% 0px');
  observer.callback([{target:card,isIntersecting:true}]);
  assert.equal(activeClasses.get('active'),true);
  assert.equal(body.scrollTop,18);
});

test('notes calendar groups sections by injected date keys and binds its launcher', () => {
  const calendar=buildNotesCalendar({importedAt:'fallback',sections:[{id:'one',noteDate:'first'},{id:'two',sourceTimestamp:'second'},{id:'three'}]}, {dateKey:(value)=>({first:'2026-01-02',second:'2026-01-03',fallback:'2026-01-02'}[value]||'')});
  assert.deepEqual(calendar.get('2026-01-02'),['one','three']);
  assert.deepEqual(calendar.get('2026-01-03'),['two']);
  let click; const button={};
  const container={querySelector:()=>button};
  const days=new Map([['2026-03-04',['section']] ]); const calls=[];
  assert.equal(bindNotesCalendarButton(container,{getDays:()=>days,getReadingDate:()=>'2026-03-04',getMonth:()=>'',setMonth:(...args)=>calls.push(['state',...args]),showCalendar:(...args)=>calls.push(['show',...args])}),true);
  button.onclick();
  assert.equal(calls[0][1],'2026-03');
  assert.equal(calls[0][2],'2026-03-04');
  assert.equal(calls[1][2],'2026-03');
});

test('notes calendar dialog renders month grid, navigates sections and advances months', () => {
  const overlays=[]; const target={getBoundingClientRect:()=>({top:200})}; const document={body:{appendChild:(overlay)=>overlays.push(overlay)},createElement:()=>fakeOverlay(),getElementById:()=>target};
  function fakeOverlay(){
    const nodes={};
    const overlay={className:'',innerHTML:'',removed:false,handlers:{},addEventListener:(name,handler)=>{overlay.handlers[name]=handler;},remove:()=>{overlay.removed=true;},
    querySelector:(selector)=>nodes[selector],querySelectorAll:(selector)=>selector==='[data-notes-calendar-month]'?[nodes.month]:selector==='[data-notes-calendar-target]'?[nodes.target]:[],};
    nodes['.notes-calendar-close']={onclick:null};
    nodes['[data-notes-calendar-today]']={dataset:{notesCalendarToday:'section-today'},onclick:null};
    nodes.month={dataset:{notesCalendarMonth:'2026-01'},disabled:false,onclick:null};
    nodes.target={dataset:{notesCalendarTarget:'notes-section-s1'},onclick:null};
    return overlay;
  }
  const scrolled=[]; const focus=[]; const navigation=[];
  const window={scrollY:40,scrollTo:(value)=>scrolled.push(value)};
  const days=new Map([['2026-01-03',['s1']],['2026-02-04',['s2']],['2026-12-18',['today']]]);
  const dateKey=()=> '2026-12-18';
  const result=showNotesCalendar({days,monthKey:'2026-01',readingKey:'2026-01-03',dateKey,document,window,setFocus:(...args)=>focus.push(args),onNavigate:()=>navigation.push(true)});
  assert.match(result.innerHTML,/2026年 1月/);
  assert.match(result.innerHTML,/2026-01-03，1 个章节/);
  assert.equal(overlays.length,1);
  result.querySelectorAll('[data-notes-calendar-month]')[0].onclick();
  assert.equal(result.removed,true);
  assert.equal(overlays.length,2);
  overlays[1].querySelectorAll('[data-notes-calendar-target]')[0].onclick();
  assert.deepEqual(scrolled,[{top:150,behavior:'auto'}]);
  assert.deepEqual(navigation,[true]);
});

test('notes reading date follows the section at the sticky reading boundary', () => {
  const sections=[{id:'notes-section-a',getBoundingClientRect:()=>({top:-40})},{id:'notes-section-b',getBoundingClientRect:()=>({top:80})},{id:'notes-section-c',getBoundingClientRect:()=>({top:200})}];
  const pack={importedAt:'fallback',sections:[{id:'a',noteDate:'date-a'},{id:'b',noteDate:'date-b'},{id:'c'}]};
  assert.equal(getNotesReadingDate(pack,{sections,dateKey:(value)=>({ 'date-a':'2026-02-01','date-b':'2026-02-02',fallback:'fallback-date' }[value]||'')}),'2026-02-02');
});

test('notes calendar date keys normalize timestamps with the established UTC+8 boundary', () => {
  assert.equal(getNotesCalendarDateKey('2026-12-17T16:30:00Z'),'2026-12-18');
  assert.equal(getNotesCalendarDateKey('1797553800'),'1970-01-22');
  assert.equal(getNotesCalendarDateKey('not a date'),'');
});

test('notes highlight controls toggle mode and apply only contained text ranges', () => {
  const classes=new Set(); const callbacks=[]; const body={contains:()=>true,onmouseup:null,closest:()=>card};
  const card={id:'note-one',querySelector:()=>body};
  const range={startContainer:{nodeType:1},endContainer:{nodeType:1},cloneRange(){return this;}};
  const selection={rangeCount:1,isCollapsed:false,getRangeAt:()=>range};
  const window={getSelection:()=>selection};
  const button={closest:()=>card,classList:{toggle:(name,on)=>on?classes.add(name):classes.delete(name)},setAttribute:(name,value)=>{button[name]=value;},onpointerdown:null,onmousedown:null,onclick:null};
  const container={querySelectorAll:(selector)=>selector==='.note-highlight-btn'?[button]:[body]};
  const app={notesHighlightMode:false,notesHighlightCardId:''};
  bindNotesHighlightControls(container,{App:app,window,NodeClass:{ELEMENT_NODE:1},toggleSelectionHighlight:(...args)=>callbacks.push(args)});
  button.onpointerdown({preventDefault(){}});
  button.onclick({preventDefault(){},stopPropagation(){}});
  assert.equal(app.notesHighlightMode,true);
  assert.equal(button['aria-pressed'],'true');
  assert.equal(callbacks.length,1);
  body.onmouseup();
  assert.equal(callbacks.length,2);
  button.onclick({preventDefault(){},stopPropagation(){}});
  assert.equal(app.notesHighlightMode,false);
  assert.equal(button['aria-pressed'],'false');
});

test('notes heading clearance listener coalesces repeated scroll and resize events', () => {
  const handlers={}; let callback; let updates=0;
  const window={addEventListener:(type,handler,options)=>{handlers[type]={handler,options};}};
  const schedule=bindNotesHeadingClearance({window,requestFrame:(fn)=>{callback=fn;return 1;},update:()=>updates++});
  handlers.scroll.handler(); handlers.resize.handler();
  assert.equal(updates,0);
  callback();
  assert.equal(updates,1);
  schedule(); callback();
  assert.equal(updates,2);
});

test('notes heading clearance aligns sticky offset and toggles overlaps', () => {
  const layout={style:{value:'',getPropertyValue:()=>layout.style.value,setProperty:(key,value)=>{layout.style.value=value;}},querySelector:()=>({getBoundingClientRect:()=>({height:52})}),querySelectorAll:()=>[heading]};
  const classes=new Set(); const heading={getBoundingClientRect:()=>({left:10,right:90,top:100,bottom:140}),classList:{toggle:(name,on)=>on?classes.add(name):classes.delete(name),remove:(name)=>classes.delete(name)}};
  const floating={getBoundingClientRect:()=>({left:20,right:60,top:90,bottom:130,height:40})};
  const document={querySelector:(selector)=>selector==='.notes-layout'?layout:selector==='.notes-toc.collapsed .notes-toc-action'?floating:selector==='.notes-more-btn'?null:selector==='.notes-calendar-btn'?null:null,getElementById:()=>null};
  updateNotesHeadingClearance(document,()=>({display:'none'}));
  assert.equal(layout.style.value,'84px');
  assert.equal(classes.has('needs-toc-clearance'),true);
  assert.equal(classes.has('needs-more-clearance'),false);
});

test('note highlight offsets map ranges and selected lengths across text nodes', () => {
  const first={nodeValue:'abc'}; const second={nodeValue:'defg'}; const nodes=[first,second];
  const createWalker=()=>{let index=0;return{nextNode:()=>nodes[index++]||null};};
  const calls=[]; const document={createRange:()=>({setStart:(node,offset)=>calls.push(['start',node,offset]),setEnd:(node,offset)=>calls.push(['end',node,offset])})};
  const range=getNoteRangeAtTextOffset({},2,4,{document,createWalker});
  assert.ok(range);
  assert.deepEqual(calls,[['start',first,2],['end',second,3]]);
  assert.equal(getNoteTextOffset({},second,2,{createWalker}),5);
  const selected={startContainer:first,startOffset:1,endContainer:second,endOffset:2,intersectsNode:()=>true};
  assert.equal(getNoteSelectedTextLength({},selected,{createWalker}),4);
});

test('saved note highlights restore by offsets and skip missing article roots', () => {
  const root={querySelectorAll:()=>[]}; const requests=[]; const applied=[];
  const container={querySelector:(selector)=>selector==='#note-a .note-rich'?root:null};
  restoreNotesHighlights(container,{records:{a:[{text:'remember',offset:4,length:8},'again'],missing:['ignored']},escapeSelector:(value)=>value,document:{},createWalker:()=>({nextNode:()=>null}),rangeAtOffset:(target,offset,length)=>{requests.push([target,offset,length]);return{offset,length};},applyHighlight:(range)=>applied.push(range)});
  assert.deepEqual(requests,[[root,4,8]]);
  assert.deepEqual(applied,[{offset:4,length:8}]);
});

test('note highlight selection persists text, offsets and deletes matching records on toggle-off', () => {
  const writes=[]; const markClasses=new Set(['note-user-highlight']);
  const mark={textContent:'abc',classList:{contains:(name)=>markClasses.has(name),remove:(name)=>markClasses.delete(name)},replaceWith(){this.removed=true;},childNodes:[]};
  const body={contains:()=>true,querySelectorAll:()=>[mark],closest:()=>({id:'note-a'})};
  const range={collapsed:false,startContainer:{nodeType:3,parentElement:{}},endContainer:{nodeType:3,parentElement:{}},startOffset:1,endOffset:4,toString:()=> 'abc',intersectsNode:()=>true};
  const app={notesHighlights:{a:[{text:'abc',offset:1,length:3}]}};
  const context={App:app,Store:{setJSON:(key,value)=>writes.push([key,structuredClone(value)])},storageKey:'highlights',window:{getSelection:()=>({removeAllRanges(){}})},NodeClass:{ELEMENT_NODE:1},applyHighlight:()=>true,textOffset:()=>1,selectedTextLength:()=>3};
  assert.equal(toggleNoteHighlightSelection(body,range,context),true);
  assert.deepEqual(app.notesHighlights.a,[]);
  assert.equal(mark.removed,true);
  assert.deepEqual(writes,[['highlights',{a:[]}]]);
  body.querySelectorAll=()=>[];
  assert.equal(toggleNoteHighlightSelection(body,range,{...context,applyHighlight:()=>true}),true);
  assert.deepEqual(app.notesHighlights.a,[{text:'abc',offset:1,length:3}]);
  assert.equal(writes.length,2);
});

test('note range application ignores collapsed or cross-article ranges', () => {
  const bodyA={}; const bodyB={};
  const range={collapsed:false,startContainer:{nodeType:3,parentElement:{closest:()=>bodyA}},endContainer:{nodeType:3,parentElement:{closest:()=>bodyB}}};
  assert.equal(applyNoteHighlight(range,{NodeClass:{ELEMENT_NODE:1}}),false);
  assert.equal(applyNoteHighlight({...range,collapsed:true},{NodeClass:{ELEMENT_NODE:1}}),false);
});

test('notes bookmark transaction persists state, updates controls and adds its TOC marker', async () => {
  const writes=[]; const cleared=[]; const aligned=[]; let marker;
  const stateControl={dataset:{noteBookmark:'article'},classList:{toggle:(name,on)=>{stateControl.on=on;},contains:()=>false},setAttribute:(name,value)=>{stateControl[name]=value;},closest:()=>({querySelector:()=>({textContent:' 标题 '})})};
  const tocLink={dataset:{noteTarget:'note-article'},textContent:'标题',querySelector:()=>null,prepend:(value)=>{marker=value;}};
  const document={querySelectorAll:(selector)=>selector==='[data-note-bookmark]'?[stateControl]:selector==='.notes-toc-link'?[tocLink]:[{dataset:{noteBookmark:'other'},remove(){cleared.push('other');}}],createElement:()=>({dataset:{},classList:{add(){}},setAttribute(name,value){this[name]=value;}})};
  const app={notesBookmarks:new Set(),notesTocFavoritesOnly:false};
  const result=await toggleNotesBookmark({id:'article',button:{classList:{contains:()=>false}},App:app,Store:{setJSON:(key,value)=>writes.push([key,value])},storageKey:'bookmarks',document,requestFrame:(fn)=>fn(),toggleState:(set,id)=>{set.add(id);return true;},bookmarkIcon:()=>'<svg/>',bindControl:()=>{},alignActive:()=>aligned.push('active'),alignItem:(id)=>aligned.push(id)});
  assert.equal(result,undefined);
  assert.equal(app.notesBookmarks.has('article'),true);
  assert.deepEqual(writes,[['bookmarks',['article']]]);
  assert.equal(stateControl.on,true);
  assert.equal(marker.dataset.noteBookmark,'article');
  assert.deepEqual(aligned,['active','article']);
  clearPendingNotesTocBookmarks({querySelectorAll:()=>[{dataset:{noteBookmark:'x'},remove:()=>cleared.push('x')},{dataset:{noteBookmark:'keep'},remove:()=>cleared.push('keep')}]},'keep');
  assert.deepEqual(cleared,['other','x']);
});

test('notes page drop overlay handles nested drags, filters files and cleans listeners', () => {
  const events={}; const calls=[]; const classes=new Set(); const overlay={setAttribute:(name,value)=>{overlay[name]=value;}};
  const window={addEventListener:(type,handler)=>{events[type]=handler;},removeEventListener:(type,handler)=>{if(events[type]===handler)delete events[type];}};
  const container={querySelector:()=>overlay,classList:{add:(name)=>classes.add(name),remove:(name)=>classes.delete(name)}};
  const cleanup=bindNotesPageDrop(container,{window,onFiles:(files)=>calls.push(files.map(file=>file.name)),onInvalid:()=>calls.push(['invalid'])});
  const drag={dataTransfer:{types:['Files'],files:[{name:'cards.html',type:'text/html'}]},preventDefault(){},stopPropagation(){}};
  events.dragenter(drag); events.dragenter(drag);
  assert.equal(classes.has('notes-dragging'),true);
  events.dragleave(drag);
  assert.equal(classes.has('notes-dragging'),true);
  events.drop(drag);
  assert.deepEqual(calls,[['cards.html']]);
  assert.equal(classes.has('notes-dragging'),false);
  cleanup();
  assert.equal(events.drop,undefined);
});

test('note search highlight clears transient matches for an empty query', () => {
  const replacements=[]; const mark={textContent:'hit',replaceWith:(value)=>replacements.push(value)};
  const root={querySelectorAll:()=>[mark],querySelector:()=>null};
  const target={querySelector:()=>root};
  highlightNoteSearchMatch(target,'  ',{document:{createTextNode:(text)=>({text})},createWalker:()=>{throw new Error('walker should not run')}});
  assert.deepEqual(replacements,[{text:'hit'}]);
});

test('notes importer supports keyboard selection and filters local drops', () => {
  const calls=[]; const events={}; let clicks=0;
  const input={click:()=>clicks++,onchange:null,value:'',files:[]};
  const pick={onclick:null};
  const dropzone={onclick:null,onkeydown:null,addEventListener:(type,handler)=>{events[type]=handler;},classList:{add(){},remove(){}}};
  const container={querySelector:(selector)=>({'#notes-dropzone':dropzone,'#notes-file-input':input,'#pick-notes-file-btn':pick}[selector])};
  assert.equal(bindNotesImport(container,{onFiles:(files)=>calls.push(files.map(file=>file.name))}),true);
  dropzone.onkeydown({key:'Enter',preventDefault(){}});
  assert.equal(clicks,1);
  input.onchange({target:{files:[{name:'selected.html'}],value:'selected.html'}});
  assert.deepEqual(calls,[['selected.html']]);
  assert.equal(input.value,'');
  events.drop({preventDefault(){},dataTransfer:{files:[{name:'valid.htm'},{name:'invalid.txt'},{name:'notes.zip'}]}});
  assert.deepEqual(calls[1],['valid.htm','notes.zip']);
});

test('notes search dialog paints results and navigates to the selected article', () => {
  const calls=[]; let inputHandler; const resultButton={dataset:{notesSearchTarget:'article-a'},onclick:null};
  const input={value:'needle',addEventListener:(type,handler)=>{if(type==='input')inputHandler=handler;},focus:()=>calls.push(['focus'])};
  const results={innerHTML:'',querySelectorAll:()=>[resultButton]}; const closeButton={onclick:null}; const overlay={onclick:null};
  const root={innerHTML:'',querySelector:(selector)=>selector==='[data-notes-modal-search]'?input:selector==='[data-notes-search-results]'?results:selector==='.notes-filter-close'?closeButton:overlay};
  const target={getBoundingClientRect:()=>({top:200})}; const app={notesPackage:{},notesFilter:{search:'old'}};
  assert.equal(openNotesSearchModal({root,App:app,escapeHtml:(value)=>String(value),closeModal:()=>calls.push(['close']),render:()=>calls.push(['render']),document:{getElementById:(id)=>id==='note-article-a'?target:null},window:{scrollY:40,scrollTo:(options)=>calls.push(['scroll',options])},requestFrame:(fn)=>fn(),searchNotes:()=>[{article:{id:'article-a',title:'Title',body:'body markup'},section:{title:'Chapter'}}],buildSnippet:()=> 'snippet',highlightMatch:(node,query)=>calls.push(['highlight',query])}),true);
  inputHandler({stopPropagation(){}});
  assert.match(results.innerHTML,/Title/);
  assert.match(results.innerHTML,/snippet/);
  resultButton.onclick();
  assert.deepEqual(calls,[['focus'],['close'],['scroll',{top:150,behavior:'auto'}],['highlight','needle']]);
});

test('notes filter dialog updates subject and type choices and closes the overlay', () => {
  const calls=[]; const section={classList:{add:(name)=>calls.push(['section-class',name])}};
  const subject={dataset:{modalFilterSubject:'subject-a'}}; const type={dataset:{modalFilterType:'concept'}};
  const close={}; const overlay={}; const app={notesFilter:{subject:'all',type:'all',bookmarked:false,search:''}};
  const selectors={'.notes-filter-close':close,'[data-modal-filter-bookmarked]':null,'.notes-filter-overlay':overlay,'.notes-filter-section':section};
  const root={innerHTML:'',querySelector:(selector)=>selectors[selector]||null,querySelectorAll:(selector)=>selector==='.notes-filter-section,.notes-filter-favorite'?[section]:selector==='[data-modal-filter-subject]'?[subject]:selector==='[data-modal-filter-type]'?[type]:[]};
  assert.equal(openNotesFilterModal({root,App:app,subjects:['subject-a'],types:['concept'],typeLabels:{concept:'概念'},escapeHtml:String,closeModal:()=>calls.push(['close']),render:()=>calls.push(['render'])}),true);
  assert.match(root.innerHTML,/subject-a/);
  subject.onclick();
  assert.equal(app.notesFilter.subject,'subject-a');
  type.onclick();
  assert.equal(app.notesFilter.type,'concept');
  overlay.onclick({target:overlay,currentTarget:overlay});
  assert.equal(calls.filter(([name])=>name==='close').length,3);
});
