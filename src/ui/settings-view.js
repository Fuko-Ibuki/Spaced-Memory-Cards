/** Settings screen renderer. */
export function renderSettingsView(container, ctx = {}) {
  const { Utils, typographySettingsHtml, deckLibraryManagementHtml, cacheManagementHtml,
    bindTypographySettings, bindDeckLibraryManagement, bindCacheManagement } = ctx;
  container.className='view-pad fade-in';
  container.innerHTML=`<div class="container"><div class="section-title settings-section-title">设置<span class="line"></span></div><div class="panel settings-summary"><div class="settings-panel-heading"><div><h3>应用设置</h3><p class="muted">主题可通过顶部右侧按钮切换；学习参数在学习页面中调整。</p></div></div></div>${typographySettingsHtml()}${deckLibraryManagementHtml()}${cacheManagementHtml()}</div>`;
  bindTypographySettings(container);
  bindDeckLibraryManagement(container);
  bindCacheManagement(container);
}
