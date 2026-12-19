import test from 'node:test';
import assert from 'node:assert/strict';
import { renderSparkline, renderTypeBarChart } from '../../src/ui/stats-view.js';

test('type chart uses injected labels and retains percentages', () => {
  const html = renderTypeBarChart([{type:'singleChoice',pct:75,sub:'75%'}],{questionTypes:{singleChoice:{label:'单选题'}}});
  assert.match(html,/单选题/);
  assert.match(html,/width:75%/);
  assert.match(renderTypeBarChart([]),/暂无数据/);
});

test('type chart escapes labels and clamps untrusted display values', () => {
  const html = renderTypeBarChart([{type:'<img src=x onerror=alert(1)>',pct:180,sub:'<script>x</script>'}],{
    questionTypes:{'<img src=x onerror=alert(1)>':{label:'<b>bad</b>'}}
  });
  assert.match(html,/&lt;b&gt;bad&lt;\/b&gt;/);
  assert.match(html,/width:100%/);
  assert.match(html,/&lt;script&gt;x&lt;\/script&gt;/);
  assert.doesNotMatch(html,/<script>|<img|<b>/);
});

test('sparkline creates bounded paths and responsive dimensions from injected inputs', () => {
  const desktop = renderSparkline([-10,50,110],{isMobileViewport:()=>false,clamp:(n,min,max)=>Math.max(min,Math.min(max,n))});
  const mobile = renderSparkline([80],{isMobileViewport:()=>true});
  assert.match(desktop,/viewBox="0 0 600 150"/);
  assert.match(desktop,/M58\.0,128\.0 L325\.0,75\.0 L592\.0,22\.0/);
  assert.match(mobile,/viewBox="0 0 600 168"/);
  assert.match(renderSparkline([]),/还没有学习记录/);
});
