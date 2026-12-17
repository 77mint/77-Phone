/* ============================================================
   小手机 · 通话应用 (apps/call.js ?v=12)
   单文件 ≤ 800 行 | 复用 PhoneChatAI | 常驻字幕 AI RP 语音通话
   ============================================================ */
(function () {
  'use strict';

  var STORAGE_KEY = 'phone_call_records_v1';
  var STORAGE_CHAR_REMARKS = 'chat_char_user_remarks_v1';
  var MAX_RECORDS = 120;
  var PRESS_SEL = '.call-back,.call-icon-btn,.call-redial-btn,.call-dock-search,.call-dock-tab,.call-search-close,.call-search-clear,.call-search-head-action,.call-row-check,.call-row-main,.call-send-btn,.call-ctrl-btn,.call-sub-tool-btn,.call-detail-act-btn,.call-modal-btn';

  var SVG = {
    back: '<svg viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg>',
    edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 17H5"/><path d="M19 7h-9"/><circle cx="17" cy="17" r="3"/><circle cx="7" cy="7" r="3"/></svg>',
    check: '<svg viewBox="0 0 24 24"><path d="M5 13l4 4L19 7"/></svg>',
    filter: '<svg viewBox="0 0 24 24"><path d="M4 7h16M7 12h10M10 17h4"/></svg>',
    search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
    close: '<svg viewBox="0 0 24 24"><path d="M18 6L6 18M6 6l12 12"/></svg>',
    clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    user: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/></svg>',
    avatarFallback: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8.5" r="4.2"/><path d="M4.2 20.5a7.8 7.8 0 0 1 15.6 0"/></svg>',
    phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384"/></svg>',
    phoneSolid: '<svg viewBox="0 0 24 24"><path style="fill:currentColor;stroke:none" d="M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384"/></svg>',
    dirIn: '<svg class="call-dir-icon" viewBox="0 0 24 24"><path d="M17 7L7 17M17 17H7V7"/></svg>',
    dirOut: '<svg class="call-dir-icon" viewBox="0 0 24 24"><path d="M7 17L17 7M7 7h10v10"/></svg>',
    micOff: '<svg viewBox="0 0 24 24"><path d="M9 9v3a3 3 0 0 0 5.12 2.12M15 9.34V5a3 3 0 0 0-5.94-.6M19 10v2a7 7 0 0 1-.11 1.23M12 19v3M8 22h8M3 3l18 18"/></svg>',
    speaker: '<svg viewBox="0 0 24 24"><path d="M11 5L6 9H2v6h4l5 4V5zM15.5 8.5a5 5 0 0 1 0 7M19 5a9 9 0 0 1 0 14"/></svg>',
    send: '<svg viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
    share: '<svg viewBox="0 0 24 24"><path d="M12 3v12M8 7l4-4 4 4M4 14v5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5"/></svg>',
    trash: '<svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M6 7l1 13a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-13"/></svg>',
    trash2: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 11v6"/><path d="M14 11v6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',
    refresh: '<svg viewBox="0 0 24 24"><path d="M21 12a9 9 0 1 1-2.64-6.36L21 8M21 3v5h-5"/></svg>'
  };

  var screen = document.getElementById('app-call');
  if (!screen) return;

  var state = {
    mounted: false, activeTab: 'recents', filter: 'all', editing: false, selectedIds: {},
    searchOpen: false, searchQuery: '', composing: false, records: [], chars: [],
    detailId: null, activeCall: null, callTimer: null, ringTimer: null,
    muted: false, speaker: false, busy: false, abortCtrl: null, audio: null,
    toastTimer: null, confirmAction: null
  };
  var els = {};

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function loadJSON(key, fb) { try { var raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fb; } catch (e) { return fb; } }
  function loadRecords() { var arr = loadJSON(STORAGE_KEY, []); return Array.isArray(arr) ? arr : []; }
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
            '<button type="button" class="call-icon-btn" data-act="clear-all" aria-label="删除或清空" hidden>' + SVG.trash2 + '</button>' +
            '<button type="button" class="call-icon-btn" data-act="toggle-edit" aria-label="编辑">' + SVG.edit + '</button>' +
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
              '<button type="button" class="call-ctrl-btn is-hangup" data-act="hangup"><span class="call-ctrl-circle">' + SVG.phoneSolid + '</span><span class="call-ctrl-label">挂断</span></button>' +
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
      if (last && String(last.charId) === String(r.charId) && last.dir === r.dir) {
        last.count++; last.ids.push(r.id); if (r.unread) last.unread = true;
      } else {
        groups.push({ lead: r, charId: r.charId, dir: r.dir, count: 1, ids: [r.id], unread: Boolean(r.unread) });
      }
    }
    return groups;
  }

  function rowHtml(g, editable) {
    var r = g.lead, missed = r.dir === 'missed';
    var allSel = editable && g.ids.length > 0 && g.ids.every(function (id) { return !!state.selectedIds[id]; });
    var sub = (r.sub || dirLabel(r.dir)) + (!missed && r.duration > 0 ? ' · ' + fmtDur(r.duration) : '');
    return '<div class="call-row' + (editable ? ' is-editing' : '') + '">' +
      (editable ? '<button type="button" class="call-row-check' + (allSel ? ' is-selected' : '') + '" data-act="toggle-select" data-ids="' + esc(g.ids.join(',')) + '" aria-label="选择">' + SVG.check + '</button>' : '') +
      '<button type="button" class="call-row-main" data-act="open-detail" data-record-id="' + esc(r.id) + '" data-ids="' + esc(g.ids.join(',')) + '">' +
        avatarHtml(r.charId, r.avatar) +
        '<span class="call-row-info">' +
          '<span class="call-row-title-line">' + (g.unread ? '<span class="call-unread-dot"></span>' : '') +
            '<span class="call-row-name' + (missed ? ' is-missed' : '') + '">' + esc(r.name || '未知联络人') + '</span>' +
            (g.count > 1 ? '<span class="call-row-count">(' + g.count + ')</span>' : '') +
          '</span>' +
          '<span class="call-row-sub">' + (r.dir === 'out' ? SVG.dirOut : SVG.dirIn) + '<span>' + esc(sub) + '</span></span>' +
        '</span>' +
      '</button>' +
      '<span class="call-row-time">' + esc(fmtRowTime(r.startedAt)) + '</span>' +
      (editable ? '' : '<button type="button" class="call-redial-btn" data-act="redial" data-char-id="' + esc(r.charId) + '" aria-label="回拨">' + SVG.phoneSolid + '</button>') +
    '</div>';
  }

  function contactRowHtml(ch) {
    return '<div class="call-row">' +
      '<button type="button" class="call-row-main" data-act="dial-contact" data-char-id="' + esc(ch.id) + '">' +
        avatarHtml(ch.id) +
        '<span class="call-row-info">' +
          '<span class="call-row-title-line"><span class="call-row-name">' + esc(getCharName(ch)) + '</span></span>' +
          (getCharSub(ch) ? '<span class="call-row-sub"><span>' + esc(getCharSub(ch)) + '</span></span>' : '') +
        '</span>' +
      '</button>' +
      '<button type="button" class="call-redial-btn" data-act="dial-contact" data-char-id="' + esc(ch.id) + '" aria-label="拨打">' + SVG.phoneSolid + '</button>' +
    '</div>';
  }

  function renderRecents() {
    var list = state.filter === 'all' ? state.records : state.records.filter(function (r) { return r.dir === state.filter; });
    if (!list.length) {
      els.recentsPanel.innerHTML = '<div class="call-empty"><div class="call-empty-icon">' + SVG.phone + '</div><div class="call-empty-title">暂无通话记录</div><div class="call-empty-sub">在「联络人」中选择角色即可发起通话</div></div>';
      return;
    }
    els.recentsPanel.innerHTML = '<div class="call-group-card">' + groupRecords(list).map(function (g) { return rowHtml(g, state.editing); }).join('') + '</div>';
  }

  function renderContacts() {
    state.chars = loadChars();
    if (!state.chars.length) {
      els.contactsPanel.innerHTML = '<div class="call-empty"><div class="call-empty-icon">' + SVG.user + '</div><div class="call-empty-title">暂无联络人</div><div class="call-empty-sub">请先在「档案」中添加角色</div></div>';
      return;
    }
    els.contactsPanel.innerHTML = '<div class="call-group-card">' + state.chars.map(contactRowHtml).join('') + '</div>';
  }

  function renderTopbar() {
    var onR = state.activeTab === 'recents';
    els.title.textContent = onR ? '通话' : '联络人';
    els.editBtn.hidden = !onR;
    els.editBtn.innerHTML = state.editing ? SVG.check : SVG.edit;
    els.editBtn.setAttribute('aria-label', state.editing ? '完成' : '编辑');
    els.clearBtn.hidden = !(onR && state.editing && state.records.length);
    els.filterWrap.hidden = !onR || state.editing;
    els.filterSelect.value = state.filter;
  }

  function switchTab(tab) {
    state.activeTab = tab;
    if (tab !== 'recents') { state.editing = false; state.selectedIds = {}; }
    els.dockPill.setAttribute('data-active-tab', tab);
    var tabs = els.dockPill.querySelectorAll('.call-dock-tab');
    for (var i = 0; i < tabs.length; i++) tabs[i].classList.toggle('is-active', tabs[i].getAttribute('data-tab') === tab);
    els.recentsPanel.classList.toggle('is-active', tab === 'recents');
    els.contactsPanel.classList.toggle('is-active', tab === 'contacts');
    renderTopbar();
    if (tab === 'recents') renderRecents(); else renderContacts();
  }

  function renderSearchResults() {
    var q = state.searchQuery.trim().toLowerCase();
    els.searchClear.hidden = !q;
    var recs = state.records.filter(function (r) {
      if (!q) return true;
      if ((String(r.name || '') + ' ' + String(r.sub || '')).toLowerCase().indexOf(q) >= 0) return true;
      var subs = r.transcript || [];
      for (var i = 0; i < subs.length; i++) if (String(subs[i].content || '').toLowerCase().indexOf(q) >= 0) return true;
      return false;
    });
    var chs = q ? state.chars.filter(function (c) { return (getCharName(c) + ' ' + getCharSub(c)).toLowerCase().indexOf(q) >= 0; }) : [];
    var parts = [];
    if (recs.length) parts.push('<div class="call-section-label">通话记录</div><div class="call-group-card">' + groupRecords(recs.slice(0, 30)).map(function (g) { return rowHtml(g, false); }).join('') + '</div>');
    if (chs.length) parts.push('<div class="call-section-label">联络人</div><div class="call-group-card">' + chs.slice(0, 20).map(contactRowHtml).join('') + '</div>');
    if (!parts.length) parts.push('<div class="call-empty"><div class="call-empty-title">未找到匹配结果</div></div>');
    els.searchResults.innerHTML = parts.join('');
  }

  function openSearch() {
    state.searchOpen = true; state.searchQuery = ''; els.searchInput.value = '';
    els.dock.classList.add('is-hidden'); els.searchOverlay.classList.add('is-open');
    state.chars = loadChars(); renderSearchResults();
    try { els.searchInput.focus({ preventScroll: true }); } catch (e) { els.searchInput.focus(); }
    syncViewport();
    setTimeout(syncViewport, 120);
    setTimeout(syncViewport, 320);
  }
  function closeSearch() {
    state.searchOpen = false; els.searchInput.blur();
    els.searchOverlay.classList.remove('is-open', 'is-kb-open');
    els.searchOverlay.style.top = ''; els.searchOverlay.style.height = '';
    els.dock.classList.remove('is-hidden');
  }

  function openDetail(id) {
    var rec = state.records.find(function (r) { return r.id === id; });
    if (!rec) return;
    if (state.searchOpen && els.searchInput) els.searchInput.blur();
    if (rec.unread) { rec.unread = false; saveRecords(); updateBadges(); renderRecents(); }
    state.detailId = rec.id;
    var subs = Array.isArray(rec.transcript) ? rec.transcript : [];
    var subsHtml = subs.length ? subs.map(function (m) {
      return '<div class="call-sub-item ' + (m.role === 'user' ? 'is-user' : 'is-assistant') + '">' +
        '<span class="call-sub-speaker">' + esc(m.role === 'user' ? '我' : (rec.name || '对方')) + '</span>' +
        '<div class="call-sub-bubble">' + esc(m.content) + '</div></div>';
    }).join('') : '<div class="call-transcript-empty">暂无字幕记录</div>';
    els.detailScroll.innerHTML =
      '<div class="call-detail-hero">' + avatarHtml(rec.charId, rec.avatar) +
        '<div class="call-detail-name">' + esc(rec.name || '未知联络人') + '</div>' +
        '<div class="call-detail-meta">' + esc(dirLabel(rec.dir)) + ' · ' + esc(fmtFullTime(rec.startedAt)) + '<br>通话时长 ' + esc(fmtDur(rec.duration)) + '</div>' +
        '<div class="call-detail-actions">' +
          '<button type="button" class="call-detail-act-btn is-primary" data-act="redial" data-char-id="' + esc(rec.charId) + '">' + SVG.phoneSolid + '<span>再次拨打</span></button>' +
          '<button type="button" class="call-detail-act-btn is-danger" data-act="del-detail">' + SVG.trash + '<span>删除记录</span></button>' +
        '</div>' +
      '</div><div class="call-section-label">字幕记录</div><div class="call-transcript-card">' + subsHtml + '</div>';
    els.detailPage.classList.add('is-open');
    els.detailScroll.scrollTop = 0;
  }
  function closeDetail() { state.detailId = null; els.detailPage.classList.remove('is-open'); }

  function shareDetailText() {
    var rec = state.records.find(function (r) { return r.id === state.detailId; });
    if (!rec) return;
    var lines = ['通话对象：' + (rec.name || '未知联络人'), '状态：' + dirLabel(rec.dir), '时间：' + fmtFullTime(rec.startedAt), '时长：' + fmtDur(rec.duration), ''];
    (rec.transcript || []).forEach(function (m) { lines.push((m.role === 'user' ? '我' : (rec.name || '对方')) + '：' + m.content); });
    var text = lines.join('\n');
    if (navigator.share) {
      navigator.share({ title: (rec.name || '未知联络人') + '的通话记录', text: text }).catch(function (err) {
        if (err && err.name === 'AbortError') return;
        copyText(text);
      });
      return;
    }
    copyText(text);
  }
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast('已复制通话记录'); }).catch(function () { fallbackCopy(text); });
    } else fallbackCopy(text);
  }
  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); toast('已复制通话记录'); } catch (e) { toast('复制失败'); }
    document.body.removeChild(ta);
  }

  function playSoftRing() {
    if (state.muted) return;
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext; if (!Ctx) return;
      var ctx = new Ctx(), osc = ctx.createOscillator(), g = ctx.createGain();
      osc.type = 'sine'; osc.frequency.value = 425;
      g.gain.setValueAtTime(0.0001, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.035, ctx.currentTime + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.55);
      osc.connect(g); g.connect(ctx.destination); osc.start(); osc.stop(ctx.currentTime + 0.6);
      setTimeout(function () { try { ctx.close(); } catch (e) {} }, 800);
    } catch (e) {}
  }

  function hasAiConfig() {
    try {
      if (window.PhoneChatAI && typeof window.PhoneChatAI.hasLlmConfig === 'function') return window.PhoneChatAI.hasLlmConfig();
      var cfg = window.PhoneAPI && typeof window.PhoneAPI.getConfig === 'function' ? window.PhoneAPI.getConfig('llm') : null;
      var slot = (cfg && cfg.primary) || cfg;
      return !!(slot && String(slot.url || '').trim() && String(slot.key || '').trim() && String(slot.model || '').trim());
    } catch (e) { return false; }
  }

  function openApiApp() {
    var apiEl = document.getElementById('app-api');
    if (!apiEl) { toast('请在桌面打开「API」完成配置'); return; }
    if (state.searchOpen) closeSearch(); if (state.detailId) closeDetail();
    screen.classList.remove('open'); apiEl.classList.add('open');
  }

  function startCall(charId, opts) {
    if (!hasAiConfig()) {
      openConfirm('尚未配置 API', '请先前往「API」填写接口地址、密钥与模型名称，再发起通话。', '去配置', openApiApp);
      return;
    }
    if (state.abortCtrl) { try { state.abortCtrl.abort(); } catch (e) {} state.abortCtrl = null; }
    opts = opts || {}; state.chars = loadChars();
    var ch = findChar(charId);
    if (state.searchOpen) closeSearch();
    if (state.detailId) closeDetail();
    state.editing = false; state.selectedIds = {};
    if (!screen.classList.contains('open')) screen.classList.add('open');
    state.activeCall = {
      id: 'call_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      charId: charId, char: ch, name: opts.name || getCharName(ch), sub: opts.sub || getCharSub(ch),
      dir: opts.dir || 'out', startedAt: Date.now(), connectedAt: 0, duration: 0, transcript: []
    };
    state.busy = false; state.muted = false;
    els.muteBtn.classList.remove('is-active');
    els.speakerBtn.classList.toggle('is-active', state.speaker);
    els.stageInput.value = ''; els.stageInput.style.height = '';
    els.stage.classList.add('is-open');
    clearTimeout(state.ringTimer); clearInterval(state.callTimer); stopAudio();
    renderStageHead('正在呼叫…', true); renderStageSubs(); playSoftRing(); syncViewport();
    requestAiReply(true);
  }

  function startCallTimer() {
    if (!state.activeCall || state.activeCall.connectedAt) return;
    state.activeCall.connectedAt = Date.now();
    updateStageStatus('00:00', false);
    clearInterval(state.callTimer);
    state.callTimer = setInterval(function () {
      if (!state.activeCall || !state.activeCall.connectedAt) return;
      state.activeCall.duration = Math.floor((Date.now() - state.activeCall.connectedAt) / 1000);
      updateStageStatus(fmtDur(state.activeCall.duration), false);
    }, 1000);
  }

  function stopAudio() {
    if (state.audio) { try { state.audio.pause(); state.audio.src = ''; } catch (e) {} state.audio = null; }
  }

  function speakText(text) {
    if (!text || state.muted || !state.activeCall) return;
    if (!window.PhoneChatAI || typeof window.PhoneChatAI.synthesizeTTS !== 'function') return;
    stopAudio();
    window.PhoneChatAI.synthesizeTTS(text, null, { useGlobalVoice: true, source: '通话语音合成' }).then(function (dataUrl) {
      if (!dataUrl || !state.activeCall || state.muted) return;
      var a = new Audio(dataUrl);
      state.audio = a;
      a.onended = a.onerror = function () { if (state.audio === a) stopAudio(); };
      a.play().catch(function () {});
    }).catch(function () {});
  }

  function renderStageHead(status, connecting) {
    if (!state.activeCall) return;
    els.stageHead.innerHTML = avatarHtml(state.activeCall.charId) +
      '<div class="call-stage-meta"><div class="call-stage-name">' + esc(state.activeCall.name) + '</div>' +
      '<div class="call-stage-status' + (connecting ? ' is-connecting' : ' is-live') + '" data-role="stage-status"><span class="call-status-dot"></span><span data-role="stage-status-text">' + esc(status) + '</span></div></div>';
  }

  function updateStageStatus(status, connecting) {
    var box = els.stageHead.querySelector('[data-role="stage-status"]');
    var txt = els.stageHead.querySelector('[data-role="stage-status-text"]');
    if (!box || !txt) { renderStageHead(status, connecting); return; }
    box.classList.toggle('is-connecting', !!connecting);
    box.classList.toggle('is-live', !connecting);
    txt.textContent = status;
  }

  function renderStageSubs() {
    if (!state.activeCall) return;
    var list = state.activeCall.transcript;
    if (!list.length && !state.busy) {
      els.stageSubs.innerHTML = '<div class="call-sub-hint">' + (state.activeCall.connectedAt ? '已接通，发送内容开始对话' : '正在等待对方接听…') + '</div>';
      return;
    }
    var lastAsst = -1;
    for (var k = list.length - 1; k >= 0; k--) if (list[k].role === 'assistant') { lastAsst = k; break; }
    var html = list.map(function (m, idx) {
      var isU = m.role === 'user';
      var tools = (!isU && idx === lastAsst && !state.busy)
        ? '<div class="call-sub-tools"><button type="button" class="call-sub-tool-btn" data-act="regen-last">' + SVG.refresh + '<span>重新生成</span></button><button type="button" class="call-sub-tool-btn" data-act="del-last">' + SVG.trash + '<span>删除</span></button></div>' : '';
      return '<div class="call-sub-item ' + (isU ? 'is-user' : 'is-assistant') + (m.isError ? ' is-error' : '') + '">' +
        '<span class="call-sub-speaker">' + esc(isU ? '我' : state.activeCall.name) + '</span>' +
        '<div class="call-sub-bubble">' + esc(m.content) + '</div>' + tools + '</div>';
    }).join('');
    if (state.busy) {
      html += '<div class="call-sub-item is-assistant"><span class="call-sub-speaker">' + esc(state.activeCall.name) + '</span><div class="call-sub-bubble call-typing"><span></span><span></span><span></span></div></div>';
    }
    els.stageSubs.innerHTML = html;
    els.stageSubs.scrollTop = els.stageSubs.scrollHeight;
  }

  function getCallerInfo(charId) {
    var name = '对方', persona = '', remark = '';
    try {
      var acc = window.PhoneChatMe && typeof window.PhoneChatMe.getActiveAccount === 'function' ? window.PhoneChatMe.getActiveAccount() : null;
      if (acc) {
        if (acc.name) name = acc.name;
        if (acc.signature) persona = acc.signature;
        if (acc.maskId && window.PhoneMask) {
          var mask = typeof window.PhoneMask.getMaskById === 'function' ? window.PhoneMask.getMaskById(acc.maskId) : ((window.PhoneMask.getMasks && window.PhoneMask.getMasks()) || []).find(function (m) { return m.id === acc.maskId; });
          if (mask) { if (mask.name) name = mask.name; var md = mask.persona || mask.bio || mask.setting || mask.desc || ''; if (md) persona = md; }
        }
      }
      var map = loadJSON(STORAGE_CHAR_REMARKS, {});
      if (charId && map && map[charId]) remark = String(map[charId]).trim();
    } catch (e) {}
    return { name: name, persona: persona, remark: remark };
  }

  function buildSystemPrompt(call) {
    var ch = call.char || {};
    var caller = getCallerInfo(call.charId);
    var isIncoming = call.dir === 'in';
    var persona = ch.persona || ch.prompt || ch.description || ch.setting || ch.background || ch.bio || '';
    var parts = [
      '你正在与对方进行实时语音通话。请完全以「' + (call.name || '角色') + '」的身份接电话并自然开口说话，保持真实口吻，不要跳出角色或用客服/AI 助手腔调。',
      '',
      '【你的设定】',
      '姓名：' + (call.name || '未命名')
    ];
    if (persona) parts.push('人设：' + String(persona).slice(0, 2400));
    if (ch.signature) parts.push('签名：' + String(ch.signature).trim());
    parts.push('', '【通话对象信息】', '称呼/网名：' + caller.name);
    if (caller.persona) parts.push('对方人设：' + String(caller.persona).slice(0, 800));
    if (caller.remark) parts.push('你给对方的备注：' + caller.remark);
    parts.push(
      '',
      '【当前场景】',
      isIncoming ? '是你主动打电话给对方，对方刚刚接通。' : '是对方主动打电话给你，你刚刚接起。',
      '',
      '【语音通话台词规则（务必遵守）】',
      '1. 只输出你亲口说出的对话，像真实电话聊天一样自然连贯，通常 1~3 句即可，不要长篇大论。',
      '2. 禁止写小说旁白、心理描写或动作描写，不要出现 *笑*、（停顿）、【动作】 这类括号说明。',
      '3. 禁止使用 Markdown 符号（**、#、列表编号）、代码格式或表情符号，确保字幕干净且可直接语音朗读。',
      '4. 不要使用 [COT]、[STICKER]、[VOICE]、||| 等微信聊天控制标签。'
    );
    return parts.join('\n');
  }

  function requestAiReply(isOpening) {
    if (!state.activeCall || state.busy) return;
    if (!window.PhoneChatAI || typeof window.PhoneChatAI.requestLLM !== 'function') {
      if (!state.activeCall.connectedAt) updateStageStatus('未接通', true);
      state.activeCall.transcript.push({ role: 'assistant', content: 'AI 引擎未就绪，请检查 chat-ai.js 是否已正确加载。', ts: Date.now(), isError: true });
      renderStageSubs(); return;
    }
    var msgs = [];
    state.activeCall.transcript.forEach(function (m) { if (!m.isError) msgs.push({ role: m.role, content: m.content }); });
    if (isOpening) msgs.push({ role: 'user', content: state.activeCall.dir === 'in' ? '（对方刚接通你打来的电话，请自然说出你的第一句话。）' : '（电话正在呼叫你，请接起电话并说出你的第一句开场白。）' });
    state.busy = true; els.sendBtn.disabled = true; renderStageSubs();
    var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    state.abortCtrl = ctrl;
    window.PhoneChatAI.requestLLM(buildSystemPrompt(state.activeCall), msgs, null, null, {
      source: '通话语音回复',
      signal: ctrl ? ctrl.signal : undefined,
      logSuccess: true
    }).then(function (req) {
      if (!state.activeCall) return;
      var text = String(req && req.out && req.out.text || '').trim();
      text = text.replace(/\[\s*\/?\s*(?:COT|VOICE|STICKER|IMAGE|TRANS|REMARK|RETYPE|GIVEUP|TAKEOVER|PASSCODE|STEAL_STICKER|SPEAKER)(?::[^\]]*)?\]/gi, '').replace(/\|\|\|/g, ' ').replace(/\s{2,}/g, ' ').trim();
      if (!text) throw new Error('空回复');
      if (!state.activeCall.connectedAt) startCallTimer();
      state.activeCall.transcript.push({ role: 'assistant', content: text, ts: Date.now() });
      speakText(text);
    }).catch(function (err) {
      if (!state.activeCall || (err && err.name === 'AbortError' && !err.timedOut)) return;
      if (!state.activeCall.connectedAt) updateStageStatus('未接通', true);
      var msg = (window.PhoneChatAI && typeof window.PhoneChatAI.formatApiError === 'function')
        ? window.PhoneChatAI.formatApiError(err, !!(err && err.timedOut))
        : (err && err.message || '请求失败');
      state.activeCall.transcript.push({ role: 'assistant', content: msg, ts: Date.now(), isError: true });
    }).then(function () {
      state.busy = false; state.abortCtrl = null; els.sendBtn.disabled = false;
      if (state.activeCall) renderStageSubs();
    });
  }

  function sendUserLine() {
    if (!state.activeCall || state.busy) return;
    var text = els.stageInput.value.trim(); if (!text) return;
    els.stageInput.value = ''; els.stageInput.style.height = '';
    state.activeCall.transcript.push({ role: 'user', content: text, ts: Date.now() });
    renderStageSubs(); requestAiReply();
  }

  function hangupCall() {
    clearTimeout(state.ringTimer); clearInterval(state.callTimer); stopAudio();
    if (state.abortCtrl) { state.busy = false; try { state.abortCtrl.abort(); } catch (e) {} state.abortCtrl = null; }
    var call = state.activeCall; state.activeCall = null;
    els.sendBtn.disabled = false; els.stageInput.blur();
    els.stage.classList.remove('is-open', 'is-kb-open');
    els.stage.style.top = ''; els.stage.style.height = '';
    if (call) {
      state.records.unshift({
        id: call.id, charId: call.charId, name: call.name, sub: call.sub || '', dir: call.dir, unread: false,
        startedAt: call.startedAt, duration: call.connectedAt ? Math.max(0, Math.floor((Date.now() - call.connectedAt) / 1000)) : 0,
        transcript: call.transcript.filter(function (m) { return !m.isError; })
      });
      saveRecords(); updateBadges(); renderTopbar(); renderRecents(); toast('通话已结束');
    }
  }

  function syncViewport() {
    var vv = window.visualViewport;
    if (!vv) return;
    var baseH = screen.clientHeight || window.innerHeight;
    var kbOpen = vv.height < baseH - 80;
    var topPx = Math.max(0, Math.round(vv.offsetTop)) + 'px';
    var hPx = Math.round(vv.height) + 'px';
    if (state.searchOpen) {
      els.searchOverlay.style.top = topPx;
      els.searchOverlay.style.height = hPx;
      els.searchOverlay.classList.toggle('is-kb-open', kbOpen);
    }
    if (state.activeCall) {
      els.stage.style.top = topPx;
      els.stage.style.height = hPx;
      els.stage.classList.toggle('is-kb-open', kbOpen);
      els.stageSubs.scrollTop = els.stageSubs.scrollHeight;
    }
  }
  function bindViewport() {
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', syncViewport);
      window.visualViewport.addEventListener('scroll', syncViewport);
    }
  }

  function bindEvents() {
    var pressEl = null, px = 0, py = 0;
    screen.addEventListener('touchstart', function (e) {
      var target = e.target.closest(PRESS_SEL); if (!target || !screen.contains(target)) return;
      pressEl = target; var t = e.touches && e.touches[0]; if (t) { px = t.clientX; py = t.clientY; }
      pressEl.classList.add('is-pressed');
    }, { passive: true });
    screen.addEventListener('touchmove', function (e) {
      if (!pressEl) return; var t = e.touches && e.touches[0];
      if (t && (Math.abs(t.clientX - px) > 10 || Math.abs(t.clientY - py) > 10)) { pressEl.classList.remove('is-pressed'); pressEl = null; }
    }, { passive: true });
    var endPress = function () {
      if (!pressEl) return; var el = pressEl; pressEl = null;
      setTimeout(function () { el.classList.remove('is-pressed'); }, 70);
    };
    screen.addEventListener('touchend', endPress, { passive: true });
    screen.addEventListener('touchcancel', endPress, { passive: true });

    screen.addEventListener('click', function (e) {
      var tabBtn = e.target.closest('[data-tab]');
      if (tabBtn && screen.contains(tabBtn)) { switchTab(tabBtn.getAttribute('data-tab')); return; }
      var actBtn = e.target.closest('[data-act]');
      if (actBtn && screen.contains(actBtn)) { handleAction(actBtn.getAttribute('data-act'), actBtn); return; }
      if (e.target === els.modalMask) closeConfirm();
    });
    els.filterSelect.addEventListener('change', function () {
      var val = els.filterSelect.value;
      if (val === 'mark-read') {
        state.records.forEach(function (r) { r.unread = false; });
        saveRecords(); updateBadges(); renderRecents();
        els.filterSelect.value = state.filter;
        toast('已全部标为已读');
        return;
      }
      state.filter = val || 'all';
      renderRecents();
    });
    els.searchInput.addEventListener('compositionstart', function () { state.composing = true; });
    els.searchInput.addEventListener('compositionend', function () { state.composing = false; state.searchQuery = els.searchInput.value; renderSearchResults(); });
    els.searchInput.addEventListener('input', function () { if (!state.composing) { state.searchQuery = els.searchInput.value; renderSearchResults(); } });
    els.searchInput.addEventListener('focus', function () { setTimeout(syncViewport, 120); setTimeout(syncViewport, 320); });
    els.searchInput.addEventListener('blur', function () { setTimeout(syncViewport, 120); });
    els.stageInput.addEventListener('input', function () { els.stageInput.style.height = ''; els.stageInput.style.height = Math.min(104, els.stageInput.scrollHeight) + 'px'; });
    els.stageInput.addEventListener('focus', function () { setTimeout(syncViewport, 120); setTimeout(syncViewport, 320); });
    els.stageInput.addEventListener('blur', function () { setTimeout(syncViewport, 120); });
    els.stageInput.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); sendUserLine(); } });
  }

  function handleAction(act, btn) {
    if (act === 'toggle-edit') {
      if (!state.editing && !state.records.length) { toast('暂无通话记录'); return; }
      state.editing = !state.editing; state.selectedIds = {}; renderTopbar(); renderRecents();
    } else if (act === 'clear-all') {
      var selCount = state.records.filter(function (r) { return !!state.selectedIds[r.id]; }).length;
      if (selCount > 0) {
        openConfirm('删除所选记录', '确认删除选中的 ' + selCount + ' 条通话记录？', '删除', function () {
          state.records = state.records.filter(function (r) { return !state.selectedIds[r.id]; });
          state.selectedIds = {}; if (!state.records.length) state.editing = false;
          saveRecords(); updateBadges(); renderTopbar(); renderRecents(); toast('已删除所选记录');
        });
      } else {
        var f = state.filter;
        var fName = f === 'missed' ? '未接来电' : (f === 'in' ? '呼入通话' : (f === 'out' ? '呼出通话' : '全部'));
        openConfirm('清空' + (f === 'all' ? '通话记录' : fName), '确认清空' + (f === 'all' ? '全部历史记录与字幕' : '当前筛选下的所有' + fName) + '？清空后无法恢复。', '清空', function () {
          state.records = f === 'all' ? [] : state.records.filter(function (r) { return r.dir !== f; });
          state.selectedIds = {}; state.editing = false;
          saveRecords(); updateBadges(); renderTopbar(); renderRecents(); toast(f === 'all' ? '已清空通话记录' : '已清空' + fName);
        });
      }
    } else if (act === 'open-search') openSearch();
    else if (act === 'close-search' || act === 'search-view-all') closeSearch();
    else if (act === 'search-clear') { state.searchQuery = ''; els.searchInput.value = ''; renderSearchResults(); els.searchInput.focus(); }
    else if (act === 'toggle-select' || (act === 'open-detail' && state.editing)) {
      var ids = String(btn.getAttribute('data-ids') || '').split(',').filter(Boolean);
      var allSelected = ids.length > 0 && ids.every(function (id) { return !!state.selectedIds[id]; });
      ids.forEach(function (id) { if (allSelected) delete state.selectedIds[id]; else state.selectedIds[id] = true; });
      renderRecents();
    } else if (act === 'open-detail') { openDetail(btn.getAttribute('data-record-id')); }
    else if (act === 'close-detail') closeDetail();
    else if (act === 'share-detail') shareDetailText();
    else if (act === 'del-detail') openConfirm('删除此条记录', '删除后无法恢复该通电话的字幕记录。', '删除', function () {
      state.records = state.records.filter(function (r) { return r.id !== state.detailId; });
      saveRecords(); updateBadges(); closeDetail(); renderTopbar(); renderRecents(); toast('已删除记录');
    });
    else if (act === 'redial' || act === 'dial-contact') startCall(btn.getAttribute('data-char-id'));
    else if (act === 'send-line') sendUserLine();
    else if (act === 'regen-last' && state.activeCall && !state.busy) {
      var a = state.activeCall.transcript; if (a.length && a[a.length - 1].role === 'assistant') { a.pop(); renderStageSubs(); requestAiReply(!a.some(function (m) { return !m.isError; })); }
    } else if (act === 'del-last' && state.activeCall && !state.busy) {
      var l = state.activeCall.transcript; if (l.length && l[l.length - 1].role === 'assistant') { l.pop(); renderStageSubs(); }
    } else if (act === 'toggle-mute') { state.muted = !state.muted; if (state.muted) stopAudio(); els.muteBtn.classList.toggle('is-active', state.muted); }
    else if (act === 'toggle-speaker') { state.speaker = !state.speaker; els.speakerBtn.classList.toggle('is-active', state.speaker); toast(state.speaker ? '已开启扬声器' : '已关闭扬声器'); }
    else if (act === 'hangup') hangupCall();
    else if (act === 'modal-cancel') closeConfirm();
    else if (act === 'modal-ok') { var fn = state.confirmAction; closeConfirm(); if (typeof fn === 'function') fn(); }
  }

  function hydrateOnOpen() {
    state.records = loadRecords(); state.chars = loadChars();
    state.editing = false; state.selectedIds = {};
    updateBadges(); renderTopbar();
    if (state.activeTab === 'recents') renderRecents(); else renderContacts();
  }

  mountSkeleton();
  if (screen.classList.contains('open')) hydrateOnOpen();
  new MutationObserver(function () { if (screen.classList.contains('open')) hydrateOnOpen(); })
    .observe(screen, { attributes: true, attributeFilter: ['class'] });

  window.PhoneCall = { startCall: startCall, getRecords: function () { return loadRecords(); } };
})();