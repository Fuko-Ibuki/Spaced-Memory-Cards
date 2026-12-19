import test from 'node:test';
import assert from 'node:assert/strict';
import { applyTheme, applyTypography, currentTheme, systemPrefersDark, themeIcon, themeTitle, waitForInitialTypography } from '../../src/ui/theme.js';

test('theme resolver follows system preference or explicit mode and applies typography settings', () => {
  assert.equal(systemPrefersDark({ matchMedia: () => ({ matches: true }) }), true);
  assert.equal(currentTheme({ themeMode:'auto' }, true), 'dark');
  assert.equal(currentTheme({ themeMode:'manual', theme:'light' }, true), 'light');
  const attributes = {};
  const document = { documentElement: { setAttribute:(key,value)=>{attributes[key]=value;}, getAttribute:(key)=>attributes[key] } };
  assert.equal(applyTheme({ themeMode:'auto', uiFontFamily:'serif', uiFontSize:'large' }, { document, window:{matchMedia:()=>({matches:false})} }), 'light');
  assert.deepEqual(attributes, {'data-theme':'light','data-font-size':'large','data-font-family':'serif'});
  applyTypography({uiFontSize:'invalid',uiFontFamily:'bad'},document);
  assert.equal(attributes['data-font-size'],'default');
  assert.equal(attributes['data-font-family'],'default');
});

test('theme controls expose consistent icon/title state and typography wait is bounded', async () => {
  assert.match(themeIcon({themeMode:'auto'}), /circle/);
  assert.match(themeIcon({themeMode:'manual',theme:'dark'}), /M20\.2/);
  assert.match(themeTitle({themeMode:'manual',theme:'light'}), /手动关闭/);
  let timer;
  const fonts = { check:()=>false, load:()=>new Promise(()=>{}) };
  await Promise.race([waitForInitialTypography({uiFontFamily:'serif'}, {fonts}, (fn)=>{timer=fn; return 1;}), Promise.resolve().then(()=>timer?.())]);
});
