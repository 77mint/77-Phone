/* apps/facetime.js ?v=1 - FaceTime 视讯（双列海报墙 / 分体绿底栏 / 零提示词全走 PhoneChatAI / 拨号即触发API） */
(function () {
  'use strict';
  var root = document.getElementById('app-facetime');
  if (!root) return;

  var STORAGE_RECORDS_KEY = 'phone_facetime_records_v1';
  var MAX_RECORDS = 120;
  var NO_AUTO = 'autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"';
  var SVG = {
    back: '<svg viewBox="0 0 24 24"><polyline points="15 18 9 12 15 6"/></svg>',
    filter: '<svg viewBox="0 0 24 24"><line x1="4" y1="6" x2="20" y2="6"/><line x1="7" y1="12" x2="17" y2="12"/><line x1="10" y1="18" x2="14" y2="18"/></svg>',
    trash: '<svg viewBox="0 0 24 24"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>',
    check: '<svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg>',
    video: '<svg viewBox="0 0 24 24"><path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5"/><rect x="2" y="6" width="14" height="12" rx="2"/></svg>',
    videoOff: '<svg viewBox="0 0 24 24"><path d="M10.66 6H14a2 2 0 0 1 2 2v2.5l5.248-3.062A.5.5 0 0 1 22 7.87v8.196"/><path d="M16 16a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h2"/><path d="m2 2 20 20"/></svg>',
    contacts: '<svg viewBox="0 0 24 24"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>',
    close: '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
    mic: '<svg viewBox="0 0 24 24"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg>',
    micOff: '<svg viewBox="0 0 24 24"><line x1="2" y1="2" x2="22" y2="22"/><path d="M18.89 13.23A7.12 7.12 0 0 0 19 12v-2"/><path d="M5 10v2a7 7 0 0 0 12 5"/><path d="M15 9.34V5a3 3 0 0 0-5.68-1.33"/><path d="M9 9v3a3 3 0 0 0 5.12 2.12"/><line x1="12" y1="19" x2="12" y2="22"/></svg>',
    flip: '<svg viewBox="0 0 24 24"><path d="M11 19H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h5"/><path d="M13 5h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-5"/><circle cx="12" cy="12" r="3"/><path d="m18 22-3-3 3-3"/><path d="m6 2 3 3-3 3"/></svg>',
    snap: '<svg viewBox="0 0 24 24"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></svg>',
    keyboard: '<svg viewBox="0 0 24 24"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="M6 8h.01M10 8h.01M14 8h.01M18 8h.01M8 12h.01M12 12h.01M16 12h.01M7 16h10"/></svg>',
    hangup: '<svg viewBox="0 0 24 24"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>'
  };

  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function loadRecords() { try { var a = JSON.parse(localStorage.getItem(STORAGE_RECORDS_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function saveRecords(list) { try { localStorage.setItem(STORAGE_RECORDS_KEY, JSON.stringify((list || []).slice(0, MAX_RECORDS))); } catch (e) {} }
  function cleanupRecordSnapshots(recs) {
    if (!window.PhoneDB || typeof window.PhoneDB.del !== 'function') return;
    (recs || []).forEach(function (r) { (r && r.snapshots || []).forEach(function (s) { if (s && s.dbKey) window.PhoneDB.del(s.dbKey); }); });
  }
  function getChars() { try { return (window.PhoneArchive && window.PhoneArchive.getChars) ? (window.PhoneArchive.getChars() || []) : []; } catch (e) { return []; } }
  function getCharById(id) {
    if (!id) return null;
    try { if (window.PhoneArchive && window.PhoneArchive.getCharById) return window.PhoneArchive.getCharById(id) || null; } catch (e) {}
    return getChars().find(function (c) { return c && c.id === id; }) || null;
  }
  function getCharName(c, fb) { return (c && (c.name || c.nickname)) || fb || '未知联络人'; }
  function getCharAvatar(c) {
    if (!c) return '';
    try { if (window.PhoneArchive && window.PhoneArchive.getCharAvatar) return window.PhoneArchive.getCharAvatar(c.id) || c.avatar || ''; } catch (e) {}
    return c.avatar || '';
  }
  function getCharPortraitAsync(charId) {
    if (!charId) return Promise.resolve('');
    try {
      if (window.PhoneArchive && window.PhoneArchive.getCharPortraitAsync) return Promise.resolve(window.PhoneArchive.getCharPortraitAsync(charId)).catch(function () { return ''; });
      if (window.PhoneArchive && window.PhoneArchive.getCharPortrait) return Promise.resolve(window.PhoneArchive.getCharPortrait(charId) || '');
    } catch (e) {}
    return Promise.resolve('');
  }
  function getUserAvatar() {
    try {
      if (window.PhoneChatMe && window.PhoneChatMe.getActiveAccount) {
        var acc = window.PhoneChatMe.getActiveAccount();
        if (acc && acc.maskId && window.PhoneMask && window.PhoneMask.getMaskById) {
          var m = window.PhoneMask.getMaskById(acc.maskId);
          if (m && m.avatar) return m.avatar;
        }
        if (acc && acc.avatar) return acc.avatar;
      }
    } catch (e) {}
    return '';
  }
  function fmtDate(ts) { var d = new Date(ts || Date.now()); return d.getFullYear() + '/' + (d.getMonth() + 1) + '/' + d.getDate(); }
  function fmtDuration(sec) { var s = Math.max(0, Math.floor(sec || 0)); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); }

  root.innerHTML =
    '<div class="ft-shell" id="ftShell">' +
      '<div class="ft-header"><div class="ft-back" data-close-app aria-label="返回">' + SVG.back + '</div><div class="ft-title" id="ftTitle">FaceTime</div>' +
        '<div class="ft-head-actions" id="ftHeadActions"><div class="ft-pill-btn" id="ftBtnEdit">编辑</div>' +
          '<div class="ft-icon-btn" id="ftBtnFilter" aria-label="筛选">' + SVG.filter + '<span class="ft-filter-badge" id="ftFilterBadge"></span>' +
            '<select class="ft-filter-select" id="ftFilterSelect" aria-label="筛选通话"><option value="all">全部通话</option><option value="missed">未接来电</option><option value="answered">已接通话</option></select></div>' +
          '<div class="ft-icon-btn is-disabled" id="ftBtnDel" style="display:none;" aria-label="删除">' + SVG.trash + '</div>' +
          '<div class="ft-icon-btn" id="ftBtnDone" style="display:none;" aria-label="完成">' + SVG.check + '</div></div></div>' +
      '<div class="ft-body" id="ftBody"><div class="ft-view active" id="ftViewRecents"></div><div class="ft-view" id="ftViewContacts"></div>' +
        '<div class="ft-view" id="ftViewSearch"><div class="ft-search-card">' + SVG.search +
          '<input type="text" class="ft-search-input" id="ftSearchInput" placeholder="搜索联络人或视讯记录" ' + NO_AUTO + '>' +
          '<div class="ft-search-clear" id="ftSearchClear">' + SVG.close + '</div></div><div id="ftSearchResults"></div></div></div>' +
      '<div class="ft-bottom-wrap"><div class="lg-bottom-bar ft-tab-bar" id="ftTabBar"><div class="ft-tab-indicator"></div>' +
          '<div class="ft-tab active" data-tab="recents">' + SVG.video + '<span>视讯</span><span class="ft-tab-badge" id="ftTabBadge"></span></div>' +
          '<div class="ft-tab" data-tab="contacts">' + SVG.contacts + '<span>联络人</span></div></div>' +
        '<div class="lg-bottom-bar ft-search-fab" id="ftSearchFab" data-tab="search" aria-label="搜索">' + SVG.search + '</div></div>' +
      '<div class="ft-call-layer" id="ftCallLayer"><div class="ft-remote-bg" id="ftRemoteBg"></div>' +
        '<div class="ft-remote-fallback" id="ftRemoteFallback"><div class="ft-remote-fallback-circle" id="ftRemoteAvatar"></div></div>' +
        '<div class="ft-call-top"><div class="ft-call-name" id="ftCallName"></div><div class="ft-call-status" id="ftCallStatus">正在呼叫...</div></div>' +
        '<div class="ft-pip" id="ftPip"><img class="ft-pip-img" id="ftPipImg" alt="我的画面"><div class="ft-pip-off">' + SVG.videoOff + '<span>已关闭</span></div><span class="ft-pip-tag">我</span></div>' +
        '<div class="ft-stage-overlay"><div class="ft-scene-pill" id="ftScenePill"></div><div class="ft-subtitle-box" id="ftSubtitleBox">正在连接视讯...</div></div>' +
        '<div class="ft-call-input-bar" id="ftCallInputBar"><input type="text" class="ft-call-input" id="ftCallInput" placeholder="说点什么..." ' + NO_AUTO + '><div class="ft-call-send" id="ftCallSend">发送</div></div>' +
        '<div class="ft-call-controls">' +
          '<div class="ft-ctrl-btn" id="ftCtrlCam"><div class="ft-ctrl-circle">' + SVG.video + '</div><span class="ft-ctrl-label">摄像头</span></div>' +
          '<div class="ft-ctrl-btn" id="ftCtrlMute"><div class="ft-ctrl-circle">' + SVG.mic + '</div><span class="ft-ctrl-label">静音</span></div>' +
          '<div class="ft-ctrl-btn" id="ftCtrlFlip"><div class="ft-ctrl-circle">' + SVG.flip + '</div><span class="ft-ctrl-label">翻转</span></div>' +
          '<div class="ft-ctrl-btn" id="ftCtrlSnap"><div class="ft-ctrl-circle">' + SVG.snap + '</div><span class="ft-ctrl-label">抓拍</span></div>' +
          '<div class="ft-ctrl-btn" id="ftCtrlKb"><div class="ft-ctrl-circle">' + SVG.keyboard + '</div><span class="ft-ctrl-label">输入</span></div>' +
          '<div class="ft-ctrl-btn is-hangup" id="ftCtrlHangup"><div class="ft-ctrl-circle">' + SVG.hangup + '</div><span class="ft-ctrl-label">挂断</span></div></div>' +
        '<div class="ft-shutter-flash" id="ftShutterFlash"></div></div>' +
      '<div class="ft-modal" id="ftDetailModal"><div class="ft-sheet"><div class="ft-sheet-head"><div class="ft-sheet-title" id="ftDetailTitle">视讯详情</div></div><div class="ft-sheet-body" id="ftDetailBody"></div><div class="ft-sheet-btns"><div class="ft-btn" id="ftDetailClose">关闭</div><div class="ft-btn danger" id="ftDetailDel">删除</div><div class="ft-btn primary" id="ftDetailCall">回拨</div></div></div></div>' +
      '<div class="ft-modal" id="ftSceneModal"><div class="ft-sheet"><div class="ft-sheet-head"><div class="ft-sheet-title">切换镜头画面</div></div><div class="ft-sheet-body"><div class="ft-sheet-card"><textarea class="ft-sheet-input" id="ftSceneInput" rows="3" placeholder="描述切换镜头给对方看的画面（如：窗外晚霞、桌上的咖啡）" ' + NO_AUTO + '></textarea></div><div class="ft-btn" id="ftScenePickImg">从相册选择照片</div><div id="ftScenePreviewWrap" style="display:none;text-align:center;"><img id="ftScenePreview" style="max-height:140px;border-radius:12px;object-fit:cover;" alt="画面预览"></div></div><div class="ft-sheet-btns"><div class="ft-btn" id="ftSceneCancel">取消</div><div class="ft-btn primary" id="ftSceneSend">发送画面</div></div></div></div>' +
      '<div class="ft-modal" id="ftSnapModal"><div class="ft-sheet"><div class="ft-sheet-head"><div class="ft-sheet-title">抓拍快照</div></div><div class="ft-sheet-body" id="ftSnapBody"></div><div class="ft-sheet-btns"><div class="ft-btn" id="ftSnapClose">关闭</div><div class="ft-btn primary" id="ftSnapShare">保存 / 分享</div></div></div></div>' +
      '<div class="ft-modal" id="ftAlertModal"><div class="ft-sheet"><div class="ft-sheet-head"><div class="ft-sheet-title">尚未配置 API</div></div><div class="ft-sheet-body"><div class="ft-sheet-card" style="line-height:1.6;">发起 FaceTime 视讯前，请先在「API」中填写语言模型接口地址、密钥与模型名称。</div></div><div class="ft-sheet-btns"><div class="ft-btn" id="ftAlertClose">取消</div><div class="ft-btn primary" id="ftAlertGoApi">去配置</div></div></div></div>' +
      '<div class="ft-toast" id="ftToast"></div><input type="file" id="ftSceneFile" accept="image/*" style="display:none;"></div>';

  var $ = function (id) { return document.getElementById(id); };
  var shell = $('ftShell'), titleEl = $('ftTitle'), headActions = $('ftHeadActions');
  var btnEdit = $('ftBtnEdit'), btnFilter = $('ftBtnFilter'), filterSelect = $('ftFilterSelect');
  var filterBadge = $('ftFilterBadge'), tabBadge = $('ftTabBadge'), btnDel = $('ftBtnDel'), btnDone = $('ftBtnDone');
  var bodyEl = $('ftBody'), viewRecents = $('ftViewRecents'), viewContacts = $('ftViewContacts'), viewSearch = $('ftViewSearch');
  var searchInput = $('ftSearchInput'), searchClear = $('ftSearchClear'), searchResults = $('ftSearchResults');
  var tabBar = $('ftTabBar'), searchFab = $('ftSearchFab'), toastEl = $('ftToast');
  var callLayer = $('ftCallLayer'), remoteBg = $('ftRemoteBg'), remoteFallback = $('ftRemoteFallback'), remoteAvatar = $('ftRemoteAvatar');
  var callNameEl = $('ftCallName'), callStatusEl = $('ftCallStatus'), pipEl = $('ftPip'), pipImg = $('ftPipImg');
  var scenePill = $('ftScenePill'), subtitleBox = $('ftSubtitleBox'), callInputBar = $('ftCallInputBar'), callInput = $('ftCallInput');
  var ctrlCam = $('ftCtrlCam'), ctrlMute = $('ftCtrlMute'), ctrlFlip = $('ftCtrlFlip'), ctrlSnap = $('ftCtrlSnap'), ctrlKb = $('ftCtrlKb'), ctrlHangup = $('ftCtrlHangup');
  var shutterFlash = $('ftShutterFlash'), detailModal = $('ftDetailModal'), detailTitle = $('ftDetailTitle'), detailBody = $('ftDetailBody');
  var sceneModal = $('ftSceneModal'), sceneInput = $('ftSceneInput'), sceneFile = $('ftSceneFile'), scenePreviewWrap = $('ftScenePreviewWrap'), scenePreview = $('ftScenePreview');
  var snapModal = $('ftSnapModal'), snapBody = $('ftSnapBody'), alertModal = $('ftAlertModal');

  var activeTab = 'recents', filterMode = 'all', isEditing = false, selectedIds = {}, portraitCache = {};
  var activeDetailId = '', activeSnapData = null, pendingSceneImg = '', toastTimer = null;
  var callSessionId = 0, activeCall = null, callAbort = null, callTimer = null, currentAudio = null;

  var PRESS_SEL = '.ft-back, .ft-pill-btn, .ft-icon-btn, .ft-poster-card, .ft-poster-call-btn, .ft-contact-row, .ft-contact-call-btn, .ft-tab, .ft-search-fab, .ft-empty-btn, .ft-ctrl-btn, .ft-call-send, .ft-btn, .ft-snap-thumb, .ft-search-clear';
  var pressedEl = null, px = 0, py = 0;
  function clearPressed() { if (pressedEl) { pressedEl.classList.remove('is-pressed'); pressedEl = null; } }
  root.addEventListener('touchstart', function (e) {
    var t = e.touches && e.touches[0], el = e.target && e.target.closest ? e.target.closest(PRESS_SEL) : null;
    if (!el || !t) return;
    clearPressed(); pressedEl = el; px = t.clientX; py = t.clientY; pressedEl.classList.add('is-pressed');
  }, { passive: true });
  root.addEventListener('touchmove', function (e) {
    if (!pressedEl) return;
    var t = e.touches && e.touches[0];
    if (t && (Math.abs(t.clientX - px) > 10 || Math.abs(t.clientY - py) > 10)) clearPressed();
  }, { passive: true });
  root.addEventListener('touchend', function () { setTimeout(clearPressed, 70); }, { passive: true });
  root.addEventListener('touchcancel', clearPressed, { passive: true });

  function showToast(msg) {
    if (!toastEl || !msg) return;
    toastEl.textContent = msg; toastEl.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2200);
  }

  function syncViewportModals() {
    var vv = window.visualViewport;
    if (!vv) return;
    var kbOpen = (window.innerHeight - vv.height) > 120;
    if (sceneModal.classList.contains('open')) {
      sceneModal.classList.toggle('is-kb-open', kbOpen);
      sceneModal.style.height = kbOpen ? (vv.height + 'px') : '';
      sceneModal.style.top = kbOpen ? (vv.offsetTop + 'px') : '';
    }
    if (callLayer.classList.contains('open')) {
      callLayer.style.height = kbOpen ? (vv.height + 'px') : '';
      callLayer.style.top = kbOpen ? (vv.offsetTop + 'px') : '';
    }
  }
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', syncViewportModals);
    window.visualViewport.addEventListener('scroll', syncViewportModals);
  }

  function syncBadges() {
    var missed = loadRecords().filter(function (r) { return r && r.status === 'missed'; }).length;
    var txt = missed > 99 ? '99+' : String(missed);
    tabBadge.textContent = txt; tabBadge.classList.toggle('show', missed > 0);
    filterBadge.textContent = txt; filterBadge.classList.toggle('show', missed > 0);
  }
  function setEditMode(on) {
    isEditing = !!on; selectedIds = {};
    shell.classList.toggle('is-editing', isEditing);
    btnEdit.style.display = isEditing ? 'none' : ''; btnFilter.style.display = isEditing ? 'none' : '';
    btnDel.style.display = isEditing ? '' : 'none'; btnDone.style.display = isEditing ? '' : 'none';
    btnDel.classList.add('is-disabled');
    renderRecents();
  }
  function switchTab(tab) {
    if (isEditing && tab !== 'recents') setEditMode(false);
    activeTab = tab;
    titleEl.textContent = tab === 'recents' ? 'FaceTime' : (tab === 'contacts' ? '联络人' : '搜索');
    headActions.style.display = tab === 'recents' ? 'flex' : 'none';
    viewRecents.classList.toggle('active', tab === 'recents');
    viewContacts.classList.toggle('active', tab === 'contacts');
    viewSearch.classList.toggle('active', tab === 'search');
    tabBar.classList.toggle('is-contacts', tab === 'contacts');
    tabBar.classList.toggle('is-search', tab === 'search');
    tabBar.querySelectorAll('.ft-tab').forEach(function (t) { t.classList.toggle('active', t.getAttribute('data-tab') === tab); });
    searchFab.classList.toggle('active', tab === 'search');
    if (bodyEl) bodyEl.scrollTop = 0;
    if (tab === 'recents') renderRecents();
    else if (tab === 'contacts') renderContacts();
    else { renderSearchResults(); setTimeout(function () { searchInput.focus(); }, 120); }
  }

  function applyCardPortrait(cardEl, url) {
    if (!url || !cardEl || !cardEl.isConnected) return;
    cardEl.classList.add('has-portrait');
    var bg = cardEl.querySelector('.ft-poster-bg'), av = cardEl.querySelector('.ft-poster-center');
    if (bg) bg.style.backgroundImage = 'url("' + url + '")';
    if (av) av.style.visibility = 'hidden';
  }
  function hydratePortrait(charId, cardEl) {
    if (!charId || !cardEl) return;
    if (portraitCache[charId] !== undefined) { applyCardPortrait(cardEl, portraitCache[charId]); return; }
    getCharPortraitAsync(charId).then(function (url) { portraitCache[charId] = url || ''; applyCardPortrait(cardEl, url); });
  }

  function renderRecents() {
    syncBadges();
    var list = loadRecords().filter(function (r) {
      if (filterMode === 'missed') return r.status === 'missed';
      if (filterMode === 'answered') return r.status !== 'missed';
      return true;
    });
    if (!list.length) {
      viewRecents.innerHTML =
        '<div class="ft-empty"><div class="ft-empty-icon">' + SVG.video + '</div>' +
          '<div class="ft-empty-title">' + (filterMode === 'missed' ? '暂无未接视讯' : '暂无视讯记录') + '</div>' +
          '<div class="ft-empty-desc">前往联络人选择角色，即可发起实时 FaceTime 视频通话。</div>' +
          '<div class="ft-empty-btn" id="ftEmptyGoContacts">前往联络人</div></div>';
      var goBtn = $('ftEmptyGoContacts');
      if (goBtn) goBtn.addEventListener('click', function () { switchTab('contacts'); });
      return;
    }
    viewRecents.innerHTML = '<div class="ft-poster-grid">' + list.map(function (r) {
      var c = getCharById(r.charId), name = getCharName(c, r.charName), av = getCharAvatar(c);
      var missed = r.status === 'missed', arrow = r.direction === 'incoming' ? '↙' : '↗';
      var typeTxt = missed ? '未接视讯' : ('视频 · ' + fmtDuration(r.duration));
      return '<div class="ft-poster-card' + (missed ? ' is-missed' : '') + '" data-rec-id="' + esc(r.id) + '" data-char-id="' + esc(r.charId) + '">' +
        '<div class="ft-poster-bg"></div><div class="ft-poster-top"><div class="ft-poster-name">' + esc(name) + '</div>' +
          '<div class="ft-check-circle' + (selectedIds[r.id] ? ' is-selected' : '') + '">' + SVG.check + '</div></div>' +
        '<div class="ft-poster-center"><div class="ft-poster-avatar">' + (av ? '<img src="' + esc(av) + '" alt="">' : esc(name.slice(0, 1))) + '</div></div>' +
        '<div class="ft-poster-bottom"><div class="ft-poster-meta"><div class="ft-poster-type">' + arrow + ' ' + esc(typeTxt) + '</div><div class="ft-poster-date">' + esc(fmtDate(r.at)) + '</div></div>' +
          '<div class="ft-poster-call-btn" data-dial-char="' + esc(r.charId) + '" aria-label="发起视讯">' + SVG.video + '</div></div></div>';
    }).join('') + '</div>';
    viewRecents.querySelectorAll('.ft-poster-card').forEach(function (card) { hydratePortrait(card.getAttribute('data-char-id'), card); });
  }

  function renderContacts() {
    var chars = getChars();
    if (!chars.length) {
      viewContacts.innerHTML = '<div class="ft-empty"><div class="ft-empty-icon">' + SVG.contacts + '</div><div class="ft-empty-title">暂无联络人</div><div class="ft-empty-desc">请先在「档案」中添加角色，即可在此发起视频通话。</div></div>';
      return;
    }
    viewContacts.innerHTML = '<div class="ft-list-card">' + chars.map(function (c) {
      var name = getCharName(c), av = getCharAvatar(c);
      var sub = String(c.persona || c.bio || c.setting || '点击发起 FaceTime 视频通话').replace(/\s+/g, ' ').slice(0, 28);
      return '<div class="ft-contact-row" data-dial-char="' + esc(c.id) + '"><div class="ft-avatar">' + (av ? '<img src="' + esc(av) + '" alt="">' : esc(name.slice(0, 1))) + '</div>' +
        '<div class="ft-contact-info"><div class="ft-contact-name">' + esc(name) + '</div><div class="ft-contact-sub">' + esc(sub) + '</div></div>' +
        '<div class="ft-contact-call-btn" data-dial-char="' + esc(c.id) + '" aria-label="发起视讯">' + SVG.video + '</div></div>';
    }).join('') + '</div>';
  }

  function renderSearchResults() {
    var q = String(searchInput.value || '').trim().toLowerCase();
    searchClear.classList.toggle('show', !!q);
    var chars = getChars().filter(function (c) { return !q || getCharName(c).toLowerCase().indexOf(q) !== -1 || String(c.persona || c.bio || '').toLowerCase().indexOf(q) !== -1; });
    var recs = q ? loadRecords().filter(function (r) {
      var c = getCharById(r.charId);
      return getCharName(c, r.charName).toLowerCase().indexOf(q) !== -1 || (r.transcript || []).some(function (t) { return String(t.text || '').toLowerCase().indexOf(q) !== -1; });
    }) : [];
    var html = '';
    if (chars.length) {
      html += '<div class="ft-sec-label">联络人</div><div class="ft-list-card">' + chars.slice(0, 20).map(function (c) {
        var name = getCharName(c), av = getCharAvatar(c);
        return '<div class="ft-contact-row" data-dial-char="' + esc(c.id) + '"><div class="ft-avatar">' + (av ? '<img src="' + esc(av) + '" alt="">' : esc(name.slice(0, 1))) + '</div>' +
          '<div class="ft-contact-info"><div class="ft-contact-name">' + esc(name) + '</div><div class="ft-contact-sub">发起视频通话</div></div>' +
          '<div class="ft-contact-call-btn" data-dial-char="' + esc(c.id) + '">' + SVG.video + '</div></div>';
      }).join('') + '</div>';
    }
    if (recs.length) {
      html += '<div class="ft-sec-label">视讯记录</div><div class="ft-list-card">' + recs.slice(0, 20).map(function (r) {
        var c = getCharById(r.charId), name = getCharName(c, r.charName), av = getCharAvatar(c);
        return '<div class="ft-contact-row" data-open-rec="' + esc(r.id) + '"><div class="ft-avatar">' + (av ? '<img src="' + esc(av) + '" alt="">' : esc(name.slice(0, 1))) + '</div>' +
          '<div class="ft-contact-info"><div class="ft-contact-name">' + esc(name) + '</div><div class="ft-contact-sub">' + esc(fmtDate(r.at) + ' · ' + (r.status === 'missed' ? '未接' : fmtDuration(r.duration))) + '</div></div></div>';
      }).join('') + '</div>';
    }
    searchResults.innerHTML = html || '<div class="ft-empty"><div class="ft-empty-title">未找到匹配结果</div><div class="ft-empty-desc">尝试更换关键词重新搜索。</div></div>';
  }

  function stopAudio() { if (currentAudio) { try { currentAudio.pause(); currentAudio.src = ''; } catch (e) {} currentAudio = null; } }
  function playAudioDataUrl(dataUrl, sid) {
    if (!dataUrl || sid !== callSessionId || !activeCall || activeCall.muted) return;
    stopAudio();
    try { currentAudio = new Audio(dataUrl); currentAudio.play().catch(function () {}); } catch (e) {}
  }

  function startCall(charId, opts) {
    opts = opts || {};
    if (!window.PhoneChatAI || typeof window.PhoneChatAI.hasLlmConfig !== 'function' || !window.PhoneChatAI.hasLlmConfig()) {
      alertModal.classList.add('open'); return;
    }
    var c = getCharById(charId);
    if (!c) { showToast('未找到该联络人'); return; }
    if (!root.classList.contains('open')) root.classList.add('open');

    callSessionId++;
    var sid = callSessionId;
    if (callAbort) { try { callAbort.abort(); } catch (e) {} }
    callAbort = new AbortController();
    stopAudio();
    if (callTimer) { clearInterval(callTimer); callTimer = null; }

    var charName = getCharName(c), av = getCharAvatar(c);
    activeCall = {
      id: 'ft_' + Date.now(), charId: c.id, charName: charName,
      direction: opts.direction === 'incoming' ? 'incoming' : 'outgoing',
      startedAt: Date.now(), answered: false, seconds: 0, cameraOn: true, muted: false, busy: false,
      remoteImg: av || '', lastScene: '', lastSpeech: '', history: [], transcript: [], snapshots: []
    };

    callNameEl.textContent = charName;
    callStatusEl.textContent = activeCall.direction === 'incoming' ? '正在接通...' : '正在呼叫...';
    scenePill.textContent = ''; scenePill.classList.remove('show');
    subtitleBox.textContent = '正在等待对方接通...';
    callInputBar.classList.remove('open'); callInput.value = '';
    ctrlCam.classList.remove('is-active'); ctrlMute.classList.remove('is-active'); ctrlKb.classList.remove('is-active');
    ctrlCam.querySelector('.ft-ctrl-circle').innerHTML = SVG.video;
    ctrlMute.querySelector('.ft-ctrl-circle').innerHTML = SVG.mic;

    remoteBg.style.backgroundImage = ''; remoteFallback.style.display = 'flex';
    remoteAvatar.innerHTML = av ? '<img src="' + esc(av) + '" alt="">' : esc(charName.slice(0, 1));
    getCharPortraitAsync(c.id).then(function (url) {
      if (sid !== callSessionId || !activeCall || !url) return;
      activeCall.remoteImg = url; remoteBg.style.backgroundImage = 'url("' + url + '")'; remoteFallback.style.display = 'none';
    });

    var uAv = getUserAvatar();
    pipEl.classList.remove('is-cam-off'); pipEl.style.left = ''; pipEl.style.top = ''; pipEl.style.right = '';
    if (uAv) { pipImg.src = uAv; pipImg.style.display = 'block'; } else { pipImg.removeAttribute('src'); pipImg.style.display = 'none'; }

    callLayer.classList.add('open');
    triggerFaceTimeTurn({ isOpening: true });
  }

  function startCallTimer(sid) {
    if (callTimer || !activeCall || sid !== callSessionId) return;
    activeCall.answered = true; callStatusEl.textContent = '00:00';
    callTimer = setInterval(function () {
      if (!activeCall || sid !== callSessionId) { clearInterval(callTimer); callTimer = null; return; }
      activeCall.seconds++; callStatusEl.textContent = fmtDuration(activeCall.seconds);
    }, 1000);
  }

  function triggerFaceTimeTurn(turnOpts) {
    if (!activeCall || activeCall.busy) return;
    var sid = callSessionId;
    activeCall.busy = true;
    if (!turnOpts.isOpening) subtitleBox.textContent = '对方正在回应...';

    window.PhoneChatAI.requestFaceTimeReply({
      charId: activeCall.charId, direction: activeCall.direction, isOpening: !!turnOpts.isOpening,
      cameraOn: activeCall.cameraOn, flippedScene: turnOpts.flippedScene || '',
      sceneImageDataUrl: turnOpts.sceneImageDataUrl || '', history: activeCall.history,
      signal: callAbort ? callAbort.signal : undefined
    }).then(function (res) {
      if (!activeCall || sid !== callSessionId) return;
      activeCall.busy = false;
      startCallTimer(sid);
      var scene = (res && res.scene) || '', speech = (res && res.speech) || '';
      activeCall.lastScene = scene; activeCall.lastSpeech = speech;
      if (scene) { scenePill.textContent = '镜头里 · ' + scene; scenePill.classList.add('show'); }
      else scenePill.classList.remove('show');
      subtitleBox.textContent = speech || '（对方看着镜头笑了笑）';
      activeCall.history.push({ role: 'assistant', content: speech });
      activeCall.transcript.push({ role: 'char', scene: scene, text: speech, at: Date.now() });
      if (speech && !activeCall.muted && window.PhoneChatAI.synthesizeTTS) {
        window.PhoneChatAI.synthesizeTTS(speech, null, {
          useGlobalVoice: true, source: 'FaceTime 语音合成', signal: callAbort ? callAbort.signal : undefined
        }).then(function (audioUrl) { playAudioDataUrl(audioUrl, sid); });
      }
    }).catch(function (err) {
      if (!activeCall || sid !== callSessionId) return;
      activeCall.busy = false;
      if (err && err.name === 'AbortError' && !err.timedOut) return;
      var msg = window.PhoneChatAI.formatApiError ? window.PhoneChatAI.formatApiError(err, !!(err && err.timedOut)) : '连接失败，请稍后重试';
      subtitleBox.textContent = msg; showToast(msg);
    });
  }

  function sendUserLine(text, extraOpts) {
    if (!activeCall) return;
    var clean = String(text || '').trim();
    if (!clean && !(extraOpts && extraOpts.sceneImageDataUrl)) return;
    if (activeCall.busy) { showToast('请等待对方说完'); return; }
    var content = clean || '（向你展示了当前镜头画面）';
    activeCall.history.push({ role: 'user', content: content });
    activeCall.transcript.push({ role: 'me', text: content, at: Date.now() });
    callInput.value = '';
    triggerFaceTimeTurn(Object.assign({ isOpening: false }, extraOpts || {}));
  }

  function endActiveCall() {
    if (!activeCall) return;
    callSessionId++;
    if (callAbort) { try { callAbort.abort(); } catch (e) {} callAbort = null; }
    if (callTimer) { clearInterval(callTimer); callTimer = null; }
    stopAudio();
    var list = loadRecords();
    list.unshift({
      id: activeCall.id, charId: activeCall.charId, charName: activeCall.charName,
      direction: activeCall.direction, status: activeCall.answered ? 'answered' : 'missed',
      duration: activeCall.seconds, at: activeCall.startedAt,
      transcript: activeCall.transcript.slice(-60), snapshots: activeCall.snapshots.slice(0, 12)
    });
    saveRecords(list);
    activeCall = null;
    callLayer.classList.remove('open'); callLayer.style.height = ''; callLayer.style.top = '';
    callInputBar.classList.remove('open'); closeSceneModal(); renderRecents();
  }

  function captureSnapshot() {
    if (!activeCall) return;
    shutterFlash.classList.add('flash');
    setTimeout(function () { shutterFlash.classList.remove('flash'); }, 180);
    var snapId = 'ft_snap_' + Date.now();
    if (activeCall.remoteImg && window.PhoneDB && window.PhoneDB.set) window.PhoneDB.set(snapId, activeCall.remoteImg);
    activeCall.snapshots.unshift({
      id: snapId, at: Date.now(), scene: activeCall.lastScene || '',
      speech: activeCall.lastSpeech || subtitleBox.textContent || '',
      charName: activeCall.charName, dbKey: activeCall.remoteImg ? snapId : ''
    });
    showToast('已抓拍至本次视讯记录');
  }

  (function bindPipDrag() {
    var dragging = false, sx = 0, sy = 0, ox = 0, oy = 0;
    pipEl.addEventListener('touchstart', function (e) {
      if (!e.touches || e.touches.length !== 1) return;
      e.stopPropagation();
      var r = pipEl.getBoundingClientRect(), cr = callLayer.getBoundingClientRect();
      dragging = true; sx = e.touches[0].clientX; sy = e.touches[0].clientY;
      ox = r.left - cr.left; oy = r.top - cr.top;
      pipEl.classList.add('is-dragging'); pipEl.style.right = 'auto';
      pipEl.style.left = ox + 'px'; pipEl.style.top = oy + 'px';
    }, { passive: true });
    pipEl.addEventListener('touchmove', function (e) {
      if (!dragging || !e.touches || e.touches.length !== 1) return;
      if (e.cancelable) e.preventDefault();
      var cr = callLayer.getBoundingClientRect();
      pipEl.style.left = Math.max(12, Math.min(cr.width - pipEl.offsetWidth - 12, ox + (e.touches[0].clientX - sx))) + 'px';
      pipEl.style.top = Math.max(54, Math.min(cr.height - pipEl.offsetHeight - 130, oy + (e.touches[0].clientY - sy))) + 'px';
    }, { passive: false });
    pipEl.addEventListener('touchend', function () {
      if (!dragging) return;
      dragging = false; pipEl.classList.remove('is-dragging');
      var cr = callLayer.getBoundingClientRect(), curX = parseFloat(pipEl.style.left) || 16, curY = parseFloat(pipEl.style.top) || 64;
      pipEl.style.left = ((curX + pipEl.offsetWidth / 2 < cr.width / 2) ? 16 : (cr.width - pipEl.offsetWidth - 16)) + 'px';
      pipEl.style.top = ((curY + pipEl.offsetHeight / 2 < cr.height * 0.45) ? 68 : Math.max(68, cr.height - pipEl.offsetHeight - 230)) + 'px';
    }, { passive: true });
  })();

  function openDetailModal(recId) {
    var rec = loadRecords().find(function (r) { return r.id === recId; });
    if (!rec) return;
    activeDetailId = rec.id;
    detailTitle.textContent = getCharName(getCharById(rec.charId), rec.charName);
    var html = '<div class="ft-sheet-card"><div style="font-weight:600;">' + esc(rec.status === 'missed' ? '未接视讯' : ('已接通 · ' + fmtDuration(rec.duration))) + '</div><div style="margin-top:4px;font-size:13px;color:var(--ft-sub);">' + esc(fmtDate(rec.at)) + '</div></div>';
    if (rec.snapshots && rec.snapshots.length) {
      html += '<div class="ft-sheet-card"><div style="font-weight:600;margin-bottom:8px;">抓拍快照（' + rec.snapshots.length + '）</div><div class="ft-snap-strip">' +
        rec.snapshots.map(function (s, i) { return '<div class="ft-snap-thumb" data-snap-idx="' + i + '"><img id="ftSnapThumb_' + i + '" alt="快照"></div>'; }).join('') + '</div></div>';
    }
    html += (rec.transcript && rec.transcript.length)
      ? '<div class="ft-sheet-card">' + rec.transcript.map(function (t) {
          return '<div class="ft-log-item"><div class="ft-log-role">' + (t.role === 'me' ? '我' : esc(detailTitle.textContent)) + '</div>' +
            (t.scene ? '<div class="ft-log-scene">镜头：' + esc(t.scene) + '</div>' : '') + '<div>' + esc(t.text) + '</div></div>';
        }).join('') + '</div>'
      : '<div class="ft-sheet-card" style="color:var(--ft-sub);text-align:center;">本次视讯暂无对话记录</div>';
    detailBody.innerHTML = html; detailModal.classList.add('open');
    (rec.snapshots || []).forEach(function (s, i) {
      if (s.dbKey && window.PhoneDB) window.PhoneDB.get(s.dbKey).then(function (u) { var el = $('ftSnapThumb_' + i); if (el && u) el.src = u; });
    });
  }

  function closeSceneModal() {
    sceneModal.classList.remove('open', 'is-kb-open'); sceneModal.style.height = ''; sceneModal.style.top = '';
    sceneInput.value = ''; pendingSceneImg = ''; scenePreviewWrap.style.display = 'none'; scenePreview.removeAttribute('src');
  }
  function compressSceneImage(file) {
    return new Promise(function (resolve) {
      var objUrl = URL.createObjectURL(file), img = new Image();
      img.onerror = function () { URL.revokeObjectURL(objUrl); resolve(''); };
      img.onload = function () {
        URL.revokeObjectURL(objUrl);
        var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height, r = Math.min(720 / w, 720 / h, 1);
        var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * r)); c.height = Math.max(1, Math.round(h * r));
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        try { resolve(c.toDataURL('image/jpeg', 0.82)); } catch (e) { resolve(''); }
      };
      img.src = objUrl;
    });
  }

  tabBar.addEventListener('click', function (e) { var tab = e.target.closest('.ft-tab'); if (tab) switchTab(tab.getAttribute('data-tab')); });
  searchFab.addEventListener('click', function () { switchTab('search'); });
  btnEdit.addEventListener('click', function () { setEditMode(true); });
  btnDone.addEventListener('click', function () { setEditMode(false); });
  filterSelect.addEventListener('change', function () { filterMode = this.value || 'all'; renderRecents(); });
  btnDel.addEventListener('click', function () {
    var keys = Object.keys(selectedIds).filter(function (k) { return selectedIds[k]; });
    if (!keys.length) return;
    var all = loadRecords();
    cleanupRecordSnapshots(all.filter(function (r) { return selectedIds[r.id]; }));
    saveRecords(all.filter(function (r) { return !selectedIds[r.id]; }));
    setEditMode(false); showToast('已删除 ' + keys.length + ' 条记录');
  });
  viewRecents.addEventListener('click', function (e) {
    var dialBtn = e.target.closest('[data-dial-char]'), card = e.target.closest('.ft-poster-card');
    if (!card) return;
    var recId = card.getAttribute('data-rec-id');
    if (isEditing) {
      selectedIds[recId] = !selectedIds[recId];
      var ck = card.querySelector('.ft-check-circle'); if (ck) ck.classList.toggle('is-selected', !!selectedIds[recId]);
      btnDel.classList.toggle('is-disabled', !Object.keys(selectedIds).some(function (k) { return selectedIds[k]; }));
      return;
    }
    if (dialBtn) { e.stopPropagation(); startCall(dialBtn.getAttribute('data-dial-char')); return; }
    openDetailModal(recId);
  });
  viewContacts.addEventListener('click', function (e) { var el = e.target.closest('[data-dial-char]'); if (el) startCall(el.getAttribute('data-dial-char')); });
  searchInput.addEventListener('input', renderSearchResults);
  searchClear.addEventListener('click', function () { searchInput.value = ''; renderSearchResults(); searchInput.focus(); });
  searchResults.addEventListener('click', function (e) {
    var dial = e.target.closest('[data-dial-char]'), rec = e.target.closest('[data-open-rec]');
    if (dial) startCall(dial.getAttribute('data-dial-char')); else if (rec) openDetailModal(rec.getAttribute('data-open-rec'));
  });

  ctrlCam.addEventListener('click', function () {
    if (!activeCall) return;
    activeCall.cameraOn = !activeCall.cameraOn;
    ctrlCam.classList.toggle('is-active', !activeCall.cameraOn);
    ctrlCam.querySelector('.ft-ctrl-circle').innerHTML = activeCall.cameraOn ? SVG.video : SVG.videoOff;
    pipEl.classList.toggle('is-cam-off', !activeCall.cameraOn);
    showToast(activeCall.cameraOn ? '已开启摄像头' : '已关闭摄像头');
  });
  ctrlMute.addEventListener('click', function () {
    if (!activeCall) return;
    activeCall.muted = !activeCall.muted;
    ctrlMute.classList.toggle('is-active', activeCall.muted);
    ctrlMute.querySelector('.ft-ctrl-circle').innerHTML = activeCall.muted ? SVG.micOff : SVG.mic;
    if (activeCall.muted) stopAudio();
    showToast(activeCall.muted ? '已静音' : '已取消静音');
  });
  ctrlFlip.addEventListener('click', function () { if (activeCall) { sceneModal.classList.add('open'); syncViewportModals(); } });
  ctrlSnap.addEventListener('click', captureSnapshot);
  ctrlKb.addEventListener('click', function () {
    var open = callInputBar.classList.toggle('open');
    ctrlKb.classList.toggle('is-active', open);
    if (open) setTimeout(function () { callInput.focus(); }, 60);
  });
  ctrlHangup.addEventListener('click', endActiveCall);
  $('ftCallSend').addEventListener('click', function () { sendUserLine(callInput.value); });
  callInput.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); sendUserLine(callInput.value); } });

  $('ftScenePickImg').addEventListener('click', function () { sceneFile.click(); });
  sceneFile.addEventListener('change', function () {
    var f = this.files && this.files[0];
    if (!f) return;
    compressSceneImage(f).then(function (u) { if (u) { pendingSceneImg = u; scenePreview.src = u; scenePreviewWrap.style.display = 'block'; } });
    this.value = '';
  });
  $('ftSceneCancel').addEventListener('click', closeSceneModal);
  sceneModal.addEventListener('click', function (e) { if (e.target === sceneModal) closeSceneModal(); });
  $('ftSceneSend').addEventListener('click', function () {
    var desc = sceneInput.value.trim();
    if (!desc && !pendingSceneImg) { showToast('请输入画面描述或选择照片'); return; }
    var img = pendingSceneImg; closeSceneModal();
    sendUserLine(desc ? ('[切换镜头] ' + desc) : '[切换镜头展示了一张画面]', { flippedScene: desc || '对方把镜头对准了一张照片', sceneImageDataUrl: img });
  });

  $('ftDetailClose').addEventListener('click', function () { detailModal.classList.remove('open'); });
  detailModal.addEventListener('click', function (e) { if (e.target === detailModal) detailModal.classList.remove('open'); });
  $('ftDetailDel').addEventListener('click', function () {
    if (!activeDetailId) return;
    var all = loadRecords();
    cleanupRecordSnapshots(all.filter(function (r) { return r.id === activeDetailId; }));
    saveRecords(all.filter(function (r) { return r.id !== activeDetailId; }));
    detailModal.classList.remove('open'); renderRecents(); showToast('已删除该条视讯记录');
  });
  $('ftDetailCall').addEventListener('click', function () {
    var rec = loadRecords().find(function (r) { return r.id === activeDetailId; });
    detailModal.classList.remove('open'); if (rec && rec.charId) startCall(rec.charId);
  });
  detailBody.addEventListener('click', function (e) {
    var thumb = e.target.closest('.ft-snap-thumb'); if (!thumb) return;
    var rec = loadRecords().find(function (r) { return r.id === activeDetailId; });
    var s = rec && rec.snapshots && rec.snapshots[parseInt(thumb.getAttribute('data-snap-idx'), 10)];
    if (!s) return;
    var showSnap = function (url) {
      activeSnapData = { url: url || '', item: s };
      snapBody.innerHTML =
        (url ? '<div class="ft-sheet-card" style="padding:8px;"><img src="' + esc(url) + '" style="width:100%;max-height:320px;object-fit:cover;border-radius:12px;display:block;" alt="抓拍"></div>' : '') +
        '<div class="ft-sheet-card">' + (s.scene ? '<div style="font-size:13px;color:var(--ft-sub);margin-bottom:4px;">镜头：' + esc(s.scene) + '</div>' : '') +
          '<div style="line-height:1.5;">' + esc(s.speech || '定格瞬间') + '</div><div style="margin-top:6px;font-size:12px;color:var(--ft-muted);">' + esc(s.charName + ' · ' + fmtDate(s.at)) + '</div></div>';
      snapModal.classList.add('open');
    };
    if (s.dbKey && window.PhoneDB) window.PhoneDB.get(s.dbKey).then(showSnap); else showSnap('');
  });
  $('ftSnapClose').addEventListener('click', function () { snapModal.classList.remove('open'); });
  snapModal.addEventListener('click', function (e) { if (e.target === snapModal) snapModal.classList.remove('open'); });
  $('ftSnapShare').addEventListener('click', function () {
    if (!activeSnapData || !activeSnapData.url) { showToast('当前快照无图片可保存'); return; }
    fetch(activeSnapData.url).then(function (r) { return r.blob(); }).then(function (blob) {
      var file = new File([blob], 'facetime-snapshot.png', { type: blob.type || 'image/png' });
      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file] }).catch(function () {}); return; }
      var a = document.createElement('a'); a.href = activeSnapData.url; a.download = 'facetime-snapshot.png'; document.body.appendChild(a); a.click(); document.body.removeChild(a);
    }).catch(function () { showToast('保存失败'); });
  });
  $('ftAlertClose').addEventListener('click', function () { alertModal.classList.remove('open'); });
  alertModal.addEventListener('click', function (e) { if (e.target === alertModal) alertModal.classList.remove('open'); });
  $('ftAlertGoApi').addEventListener('click', function () {
    alertModal.classList.remove('open'); root.classList.remove('open');
    var apiEl = document.getElementById('app-api'); if (apiEl && apiEl.children.length > 0) apiEl.classList.add('open');
  });

  new MutationObserver(function () {
    if (root.classList.contains('open')) {
      portraitCache = {};
      if (activeTab === 'recents') renderRecents(); else if (activeTab === 'contacts') renderContacts(); else renderSearchResults();
    } else if (activeCall) { endActiveCall(); }
  }).observe(root, { attributes: true, attributeFilter: ['class'] });

  window.PhoneFaceTime = { startCall: startCall, getRecords: loadRecords };
})();