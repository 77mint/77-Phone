/* ============================================================
   小手机 · 通话应用 (apps/call.js ?v=3)
   单文件 ≤ 800 行 | 常驻字幕 AI RP 通话 | 原生液态玻璃菜单与分享
   ============================================================ */
(function () {
  'use strict';

  var STORAGE_KEY = 'phone_call_records_v1';
  var MAX_RECORDS = 120;
  var PRESS_SEL = '.call-back,.call-icon-btn,.call-pill-btn,.call-redial-btn,.call-dock-search,.call-dock-tab,.call-search-close,.call-search-clear,.call-search-head-action,.call-row-del,.call-row-main,.call-send-btn,.call-ctrl-btn,.call-sub-tool-btn,.call-detail-act-btn,.call-modal-btn';

  var SVG = {
    back: '<svg viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg>',
    filter: '<svg viewBox="0 0 24 24"><path d="M4 7h16M7 12h10M10 17h4"/></svg>',
    search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
    close: '<svg viewBox="0 0 24 24"><path d="M18 6L6 18M6 6l12 12"/></svg>',
    minus: '<svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg>',
    clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    user: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/></svg>',
    avatarFallback: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8.5" r="4.2"/><path d="M4.2 20.5a7.8 7.8 0 0 1 15.6 0"/></svg>',
    phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384"/></svg>',
    hangup: '<svg viewBox="0 0 24 24"><path d="M12 9c-3.8 0-7.2 1.2-9.6 3.2a1 1 0 0 0-.1 1.4l2 2.1a1 1 0 0 0 1.3.1l2.3-1.6a1 1 0 0 0 .4-.8v-2.1a12.5 12.5 0 0 1 7.4 0v2.1a1 1 0 0 0 .4.8l2.3 1.6a1 1 0 0 0 1.3-.1l2-2.1a1 1 0 0 0-.1-1.4C19.2 10.2 15.8 9 12 9z"/></svg>',
    dirIn: '<svg class="call-dir-icon" viewBox="0 0 24 24"><path d="M17 7L7 17M17 17H7V7"/></svg>',
    dirOut: '<svg class="call-dir-icon" viewBox="0 0 24 24"><path d="M7 17L17 7M7 7h10v10"/></svg>',
    micOff: '<svg viewBox="0 0 24 24"><path d="M9 9v3a3 3 0 0 0 5.12 2.12M15 9.34V5a3 3 0 0 0-5.94-.6M19 10v2a7 7 0 0 1-.11 1.23M12 19v3M8 22h8M3 3l18 18"/></svg>',
    speaker: '<svg viewBox="0 0 24 24"><path d="M11 5L6 9H2v6h4l5 4V5zM15.5 8.5a5 5 0 0 1 0 7M19 5a9 9 0 0 1 0 14"/></svg>',
    send: '<svg viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
    share: '<svg viewBox="0 0 24 24"><path d="M12 3v12M8 7l4-4 4 4M4 14v5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5"/></svg>',
    trash: '<svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M6 7l1 13a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-13"/></svg>',
    refresh: '<svg viewBox="0 0 24 24"><path d="M21 12a9 9 0 1 1-2.64-6.36L21 8M21 3v5h-5"/></svg>'
  };

  var screen = document.getElementById('app-call');
  if (!screen) return;

  var state = {
    mounted: false, activeTab: 'recents', filter: 'all', editing: false,
    searchOpen: false, searchQuery: '', composing: false, records: [], chars: [],
    detailId: null, activeCall: null, callTimer: null, ringTimer: null,
    muted: false, speaker: false, busy: false, abortCtrl: null,
    toastTimer: null, confirmAction: null
  };
  var els = {};

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function loadRecords() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY), arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  }
  function saveRecords() {
    try {
      if (state.records.length > MAX_RECORDS) state.records = state.records.slice(0, MAX_RECORDS);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.records));
    } catch (e) {}
  }
  function loadChars() {
    try {
      if (window.PhoneArchive && typeof window.PhoneArchive.getChars === 'function') {
        var list = window.PhoneArchive.getChars();
        return Array.isArray(list) ? list : [];
      }
    } catch (e) {}
    return [];
  }
  function getCharAvatar(id) {
    try {
      if (window.PhoneArchive && typeof window.PhoneArchive.getCharAvatar === 'function') {
        return window.PhoneArchive.getCharAvatar(id) || '';
      }
    } catch (e) {}
    return '';
  }
  function findChar(id) {
    for (var i = 0; i < state.chars.length; i++) if (String(state.chars[i].id) === String(id)) return state.chars[i];
    return null;
  }
  function getCharName(ch) { return ch ? (ch.name || ch.nickname || ch.title || '未命名') : '未知联络人'; }
  function getCharSub(ch) {
    if (!ch) return '';
    var raw = ch.signature || ch.desc || ch.tagline || '';
    if (!raw && ch.group && !/^default$/i.test(String(ch.group).trim())) raw = ch.group;
    return String(raw || '').trim();
  }
  function avatarHtml(id, src) {
    var url = src || getCharAvatar(id);
    return url ? '<span class="call-avatar"><img src="' + esc(url) + '" alt="" loading="lazy"></span>'
      : '<span class="call-avatar">' + SVG.avatarFallback + '</span>';
  }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function fmtRowTime(ts) {
    if (!ts) return '';
    var d = new Date(ts); if (isNaN(d.getTime())) return '';
    var now = new Date(), t0 = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    var diff = Math.floor((t0 - new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()) / 86400000);
    if (diff === 0) return pad2(d.getHours()) + ':' + pad2(d.getMinutes());
    if (diff === 1) return '昨天';
    if (diff > 1 && diff < 7) return ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'][d.getDay()];
    return (d.getMonth() + 1) + '/' + d.getDate();
  }
  function fmtFullTime(ts) {
    var d = new Date(ts || Date.now());
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
  function fmtDur(sec) {
    sec = Math.max(0, Math.floor(sec || 0));
    var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    return h > 0 ? pad2(h) + ':' + pad2(m) + ':' + pad2(s) : pad2(m) + ':' + pad2(s);
  }
  function dirLabel(d) { return d === 'missed' ? '未接来电' : (d === 'in' ? '呼入通话' : '呼出通话'); }
  function toast(msg) {
    if (!els.toast) return;
    els.toast.textContent = msg;
    els.toast.classList.add('is-open');
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(function () { els.toast.classList.remove('is-open'); }, 2000);
  }
  function openConfirm(title, desc, okText, onOk) {
    els.modalTitle.textContent = title;
    els.modalDesc.textContent = desc;
    els.modalOk.textContent = okText || '确定';
    state.confirmAction = onOk;
    els.modalMask.classList.add('is-open');
  }
  function closeConfirm() { state.confirmAction = null; els.modalMask.classList.remove('is-open'); }

  function mountSkeleton() {
    if (state.mounted) return;
    state.mounted = true;
    screen.innerHTML =
      '<div class="call-root">' +
        '<header class="call-topbar">' +
          '<div class="call-topbar-left">' +
            '<button type="button" class="call-back" data-close-app aria-label="返回">' + SVG.back + '</button>' +
            '<h1 class="call-title">通话</h1>' +
          '</div>' +
          '<div class="call-topbar-right">' +
            '<button type="button" class="call-pill-btn is-danger" data-act="clear-all" hidden>清空</button>' +
            '<button type="button" class="call-pill-btn" data-act="toggle-edit">编辑</button>' +
            '<div class="call-filter-wrap" data-role="filter-wrap">' +
              '<span class="call-icon-btn" aria-hidden="true">' + SVG.filter + '<span class="call-filter-badge" hidden>0</span></span>' +
              '<select class="call-filter-select" data-role="filter-select" aria-label="筛选通话">' +
                '<option value="all">全部通话</option>' +
                '<option value="missed">未接来电</option>' +
                '<option value="in">呼入通话</option>' +
                '<option value="out">呼出通话</option>' +
                '<option value="mark-read">全部标为已读</option>' +
              '</select>' +
            '</div>' +
          '</div>' +
        '</header>' +
        '<main class="call-body">' +
          '<section class="call-panel is-active" data-panel="recents"></section>' +
          '<section class="call-panel" data-panel="contacts"></section>' +
        '</main>' +
        '<nav class="call-dock" aria-label="导航">' +
          '<div class="call-dock-pill lg-bottom-bar" data-active-tab="recents">' +
            '<span class="call-dock-indicator" aria-hidden="true"></span>' +
            '<button type="button" class="call-dock-tab is-active" data-tab="recents">' + SVG.clock + '<span>通话</span><span class="call-tab-badge" hidden>0</span></button>' +
            '<button type="button" class="call-dock-tab" data-tab="contacts">' + SVG.user + '<span>联络人</span></button>' +
          '</div>' +
          '<button type="button" class="call-dock-search lg-bottom-bar" data-act="open-search" aria-label="搜索">' + SVG.search + '</button>' +
        '</nav>' +
        '<section class="call-search-overlay" data-role="search-overlay" aria-label="搜索">' +
          '<div class="call-search-head"><span class="call-search-head-title">通话</span><button type="button" class="call-search-head-action" data-act="search-view-all">查看全部</button></div>' +
          '<div class="call-search-results" data-role="search-results"></div>' +
          '<div class="call-search-float" data-role="search-float">' +
            '<div class="call-search-pill lg-bottom-bar">' + SVG.search +
              '<input type="search" class="call-search-input" data-role="search-input" placeholder="搜索联络人或字幕" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false">' +
              '<button type="button" class="call-search-clear" data-act="search-clear" hidden aria-label="清除">' + SVG.close + '</button>' +
            '</div>' +
            '<button type="button" class="call-search-close lg-bottom-bar" data-act="close-search" aria-label="关闭搜索">' + SVG.close + '</button>' +
          '</div>' +
        '</section>' +
        '<section class="call-detail-page" data-role="detail-page" aria-label="通话详情">' +
          '<header class="call-topbar">' +
            '<div class="call-topbar-left"><button type="button" class="call-back" data-act="close-detail" aria-label="返回">' + SVG.back + '</button><h1 class="call-title">通话详情</h1></div>' +
            '<div class="call-topbar-right"><button type="button" class="call-icon-btn" data-act="share-detail" aria-label="导出记录">' + SVG.share + '</button></div>' +
          '</header>' +
          '<div class="call-detail-scroll" data-role="detail-scroll"></div>' +
        '</section>' +
        '<section class="call-stage" data-role="call-stage" aria-label="正在通话">' +
          '<header class="call-stage-head" data-role="stage-head"></header>' +
          '<div class="call-stage-subs" data-role="stage-subs"></div>' +
          '<footer class="call-stage-foot" data-role="stage-foot">' +
            '<div class="call-composer">' +
              '<textarea rows="1" class="call-composer-input" data-role="stage-input" placeholder="输入通话内容…" autocomplete="off"></textarea>' +
              '<button type="button" class="call-send-btn" data-act="send-line" aria-label="发送">' + SVG.send + '</button>' +
            '</div>' +
            '<div class="call-controls">' +
              '<button type="button" class="call-ctrl-btn" data-act="toggle-mute"><span class="call-ctrl-circle">' + SVG.micOff + '</span><span class="call-ctrl-label">静音</span></button>' +
              '<button type="button" class="call-ctrl-btn" data-act="toggle-speaker"><span class="call-ctrl-circle">' + SVG.speaker + '</span><span class="call-ctrl-label">扬声器</span></button>' +
              '<button type="button" class="call-ctrl-btn is-hangup" data-act="hangup"><span class="call-ctrl-circle">' + SVG.hangup + '</span><span class="call-ctrl-label">挂断</span></button>' +
            '</div>' +
          '</footer>' +
        '</section>' +
        '<div class="call-modal-mask" data-role="modal-mask"><div class="call-modal">' +
          '<div class="call-modal-card"><div class="call-modal-title" data-role="modal-title"></div><div class="call-modal-desc" data-role="modal-desc"></div></div>' +
          '<div class="call-modal-actions"><button type="button" class="call-modal-btn" data-act="modal-cancel">取消</button><button type="button" class="call-modal-btn is-danger" data-act="modal-ok">确定</button></div>' +
        '</div></div>' +
        '<div class="call-toast" data-role="toast"></div>' +
      '</div>';

    var q = function (s) { return screen.querySelector(s); };
    els = {
      title: q('.call-title'), editBtn: q('[data-act="toggle-edit"]'), clearBtn: q('[data-act="clear-all"]'),
      filterWrap: q('[data-role="filter-wrap"]'), filterSelect: q('[data-role="filter-select"]'),
      filterBadge: q('.call-filter-badge'),
      recentsPanel: q('[data-panel="recents"]'), contactsPanel: q('[data-panel="contacts"]'),
      dock: q('.call-dock'), dockPill: q('.call-dock-pill'), tabBadge: q('.call-tab-badge'),
      searchOverlay: q('[data-role="search-overlay"]'), searchResults: q('[data-role="search-results"]'),
      searchFloat: q('[data-role="search-float"]'), searchInput: q('[data-role="search-input"]'),
      searchClear: q('[data-act="search-clear"]'), detailPage: q('[data-role="detail-page"]'),
      detailScroll: q('[data-role="detail-scroll"]'), stage: q('[data-role="call-stage"]'),
      stageHead: q('[data-role="stage-head"]'), stageSubs: q('[data-role="stage-subs"]'),
      stageFoot: q('[data-role="stage-foot"]'), stageInput: q('[data-role="stage-input"]'),
      sendBtn: q('[data-act="send-line"]'), muteBtn: q('[data-act="toggle-mute"]'),
      speakerBtn: q('[data-act="toggle-speaker"]'), modalMask: q('[data-role="modal-mask"]'),
      modalTitle: q('[data-role="modal-title"]'), modalDesc: q('[data-role="modal-desc"]'),
      modalOk: q('[data-act="modal-ok"]'), toast: q('[data-role="toast"]')
    };
    bindEvents();
    bindViewport();
  }

  function updateBadges() {
    var n = 0;
    for (var i = 0; i < state.records.length; i++) if (state.records[i].dir === 'missed' && state.records[i].unread) n++;
    var txt = n > 99 ? '99+' : String(n);
    els.tabBadge.textContent = txt; els.tabBadge.hidden = n === 0;
    els.filterBadge.textContent = txt; els.filterBadge.hidden = n === 0;
  }

  function groupRecords(list) {
    var groups = [];
    for (var i = 0; i < list.length; i++) {
      var r = list[i], last = groups[groups.length - 1];
      if (last && String(last.charId) === String(r.char