/* apps/appearance.js ?v=7 - 外观（主题 / 图标 / 组件三栏底栏、40枚自选 Lucide 应用图标、三态深色与弹窗键盘适配） */
(function () {
  'use strict';
  var root = document.getElementById('app-appearance');
  if (!root) return;
  var NO_AUTO = 'autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"';
  var SVG = {
    back: '<svg viewBox="0 0 24 24"><polyline points="15 18 9 12 15 6"/></svg>',
    chev: '<svg class="ap-chevron" id="fontChevron" viewBox="0 0 24 24"><polyline points="6 9 12 15 18 9"/></svg>',
    check: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
    plus: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
    plusSm: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
    close: '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
    tabTheme: '<svg viewBox="0 0 24 24"><path d="M19 3h-4a2 2 0 0 0-2 2v12a4 4 0 0 0 8 0V5a2 2 0 0 0-2-2z"/><path d="M13 7.35 11 5.35a2 2 0 0 0-2.83 0L5.35 8.17a2 2 0 0 0 0 2.83L13 18.65"/><path d="M7.3 13H5a2 2 0 0 0-2 2v4a2 2 0 0 0 2 2h12"/><circle cx="17" cy="17" r=".6" fill="currentColor"/></svg>',
    tabIcons: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="6.5" height="6.5" rx="2"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="2"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="2"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="2"/></svg>',
    tabWidgets: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="6.5" height="6.5" rx="2"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="2"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="2"/><circle cx="16.75" cy="16.75" r="3.25"/></svg>'
  };
  var APPS_LIST = [
    { id: 'appearance', name: '外观', svg: '<rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>' },
    { id: 'api', name: 'API', svg: '<path d="m16 6-8.414 8.586a2 2 0 0 0 2.829 2.829l8.414-8.586a4 4 0 1 0-5.657-5.657l-8.379 8.551a6 6 0 1 0 8.485 8.485l8.379-8.551"/>' },
    { id: 'books', name: '图书', svg: '<rect width="8" height="18" x="3" y="3" rx="1"/><path d="M7 3v18"/><path d="M20.4 18.9c.2.5-.1 1.1-.6 1.3l-1.9.7c-.5.2-1.1-.1-1.3-.6L11.1 5.1c-.2-.5.1-1.1.6-1.3l1.9-.7c.5-.2 1.1.1 1.3.6Z"/>' },
    { id: 'music', name: '音乐', svg: '<path d="M16 5H3"/><path d="M11 12H3"/><path d="M11 19H3"/><path d="M21 16V5"/><circle cx="18" cy="16" r="3"/>' },
    { id: 'archive', name: '档案', svg: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><path d="M16 3.128a4 4 0 0 1 0 7.744"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><circle cx="9" cy="7" r="4"/>' },
    { id: 'presets', name: '预设', svg: '<path d="m10 20-1.25-2.5L6 18"/><path d="M10 4 8.75 6.5 6 6"/><path d="m14 20 1.25-2.5L18 18"/><path d="m14 4 1.25 2.5L18 6"/><path d="m17 21-3-6h-4"/><path d="m17 3-3 6 1.5 3"/><path d="M2 12h6.5L10 9"/><path d="m20 10-1.5 2 1.5 2"/><path d="M22 12h-6.5L14 15"/><path d="m4 10 1.5 2L4 14"/><path d="m7 21 3-6-1.5-3"/><path d="m7 3 3 6h4"/>' },
    { id: 'lorebook', name: '世界书', svg: '<path d="M8.62 13.8A2.25 2.25 0 1 1 12 10.836a2.25 2.25 0 1 1 3.38 2.966l-2.626 2.856a.998.998 0 0 1-1.507 0z"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>' },
    { id: 'memory', name: '记忆', svg: '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/>' },
    { id: 'takeout', name: '小团外卖', svg: '<path d="M11.25 17.25h1.5L12 18z"/><path d="m15 12 2 2"/><path d="M17.902 6.599a8 8 0 0 0-.5-.5"/><path d="M2 14.5C2 19.47 6.48 22 12 22s10-2.53 10-7.5a10 10 0 0 0-1.3-4.83 4.5 4.5 0 1 0-7.05-5.5 8 8 0 0 0-3.3 0 4.5 4.5 0 1 0-7.04 5.5A10 10 0 0 0 2 14.5"/><path d="M6.099 6.599a8 8 0 0 1 .5-.5"/><path d="m9 12-2 2"/>' },
    { id: 'converter', name: '转换器', svg: '<path d="M10 3H8"/><path d="m15.007 5.008 3.987 3.986"/><path d="M20 15v4"/><path d="M21.174 6.813a2.82 2.82 0 0 0-3.986-3.987L3.842 16.175a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/><path d="M22 17h-4"/><path d="M4 5v4"/><path d="M6 7H2"/><path d="M9 2v2"/>' },
    { id: 'mask', name: '面具', svg: '<path d="M17.925 20.056a6 6 0 0 0-11.851.001"/><circle cx="12" cy="11" r="4"/><circle cx="12" cy="12" r="10"/>' },
    { id: 'offline', name: '线下', svg: '<path d="M11 15H7"/><path d="M15.41 2.49a.6.6 0 0 1 1.18 0l.63 3.334a1.2 1.2 0 0 0 .956.955l3.334.631a.6.6 0 0 1 0 1.18l-3.334.63a1.2 1.2 0 0 0-.955.956l-.631 3.334a.6.6 0 0 1-1.18 0l-.63-3.334a1.2 1.2 0 0 0-.956-.955L10.49 8.59a.6.6 0 0 1 0-1.18l3.334-.63a1.2 1.2 0 0 0 .955-.956z"/><path d="M21 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h6"/><path d="M9 13v4"/>' },
    { id: 'beautify', name: '美化', svg: '<path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z"/><path d="M20 2v4"/><path d="M22 4h-4"/><circle cx="4" cy="20" r="2"/>' },
    { id: 'photos', name: '照片', svg: '<path d="m22 11-1.296-1.296a2.4 2.4 0 0 0-3.408 0L11 16"/><path d="M4 8a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2"/><circle cx="13" cy="7" r="1" fill="currentColor"/><rect x="8" y="2" width="14" height="14" rx="2"/>' },
    { id: 'settings', name: '设置', svg: '<path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915"/><circle cx="12" cy="12" r="3"/>' },
    { id: 'appstore', name: 'App Store', svg: '<path d="m8 16 3.453-7.648a.6.6 0 0 1 1.094 0L16 16"/><path d="M15 14H9"/><rect width="18" height="18" x="3" y="3" rx="2"/>' },
    { id: 'games', name: '游戏', svg: '<line x1="6" x2="10" y1="11" y2="11"/><line x1="8" x2="8" y1="9" y2="13"/><line x1="15" x2="15.01" y1="12" y2="12"/><line x1="18" x2="18.01" y1="10" y2="10"/><path d="M17.32 5H6.68a4 4 0 0 0-3.978 3.59l-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258q-.01-.075-.017-.151A4 4 0 0 0 17.32 5"/>' },
    { id: 'shopping', name: '购物', svg: '<path d="M16 5h6"/><path d="M19 2v6"/><path d="m2.05 2.05 1.099-.028a1 1 0 0 1 1.008.815l2.69 14.347A1 1 0 0 0 7.83 18H18"/><path d="M4.564 5H12"/><path d="M6.25 14h12.712a2 2 0 0 0 1.991-1.57l.172-1.041"/><circle cx="18" cy="20" r="2"/><circle cx="8" cy="20" r="2"/>' },
    { id: 'chat', name: 'Chat', svg: '<path d="M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719"/>' },
    { id: 'netflix', name: 'Netflix', svg: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 9.003a1 1 0 0 1 1.517-.859l4.997 2.997a1 1 0 0 1 0 1.718l-4.997 2.997A1 1 0 0 1 9 14.996z"/>' },
    { id: 'imessage', name: 'iMessage', svg: '<path d="M19.95 10.05a7 7 0 0 1 1.412 7.872 1 1 0 0 0-.058.787l.675 2.089a1 1 0 0 1-1.236 1.168l-2.155-.631a1 1 0 0 0-.745.06 7 7 0 0 1-7.793-1.445"/><path d="M2.696 12.708a1 1 0 0 0-.058-.785 7 7 0 1 1 3.518 3.473 1 1 0 0 0-.744-.061l-2.155.63a1 1 0 0 1-1.236-1.167z"/>' },
    { id: 'call', name: '通话', svg: '<path d="M13 2a9 9 0 0 1 9 9"/><path d="M13 6a5 5 0 0 1 5 5"/><path d="M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384"/>' },
    { id: 'facetime', name: 'FaceTime', svg: '<path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5"/><rect x="2" y="6" width="14" height="12" rx="2"/>' },
    { id: 'schedule', name: '日程', svg: '<path d="M13 5h8"/><path d="M13 12h8"/><path d="M13 19h8"/><path d="m3 17 2 2 4-4"/><rect x="3" y="4" width="6" height="6" rx="1"/>' },
    { id: 'couple', name: '情侣空间', svg: '<path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5"/><path d="M3.22 13H9.5l.5-1 2 4.5 2-7 1.5 3.5h5.27"/>' },
    { id: 'files', name: '文件', svg: '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>' },
    { id: 'checkphone', name: '查手机', svg: '<path d="M10 18h.01"/><path d="M21 22a4 4 0 0 0-8 0"/><path d="M9 22H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v4"/><circle cx="17" cy="15" r="3"/>' },
    { id: 'x', name: 'X', svg: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>' },
    { id: 'icity', name: 'iCity', svg: '<path d="M13.4 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7.4"/><path d="M2 6h4"/><path d="M2 10h4"/><path d="M2 14h4"/><path d="M2 18h4"/><path d="M21.378 5.626a1 1 0 1 0-3.004-3.004l-5.01 5.012a2 2 0 0 0-.506.854l-.837 2.87a.5.5 0 0 0 .62.62l2.87-.837a2 2 0 0 0 .854-.506z"/>' },
    { id: 'notes', name: '备忘录', svg: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M7 8h8"/><path d="M7 12h10"/><path d="M7 16h6"/>' },
    { id: 'mail', name: '邮件', svg: '<path d="M22 17a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9.5C2 7 4 5 6.5 5H18c2.2 0 4 1.8 4 4z"/><polyline points="15,9 18,9 18,11"/><path d="M6.5 5C9 5 11 7 11 9.5V17a2 2 0 0 1-2 2"/><line x1="6" x2="7" y1="10" y2="10"/>' },
    { id: 'wallet', name: '钱包', svg: '<rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" x2="22" y1="10" y2="10"/><path d="M6 14h2"/>' },
    { id: 'focus', name: '专注', svg: '<path d="M5 22h14"/><path d="M5 2h14"/><path d="M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22"/><path d="M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2"/>' },
    { id: 'health', name: '健康', svg: '<path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M7.828 13.07A3 3 0 0 1 12 8.764a3 3 0 0 1 4.172 4.306l-3.447 3.62a1 1 0 0 1-1.449 0z"/>' },
    { id: 'lingo', name: '少邻国', svg: '<path d="m5 8 6 6"/><path d="m4 14 6-6 2-3"/><path d="M2 5h12"/><path d="M7 2h1"/><path d="m22 22-5-10-5 10"/><path d="M14 18h6"/>' },
    { id: 'pet', name: '宠物', svg: '<circle cx="11" cy="4" r="2"/><circle cx="18" cy="8" r="2"/><circle cx="20" cy="16" r="2"/><path d="M9 10a5 5 0 0 1 5 5v3.5a3.5 3.5 0 0 1-6.84 1.045q-.64-2.065-2.7-2.705A3.5 3.5 0 0 1 5.5 10Z"/>' },
    { id: 'camera', name: '相机', svg: '<path d="M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4z"/><circle cx="12" cy="13" r="3"/>' },
    { id: 'radio', name: '电台', svg: '<path d="M16.247 7.761a6 6 0 0 1 0 8.478"/><path d="M19.075 4.933a10 10 0 0 1 0 14.134"/><path d="M4.925 19.067a10 10 0 0 1 0-14.134"/><path d="M7.753 16.239a6 6 0 0 1 0-8.478"/><circle cx="12" cy="12" r="2"/>' },
    { id: 'tarot', name: '占卜', svg: '<path d="M12 2v2"/><path d="M14.837 16.385a6 6 0 1 1-7.223-7.222c.624-.147.97.66.715 1.248a4 4 0 0 0 5.26 5.259c.589-.255 1.396.09 1.248.715"/><path d="M16 12a4 4 0 0 0-4-4"/><path d="m19 5-1.256 1.256"/><path d="M20 12h2"/>' },
    { id: 'parcel', name: '包裹', svg: '<path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"/><path d="M12 22V12"/><polyline points="3.29 7 12 12 20.71 7"/><path d="m7.5 4.27 9 5.15"/>' }
  ];
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  root.innerHTML =
    '<div class="ap-shell"><div class="ap-header"><div class="ap-back" data-close-app aria-label="返回">' + SVG.back + '</div>' +
        '<div class="ap-title">外观</div></div><div class="ap-body" id="apBody">' +
        '<div class="ap-panel active" id="panel-theme"><div class="ap-card"><div class="ap-row">' +
              '<div class="ap-row-main"><div class="ap-label">外观模式</div><div class="ap-sub" id="themeModeSub">跟随系统</div></div><div class="ap-row-right"><select id="selectThemeMode" class="ap-select" aria-label="外观模式">' +
                  '<option value="auto">跟随系统</option><option value="light">浅色模式</option><option value="dark">深色模式</option>' +
                '</select></div></div>' +
          '</div><div class="ap-card"><div class="ap-row">' +
              '<div class="ap-row-main"><div class="ap-label">开屏动画</div><div class="ap-sub" id="splashStatusSub">已开启</div></div><div class="ap-row-right"><div class="ap-mini-btn" id="btnPreviewSplash">预览</div>' +
                '<div class="ap-switch" id="switchSplash"><div class="ap-switch-thumb"></div></div></div></div>' +
            '<div class="ap-row"><div class="ap-row-main"><div class="ap-label">开启锁屏</div><div class="ap-sub" id="lockStatusSub">已关闭</div></div><div class="ap-row-right">' +
                '<div class="ap-mini-btn" id="btnPreviewLock" style="display:none;">预览</div><div class="ap-switch" id="switchLock"><div class="ap-switch-thumb"></div></div></div>' +
            '</div><div class="ap-row ap-row-tap hidden" id="rowLockWall"><div class="ap-row-main"><div class="ap-label">锁屏壁纸</div><div class="ap-sub" id="lockWallSub">默认纯白（点击上传）</div></div>' +
              '<div class="ap-row-right"><div class="ap-mini-btn" id="resetLockWall" style="display:none;">恢复默认</div><div class="ap-wall-thumb" id="thumbLockWall"></div>' +
              '</div></div></div>' +
          '<div class="ap-card"><div class="ap-row ap-row-tap" id="rowHomeWall"><div class="ap-row-main"><div class="ap-label">桌面壁纸</div><div class="ap-sub" id="homeWallSub">默认纯白（点击上传）</div></div>' +
              '<div class="ap-row-right"><div class="ap-mini-btn" id="resetHomeWall" style="display:none;">恢复默认</div><div class="ap-wall-thumb" id="thumbHomeWall"></div>' +
              '</div></div></div>' +
          '<div class="ap-card"><div class="ap-row ap-row-col"><div class="ap-label">字体大小</div>' +
              '<div class="ap-size-row"><span class="ap-size-sm">小</span><div class="ap-slider-box">' +
                  '<div class="ap-slider-dots"><span></span><span></span><span></span><span></span><span></span><span></span><span></span></div><input type="range" class="ap-range" id="fontSizeRange" min="12" max="18" step="1" value="15"></div>' +
                '<span class="ap-size-lg">大</span></div></div>' +
            '<div class="ap-row ap-row-tap" id="rowFontToggle"><div class="ap-row-main"><div class="ap-label">字体</div><div class="ap-sub" id="fontActiveSub">系统默认</div></div><div class="ap-row-right">' + SVG.chev + '</div>' +
            '</div><div class="ap-font-accordion" id="fontAccordion"></div></div>' +
        '</div><div class="ap-panel" id="panel-icons"><div class="ap-card ap-home-icon-card">' +
            '<div class="ap-home-icon-title">主屏图标</div><div class="ap-home-icon-desc">更换添加到主屏幕时显示的应用图标。</div><div class="ap-home-icon-boxes">' +
              '<div class="ap-home-icon-slot"><div class="ap-upload-box" id="btnUploadHomeIcon">' + SVG.plus + '</div><div class="ap-slot-label">上传</div>' +
              '</div><div class="ap-home-icon-slot"><div class="ap-default-box" id="boxDefaultHomeIcon"><span class="ap-default-text">小手机</span><span class="ap-reset-badge" id="resetHomeIcon">' + SVG.close + '</span></div>' +
                '<div class="ap-slot-label" id="labelHomeIcon">默认</div></div></div>' +
            '<div class="ap-home-icon-note">更换后需重新添加到主屏幕方可生效。</div></div><div class="ap-sec-row">' +
            '<div class="ap-sec-title" id="iconSecTitle">应用图标</div><div class="ap-sec-actions"><div class="ap-pack-btn" id="btnImportIconPack">导入 PNG</div>' +
              '<div class="ap-pack-btn" id="btnExportIconPack">导出 PNG</div></div></div>' +
          '<div class="ap-card"><div class="ap-icon-grid" id="iconGrid"></div></div><div class="ap-sec-row"><div class="ap-sec-title" id="iconPacksTitle">图标包</div>' +
            '<div class="ap-sec-actions"><div class="ap-pack-btn" id="btnSaveCurrentPack">保存当前</div><div class="ap-pack-btn" id="btnAddPackFile">上传</div>' +
            '</div></div><div class="ap-card" id="iconPacksCard"></div>' +
          '<div class="ap-card"><div class="ap-clear-btn" id="btnClearAllIcons">恢复默认图标</div></div></div><div class="ap-panel" id="panel-widgets">' +
          '<div class="ap-card ap-widget-empty"><div class="ap-widget-icon">' + SVG.tabWidgets + '</div><div class="ap-widget-title">桌面组件</div>' +
            '<div class="ap-widget-desc">暂无已配置的桌面组件，后续可在此自定义组件样式与布局。</div></div></div>' +
      '</div><div class="lg-bottom-bar ap-bottom-bar" id="lgBottomBar"><div class="ap-tab-indicator"></div>' +
        '<div class="ap-tab active" data-tab="theme">' + SVG.tabTheme + '<span>主题</span></div><div class="ap-tab" data-tab="icons">' + SVG.tabIcons + '<span>图标</span></div><div class="ap-tab" data-tab="widgets">' + SVG.tabWidgets + '<span>组件</span></div>' +
      '</div><div class="ap-pack-modal" id="iconPackModal"><div class="ap-pack-sheet">' +
          '<div class="ap-pack-sheet-title">图标包导出（PNG）</div><div class="ap-pack-sheet-tip">全部应用图标已写入图片，长按保存或点击分享发送，传输时请选择原图。</div><div class="ap-pack-preview-wrap"><img class="ap-pack-preview-img" id="iconPackPreviewImg" alt="图标包"></div>' +
          '<div class="ap-pack-meta-card" id="packMetaEditor"><input type="text" class="ap-pack-input" id="inputPackAuthor" placeholder="作者署名" ' + NO_AUTO + '><div class="ap-pack-meta-row">' +
              '<input type="text" class="ap-pack-input" id="inputPackNote" placeholder="备注说明" ' + NO_AUTO + '><div class="ap-pack-action primary compact" id="btnApplyPackMeta">更新</div></div>' +
          '</div><div class="ap-pack-sheet-btns"><div class="ap-pack-action" id="btnCloseIconPack">关闭</div>' +
            '<div class="ap-pack-action" id="btnEditPackMeta">编辑信息</div><div class="ap-pack-action primary" id="btnSaveIconPack">保存 / 分享</div></div>' +
        '</div></div><div class="ap-toast" id="apToast"></div>' +
      '<input type="file" id="inputLockWall" accept="image/*" style="display:none;"><input type="file" id="inputHomeWall" accept="image/*" style="display:none;"><input type="file" id="inputFont" accept=".ttf,.otf,.woff,.woff2,font/*" multiple style="display:none;">' +
      '<input type="file" id="inputHomeScreenIcon" accept="image/*" style="display:none;"><input type="file" id="inputAppIcon" accept="image/*" style="display:none;"><input type="file" id="inputIconPack" accept="image/*" style="display:none;">' +
      '<input type="file" id="inputAddPackFile" accept="image/*" style="display:none;"></div>';
  /* ===== 触控按压态（1-to-1 对齐 CSS） ===== */
  var PRESS_SEL = '.ap-back, .ap-row-tap, .ap-mini-btn, .ap-switch, .ap-font-item, .ap-font-del, .ap-font-add, .ap-tab, .ap-pack-btn, .ap-upload-box, .ap-icon-box, .ap-reset-badge, .ap-pack-thumb, .ap-pack-del, .ap-clear-btn, .ap-pack-action';
  var pressedEl = null, pressX = 0, pressY = 0;
  function clearPressed() { if (pressedEl) { pressedEl.classList.remove('is-pressed'); pressedEl = null; } }
  root.addEventListener('touchstart', function (e) {
    var t = e.touches && e.touches[0];
    var el = e.target && e.target.closest ? e.target.closest(PRESS_SEL) : null;
    if (!el || !t) return; clearPressed();
    pressedEl = el; pressX = t.clientX;
    pressY = t.clientY; pressedEl.classList.add('is-pressed');
  }, { passive: true });
  root.addEventListener('touchmove', function (e) {
    if (!pressedEl) return;
    var t = e.touches && e.touches[0];
    if (t && (Math.abs(t.clientX - pressX) > 10 || Math.abs(t.clientY - pressY) > 10)) clearPressed();
  }, { passive: true }); root.addEventListener('touchend', function () { setTimeout(clearPressed, 70); }, { passive: true });
  root.addEventListener('touchcancel', clearPressed, { passive: true });
  /* ===== 站内轻提示 ===== */
  var toastEl = document.getElementById('apToast'), toastTimer = null;
  function showToast(msg) {
    if (!toastEl) return; toastEl.textContent = msg;
    toastEl.classList.remove('show'); void toastEl.offsetWidth;
    toastEl.classList.add('show'); clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2200);
  }
  /* ===== 外观模式 ===== */
  var selectThemeMode = document.getElementById('selectThemeMode'), themeModeSub = document.getElementById('themeModeSub');
  function syncThemeModeUI() {
    var mode = window.PhoneTheme ? window.PhoneTheme.getMode() : (localStorage.getItem('phone_theme_mode') || 'auto');
    var dark = window.PhoneTheme ? window.PhoneTheme.isDark() : false;
    if (selectThemeMode) selectThemeMode.value = mode;
    if (themeModeSub) {
      if (mode === 'light') themeModeSub.textContent = '始终浅色'; else if (mode === 'dark') themeModeSub.textContent = '始终深色';
      else themeModeSub.textContent = '跟随系统（当前' + (dark ? '深色' : '浅色') + '）';
    }
  }
  syncThemeModeUI();
  if (selectThemeMode) {
    selectThemeMode.addEventListener('change', function () {
      if (window.PhoneTheme && typeof window.PhoneTheme.setMode === 'function') window.PhoneTheme.setMode(this.value);
      else localStorage.setItem('phone_theme_mode', this.value); syncThemeModeUI();
    });
  }
  window.addEventListener('phone:theme-changed', syncThemeModeUI);
  /* ===== 底栏 3 Tab 切换（返回键全 Tab 常驻） ===== */
  var bottomBar = document.getElementById('lgBottomBar'), apBody = document.getElementById('apBody');
  var tabs = root.querySelectorAll('.ap-tab');
  var iconTabLoaded = false;
  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      var target = tab.getAttribute('data-tab');
      tabs.forEach(function (t) { t.classList.toggle('active', t === tab); });
      bottomBar.classList.toggle('is-icons', target === 'icons'); bottomBar.classList.toggle('is-widgets', target === 'widgets');
      root.querySelectorAll('.ap-panel').forEach(function (p) { p.classList.toggle('active', p.id === 'panel-' + target); });
      if (apBody) apBody.scrollTop = 0;
      if (target === 'icons' && !iconTabLoaded) {
        iconTabLoaded = true; PhoneDB.get('home_screen_icon').then(syncHomeScreenIconUI);
        renderIconGrid(); renderIconPacks();
      }
    });
  });
  /* ===== 开屏与锁屏 ===== */
  var switchSplash = document.getElementById('switchSplash'), splashStatusSub = document.getElementById('splashStatusSub');
  var btnPreviewSplash = document.getElementById('btnPreviewSplash');
  function getSplashEnabled() {
    if (window.PhoneSplash && typeof window.PhoneSplash.isEnabled === 'function') return window.PhoneSplash.isEnabled();
    var val = localStorage.getItem('phone_splash_enabled');
    return val !== '0' && val !== 'false';
  }
  function setSplashEnabled(enabled) {
    if (window.PhoneSplash && typeof window.PhoneSplash.setEnabled === 'function') window.PhoneSplash.setEnabled(enabled);
    else localStorage.setItem('phone_splash_enabled', enabled ? '1' : '0');
  }
  function syncSplashUI(enabled) { switchSplash.classList.toggle('on', enabled); splashStatusSub.textContent = enabled ? '已开启' : '已关闭'; }
  var splashOn = getSplashEnabled();
  syncSplashUI(splashOn);
  switchSplash.addEventListener('click', function () {
    splashOn = !splashOn; setSplashEnabled(splashOn);
    syncSplashUI(splashOn);
  });
  btnPreviewSplash.addEventListener('click', function (e) {
    e.stopPropagation(); if (window.PhoneSplash && typeof window.PhoneSplash.play === 'function') window.PhoneSplash.play();
  });
  var switchLock = document.getElementById('switchLock'), rowLockWall = document.getElementById('rowLockWall');
  var lockStatusSub = document.getElementById('lockStatusSub'), btnPreviewLock = document.getElementById('btnPreviewLock');
  function syncLockUI(enabled) {
    switchLock.classList.toggle('on', enabled); rowLockWall.classList.toggle('hidden', !enabled);
    btnPreviewLock.style.display = enabled ? 'inline-block' : 'none'; lockStatusSub.textContent = enabled ? '已开启' : '已关闭';
  }
  var lockOn = localStorage.getItem('phone_lock_enabled') === '1';
  syncLockUI(lockOn);
  switchLock.addEventListener('click', function () {
    lockOn = !lockOn; localStorage.setItem('phone_lock_enabled', lockOn ? '1' : '0');
    syncLockUI(lockOn);
  });
  btnPreviewLock.addEventListener('click', function (e) { e.stopPropagation(); if (window.showLockScreen) window.showLockScreen(); });
  /* ===== 壁纸设置 ===== */
  var thumbLockWall = document.getElementById('thumbLockWall'), resetLockWall = document.getElementById('resetLockWall');
  var lockWallSub = document.getElementById('lockWallSub'), inputLockWall = document.getElementById('inputLockWall');
  var thumbHomeWall = document.getElementById('thumbHomeWall'), resetHomeWall = document.getElementById('resetHomeWall');
  var homeWallSub = document.getElementById('homeWallSub'), inputHomeWall = document.getElementById('inputHomeWall');
  function updateWallThumb(thumb, resetBtn, subEl, dataUrl) {
    if (dataUrl) {
      thumb.style.backgroundImage = 'url("' + dataUrl + '")'; resetBtn.style.display = 'inline-block';
      subEl.textContent = '已设置自定义壁纸';
    } else {
      thumb.style.backgroundImage = ''; resetBtn.style.display = 'none';
      subEl.textContent = '默认纯白（点击上传）';
    }
  }
  PhoneDB.get('lock_wallpaper').then(function (val) { updateWallThumb(thumbLockWall, resetLockWall, lockWallSub, val); });
  PhoneDB.get('home_wallpaper').then(function (val) { updateWallThumb(thumbHomeWall, resetHomeWall, homeWallSub, val); });
  rowLockWall.addEventListener('click', function (e) { if (e.target !== resetLockWall) inputLockWall.click(); });
  document.getElementById('rowHomeWall').addEventListener('click', function (e) { if (e.target !== resetHomeWall) inputHomeWall.click(); });
  function readImageAsDataUrl(file, cb) {
    var reader = new FileReader();
    reader.onload = function () { cb(reader.result); }; reader.readAsDataURL(file);
  }
  inputLockWall.addEventListener('change', function () {
    var file = this.files && this.files[0];
    if (!file) return;
    readImageAsDataUrl(file, function (url) {
      PhoneDB.set('lock_wallpaper', url); if (window.applyLockWallpaper) window.applyLockWallpaper(url);
      updateWallThumb(thumbLockWall, resetLockWall, lockWallSub, url);
    }); this.value = '';
  });
  resetLockWall.addEventListener('click', function (e) {
    e.stopPropagation(); PhoneDB.del('lock_wallpaper');
    if (window.applyLockWallpaper) window.applyLockWallpaper(''); updateWallThumb(thumbLockWall, resetLockWall, lockWallSub, '');
  });
  inputHomeWall.addEventListener('change', function () {
    var file = this.files && this.files[0];
    if (!file) return;
    readImageAsDataUrl(file, function (url) {
      PhoneDB.set('home_wallpaper', url); if (window.applyHomeWallpaper) window.applyHomeWallpaper(url);
      updateWallThumb(thumbHomeWall, resetHomeWall, homeWallSub, url);
    }); this.value = '';
  });
  resetHomeWall.addEventListener('click', function (e) {
    e.stopPropagation(); PhoneDB.del('home_wallpaper');
    if (window.applyHomeWallpaper) window.applyHomeWallpaper(''); updateWallThumb(thumbHomeWall, resetHomeWall, homeWallSub, '');
  });
  /* ===== 字体大小与字体管理 ===== */
  var fontSizeRange = document.getElementById('fontSizeRange');
  var savedSize = localStorage.getItem('phone_font_size') || '15';
  fontSizeRange.value = savedSize; document.documentElement.style.setProperty('--app-font-size', savedSize + 'px');
  fontSizeRange.addEventListener('input', function () {
    localStorage.setItem('phone_font_size', this.value);
    document.documentElement.style.setProperty('--app-font-size', this.value + 'px');
  });
  var rowFontToggle = document.getElementById('rowFontToggle'), fontChevron = document.getElementById('fontChevron');
  var fontAccordion = document.getElementById('fontAccordion'), fontActiveSub = document.getElementById('fontActiveSub');
  var inputFont = document.getElementById('inputFont');
  function getFontsList() { try { return JSON.parse(localStorage.getItem('phone_fonts_list') || '[]'); } catch (e) { return []; } }
  function saveFontsList(list) { localStorage.setItem('phone_fonts_list', JSON.stringify(list)); }
  function renderFontList() {
    var list = getFontsList();
    var activeId = localStorage.getItem('phone_active_font_id') || '';
    var activeItem = list.find(function (f) { return f.id === activeId; });
    fontActiveSub.textContent = activeItem ? activeItem.name : '系统默认';
    var html =
      '<div class="ap-font-item ' + (!activeId ? 'active' : '') + '" data-font-id=""><div class="ap-font-name">系统默认</div><div class="ap-font-actions"><span class="ap-font-check">' + SVG.check + '</span></div>' +
      '</div>';
    list.forEach(function (f) {
      html +=
        '<div class="ap-font-item ' + (activeId === f.id ? 'active' : '') + '" data-font-id="' + esc(f.id) + '"><div class="ap-font-name">' + esc(f.name) + '</div><div class="ap-font-actions">' +
            '<span class="ap-font-del" data-del-font="' + esc(f.id) + '">删除</span><span class="ap-font-check">' + SVG.check + '</span></div>' +
        '</div>';
    }); html += '<div class="ap-font-add" id="btnAddFont">' + SVG.plusSm + '<span>上传字体（ttf / otf / woff）</span></div>';
    fontAccordion.innerHTML = html;
  }
  renderFontList();
  rowFontToggle.addEventListener('click', function () {
    var isOpen = fontAccordion.classList.toggle('open');
    fontChevron.classList.toggle('open', isOpen);
  });
  fontAccordion.addEventListener('click', function (e) {
    if (e.target.closest('#btnAddFont')) { inputFont.click(); return; }
    var delBtn = e.target.closest('[data-del-font]');
    if (delBtn) {
      e.stopPropagation();
      var delId = delBtn.getAttribute('data-del-font');
      saveFontsList(getFontsList().filter(function (f) { return f.id !== delId; })); PhoneDB.del('font_' + delId);
      if (localStorage.getItem('phone_active_font_id') === delId) {
        localStorage.removeItem('phone_active_font_id'); if (window.applyCustomFont) window.applyCustomFont('');
      }
      renderFontList(); return;
    }
    var item = e.target.closest('.ap-font-item');
    if (item) {
      var fid = item.getAttribute('data-font-id');
      if (!fid) {
        localStorage.removeItem('phone_active_font_id'); if (window.applyCustomFont) window.applyCustomFont('');
        renderFontList();
      } else {
        localStorage.setItem('phone_active_font_id', fid);
        PhoneDB.get('font_' + fid).then(function (buf) { if (buf && window.applyCustomFont) window.applyCustomFont(buf, fid); renderFontList(); });
      }
    }
  });
  inputFont.addEventListener('change', function () {
    var files = Array.prototype.slice.call(this.files || []);
    if (!files.length) return;
    var list = getFontsList(), chain = Promise.resolve();
    files.forEach(function (file, idx) {
      chain = chain.then(function () {
        return file.arrayBuffer().then(function (buf) {
          var id = 'f_' + Date.now() + '_' + idx;
          list.push({ id: id, name: file.name }); PhoneDB.set('font_' + id, buf);
          localStorage.setItem('phone_active_font_id', id); if (window.applyCustomFont) window.applyCustomFont(buf, id);
        });
      });
    }); chain.then(function () { saveFontsList(list); renderFontList(); showToast('字体已应用'); });
    this.value = '';
  });
  /* ===== 主屏图标与应用图标 ===== */
  var boxDefaultHomeIcon = document.getElementById('boxDefaultHomeIcon'), labelHomeIcon = document.getElementById('labelHomeIcon');
  var resetHomeIcon = document.getElementById('resetHomeIcon'), inputHomeScreenIcon = document.getElementById('inputHomeScreenIcon');
  function syncHomeScreenIconUI(url) {
    if (url) {
      boxDefaultHomeIcon.style.backgroundImage = 'url("' + url + '")'; boxDefaultHomeIcon.classList.add('has-img');
      labelHomeIcon.textContent = '已设置';
    } else {
      boxDefaultHomeIcon.style.backgroundImage = ''; boxDefaultHomeIcon.classList.remove('has-img');
      labelHomeIcon.textContent = '默认';
    }
  }
  document.getElementById('btnUploadHomeIcon').addEventListener('click', function () { inputHomeScreenIcon.click(); });
  inputHomeScreenIcon.addEventListener('change', function () {
    var file = this.files && this.files[0];
    if (!file) return;
    var objUrl = URL.createObjectURL(file);
    compressIconDataUrl(objUrl, 192, false).then(function (compressed) {
      URL.revokeObjectURL(objUrl); if (!compressed) return;
      PhoneDB.set('home_screen_icon', compressed); if (window.applyHomeScreenIcon) window.applyHomeScreenIcon(compressed);
      syncHomeScreenIconUI(compressed);
    }); this.value = '';
  });
  resetHomeIcon.addEventListener('click', function (e) {
    e.stopPropagation(); PhoneDB.del('home_screen_icon');
    if (window.applyHomeScreenIcon) window.applyHomeScreenIcon(''); syncHomeScreenIconUI('');
  });
  var iconGrid = document.getElementById('iconGrid'), inputAppIcon = document.getElementById('inputAppIcon');
  var editingAppId = '';
  function setGridBoxPreview(box, url) {
    if (url) {
      box.style.backgroundImage = 'url("' + url + '")'; box.classList.add('has-img');
    } else { box.style.backgroundImage = ''; box.classList.remove('has-img'); }
  }
  function renderIconGrid() {
    iconGrid.innerHTML = APPS_LIST.map(function (app) {
      return (
        '<div class="ap-icon-item" data-icon-app="' + app.id + '"><div class="ap-icon-box" id="gridIcon-' + app.id + '"><svg class="ap-icon-svg" viewBox="0 0 24 24">' + app.svg + '</svg>' +
            '<span class="ap-reset-badge" data-reset-icon="' + app.id + '">' + SVG.close + '</span></div><div class="ap-icon-name">' + app.name + '</div>' +
        '</div>'
      );
    }).join('');
    APPS_LIST.forEach(function (app) {
      PhoneDB.get('icon_' + app.id).then(function (url) { var box = document.getElementById('gridIcon-' + app.id); if (box) setGridBoxPreview(box, url); });
    });
  }
  iconGrid.addEventListener('click', function (e) {
    var resetBtn = e.target.closest('[data-reset-icon]');
    if (resetBtn) {
      e.stopPropagation();
      var resetId = resetBtn.getAttribute('data-reset-icon');
      PhoneDB.del('icon_' + resetId); if (window.applyAppIcon) window.applyAppIcon(resetId, '');
      var box = document.getElementById('gridIcon-' + resetId);
      if (box) setGridBoxPreview(box, ''); return;
    }
    var item = e.target.closest('.ap-icon-item');
    if (item) { editingAppId = item.getAttribute('data-icon-app'); inputAppIcon.click(); }
  });
  inputAppIcon.addEventListener('change', function () {
    var file = this.files && this.files[0];
    if (!file || !editingAppId) return;
    var targetId = editingAppId, objUrl = URL.createObjectURL(file);
    compressIconDataUrl(objUrl, 192, false).then(function (compressed) {
      URL.revokeObjectURL(objUrl); if (!compressed) return;
      PhoneDB.set('icon_' + targetId, compressed); if (window.applyAppIcon) window.applyAppIcon(targetId, compressed);
      var box = document.getElementById('gridIcon-' + targetId);
      if (box) setGridBoxPreview(box, compressed);
    }); this.value = '';
  });
  /* ===== 隐写 PNG 图标包导出 / 导入（保持 1080×1920 原画布与兼容逻辑） ===== */
  var STEGO_W = 1080, STEGO_H = 1920, STEGO_MAGIC = [0x37, 0x37, 0x50, 0x4B];
  var PACK_COLS = 4, PACK_ROWS = 5, IMPORT_CELL = 192;
  var btnExportIconPack = document.getElementById('btnExportIconPack'), btnImportIconPack = document.getElementById('btnImportIconPack');
  var inputIconPack = document.getElementById('inputIconPack'), iconPackModal = document.getElementById('iconPackModal');
  var iconPackPreviewImg = document.getElementById('iconPackPreviewImg'), packMetaEditor = document.getElementById('packMetaEditor');
  var inputPackAuthor = document.getElementById('inputPackAuthor'), inputPackNote = document.getElementById('inputPackNote');
  var btnApplyPackMeta = document.getElementById('btnApplyPackMeta'), btnCloseIconPack = document.getElementById('btnCloseIconPack');
  var btnEditPackMeta = document.getElementById('btnEditPackMeta'), btnSaveIconPack = document.getElementById('btnSaveIconPack');
  var lastExportDataUrl = '', lastExportBlob = null;
  function syncPackModalViewport() {
    if (!iconPackModal.classList.contains('open')) return;
    var vv = window.visualViewport;
    if (!vv) return;
    var kbOpen = (window.innerHeight - vv.height) > 120;
    iconPackModal.classList.toggle('is-kb-open', kbOpen); iconPackModal.style.height = kbOpen ? (vv.height + 'px') : '';
    iconPackModal.style.top = kbOpen ? (vv.offsetTop + 'px') : '';
  }
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', syncPackModalViewport);
    window.visualViewport.addEventListener('scroll', syncPackModalViewport);
  }
  function getPackMeta() {
    return {
      author: localStorage.getItem('phone_icon_pack_author') || '77',
      note: localStorage.getItem('phone_icon_pack_note') || 'Keep Original Image'
    };
  }
  function loadImage(src) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () { resolve(img); }; img.onerror = function () { reject(new Error('load failed')); };
      img.src = src;
    });
  }
  function compressIconDataUrl(url, size, preferSmall) {
    return loadImage(url).then(function (img) {
      var c = document.createElement('canvas');
      c.width = size; c.height = size;
      var ctx = c.getContext('2d');
      var iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
      var scale = Math.max(size / iw, size / ih), sw = size / scale, sh = size / scale;
      if (preferSmall) { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, size, size); }
      ctx.drawImage(img, (iw - sw) / 2, (ih - sh) / 2, sw, sh, 0, 0, size, size);
      var webp = c.toDataURL('image/webp', 0.86);
      if (webp.indexOf('data:image/webp') === 0) return webp;
      return preferSmall ? c.toDataURL('image/jpeg', 0.82) : c.toDataURL('image/png');
    }).catch(function () { return ''; });
  }
  function makePackThumb(src) {
    return loadImage(src).then(function (img) {
      var c = document.createElement('canvas');
      c.width = 180; c.height = 320; c.getContext('2d').drawImage(img, 0, 0, 180, 320);
      var webp = c.toDataURL('image/webp', 0.8);
      return webp.indexOf('data:image/webp') === 0 ? webp : c.toDataURL('image/jpeg', 0.8);
    }).catch(function () { return ''; });
  }
  function encodeStegoIntoImageData(imgData, payloadBytes) {
    var data = imgData.data, totalLen = payloadBytes.length;
    var all = new Uint8Array(8 + totalLen);
    all.set([STEGO_MAGIC[0], STEGO_MAGIC[1], STEGO_MAGIC[2], STEGO_MAGIC[3], (totalLen >>> 24) & 255, (totalLen >>> 16) & 255, (totalLen >>> 8) & 255, totalLen & 255], 0);
    all.set(payloadBytes, 8); if (all.length > Math.floor(((data.length / 4) * 3) / 4)) throw new Error('pack_too_large');
    var chanIdx = 0;
    for (var i = 0; i < all.length; i++) {
      var b = all[i];
      for (var shift = 6; shift >= 0; shift -= 2) {
        if ((chanIdx & 3) === 3) chanIdx++; data[chanIdx] = (data[chanIdx] & 0xFC) | ((b >> shift) & 3);
        chanIdx++;
      }
    }
    return imgData;
  }
  function decodeStegoFromImageData(imgData) {
    var data = imgData.data, maxBytes = Math.floor(((data.length / 4) * 3) / 4);
    if (maxBytes < 16) return null;
    var chanIdx = 0;
    function readByte() {
      var val = 0;
      for (var k = 0; k < 4; k++) {
        if ((chanIdx & 3) === 3) chanIdx++; val = (val << 2) | (data[chanIdx] & 3);
        chanIdx++;
      }
      return val;
    }
    for (var m = 0; m < 4; m++) if (readByte() !== STEGO_MAGIC[m]) return null;
    var len = ((readByte() << 24) | (readByte() << 16) | (readByte() << 8) | readByte()) >>> 0;
    if (!len || len > maxBytes - 8) return null;
    var out = new Uint8Array(len);
    for (var i = 0; i < len; i++) out[i] = readByte(); return JSON.parse(new TextDecoder().decode(out));
  }
  function buildStegoPayloadBytes(iconSize) {
    return Promise.all(APPS_LIST.map(function (app) {
      return PhoneDB.get('icon_' + app.id).then(function (url) { return url ? compressIconDataUrl(url, iconSize, true) : ''; });
    })).then(function (compressed) {
      var iconsMap = {};
      APPS_LIST.forEach(function (app, idx) { iconsMap[app.id] = compressed[idx] || ''; });
      return new TextEncoder().encode(JSON.stringify({ v: 1, icons: iconsMap }));
    });
  }
  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function fitText(ctx, text, maxW) {
    var s = String(text || '');
    if (ctx.measureText(s).width <= maxW) return s;
    while (s.length > 1 && ctx.measureText(s + '...').width > maxW) s = s.slice(0, -1); return s + '...';
  }
  function drawP2Face(ctx, cx, cy) {
    ctx.fillStyle = '#0d0d0d';
    [-124, 124].forEach(function (dx) {
      var ex = cx + dx, topY = cy - 64, botY = cy + 36;
      ctx.beginPath(); ctx.moveTo(ex - 45, topY); ctx.lineTo(ex + 45, topY);
      ctx.bezierCurveTo(ex + 50, topY + 62, ex + 30, botY, ex, botY);
      ctx.bezierCurveTo(ex - 30, botY, ex - 50, topY + 62, ex - 45, topY); ctx.closePath(); ctx.fill();
    }); roundRectPath(ctx, cx - 39, cy + 58, 78, 13, 3); ctx.fill();
  }
  function buildCurrentPackCanvas(opts) {
    var meta = Object.assign(getPackMeta(), opts || {});
    var canvas = document.createElement('canvas');
    canvas.width = STEGO_W; canvas.height = STEGO_H;
    var ctx = canvas.getContext('2d');
    var bgGrad = ctx.createLinearGradient(0, 0, STEGO_W, STEGO_H);
    bgGrad.addColorStop(0, '#f4f4f6'); bgGrad.addColorStop(1, '#eaeaef');
    ctx.fillStyle = bgGrad; ctx.fillRect(0, 0, STEGO_W, STEGO_H);
    var cardX = 96, cardY = 170, cardW = 888, cardH = 1580;
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.06)'; ctx.shadowBlur = 44; ctx.shadowOffsetY = 16;
    roundRectPath(ctx, cardX, cardY, cardW, cardH, 68); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.restore();
    var boxX = cardX + 64, boxY = cardY + 64, boxW = cardW - 128, boxH = 440;
    roundRectPath(ctx, boxX, boxY, boxW, boxH, 38); ctx.fillStyle = '#ffffff'; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = '#ebebef'; ctx.stroke(); drawP2Face(ctx, boxX + boxW / 2, boxY + boxH / 2);
    var fontStack = '-apple-system, BlinkMacSystemFont, "PingFang SC", "Helvetica Neue", sans-serif';
    ctx.fillStyle = '#111111'; ctx.font = '700 46px ' + fontStack; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('ᗜ - ᗜ.PNG', boxX, boxY + boxH + 104);
    var now = new Date();
    var dateStr = now.getFullYear() + '.' + String(now.getMonth() + 1).padStart(2, '0') + '.' + String(now.getDate()).padStart(2, '0');
    ['Icon Pack', dateStr, 'By ' + (meta.author || '77'), meta.note || 'Keep Original Image', 'From 77 Phone'].forEach(function (txt, i) {
      var ry = boxY + boxH + 206 + i * 106;
      roundRectPath(ctx, boxX, ry - 24, 48, 48, 12); ctx.fillStyle = '#111111'; ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.font = '700 25px ' + fontStack; ctx.textAlign = 'center'; ctx.fillText(String(i + 1), boxX + 24, ry + 1);
      ctx.fillStyle = '#1c1c1e'; ctx.font = '400 34px ' + fontStack; ctx.textAlign = 'left'; ctx.fillText(fitText(ctx, txt, boxW - 116), boxX + 76, ry + 1);
      ctx.fillStyle = '#d1d1d6'; ctx.beginPath(); var tx = boxX + boxW - 10;
      ctx.moveTo(tx - 15, ry - 9); ctx.lineTo(tx, ry); ctx.lineTo(tx - 15, ry + 9); ctx.closePath(); ctx.fill();
    });
    var btnY = cardY + cardH - 64 - 116;
    roundRectPath(ctx, boxX, btnY, boxW, 116, 58); ctx.fillStyle = '#111111'; ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.font = '600 35px ' + fontStack; ctx.textAlign = 'center'; ctx.fillText('IMPORT', boxX + boxW / 2, btnY + 59);
    var maxBytes = Math.floor((STEGO_W * STEGO_H * 3) / 4) - 8;
    return buildStegoPayloadBytes(144).then(function (b) { return b.length <= maxBytes ? b : buildStegoPayloadBytes(112); })
      .then(function (b) { return b.length <= maxBytes ? b : buildStegoPayloadBytes(88); })
      .then(function (b) { return b.length <= maxBytes ? b : buildStegoPayloadBytes(64); })
      .then(function (bytes) {
        var imgData = ctx.getImageData(0, 0, STEGO_W, STEGO_H);
        encodeStegoIntoImageData(imgData, bytes); ctx.putImageData(imgData, 0, 0);
        return canvas;
      });
  }
  function detectLegacyLayout(img) {
    var iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height, ratio = iw / ih;
    if (Math.abs(ratio - (1080 / 2340)) < 0.03) return { padX: iw * (80 / 1080), padY: ih * (590 / 2340), gapX: iw * (40 / 1080), gapY: ih * (40 / 2340), cellW: iw * (200 / 1080), cellH: ih * (200 / 2340) };
    if (Math.abs(ratio - (1004 / 1240)) < 0.008) return { padX: iw * (48 / 1004), padY: ih * (48 / 1240), gapX: iw * (36 / 1004), gapY: ih * (36 / 1240), cellW: iw * (200 / 1004), cellH: ih * (200 / 1240) };
    return { padX: 0, padY: 0, gapX: 0, gapY: 0, cellW: iw / PACK_COLS, cellH: ih / PACK_ROWS };
  }
  function applyPackFromImageSrc(src) {
    return loadImage(src).then(function (img) {
      var iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
      var fullCanvas = document.createElement('canvas');
      fullCanvas.width = iw; fullCanvas.height = ih;
      var fullCtx = fullCanvas.getContext('2d');
      fullCtx.drawImage(img, 0, 0);
      var decoded = null;
      try { decoded = decodeStegoFromImageData(fullCtx.getImageData(0, 0, iw, ih)); } catch (e) {}
      var chain = Promise.resolve();
      if (decoded && decoded.icons) {
        APPS_LIST.forEach(function (app) {
          var iconUrl = decoded.icons[app.id] || '';
          if (window.applyAppIcon) window.applyAppIcon(app.id, iconUrl);
          var box = document.getElementById('gridIcon-' + app.id);
          if (box) setGridBoxPreview(box, iconUrl);
          chain = chain.then(function () { return iconUrl ? PhoneDB.set('icon_' + app.id, iconUrl) : PhoneDB.del('icon_' + app.id); });
        }); return chain;
      }
      var layout = detectLegacyLayout(img), tileCanvas = document.createElement('canvas');
      tileCanvas.width = IMPORT_CELL; tileCanvas.height = IMPORT_CELL;
      var tileCtx = tileCanvas.getContext('2d');
      APPS_LIST.forEach(function (app, idx) {
        if (idx >= PACK_COLS * PACK_ROWS) return;
        var sx = layout.padX + (idx % PACK_COLS) * (layout.cellW + layout.gapX);
        var sy = layout.padY + Math.floor(idx / PACK_COLS) * (layout.cellH + layout.gapY);
        tileCtx.clearRect(0, 0, IMPORT_CELL, IMPORT_CELL);
        tileCtx.drawImage(img, sx, sy, layout.cellW, layout.cellH, 0, 0, IMPORT_CELL, IMPORT_CELL);
        var tileUrl = tileCanvas.toDataURL('image/png');
        if (window.applyAppIcon) window.applyAppIcon(app.id, tileUrl);
        var box = document.getElementById('gridIcon-' + app.id);
        if (box) setGridBoxPreview(box, tileUrl);
        chain = chain.then(function () { return PhoneDB.set('icon_' + app.id, tileUrl); });
      }); return chain;
    });
  }
  function renderExportModal(opts) {
    btnExportIconPack.textContent = '生成中...';
    return buildCurrentPackCanvas(opts).then(function (canvas) {
      lastExportDataUrl = canvas.toDataURL('image/png'); iconPackPreviewImg.src = lastExportDataUrl;
      iconPackModal.classList.add('open'); syncPackModalViewport();
      btnExportIconPack.textContent = '导出 PNG';
      if (canvas.toBlob) canvas.toBlob(function (blob) { lastExportBlob = blob; }, 'image/png'); else lastExportBlob = null;
    }).catch(function () { btnExportIconPack.textContent = '导出 PNG'; showToast('导出失败'); });
  }
  function closeExportModal() {
    iconPackModal.classList.remove('open', 'is-kb-open'); iconPackModal.style.height = '';
    iconPackModal.style.top = ''; packMetaEditor.classList.remove('open');
  }
  btnExportIconPack.addEventListener('click', function () { packMetaEditor.classList.remove('open'); renderExportModal(); });
  btnEditPackMeta.addEventListener('click', function () {
    var open = packMetaEditor.classList.toggle('open');
    if (open) {
      var meta = getPackMeta();
      inputPackAuthor.value = meta.author; inputPackNote.value = meta.note;
    }
  });
  btnApplyPackMeta.addEventListener('click', function () {
    localStorage.setItem('phone_icon_pack_author', inputPackAuthor.value.trim() || '77');
    localStorage.setItem('phone_icon_pack_note', inputPackNote.value.trim() || 'Keep Original Image');
    packMetaEditor.classList.remove('open'); renderExportModal();
  }); btnCloseIconPack.addEventListener('click', closeExportModal);
  iconPackModal.addEventListener('click', function (e) { if (e.target === iconPackModal) closeExportModal(); });
  btnSaveIconPack.addEventListener('click', function () {
    if (!lastExportDataUrl) return;
    if (navigator.share && navigator.canShare && lastExportBlob) {
      var shareFile = new File([lastExportBlob], '77phone-icons.png', { type: 'image/png' });
      if (navigator.canShare({ files: [shareFile] })) { navigator.share({ files: [shareFile] }).catch(function () {}); return; }
    }
    var a = document.createElement('a');
    a.href = lastExportDataUrl; a.download = '77phone-icons.png';
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
  }); btnImportIconPack.addEventListener('click', function () { inputIconPack.click(); });
  inputIconPack.addEventListener('change', function () {
    var file = this.files && this.files[0];
    if (!file) return; btnImportIconPack.textContent = '导入中...';
    var objUrl = URL.createObjectURL(file);
    applyPackFromImageSrc(objUrl).then(function () {
      URL.revokeObjectURL(objUrl); btnImportIconPack.textContent = '导入 PNG';
      showToast('图标包已导入');
    }).catch(function () {
      URL.revokeObjectURL(objUrl); btnImportIconPack.textContent = '导入 PNG';
      showToast('导入失败');
    }); this.value = '';
  });
  /* ===== 已保存图标包与恢复默认 ===== */
  var iconPacksCard = document.getElementById('iconPacksCard'), btnSaveCurrentPack = document.getElementById('btnSaveCurrentPack');
  var btnAddPackFile = document.getElementById('btnAddPackFile'), inputAddPackFile = document.getElementById('inputAddPackFile');
  var btnClearAllIcons = document.getElementById('btnClearAllIcons');
  function getSavedPacks() { return PhoneDB.get('icon_packs_list').then(function (val) { return Array.isArray(val) ? val : []; }); }
  function renderIconPacks() {
    getSavedPacks().then(function (packs) {
      if (!packs.length) { iconPacksCard.innerHTML = '<div class="ap-packs-empty">暂无已保存的图标包，可点击右上角保存当前配置或上传导入。</div>'; return; }
      iconPacksCard.innerHTML = '<div class="ap-packs-grid">' + packs.map(function (p) {
        var preview = p.thumb || p.png;
        return (
          '<div class="ap-pack-card" data-pack-id="' + esc(p.id) + '"><div class="ap-pack-thumb" style="background-image:url(\'' + preview + '\');"><span class="ap-pack-del" data-del-pack="' + esc(p.id) + '">' + SVG.close + '</span>' +
            '</div><div class="ap-pack-name">' + esc(p.name) + '</div></div>'
        );
      }).join('') + '</div>';
    });
  }
  btnSaveCurrentPack.addEventListener('click', function () {
    getSavedPacks().then(function (packs) {
      var name = prompt('请输入图标包名称', '图标包 ' + (packs.length + 1));
      if (name === null) return; name = name.trim() || ('图标包 ' + (packs.length + 1));
      btnSaveCurrentPack.textContent = '保存中...';
      var fullPng = '';
      buildCurrentPackCanvas().then(function (canvas) {
        fullPng = canvas.toDataURL('image/png'); return makePackThumb(fullPng);
      }).then(function (thumb) {
        packs.unshift({ id: 'pack_' + Date.now(), name: name, png: fullPng, thumb: thumb });
        return PhoneDB.set('icon_packs_list', packs);
      }).then(function () {
        btnSaveCurrentPack.textContent = '保存当前'; renderIconPacks();
        showToast('图标包已保存');
      }).catch(function () { btnSaveCurrentPack.textContent = '保存当前'; showToast('保存失败'); });
    });
  }); btnAddPackFile.addEventListener('click', function () { inputAddPackFile.click(); });
  inputAddPackFile.addEventListener('change', function () {
    var file = this.files && this.files[0];
    if (!file) return; btnAddPackFile.textContent = '上传中...';
    readImageAsDataUrl(file, function (url) {
      getSavedPacks().then(function (packs) {
        var defaultName = file.name.replace(/\.[^.]+$/, '') || ('图标包 ' + (packs.length + 1));
        var name = prompt('请输入图标包名称', defaultName);
        if (name === null) { btnAddPackFile.textContent = '上传'; return; }
        name = name.trim() || defaultName;
        return makePackThumb(url).then(function (thumb) {
          packs.unshift({ id: 'pack_' + Date.now(), name: name, png: url, thumb: thumb });
          return PhoneDB.set('icon_packs_list', packs);
        }).then(function () { btnAddPackFile.textContent = '上传'; renderIconPacks(); showToast('图标包已添加'); });
      }).catch(function () { btnAddPackFile.textContent = '上传'; showToast('上传失败'); });
    }); this.value = '';
  });
  iconPacksCard.addEventListener('click', function (e) {
    var delBtn = e.target.closest('[data-del-pack]');
    if (delBtn) {
      e.stopPropagation();
      var delId = delBtn.getAttribute('data-del-pack');
      getSavedPacks().then(function (packs) {
        return PhoneDB.set('icon_packs_list', packs.filter(function (p) { return p.id !== delId; }));
      }).then(function () { renderIconPacks(); showToast('已删除图标包'); }); return;
    }
    var card = e.target.closest('.ap-pack-card');
    if (!card) return;
    var pid = card.getAttribute('data-pack-id');
    getSavedPacks().then(function (packs) {
      var found = packs.find(function (p) { return p.id === pid; });
      if (!found) return; showToast('正在应用图标包...');
      return applyPackFromImageSrc(found.png).then(function () { showToast('已应用：' + found.name); });
    });
  });
  btnClearAllIcons.addEventListener('click', function () {
    if (!confirm('确认清空所有自定义应用图标并恢复默认？已保存的图标包不受影响。')) return;
    var chain = Promise.resolve();
    APPS_LIST.forEach(function (app) {
      if (window.applyAppIcon) window.applyAppIcon(app.id, '');
      var box = document.getElementById('gridIcon-' + app.id);
      if (box) setGridBoxPreview(box, ''); chain = chain.then(function () { return PhoneDB.del('icon_' + app.id); });
    }); chain.then(function () { showToast('已恢复默认图标'); });
  });
})();