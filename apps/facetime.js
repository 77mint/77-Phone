/* apps/facetime.js ?v=3 - FaceTime 视讯（对齐 call 轻感交互 + 联络人 iOS 26 双列大竖卡 + 零提示词公共层） */
(function () {
  'use strict';
  var root = document.getElementById('app-facetime');
  if (!root) return;

  var STORAGE_KEY = 'phone_facetime_records_v1';
  var MAX_RECORDS = 120;
  var NO_AUTO = 'autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"';
  var PRESS_SEL = '.ft-back,.ft-icon-btn,.ft-redial-btn,.ft-poster-call-btn,.ft-dock-search,.ft-search-close,.ft-search-clear,.ft-row-check,.ft-send-btn,.ft-ctrl-btn,.ft-detail-act-btn,.ft-modal-btn,.ft-pill-btn,.ft-dock-tab,.ft-poster-card,.ft-snap-thumb,.ft-row,.ft-row-main,.ft-search-head-action';

  var SVG = {
    back: '<svg viewBox="0 0 24 24"><polyline points="15 18 9 12 15 6"/></svg>',
    manage: '<svg viewBox="0 0 24 24"><line x1="4" y1="8" x2="12.8" y2="8"/><line x1="17.2" y1="8" x2="20" y2="8"/><circle cx="15" cy="8" r="2.2"/><line x1="4" y1="16" x2="6.8" y2="16"/><line x1="11.2" y1="16" x2="20" y2="16"/><circle cx="9" cy="16" r="2.2"/></svg>',
    check: '<svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg>',
    filter: '<svg viewBox="0 0 24 24"><line x1="4" y1="7" x2="20" y2="7"/><line x1="7" y1="12" x2="17" y2="12"/><line x1="10" y1="17" x2="14" y2="17"/></svg>',
    video: '<svg viewBox="0 0 24 24"><path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5"/><rect x="2" y="6" width="14" height="12" rx="2"/></svg>',
    videoSolid: '<svg viewBox="0 0 24 24"><rect x="2" y="6" width="13.5" height="12" rx="2.6"/><path d="M17.2 10.2 21.1 7.6c.7-.47 1.65.03 1.65.88v7.04c0 .85-.95 1.35-1.65.88l-3.9-2.6a1.1 1.1 0 0 1 0-1.8z"/></svg>',
    contact: '<svg viewBox="0 0 24 24"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
    search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7.5"/><line x1="20" y1="20" x2="16.4" y2="16.4"/></svg>',
    close: '<svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
    send: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="19" x2="12" y2="5"/><polyline points="6 11 12 5 18 11"/></svg>',
    mic: '<svg viewBox="0 0 24 24"><rect x="9" y="2" width="6" height="11" rx="3"/><path d="M5 10a7 7 0 0 0 14 0"/><line x1="12" y1="17" x2="12" y2="21"/></svg>',
    micOff: '<svg viewBox="0 0 24 24"><line x1="2" y1="2" x2="22" y2="22"/><path d="M18.89 13.23A7.12 7.12 0 0 0 19 10"/><path d="M5 10a7 7 0 0 0 11.4 5.4"/><path d="M15 9.34V5a3 3 0 0 0-5.68-1.33"/><path d="M9 9v1a3 3 0 0 0 5.12 2.12"/><line x1="12" y1="17" x2="12" y2="21"/></svg>',
    cam: '<svg viewBox="0 0 24 24"><path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5"/><rect x="2" y="6" width="14" height="12" rx="2"/></svg>',
    camOff: '<svg viewBox="0 0 24 24"><line x1="2" y1="2" x2="22" y2="22"/><path d="M10.66 6H14a2 2 0 0 1 2 2v2.34l5.25-3.48a.5.5 0 0 1 .75.43v8.12a.5.5 0 0 1-.27.44"/><path d="M16 16a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h1.34"/></svg>',
    flip: '<svg viewBox="0 0 24 24"><path d="M11 19H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h5"/><path d="M13 5h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-5"/><circle cx="12" cy="12" r="3"/><path d="m18 22-3-3 3-3"/><path d="m6 2 3 3-3 3"/></svg>',
    snap: '<svg viewBox="0 0 24 24"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></svg>',
    phoneSolid: '<svg viewBox="0 0 24 24"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>'
  };

  var state = {
    tab: 'recents',
    filter: 'all',
    editMode: false,
    selectedIds: {},
    searchOpen: false,
    searchQuery: '',
    records: [],
    activeCall: null,
    pendingSceneDataUrl: '',
    currentSnap: null,
    detailCharId: ''
  };

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function loadRecords() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      var list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch (e) { return []; }
  }

  function saveRecords() {
    try {
      if (state.records.length > MAX_RECORDS) state.records = state.records.slice(0, MAX_RECORDS);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.records));
    } catch (e) {}
  }

  function getChars() {
    return (window.PhoneArchive && typeof window.PhoneArchive.getChars === 'function')
      ? (window.PhoneArchive.getChars() || []) : [];
  }

  function getCharById(id) {
    if (window.PhoneArchive && typeof window.PhoneArchive.getCharById === 'function') {
      return window.PhoneArchive.getCharById(id) || null;
    }
    var list = getChars();
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    return null;
  }

  function getCharAvatar(ch) {
    if (!ch) return '';
    if (window.PhoneArchive && typeof window.PhoneArchive.getCharAvatar === 'function') {
      return window.PhoneArchive.getCharAvatar(ch) || '';
    }
    return ch.avatar || '';
  }

  function getUserAvatar() {
    try {
      var raw = localStorage.getItem('chat_user_profile_v1');
      if (raw) {
        var u = JSON.parse(raw);
        if (u && u.avatar) return u.avatar;
      }
    } catch (e) {}
    return '';
  }

  function formatDuration(sec) {
    var s = Math.max(0, Math.floor(sec || 0));
    var m = Math.floor(s / 60);
    var r = s % 60;
    return (m < 10 ? '0' : '') + m + ':' + (r < 10 ? '0' : '') + r;
  }

  function formatDateShort(ts) {
    if (!ts) return '';
    var d = new Date(ts);
    var now = new Date();
    var startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    var startDay = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    var diffDays = Math.round((startToday - startDay) / 86400000);
    if (diffDays === 0) return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    if (diffDays === 1) return '昨天';
    if (d.getFullYear() === now.getFullYear()) return (d.getMonth() + 1) + '/' + d.getDate();
    return d.getFullYear() + '/' + (d.getMonth() + 1) + '/' + d.getDate();
  }

  function showToast(msg) {
    var el = document.getElementById('ftToast');
    if (!el || !msg) return;
    el.textContent = msg;
    el.classList.add('is-open');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(function () { el.classList.remove('is-open'); }, 2400);
  }

  function deleteSnapKeys(recList) {
    if (!window.PhoneDB || typeof window.PhoneDB.del !== 'function') return;
    (recList || []).forEach(function (rec) {
      (rec.snapshots || []).forEach(function (sn) {
        if (sn && sn.dbKey) window.PhoneDB.del(sn.dbKey);
      });
    });
  }

  function renderAvatarHtml(avatar, name) {
    return avatar ? '<img src="' + esc(avatar) + '" alt="">' : esc((name || '?').slice(0, 1));
  }

  /* 轻挂载根骨架（满足 screen.children.length > 0） */
  function buildSkeleton() {
    root.innerHTML =
      '<div class="ft-root">' +
        '<div class="ft-topbar">' +
          '<div class="ft-topbar-left">' +
            '<button type="button" class="ft-back" id="ftBackBtn" data-close-app aria-label="返回">' + SVG.back + '</button>' +
            '<h1 class="ft-title" id="ftTitle">FaceTime</h1>' +
          '</div>' +
          '<div class="ft-topbar-right" id="ftTopActions">' +
            '<button type="button" class="ft-icon-btn" id="ftEditBtn" aria-label="管理">' + SVG.manage + '</button>' +
            '<div class="ft-filter-wrap">' +
              '<div class="ft-icon-btn" aria-hidden="true">' + SVG.filter + '</div>' +
              '<span class="ft-filter-badge" id="ftFilterBadge" hidden></span>' +
              '<select class="ft-filter-select" id="ftFilterSelect" aria-label="筛选">' +
                '<option value="all">全部视讯</option>' +
                '<option value="missed">未接视讯</option>' +
                '<option value="answered">已接视讯</option>' +
              '</select>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="ft-body" id="ftBody">' +
          '<div class="ft-panel is-active" id="ftPanelRecents">' +
            '<div class="ft-edit-bar" id="ftEditBar">' +
              '<span class="ft-edit-count" id="ftEditCount">已选 0 项</span>' +
              '<div class="ft-edit-btns">' +
                '<button type="button" class="ft-pill-btn" id="ftSelectAllBtn">全选</button>' +
                '<button type="button" class="ft-pill-btn is-danger" id="ftDeleteSelBtn" disabled>删除</button>' +
              '</div>' +
            '</div>' +
            '<div id="ftRecentsBody" style="display:flex;flex-direction:column;flex:1 0 auto;"></div>' +
          '</div>' +
          '<div class="ft-panel" id="ftPanelContacts">' +
            '<div id="ftContactsBody" style="display:flex;flex-direction:column;flex:1 0 auto;"></div>' +
          '</div>' +
        '</div>' +
        '<div class="ft-dock" id="ftDock">' +
          '<div class="ft-dock-pill lg-bottom-bar" id="ftDockPill" data-active-tab="recents">' +
            '<div class="ft-dock-indicator"></div>' +
            '<button type="button" class="ft-dock-tab is-active" data-ft-tab="recents">' + SVG.video + '<span>视讯</span><span class="ft-tab-badge" id="ftTabBadge" hidden></span></button>' +
            '<button type="button" class="ft-dock-tab" data-ft-tab="contacts">' + SVG.contact + '<span>联络人</span></button>' +
          '</div>' +
          '<button type="button" class="ft-dock-search lg-bottom-bar" id="ftOpenSearchBtn" aria-label="搜索">' + SVG.search + '</button>' +
        '</div>' +
        '<div class="ft-search-overlay" id="ftSearchOverlay">' +
          '<div class="ft-search-head">' +
            '<span class="ft-search-head-title">搜索</span>' +
            '<button type="button" class="ft-search-head-action" id="ftSearchResetBtn" hidden>清除</button>' +
          '</div>' +
          '<div class="ft-search-results" id="ftSearchResults"></div>' +
          '<div class="ft-search-float">' +
            '<div class="ft-search-pill lg-bottom-bar">' +
              SVG.search +
              '<input type="text" class="ft-search-input" id="ftSearchInput" placeholder="搜索联络人或视讯记录" ' + NO_AUTO + '>' +
              '<button type="button" class="ft-search-clear" id="ftSearchClear" hidden aria-label="清除">' + SVG.close + '</button>' +
            '</div>' +
            '<button type="button" class="ft-search-close lg-bottom-bar" id="ftSearchCloseBtn" aria-label="关闭搜索">' + SVG.close + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="ft-detail-page" id="ftDetailPage">' +
          '<div class="ft-topbar">' +
            '<div class="ft-topbar-left">' +
              '<button type="button" class="ft-back" id="ftDetailBackBtn" aria-label="返回">' + SVG.back + '</button>' +
              '<h2 class="ft-title">视讯详情</h2>' +
            '</div>' +
          '</div>' +
          '<div class="ft-detail-scroll" id="ftDetailScroll"></div>' +
        '</div>' +
        '<div class="ft-call-layer" id="ftCallLayer">' +
          '<div class="ft-call-bg" id="ftCallBg"></div>' +
          '<img class="ft-call-portrait" id="ftCallPortrait" alt="">' +
          '<div class="ft-call-scrim"></div>' +
          '<div class="ft-call-top">' +
            '<div class="ft-call-name" id="ftCallName"></div>' +
            '<div class="ft-call-status" id="ftCallStatus">正在呼叫...</div>' +
          '</div>' +
          '<div class="ft-scene-pill" id="ftScenePill"></div>' +
          '<div class="ft-pip" id="ftPip"><img id="ftPipImg" alt=""><div class="ft-pip-tag" id="ftPipTag">我</div></div>' +
          '<div class="ft-call-spacer"></div>' +
          '<div class="ft-subtitle-box" id="ftSubtitleBox"></div>' +
          '<div class="ft-call-dock">' +
            '<div class="ft-call-composer">' +
              '<input type="text" class="ft-call-input" id="ftCallInput" placeholder="说点什么..." ' + NO_AUTO + '>' +
              '<button type="button" class="ft-send-btn" id="ftCallSendBtn" aria-label="发送">' + SVG.send + '</button>' +
            '</div>' +
            '<div class="ft-ctrl-row">' +
              '<div class="ft-ctrl-item"><button type="button" class="ft-ctrl-btn" id="ftMuteBtn">' + SVG.mic + '</button><span class="ft-ctrl-label" id="ftMuteLbl">静音</span></div>' +
              '<div class="ft-ctrl-item"><button type="button" class="ft-ctrl-btn" id="ftCamBtn">' + SVG.cam + '</button><span class="ft-ctrl-label" id="ftCamLbl">摄像头</span></div>' +
              '<div class="ft-ctrl-item"><button type="button" class="ft-ctrl-btn" id="ftFlipBtn">' + SVG.flip + '</button><span class="ft-ctrl-label">翻转</span></div>' +
              '<div class="ft-ctrl-item"><button type="button" class="ft-ctrl-btn" id="ftSnapBtn">' + SVG.snap + '</button><span class="ft-ctrl-label">抓拍</span></div>' +
              '<div class="ft-ctrl-item"><button type="button" class="ft-ctrl-btn is-hangup" id="ftHangupBtn">' + SVG.phoneSolid + '</button><span class="ft-ctrl-label">挂断</span></div>' +
            '</div>' +
          '</div>' +
          '<div class="ft-shutter" id="ftShutter"></div>' +
        '</div>' +
        '<div class="ft-modal-mask" id="ftSceneModal">' +
          '<div class="ft-modal">' +
            '<div class="ft-modal-title">翻转镜头</div>' +
            '<div class="ft-modal-body">' +
              '<img class="ft-scene-preview" id="ftScenePreview" alt="">' +
              '<textarea class="ft-field-input" id="ftSceneInput" rows="3" placeholder="描述镜头前的画面，或上传一张照片" ' + NO_AUTO + '></textarea>' +
              '<input type="file" id="ftSceneFile" accept="image/*" style="display:none">' +
            '</div>' +
            '<div class="ft-modal-actions">' +
              '<button type="button" class="ft-modal-btn" id="ftScenePickBtn">选择照片</button>' +
              '<button type="button" class="ft-modal-btn is-primary" id="ftSceneSendBtn">展示画面</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="ft-modal-mask" id="ftSnapModal">' +
          '<div class="ft-modal">' +
            '<div class="ft-modal-title" id="ftSnapTitle">抓拍快照</div>' +
            '<div class="ft-modal-body">' +
              '<img class="ft-snap-full" id="ftSnapFull" alt="">' +
              '<div class="ft-snap-caption" id="ftSnapCaption"></div>' +
            '</div>' +
            '<div class="ft-modal-actions">' +
              '<button type="button" class="ft-modal-btn" data-close-modal="ftSnapModal">关闭</button>' +
              '<button type="button" class="ft-modal-btn is-primary" id="ftSnapShareBtn">分享</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="ft-toast" id="ftToast"></div>' +
      '</div>';
  }

  function getFilteredRecords() {
    return state.records.filter(function (r) {
      if (state.filter === 'missed') return !!r.missed;
      if (state.filter === 'answered') return !r.missed;
      return true;
    });
  }

  function updateBadgesAndHeader() {
    var missedCount = state.records.filter(function (r) { return !!r.missed; }).length;
    var badgeText = missedCount > 99 ? '99+' : String(missedCount);
    var tabBadge = document.getElementById('ftTabBadge');
    var filterBadge = document.getElementById('ftFilterBadge');
    if (tabBadge) { tabBadge.hidden = missedCount === 0; tabBadge.textContent = badgeText; }
    if (filterBadge) { filterBadge.hidden = missedCount === 0; filterBadge.textContent = badgeText; }

    var titleEl = document.getElementById('ftTitle');
    if (titleEl) titleEl.textContent = state.tab === 'contacts' ? '联络人' : 'FaceTime';

    var actions = document.getElementById('ftTopActions');
    if (actions) actions.classList.toggle('is-hidden', state.tab !== 'recents');

    var editBtn = document.getElementById('ftEditBtn');
    if (editBtn) {
      editBtn.classList.toggle('is-active', state.editMode);
      editBtn.innerHTML = state.editMode ? SVG.check : SVG.manage;
      editBtn.setAttribute('aria-label', state.editMode ? '完成' : '管理');
    }
    var filterSel = document.getElementById('ftFilterSelect');
    if (filterSel) filterSel.value = state.filter;
  }

  /* Tab 1: 视讯聚合列表（空态真居中，编辑态逐条勾选） */
  function renderRecents() {
    var body = document.getElementById('ftRecentsBody');
    var editBar = document.getElementById('ftEditBar');
    var editCount = document.getElementById('ftEditCount');
    var delBtn = document.getElementById('ftDeleteSelBtn');
    if (!body) return;

    var list = getFilteredRecords();
    if (!list.length && state.editMode) {
      state.editMode = false;
      state.selectedIds = {};
    }
    updateBadgesAndHeader();

    if (editBar) editBar.classList.toggle('is-open', state.editMode && list.length > 0);
    var selKeys = Object.keys(state.selectedIds);
    if (editCount) editCount.textContent = '已选 ' + selKeys.length + ' 项';
    if (delBtn) delBtn.disabled = selKeys.length === 0;

    if (!list.length) {
      var isFiltered = state.filter !== 'all';
      body.innerHTML =
        '<div class="ft-empty">' +
          '<div class="ft-empty-icon">' + SVG.video + '</div>' +
          '<div class="ft-empty-title">' + (isFiltered ? '无匹配视讯' : '暂无视讯记录') + '</div>' +
          '<div class="ft-empty-sub">' + (isFiltered ? '切换筛选条件可查看全部视讯。' : '切换到联络人选择角色，即可发起 FaceTime 视讯通话。') + '</div>' +
        '</div>';
      return;
    }

    var html = '';
    if (state.editMode) {
      html = list.map(function (r) {
        var ch = getCharById(r.charId);
        var name = (ch && ch.name) || r.charName || '未知角色';
        var avatar = getCharAvatar(ch) || r.avatar || '';
        var sel = !!state.selectedIds[r.id];
        var sub = r.missed
          ? '↙ 未接视讯'
          : ((r.direction === 'incoming' ? '↙ 呼入视讯' : '↗ 呼出视讯') + ' · ' + formatDuration(r.duration));
        return '<div class="ft-row is-editing" data-edit-id="' + esc(r.id) + '">' +
          '<span class="ft-row-check' + (sel ? ' is-selected' : '') + '">' + SVG.check + '</span>' +
          '<div class="ft-row-main">' +
            '<div class="ft-avatar">' + renderAvatarHtml(avatar, name) + '</div>' +
            '<div class="ft-row-info">' +
              '<div class="ft-row-title-line"><span class="ft-row-name' + (r.missed ? ' is-missed' : '') + '">' + esc(name) + '</span></div>' +
              '<div class="ft-row-sub' + (r.missed ? ' is-missed' : '') + '">' + esc(sub) + '</div>' +
            '</div>' +
          '</div>' +
          '<span class="ft-row-time">' + esc(formatDateShort(r.time)) + '</span>' +
        '</div>';
      }).join('');
    } else {
      var groups = [];
      var byChar = {};
      for (var i = 0; i < list.length; i++) {
        var item = list[i];
        var cid = item.charId || ('unknown_' + item.id);
        if (!byChar[cid]) {
          byChar[cid] = { charId: item.charId, latest: item, count: 1 };
          groups.push(byChar[cid]);
        } else {
          byChar[cid].count++;
        }
      }
      html = groups.map(function (g) {
        var r = g.latest;
        var ch = getCharById(g.charId);
        var name = (ch && ch.name) || r.charName || '未知角色';
        var avatar = getCharAvatar(ch) || r.avatar || '';
        var sub = r.missed
          ? '↙ 未接视讯'
          : ((r.direction === 'incoming' ? '↙ 呼入视讯' : '↗ 呼出视讯') + ' · ' + formatDuration(r.duration));
        return '<div class="ft-row">' +
          '<button type="button" class="ft-row-main" data-detail-char="' + esc(g.charId || '') + '">' +
            '<div class="ft-avatar">' + renderAvatarHtml(avatar, name) + '</div>' +
            '<div class="ft-row-info">' +
              '<div class="ft-row-title-line">' +
                '<span class="ft-row-name' + (r.missed ? ' is-missed' : '') + '">' + esc(name) + '</span>' +
                (g.count > 1 ? '<span class="ft-row-count">(' + g.count + ')</span>' : '') +
              '</div>' +
              '<div class="ft-row-sub' + (r.missed ? ' is-missed' : '') + '">' + esc(sub) + '</div>' +
            '</div>' +
          '</button>' +
          '<span class="ft-row-time">' + esc(formatDateShort(r.time)) + '</span>' +
          '<button type="button" class="ft-redial-btn" data-dial-char="' + esc(g.charId || '') + '" aria-label="发起视讯">' + SVG.videoSolid + '</button>' +
        '</div>';
      }).join('');
    }
    body.innerHTML = '<div class="ft-group-card">' + html + '</div>';
  }

  /* Tab 2: 联络人（iOS 26 原生 FaceTime 双列大竖卡） */
  function buildLatestMap() {
    var map = {};
    for (var i = 0; i < state.records.length; i++) {
      var r = state.records[i];
      if (r.charId && !map[r.charId]) map[r.charId] = r;
    }
    return map;
  }

  function renderPosterCard(ch, latest) {
    var name = ch.name || '未命名';
    var avatar = getCharAvatar(ch);
    var missed = !!(latest && latest.missed);
    var typeText = latest ? (missed ? '↙ 未接' : (latest.direction === 'incoming' ? '↙ 视讯' : '↗ 视讯')) : '视讯通话';
    var dateText = latest ? formatDateShort(latest.time) : '可发起';
    return '<div class="ft-poster-card" data-detail-char="' + esc(ch.id) + '">' +
      '<div class="ft-poster-name' + (missed ? ' is-missed' : '') + '">' + esc(name) + '</div>' +
      '<div class="ft-poster-avatar-wrap"><div class="ft-poster-avatar">' + renderAvatarHtml(avatar, name) + '</div></div>' +
      '<div class="ft-poster-foot">' +
        '<div class="ft-poster-meta">' +
          '<div class="ft-poster-type' + (missed ? ' is-missed' : '') + '">' + esc(typeText) + '</div>' +
          '<div class="ft-poster-date">' + esc(dateText) + '</div>' +
        '</div>' +
        '<button type="button" class="ft-poster-call-btn" data-dial-char="' + esc(ch.id) + '" aria-label="发起视讯">' + SVG.videoSolid + '</button>' +
      '</div>' +
    '</div>';
  }

  function renderContacts() {
    var body = document.getElementById('ftContactsBody');
    if (!body) return;
    var chars = getChars();
    if (!chars.length) {
      body.innerHTML =
        '<div class="ft-empty">' +
          '<div class="ft-empty-icon">' + SVG.contact + '</div>' +
          '<div class="ft-empty-title">暂无联络人</div>' +
          '<div class="ft-empty-sub">在「档案」中创建角色后，即可在此发起 FaceTime 视讯。</div>' +
        '</div>';
      return;
    }
    var latestMap = buildLatestMap();
    body.innerHTML = '<div class="ft-poster-grid">' + chars.map(function (ch) {
      return renderPosterCard(ch, latestMap[ch.id] || null);
    }).join('') + '</div>';
  }

  /* 底部液态玻璃搜索覆盖层 */
  function openSearchOverlay() {
    state.searchOpen = true;
    document.getElementById('ftDock').classList.add('is-hidden');
    document.getElementById('ftSearchOverlay').classList.add('is-open');
    renderSearchResults();
    var inp = document.getElementById('ftSearchInput');
    setTimeout(function () { if (state.searchOpen && inp) inp.focus(); }, 60);
  }

  function closeSearchOverlay() {
    state.searchOpen = false;
    var overlay = document.getElementById('ftSearchOverlay');
    var inp = document.getElementById('ftSearchInput');
    if (inp) inp.blur();
    if (overlay) {
      overlay.classList.remove('is-open', 'is-kb-open');
      overlay.style.height = '';
    }
    document.getElementById('ftDock').classList.remove('is-hidden');
  }

  function renderSearchResults() {
    var box = document.getElementById('ftSearchResults');
    var clearBtn = document.getElementById('ftSearchClear');
    var resetBtn = document.getElementById('ftSearchResetBtn');
    if (!box) return;
    var q = (state.searchQuery || '').trim().toLowerCase();
    if (clearBtn) clearBtn.hidden = !q;
    if (resetBtn) resetBtn.hidden = !q;

    if (!q) {
      box.innerHTML =
        '<div class="ft-empty">' +
          '<div class="ft-empty-icon">' + SVG.search + '</div>' +
          '<div class="ft-empty-title">搜索视讯与联络人</div>' +
          '<div class="ft-empty-sub">输入角色名称或对话内容即可快速查找。</div>' +
        '</div>';
      return;
    }
    var chars = getChars().filter(function (c) {
      return String(c.name || '').toLowerCase().indexOf(q) !== -1;
    });
    var recs = state.records.filter(function (r) {
      var ch = getCharById(r.charId);
      var name = ((ch && ch.name) || r.charName || '').toLowerCase();
      var snippet = (r.lastSpeech || '').toLowerCase();
      return name.indexOf(q) !== -1 || snippet.indexOf(q) !== -1;
    });
    if (!chars.length && !recs.length) {
      box.innerHTML =
        '<div class="ft-empty">' +
          '<div class="ft-empty-title">无匹配结果</div>' +
          '<div class="ft-empty-sub">尝试更换其他关键词。</div>' +
        '</div>';
      return;
    }
    var latestMap = buildLatestMap();
    var html = '';
    if (chars.length) {
      html += '<div class="ft-section-label">联络人</div><div class="ft-poster-grid">' +
        chars.map(function (c) { return renderPosterCard(c, latestMap[c.id] || null); }).join('') + '</div>';
    }
    if (recs.length) {
      html += '<div class="ft-section-label">视讯记录</div><div class="ft-group-card">' +
        recs.slice(0, 30).map(function (r) {
          var ch = getCharById(r.charId);
          var name = (ch && ch.name) || r.charName || '未知角色';
          var avatar = getCharAvatar(ch) || r.avatar || '';
          var sub = r.lastSpeech || (r.missed ? '↙ 未接视讯' : '↗ 呼出视讯 · ' + formatDuration(r.duration));
          return '<div class="ft-row">' +
            '<button type="button" class="ft-row-main" data-detail-char="' + esc(r.charId || '') + '">' +
              '<div class="ft-avatar">' + renderAvatarHtml(avatar, name) + '</div>' +
              '<div class="ft-row-info">' +
                '<div class="ft-row-title-line"><span class="ft-row-name">' + esc(name) + '</span></div>' +
                '<div class="ft-row-sub">' + esc(sub) + '</div>' +
              '</div>' +
            '</button>' +
            '<span class="ft-row-time">' + esc(formatDateShort(r.time)) + '</span>' +
            '<button type="button" class="ft-redial-btn" data-dial-char="' + esc(r.charId || '') + '" aria-label="发起视讯">' + SVG.videoSolid + '</button>' +
          '</div>';
        }).join('') + '</div>';
    }
    box.innerHTML = html;
  }

  function switchTab(tab) {
    if (state.editMode) {
      state.editMode = false;
      state.selectedIds = {};
    }
    state.tab = tab;
    var pill = document.getElementById('ftDockPill');
    if (pill) pill.setAttribute('data-active-tab', tab);
    root.querySelectorAll('[data-ft-tab]').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.getAttribute('data-ft-tab') === tab);
    });
    document.getElementById('ftPanelRecents').classList.toggle('is-active', tab === 'recents');
    document.getElementById('ftPanelContacts').classList.toggle('is-active', tab === 'contacts');
    updateBadgesAndHeader();
    if (tab === 'recents') renderRecents();
    else renderContacts();
  }

  /* 右侧滑入全屏详情页（对齐 call.css） */
  function openDetailPage(charId) {
    var ch = getCharById(charId);
    var recs = state.records.filter(function (r) { return r.charId === charId; });
    state.detailCharId = charId;
    var name = (ch && ch.name) || (recs[0] && recs[0].charName) || '未知角色';
    var avatar = getCharAvatar(ch) || (recs[0] && recs[0].avatar) || '';
    var totalSec = recs.reduce(function (sum, r) { return sum + (r.duration || 0); }, 0);
    var meta = recs.length ? ('共 ' + recs.length + ' 次视讯 · 累计 ' + formatDuration(totalSec)) : '暂无视讯记录';

    var listHtml = !recs.length
      ? '<div class="ft-empty" style="padding:32px 0;"><div class="ft-empty-sub">暂无与该联络人的视讯记录</div></div>'
      : '<div class="ft-detail-list">' + recs.map(function (r) {
          var rowMeta = (r.missed ? '未接视讯' : (r.direction === 'incoming' ? '呼入视讯' : '呼出视讯')) +
            (r.missed ? '' : ' · ' + formatDuration(r.duration)) + ' · ' + formatDateShort(r.time);
          var snapsHtml = '';
          if (r.snapshots && r.snapshots.length) {
            snapsHtml = '<div class="ft-snap-strip">' + r.snapshots.map(function (sn, idx) {
              return '<button type="button" class="ft-snap-thumb" data-open-snap="' + esc(r.id) + ':' + idx + '"><img data-snap-key="' + esc(sn.dbKey || '') + '" alt=""></button>';
            }).join('') + '</div>';
          }
          return '<div class="ft-detail-item">' +
            '<div class="ft-detail-top"><span>' + esc(rowMeta) + '</span><button type="button" class="ft-detail-del" data-del-rec="' + esc(r.id) + '">删除</button></div>' +
            (r.lastScene ? '<div class="ft-detail-line">画面：' + esc(r.lastScene) + '</div>' : '') +
            (r.lastSpeech ? '<div class="ft-detail-line">' + esc(r.lastSpeech) + '</div>' : '') +
            snapsHtml +
          '</div>';
        }).join('') + '</div>';

    var scroll = document.getElementById('ftDetailScroll');
    scroll.innerHTML =
      '<div class="ft-detail-hero">' +
        '<div class="ft-avatar">' + renderAvatarHtml(avatar, name) + '</div>' +
        '<div class="ft-detail-name">' + esc(name) + '</div>' +
        '<div class="ft-detail-meta">' + esc(meta) + '</div>' +
        '<div class="ft-detail-actions">' +
          '<button type="button" class="ft-detail-act-btn is-primary" id="ftDetailDialBtn">' + SVG.videoSolid + '<span>发起视讯</span></button>' +
          (recs.length ? '<button type="button" class="ft-detail-act-btn is-danger" id="ftDetailClearBtn">清空记录</button>' : '') +
        '</div>' +
      '</div>' + listHtml;

    hydrateSnapThumbs(scroll);
    document.getElementById('ftDetailPage').classList.add('is-open');
  }

  function hydrateSnapThumbs(container) {
    if (!window.PhoneDB || typeof window.PhoneDB.get !== 'function') return;
    container.querySelectorAll('img[data-snap-key]').forEach(function (img) {
      var key = img.getAttribute('data-snap-key');
      if (!key) return;
      window.PhoneDB.get(key).then(function (url) { if (url) img.src = url; });
    });
  }

  function openSnapViewer(recId, idx) {
    var rec = state.records.find(function (r) { return r.id === recId; });
    if (!rec || !rec.snapshots || !rec.snapshots[idx]) return;
    var sn = rec.snapshots[idx];
    state.currentSnap = { rec: rec, snap: sn, dataUrl: '' };
    document.getElementById('ftSnapTitle').textContent = (rec.charName || '视讯') + ' · 抓拍';
    var img = document.getElementById('ftSnapFull');
    img.src = '';
    var cap = [sn.scene ? '画面：' + sn.scene : '', sn.speech || ''].filter(Boolean).join('\n');
    document.getElementById('ftSnapCaption').textContent = cap || formatDateShort(sn.time);
    document.getElementById('ftSnapModal').classList.add('is-open');
    if (window.PhoneDB && sn.dbKey) {
      window.PhoneDB.get(sn.dbKey).then(function (url) {
        if (url && state.currentSnap && state.currentSnap.snap === sn) {
          state.currentSnap.dataUrl = url;
          img.src = url;
        }
      });
    }
  }

  /* 实时视频通话：拨号前校验 API，打出即触发开场白 */
  function startCall(charId, opts) {
    opts = opts || {};
    var ch = getCharById(charId);
    if (!ch) { showToast('未找到该联络人'); return; }
    if (!window.PhoneChatAI || typeof window.PhoneChatAI.hasLlmConfig !== 'function' || !window.PhoneChatAI.hasLlmConfig()) {
      showToast('请先在「API」中完成模型配置');
      return;
    }
    if (state.activeCall) return;

    var avatar = getCharAvatar(ch);
    var call = {
      id: 'ft_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      char: ch,
      charId: ch.id,
      charName: ch.name || '未知角色',
      avatar: avatar,
      direction: opts.direction === 'incoming' ? 'incoming' : 'outgoing',
      startedAt: Date.now(),
      connectedAt: 0,
      duration: 0,
      timer: null,
      muted: false,
      cameraOn: true,
      flippedScene: '',
      history: [],
      snapshots: [],
      lastScene: '',
      lastSpeech: '',
      busy: false,
      audio: null,
      abortCtrl: null,
      portraitUrl: avatar
    };
    state.activeCall = call;

    var layer = document.getElementById('ftCallLayer');
    document.getElementById('ftCallName').textContent = call.charName;
    document.getElementById('ftCallStatus').textContent = '正在呼叫...';
    document.getElementById('ftCallBg').style.backgroundImage = avatar ? 'url("' + avatar.replace(/"/g, '\\"') + '")' : 'none';
    var portraitEl = document.getElementById('ftCallPortrait');
    portraitEl.src = avatar || '';
    portraitEl.style.display = avatar ? 'block' : 'none';

    if (window.PhoneArchive && typeof window.PhoneArchive.getCharPortraitAsync === 'function') {
      window.PhoneArchive.getCharPortraitAsync(ch).then(function (pUrl) {
        if (!state.activeCall || state.activeCall.id !== call.id || !pUrl) return;
        call.portraitUrl = pUrl;
        portraitEl.src = pUrl;
        portraitEl.style.display = 'block';
        document.getElementById('ftCallBg').style.backgroundImage = 'url("' + pUrl.replace(/"/g, '\\"') + '")';
      }).catch(function () {});
    }

    var pipImg = document.getElementById('ftPipImg');
    var uAva = getUserAvatar();
    pipImg.src = uAva || '';
    pipImg.style.display = uAva ? 'block' : 'none';
    document.getElementById('ftPip').classList.remove('is-cam-off');
    document.getElementById('ftPipTag').textContent = '我';
    document.getElementById('ftScenePill').classList.remove('is-show');
    document.getElementById('ftSubtitleBox').classList.remove('is-show');
    document.getElementById('ftSubtitleBox').textContent = '';
    document.getElementById('ftCallInput').value = '';
    syncCallControls();
    layer.classList.add('is-open');

    requestTurn('', '');
  }

  function syncCallControls() {
    var c = state.activeCall;
    if (!c) return;
    var muteBtn = document.getElementById('ftMuteBtn');
    var camBtn = document.getElementById('ftCamBtn');
    muteBtn.classList.toggle('is-active', c.muted);
    muteBtn.innerHTML = c.muted ? SVG.micOff : SVG.mic;
    document.getElementById('ftMuteLbl').textContent = c.muted ? '已静音' : '静音';
    camBtn.classList.toggle('is-active', !c.cameraOn);
    camBtn.innerHTML = c.cameraOn ? SVG.cam : SVG.camOff;
    document.getElementById('ftCamLbl').textContent = c.cameraOn ? '摄像头' : '已关闭';
    document.getElementById('ftPip').classList.toggle('is-cam-off', !c.cameraOn);
    document.getElementById('ftCallSendBtn').disabled = !!c.busy;
  }

  function startTimerIfNeeded(call) {
    if (call.timer) return;
    call.connectedAt = Date.now();
    document.getElementById('ftCallStatus').textContent = '00:00';
    call.timer = setInterval(function () {
      if (!state.activeCall || state.activeCall.id !== call.id) return;
      call.duration = Math.floor((Date.now() - call.connectedAt) / 1000);
      document.getElementById('ftCallStatus').textContent = formatDuration(call.duration);
    }, 1000);
  }

  function stopAudio(call) {
    if (call && call.audio) { try { call.audio.pause(); } catch (e) {} call.audio = null; }
  }

  function requestTurn(userText, sceneImageDataUrl) {
    var call = state.activeCall;
    if (!call || call.busy) return;
    if (typeof window.PhoneChatAI.requestFaceTimeReply !== 'function') {
      showToast('请先更新 chat-ai.js 至最新版本');
      return;
    }
    call.busy = true;
    syncCallControls();
    if (userText) call.history.push({ role: 'user', content: userText });

    var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    call.abortCtrl = ctrl;

    window.PhoneChatAI.requestFaceTimeReply({
      char: call.char,
      history: call.history.slice(-16),
      direction: call.direction,
      cameraOn: call.cameraOn,
      flippedScene: call.flippedScene,
      sceneImageDataUrl: sceneImageDataUrl || '',
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (res) {
      if (!state.activeCall || state.activeCall.id !== call.id) return;
      call.busy = false;
      call.abortCtrl = null;
      syncCallControls();
      startTimerIfNeeded(call);

      var scene = (res && res.scene) || '';
      var speech = (res && res.speech) || '';
      if (scene) {
        call.lastScene = scene;
        var pill = document.getElementById('ftScenePill');
        pill.textContent = '镜头里 · ' + scene;
        pill.classList.add('is-show');
      }
      if (speech) {
        call.lastSpeech = speech;
        call.history.push({ role: 'assistant', content: speech });
        var sub = document.getElementById('ftSubtitleBox');
        sub.textContent = speech;
        sub.classList.add('is-show');
        sub.scrollTop = sub.scrollHeight;
        if (!call.muted && typeof window.PhoneChatAI.synthesizeTTS === 'function') {
          stopAudio(call);
          window.PhoneChatAI.synthesizeTTS(speech, call.char, { signal: ctrl ? ctrl.signal : undefined })
            .then(function (audioUrl) {
              if (!audioUrl || !state.activeCall || state.activeCall.id !== call.id || call.muted) return;
              var audio = new Audio(audioUrl);
              call.audio = audio;
              audio.play().catch(function () {});
            }).catch(function () {});
        }
      }
    }).catch(function (err) {
      if (!state.activeCall || state.activeCall.id !== call.id) return;
      call.busy = false;
      call.abortCtrl = null;
      syncCallControls();
      if (err && err.name === 'AbortError') return;
      var msg = (window.PhoneChatAI && typeof window.PhoneChatAI.formatApiError === 'function')
        ? window.PhoneChatAI.formatApiError(err)
        : (err && err.message) || '视讯连接失败';
      showToast(msg);
      if (!call.connectedAt) document.getElementById('ftCallStatus').textContent = '连接失败';
    });
  }

  function hangupCall() {
    var call = state.activeCall;
    if (!call) return;
    if (call.abortCtrl) { try { call.abortCtrl.abort(); } catch (e) {} }
    if (call.timer) clearInterval(call.timer);
    stopAudio(call);
    state.activeCall = null;

    var layer = document.getElementById('ftCallLayer');
    layer.classList.remove('is-open', 'is-kb-open');
    layer.style.height = '';
    document.getElementById('ftSceneModal').classList.remove('is-open', 'kb-open');

    state.records.unshift({
      id: call.id,
      charId: call.charId,
      charName: call.charName,
      avatar: call.avatar,
      direction: call.direction,
      missed: !call.connectedAt,
      duration: call.duration || 0,
      time: call.startedAt,
      lastScene: call.lastScene,
      lastSpeech: call.lastSpeech,
      snapshots: call.snapshots
    });
    saveRecords();
    renderRecents();
    renderContacts();
    if (state.searchOpen) renderSearchResults();
    if (document.getElementById('ftDetailPage').classList.contains('is-open') && state.detailCharId === call.charId) {
      openDetailPage(call.charId);
    }
  }

  function captureSnapshot() {
    var call = state.activeCall;
    if (!call) return;
    var shutter = document.getElementById('ftShutter');
    shutter.classList.remove('is-flash');
    void shutter.offsetWidth;
    shutter.classList.add('is-flash');
    var src = call.portraitUrl || call.avatar;
    if (!src || !window.PhoneDB || typeof window.PhoneDB.set !== 'function') {
      showToast('已记录当前画面');
      return;
    }
    var dbKey = 'ft_snap_' + Date.now();
    window.PhoneDB.set(dbKey, src).then(function () {
      call.snapshots.push({ dbKey: dbKey, scene: call.lastScene, speech: call.lastSpeech, time: Date.now() });
      showToast('已保存抓拍快照');
    });
  }

  function compressImage(file, cb) {
    var reader = new FileReader();
    reader.onload = function () {
      var img = new Image();
      img.onload = function () {
        var maxSide = 720, w = img.width, h = img.height;
        if (w > maxSide || h > maxSide) {
          if (w >= h) { h = Math.round(h * maxSide / w); w = maxSide; }
          else { w = Math.round(w * maxSide / h); h = maxSide; }
        }
        var c = document.createElement('canvas');
        c.width = w; c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        cb(c.toDataURL('image/jpeg', 0.82));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  function bindPipDrag() {
    var pip = document.getElementById('ftPip');
    if (!pip) return;
    var dragging = false, sx = 0, sy = 0, ox = 0, oy = 0;
    pip.addEventListener('touchstart', function (e) {
      if (!e.touches || !e.touches[0]) return;
      dragging = true;
      var rect = pip.getBoundingClientRect(), pRect = root.getBoundingClientRect();
      sx = e.touches[0].clientX; sy = e.touches[0].clientY;
      ox = rect.left - pRect.left; oy = rect.top - pRect.top;
      pip.style.right = 'auto'; pip.style.left = ox + 'px'; pip.style.top = oy + 'px';
    }, { passive: true });
    pip.addEventListener('touchmove', function (e) {
      if (!dragging || !e.touches || !e.touches[0]) return;
      var nx = ox + (e.touches[0].clientX - sx);
      var ny = oy + (e.touches[0].clientY - sy);
      pip.style.left = Math.max(12, Math.min(root.clientWidth - pip.offsetWidth - 12, nx)) + 'px';
      pip.style.top = Math.max(70, Math.min(root.clientHeight - pip.offsetHeight - 170, ny)) + 'px';
    }, { passive: true });
    pip.addEventListener('touchend', function () {
      if (!dragging) return;
      dragging = false;
      var midX = parseFloat(pip.style.left) + pip.offsetWidth / 2;
      pip.style.left = (midX < root.clientWidth / 2 ? 16 : root.clientWidth - pip.offsetWidth - 16) + 'px';
    }, { passive: true });
  }

  function bindPressFeedback() {
    var activeEl = null, sx = 0, sy = 0;
    root.addEventListener('touchstart', function (e) {
      var el = e.target && e.target.closest ? e.target.closest(PRESS_SEL) : null;
      if (!el || !e.touches || !e.touches[0]) return;
      activeEl = el; sx = e.touches[0].clientX; sy = e.touches[0].clientY;
      el.classList.add('is-pressed');
    }, { passive: true });
    root.addEventListener('touchmove', function (e) {
      if (!activeEl || !e.touches || !e.touches[0]) return;
      if (Math.hypot(e.touches[0].clientX - sx, e.touches[0].clientY - sy) > 10) {
        activeEl.classList.remove('is-pressed'); activeEl = null;
      }
    }, { passive: true });
    function clearPress() {
      if (!activeEl) return;
      var t = activeEl; activeEl = null;
      setTimeout(function () { t.classList.remove('is-pressed'); }, 80);
    }
    root.addEventListener('touchend', clearPress, { passive: true });
    root.addEventListener('touchcancel', clearPress, { passive: true });
  }

  function bindViewport() {
    if (!window.visualViewport) return;
    function sync() {
      var vv = window.visualViewport;
      var kbOpen = window.innerHeight - vv.height > 120;
      var searchOv = document.getElementById('ftSearchOverlay');
      if (searchOv && searchOv.classList.contains('is-open')) {
        searchOv.classList.toggle('is-kb-open', kbOpen);
        searchOv.style.height = kbOpen ? (vv.height + 'px') : '';
      }
      var callLayer = document.getElementById('ftCallLayer');
      if (callLayer && callLayer.classList.contains('is-open')) {
        callLayer.classList.toggle('is-kb-open', kbOpen);
        callLayer.style.height = kbOpen ? (vv.height + 'px') : '';
      }
      var sceneMask = document.getElementById('ftSceneModal');
      if (sceneMask && sceneMask.classList.contains('is-open')) {
        sceneMask.classList.toggle('kb-open', kbOpen);
      }
    }
    window.visualViewport.addEventListener('resize', sync);
  }

  function bindEvents() {
    root.addEventListener('click', function (e) {
      var tabBtn = e.target.closest('[data-ft-tab]');
      if (tabBtn) { switchTab(tabBtn.getAttribute('data-ft-tab')); return; }

      var closeModal = e.target.closest('[data-close-modal]');
      if (closeModal) {
        var m = document.getElementById(closeModal.getAttribute('data-close-modal'));
        if (m) m.classList.remove('is-open', 'kb-open');
        return;
      }
      if (e.target.classList.contains('ft-modal-mask')) {
        e.target.classList.remove('is-open', 'kb-open');
        return;
      }

      var dialBtn = e.target.closest('[data-dial-char]');
      if (dialBtn) {
        e.stopPropagation();
        startCall(dialBtn.getAttribute('data-dial-char'));
        return;
      }

      if (e.target.closest('#ftDetailDialBtn')) {
        if (state.detailCharId) startCall(state.detailCharId);
        return;
      }

      if (e.target.closest('#ftDetailClearBtn')) {
        var cid = state.detailCharId;
        var removed = state.records.filter(function (r) { return r.charId === cid; });
        if (!removed.length) return;
        deleteSnapKeys(removed);
        state.records = state.records.filter(function (r) { return r.charId !== cid; });
        saveRecords();
        renderRecents();
        renderContacts();
        openDetailPage(cid);
        showToast('已清空该联络人记录');
        return;
      }

      var editRow = e.target.closest('[data-edit-id]');
      if (editRow && state.editMode) {
        var rid = editRow.getAttribute('data-edit-id');
        if (state.selectedIds[rid]) delete state.selectedIds[rid];
        else state.selectedIds[rid] = true;
        renderRecents();
        return;
      }

      var detailTarget = e.target.closest('[data-detail-char]');
      if (detailTarget && !state.editMode) {
        openDetailPage(detailTarget.getAttribute('data-detail-char'));
        return;
      }

      var delRecBtn = e.target.closest('[data-del-rec]');
      if (delRecBtn) {
        var delId = delRecBtn.getAttribute('data-del-rec');
        var rm = state.records.filter(function (r) { return r.id === delId; });
        deleteSnapKeys(rm);
        state.records = state.records.filter(function (r) { return r.id !== delId; });
        saveRecords();
        renderRecents();
        renderContacts();
        openDetailPage(state.detailCharId);
        showToast('已删除该条记录');
        return;
      }

      var snapThumb = e.target.closest('[data-open-snap]');
      if (snapThumb) {
        var parts = snapThumb.getAttribute('data-open-snap').split(':');
        openSnapViewer(parts[0], parseInt(parts[1], 10) || 0);
      }
    });

    document.getElementById('ftEditBtn').addEventListener('click', function () {
      if (!state.records.length) { showToast('暂无可管理的记录'); return; }
      state.editMode = !state.editMode;
      state.selectedIds = {};
      renderRecents();
    });

    document.getElementById('ftFilterSelect').addEventListener('change', function (e) {
      state.filter = e.target.value || 'all';
      state.selectedIds = {};
      renderRecents();
    });

    document.getElementById('ftSelectAllBtn').addEventListener('click', function () {
      var list = getFilteredRecords();
      var allSel = list.length > 0 && list.every(function (r) { return !!state.selectedIds[r.id]; });
      state.selectedIds = {};
      if (!allSel) list.forEach(function (r) { state.selectedIds[r.id] = true; });
      renderRecents();
    });

    document.getElementById('ftDeleteSelBtn').addEventListener('click', function () {
      var ids = state.selectedIds;
      var removed = state.records.filter(function (r) { return !!ids[r.id]; });
      if (!removed.length) return;
      deleteSnapKeys(removed);
      state.records = state.records.filter(function (r) { return !ids[r.id]; });
      state.selectedIds = {};
      state.editMode = false;
      saveRecords();
      renderRecents();
      renderContacts();
      showToast('已删除 ' + removed.length + ' 条记录');
    });

    document.getElementById('ftOpenSearchBtn').addEventListener('click', openSearchOverlay);
    document.getElementById('ftSearchCloseBtn').addEventListener('click', closeSearchOverlay);

    var searchInput = document.getElementById('ftSearchInput');
    function clearSearch() {
      searchInput.value = '';
      state.searchQuery = '';
      renderSearchResults();
      searchInput.focus();
    }
    searchInput.addEventListener('input', function () {
      state.searchQuery = searchInput.value;
      renderSearchResults();
    });
    document.getElementById('ftSearchClear').addEventListener('click', clearSearch);
    document.getElementById('ftSearchResetBtn').addEventListener('click', clearSearch);

    document.getElementById('ftDetailBackBtn').addEventListener('click', function () {
      document.getElementById('ftDetailPage').classList.remove('is-open');
    });

    document.getElementById('ftCallSendBtn').addEventListener('click', function () {
      var inp = document.getElementById('ftCallInput');
      var text = (inp.value || '').trim();
      if (!text || !state.activeCall || state.activeCall.busy) return;
      inp.value = '';
      requestTurn(text, '');
    });
    document.getElementById('ftCallInput').addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.isComposing) {
        e.preventDefault();
        document.getElementById('ftCallSendBtn').click();
      }
    });

    document.getElementById('ftMuteBtn').addEventListener('click', function () {
      if (!state.activeCall) return;
      state.activeCall.muted = !state.activeCall.muted;
      if (state.activeCall.muted) stopAudio(state.activeCall);
      syncCallControls();
    });
    document.getElementById('ftCamBtn').addEventListener('click', function () {
      if (!state.activeCall) return;
      state.activeCall.cameraOn = !state.activeCall.cameraOn;
      syncCallControls();
    });
    document.getElementById('ftFlipBtn').addEventListener('click', function () {
      state.pendingSceneDataUrl = '';
      var pv = document.getElementById('ftScenePreview');
      pv.src = ''; pv.classList.remove('is-show');
      document.getElementById('ftSceneInput').value = (state.activeCall && state.activeCall.flippedScene) || '';
      document.getElementById('ftSceneModal').classList.add('is-open');
    });
    document.getElementById('ftScenePickBtn').addEventListener('click', function () {
      document.getElementById('ftSceneFile').click();
    });
    document.getElementById('ftSceneFile').addEventListener('change', function (e) {
      var f = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!f) return;
      compressImage(f, function (url) {
        state.pendingSceneDataUrl = url;
        var pv = document.getElementById('ftScenePreview');
        pv.src = url; pv.classList.add('is-show');
      });
    });
    document.getElementById('ftSceneSendBtn').addEventListener('click', function () {
      if (!state.activeCall) return;
      var desc = (document.getElementById('ftSceneInput').value || '').trim();
      var img = state.pendingSceneDataUrl;
      if (!desc && !img) { showToast('请输入画面描述或选择照片'); return; }
      state.activeCall.flippedScene = desc || '展示了一张实时照片';
      document.getElementById('ftPipTag').textContent = '已翻转镜头';
      document.getElementById('ftSceneModal').classList.remove('is-open', 'kb-open');
      requestTurn(desc ? ('[翻转镜头给你看：' + desc + ']') : '[翻转镜头给你看了一张照片]', img);
    });

    document.getElementById('ftSnapBtn').addEventListener('click', captureSnapshot);
    document.getElementById('ftHangupBtn').addEventListener('click', hangupCall);

    document.getElementById('ftSnapShareBtn').addEventListener('click', function () {
      if (!state.currentSnap || !state.currentSnap.dataUrl) { showToast('图片加载中'); return; }
      if (navigator.share) {
        fetch(state.currentSnap.dataUrl).then(function (r) { return r.blob(); }).then(function (blob) {
          var file = new File([blob], 'facetime-snapshot.jpg', { type: blob.type || 'image/jpeg' });
          if (navigator.canShare && navigator.canShare({ files: [file] })) {
            return navigator.share({ files: [file], title: 'FaceTime 抓拍' });
          }
          return navigator.share({ title: 'FaceTime 抓拍', text: state.currentSnap.snap.speech || '' });
        }).catch(function () {});
      } else {
        showToast('当前环境不支持系统分享');
      }
    });
  }

  function refreshAll() {
    state.records = loadRecords();
    updateBadgesAndHeader();
    if (state.tab === 'recents') renderRecents();
    else renderContacts();
    if (state.searchOpen) renderSearchResults();
  }

  buildSkeleton();
  bindEvents();
  bindPipDrag();
  bindPressFeedback();
  bindViewport();

  new MutationObserver(function () {
    if (root.classList.contains('open')) {
      refreshAll();
    } else {
      if (state.activeCall) hangupCall();
      if (state.searchOpen) closeSearchOverlay();
      document.getElementById('ftDetailPage').classList.remove('is-open');
    }
  }).observe(root, { attributes: true, attributeFilter: ['class'] });

  window.PhoneFaceTime = {
    startCall: startCall,
    getRecords: function () { return loadRecords(); }
  };
})();