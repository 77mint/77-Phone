/* =========================================================
   世界书 (apps/lorebook.js)
   - 底栏三分类：通用 (general)｜语音 (voice)｜生图 (image)
   - 适配 iOS visualViewport 键盘弹起，新建弹窗与词条编辑不被遮挡
   - 未上传封面自动随机分配 6 款内置极简书封并持久化
   - 支持导出 JSON & 导出内嵌数据的 PNG 书卡（导入同时支持 JSON / PNG）
   ========================================================= */
(function () {
  var root = document.getElementById('app-lorebook');
  if (!root) return;

  var BOOKS_KEY = 'phone_lorebooks_v1';
  var COVER_THEME_COUNT = 6;
  var COVER_PALETTES = [
    { bg1: '#f8f6f1', bg2: '#e7e2d8', fg: '#1c1b19' },
    { bg1: '#e7e8ec', bg2: '#cfd2da', fg: '#18191c' },
    { bg1: '#27282c', bg2: '#141518', fg: '#f2f1ed' },
    { bg1: '#efeae0', bg2: '#dcd4c4', fg: '#2b2620' },
    { bg1: '#dfe5ea', bg2: '#c8d2dc', fg: '#1d2630' },
    { bg1: '#3c3a37', bg2: '#242321', fg: '#f0ece4' }
  ];

  var activeCategory = 'general';
  var activeBookId = '';
  var editingCoverBookId = '';
  var tempNewCoverUrl = '';
  var coverMap = {};
  var openEntryIds = {};

  function getBooks() {
    try {
      var arr = JSON.parse(localStorage.getItem(BOOKS_KEY) || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  }
  function saveBooks(list) { try { localStorage.setItem(BOOKS_KEY, JSON.stringify(list)); } catch (e) {} }
  function pickRandomTheme() { return Math.floor(Math.random() * COVER_THEME_COUNT); }
  function getBookTheme(book) {
    if (book && typeof book.defaultCover === 'number') return ((book.defaultCover % COVER_THEME_COUNT) + COVER_THEME_COUNT) % COVER_THEME_COUNT;
    var s = String((book && book.id) || '0'), h = 0;
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % COVER_THEME_COUNT;
    return h;
  }
  function getBookCategory(book) { var c = book && book.category; return (c === 'voice' || c === 'image') ? c : 'general'; }
  function catLabel(cat) { return cat === 'voice' ? '语音' : (cat === 'image' ? '生图' : '通用'); }
  function catEnTag(cat) { return cat === 'voice' ? 'VOICE' : (cat === 'image' ? 'IMAGE' : 'GENERAL'); }
  function sceneLabel(sc) { return sc === 'online' ? '线上' : (sc === 'offline' ? '线下' : '通用'); }

  window.PhoneLorebook = {
    getBooks: getBooks,
    matchContext: function (text, options) {
      var opts = options || {}, charId = opts.charId || '', scene = opts.scene || 'all', wantCat = opts.category || 'general', haystack = String(text || '').toLowerCase();
      var books = getBooks().filter(function (b) {
        if (!b.enabled) return false;
        if (wantCat !== 'all' && getBookCategory(b) !== wantCat) return false;
        if ((b.scope || 'global') === 'local') {
          var ids = Array.isArray(b.charIds) ? b.charIds : [];
          if (!charId || ids.indexOf(charId) === -1) return false;
        }
        if (getBookCategory(b) === 'general') {
          var bScene = b.scene || 'all';
          if (bScene !== 'all' && scene !== 'all' && bScene !== scene) return false;
        }
        return true;
      });
      var matched = [];
      books.forEach(function (b) {
        (b.entries || []).forEach(function (e) {
          if (!e.enabled || !e.content) return;
          if (e.constant) { matched.push(e); return; }
          var keys = String(e.keys || '').split(/[,，\n]+/).map(function (k) { return k.trim().toLowerCase(); }).filter(Boolean);
          if (keys.some(function (k) { return haystack.indexOf(k) !== -1; })) matched.push(e);
        });
      });
      return matched;
    }
  };

  function escapeHtml(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function compressCover(file, cb) {
    var objUrl = URL.createObjectURL(file), img = new Image();
    img.onload = function () {
      URL.revokeObjectURL(objUrl);
      var maxSide = 420, w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
      if (w > maxSide || h > maxSide) {
        if (w >= h) { h = Math.round(h * maxSide / w); w = maxSide; }
        else { w = Math.round(w * maxSide / h); h = maxSide; }
      }
      var c = document.createElement('canvas'); c.width = w; c.height = h;
      c.getContext('2d').drawImage(img, 0, 0, w, h);
      cb(c.toDataURL('image/jpeg', 0.78));
    };
    img.onerror = function () { URL.revokeObjectURL(objUrl); cb(''); };
    img.src = objUrl;
  }

  var SVG_CLOSE = '<svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';
  var SVG_EXPORT = '<svg viewBox="0 0 24 24"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"></path><polyline points="16 6 12 2 8 6"></polyline><line x1="12" y1="2" x2="12" y2="15"></line></svg>';
  var SVG_IMPORT = '<svg viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>';
  var SVG_TAB_GEN = '<svg viewBox="0 0 24 24"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg>';
  var SVG_TAB_VOICE = '<svg viewBox="0 0 24 24"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z"></path><path d="M19 10v2a7 7 0 0 1-14 0v-2"></path><line x1="12" y1="19" x2="12" y2="22"></line></svg>';
  var SVG_TAB_IMG = '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="3"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg>';

  root.innerHTML =
    '<div class="lb-shell" id="lbShell">' +
      '<div class="lb-header">' +
        '<div class="lb-header-left">' +
          '<div class="mu-back-sm" data-close-app><svg viewBox="0 0 24 24"><polyline points="15 18 9 12 15 6"></polyline></svg></div>' +
          '<div class="lb-title">世界书</div>' +
        '</div>' +
        '<div class="lb-header-actions">' +
          '<div class="lb-pill-btn" id="lbImportBtn">' + SVG_IMPORT + '<span>导入</span></div>' +
          '<div class="lb-pill-btn" id="lbNewBookBtn"><svg viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg><span>新建</span></div>' +
        '</div>' +
      '</div>' +
      '<div class="lb-body"><div id="lbBookList"></div></div>' +
      '<div class="lb-bottom-bar" id="lbBottomBar">' +
        '<button type="button" class="lb-tab-btn active" data-lb-cat="general">' + SVG_TAB_GEN + '<span>通用</span></button>' +
        '<button type="button" class="lb-tab-btn" data-lb-cat="voice">' + SVG_TAB_VOICE + '<span>语音</span></button>' +
        '<button type="button" class="lb-tab-btn" data-lb-cat="image">' + SVG_TAB_IMG + '<span>生图</span></button>' +
      '</div>' +
      '<div class="lb-detail" id="lbDetail">' +
        '<div class="lb-detail-head">' +
          '<input type="text" class="lb-detail-title-input" id="lbDetailTitleInput" autocomplete="off" placeholder="世界书标题">' +
          '<div class="lb-detail-actions">' +
            '<div class="lb-icon-circle" id="lbExportBookBtn" title="导出">' + SVG_EXPORT +
              '<select class="lb-native-select-cover" id="lbExportSelect" aria-label="导出格式">' +
                '<option value="" selected disabled>选择导出格式</option>' +
                '<option value="json">导出 JSON（酒馆通用）</option>' +
                '<option value="png">导出 PNG 书卡</option>' +
              '</select>' +
            '</div>' +
            '<div class="lb-icon-circle" id="lbCloseDetail">' + SVG_CLOSE + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="lb-detail-body" id="lbDetailBody">' +
          '<div class="lb-meta-card" id="lbMetaCard"></div>' +
          '<div class="lb-add-entry-btn" id="lbAddEntryBtn"><svg viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg><span>添加词条</span></div>' +
          '<div class="lb-entry-list" id="lbEntryList"></div>' +
          '<div class="lb-book-del-wrap"><div class="lb-book-del-btn" id="lbDeleteBookBtn">删除这本世界书</div></div>' +
        '</div>' +
      '</div>' +
      '<div class="lb-modal" id="lbNewModal">' +
        '<div class="lb-dialog">' +
          '<div class="lb-dialog-close" id="lbCloseNewModal">' + SVG_CLOSE + '</div>' +
          '<div class="lb-dialog-title" id="lbNewDialogTitle">新建世界书</div>' +
          '<div class="lb-new-cover-wrap">' +
            '<div class="lb-new-cover-box" id="lbNewCoverBox"><svg viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg></div>' +
            '<div class="lb-new-cover-hint">不上传将自动随机分配书封</div>' +
          '</div>' +
          '<div class="lb-input-box"><input type="text" class="lb-input" id="lbNewBookName" autocomplete="off" placeholder="输入世界书标题"></div>' +
          '<div class="lb-primary-btn" id="lbCreateBookBtn">创建</div>' +
        '</div>' +
      '</div>' +
      '<div class="lb-toast" id="lbToast"></div>' +
      '<input type="file" id="lbInputImport" accept=".json,application/json,image/png,.png" style="display:none;">' +
      '<input type="file" id="lbInputCover" accept="image/*" style="display:none;">' +
      '<input type="file" id="lbInputNewCover" accept="image/*" style="display:none;">' +
    '</div>';

  // iOS visualViewport 键盘高度适配（不遮挡弹窗和词条输入框）
  function syncKbViewport() {
    var shell = document.getElementById('lbShell'), detail = document.getElementById('lbDetail'), modal = document.getElementById('lbNewModal'), vv = window.visualViewport;
    if (!shell || !vv) return;
    var activeLayer = (modal && modal.classList.contains('open')) ? modal : ((detail && detail.classList.contains('open')) ? detail : null);
    if (!activeLayer) return;
    var kbOpen = (window.innerHeight - vv.height) > 80;
    if (kbOpen) {
      window.scrollTo(0, 0);
      var rect = shell.getBoundingClientRect();
      var scale = (rect.height && shell.offsetHeight) ? (rect.height / shell.offsetHeight) : 1;
      var availH = Math.max(220, (vv.height - Math.max(0, rect.top)) / scale);
      activeLayer.style.top = '0px';
      activeLayer.style.bottom = 'auto';
      activeLayer.style.height = availH + 'px';
      activeLayer.classList.add('is-kb-open');
    } else {
      [detail, modal].forEach(function (el) {
        if (!el) return;
        el.style.top = '0px'; el.style.bottom = '0px'; el.style.height = '';
        el.classList.remove('is-kb-open');
      });
    }
  }

  function keepFieldInView(field) {
    if (!field) return;
    setTimeout(function () {
      syncKbViewport();
      var sc = field.closest('#lbDetailBody');
      if (!sc) return;
      var sr = sc.getBoundingClientRect(), fr = field.getBoundingClientRect();
      if (fr.bottom > sr.bottom - 20) sc.scrollTop += (fr.bottom - sr.bottom + 36);
      else if (fr.top < sr.top + 14) sc.scrollTop -= (sr.top - fr.top + 20);
    }, 200);
  }

  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', syncKbViewport);
    window.visualViewport.addEventListener('scroll', syncKbViewport);
  }
  root.addEventListener('focusin', function (e) {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) keepFieldInView(e.target);
  });
  root.addEventListener('focusout', function () { setTimeout(syncKbViewport, 90); });

  (function bindTactile() {
    var sel = '.lb-pill-btn, .lb-book-item, .lb-tab-btn, .lb-icon-circle, .lb-add-entry-btn, .lb-seg-btn, .lb-mini-btn, .lb-primary-btn, .lb-book-del-btn';
    var pressed = null, sx = 0, sy = 0;
    root.addEventListener('touchstart', function (e) {
      var t = e.target.closest(sel); if (!t) return;
      pressed = t; if (e.touches[0]) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }
      t.classList.add('is-pressed');
    }, { passive: true });
    root.addEventListener('touchmove', function (e) {
      if (!pressed || !e.touches[0]) return;
      if (Math.hypot(e.touches[0].clientX - sx, e.touches[0].clientY - sy) > 10) { pressed.classList.remove('is-pressed'); pressed = null; }
    }, { passive: true });
    var clear = function () { if (pressed) { pressed.classList.remove('is-pressed'); pressed = null; } };
    root.addEventListener('touchend', clear, { passive: true });
    root.addEventListener('touchcancel', clear, { passive: true });
  })();

  var toastTimer = null;
  function showToast(msg) {
    var el = document.getElementById('lbToast');
    el.textContent = msg; el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 1800);
  }

  function renderBookList() {
    var books = getBooks().filter(function (b) { return getBookCategory(b) === activeCategory; });
    var listEl = document.getElementById('lbBookList');
    if (!books.length) {
      listEl.className = '';
      listEl.innerHTML = '<div class="lb-empty"><div class="lb-empty-title">还没有「' + catLabel(activeCategory) + '」世界书</div><div class="lb-empty-sub">点右上角「+ 新建」或「导入」JSON / PNG 书卡</div></div>';
      return;
    }
    listEl.className = 'lb-grid';
    listEl.innerHTML = books.map(function (b) {
      var count = (b.entries || []).length, url = coverMap[b.id] || '', hasCls = url ? ' has-cover' : '', themeCls = ' lb-cover-theme-' + getBookTheme(b);
      var bgStyle = url ? ' style="background-image:url(\'' + url + '\');"' : '', scopeTxt = b.scope === 'local' ? '局部绑定' : '全局', cat = getBookCategory(b);
      var subTxt = cat === 'general' ? (scopeTxt + ' · ' + sceneLabel(b.scene || 'all')) : (scopeTxt + ' · ' + count + ' 条');
      return '<div class="lb-book-item" data-open-book="' + escapeHtml(b.id) + '"><div class="lb-cover-wrap"><div class="lb-cover-3d' + themeCls + hasCls + '"' + bgStyle + '><div class="lb-cover-fallback"><div><div class="lb-fb-tag">' + catEnTag(cat) + '</div><div class="lb-fb-title">' + escapeHtml(b.name || '未命名') + '</div></div><div class="lb-fb-meta">' + count + ' 条词条</div></div></div></div><div class="lb-book-name">' + escapeHtml(b.name || '未命名世界书') + '</div><div class="lb-book-sub">' + subTxt + '</div></div>';
    }).join('');
  }

  function renderDetailMeta(book) {
    var cat = getBookCategory(book), scope = book.scope || 'global', scene = book.scene || 'all', charIds = Array.isArray(book.charIds) ? book.charIds : [];
    var allChars = (window.PhoneArchive && window.PhoneArchive.getChars) ? window.PhoneArchive.getChars() : [], hasCustomCover = !!coverMap[book.id];
    var charsHtml = '';
    if (scope === 'local') {
      charsHtml = !allChars.length
        ? '<div class="lb-book-sub" style="margin-top:8px;">暂无角色，先去「档案」新建角色即可在这里勾选</div>'
        : '<div class="lb-char-chips">' + allChars.map(function (c) {
            return '<div class="lb-char-chip' + (charIds.indexOf(c.id) !== -1 ? ' active' : '') + '" data-toggle-char="' + escapeHtml(c.id) + '">' + escapeHtml(c.name || c.nickname || '未命名') + '</div>';
          }).join('') + '</div>';
    }
    var sceneHtml = cat === 'general'
      ? '<div><div class="lb-field-label">生效场景</div><div class="lb-seg"><div class="lb-seg-btn' + (scene === 'all' ? ' active' : '') + '" data-set-scene="all">通用</div><div class="lb-seg-btn' + (scene === 'online' ? ' active' : '') + '" data-set-scene="online">线上</div><div class="lb-seg-btn' + (scene === 'offline' ? ' active' : '') + '" data-set-scene="offline">线下</div></div></div>'
      : '';
    document.getElementById('lbMetaCard').innerHTML =
      '<div class="lb-meta-row"><div class="lb-meta-row-title">启用这本世界书</div><div class="lb-switch' + (book.enabled ? ' on' : '') + '" id="lbDetailEnableSwitch"><div class="lb-switch-thumb"></div></div></div>' +
      '<div><div class="lb-field-label">所属分类</div><div class="lb-seg"><div class="lb-seg-btn' + (cat === 'general' ? ' active' : '') + '" data-set-cat="general">通用</div><div class="lb-seg-btn' + (cat === 'voice' ? ' active' : '') + '" data-set-cat="voice">语音</div><div class="lb-seg-btn' + (cat === 'image' ? ' active' : '') + '" data-set-cat="image">生图</div></div></div>' +
      '<div><div class="lb-field-label">作用范围</div><div class="lb-seg"><div class="lb-seg-btn' + (scope === 'global' ? ' active' : '') + '" data-set-scope="global">全局</div><div class="lb-seg-btn' + (scope === 'local' ? ' active' : '') + '" data-set-scope="local">局部绑定</div></div>' + charsHtml + '</div>' +
      sceneHtml +
      '<div class="lb-meta-row"><div class="lb-field-label" style="margin:0;">封面设置</div><div class="lb-cover-ops"><button type="button" class="lb-mini-btn" id="lbUploadCoverBtn">上传封面</button><button type="button" class="lb-mini-btn" id="lbRandCoverBtn">随机换封</button>' + (hasCustomCover ? '<button type="button" class="lb-mini-btn" id="lbClearCoverBtn">恢复默认</button>' : '') + '</div></div>';
  }

  function syncActiveEntriesInputs() {
    var books = getBooks(), book = books.find(function (b) { return b.id === activeBookId; });
    if (!book) return;
    var titleEl = document.getElementById('lbDetailTitleInput');
    if (titleEl && titleEl.value.trim()) book.name = titleEl.value.trim();
    (book.entries || []).forEach(function (entry) {
      var tEl = document.getElementById('lb_e_title_' + entry.id), kEl = document.getElementById('lb_e_keys_' + entry.id);
      var dEl = document.getElementById('lb_e_depth_' + entry.id), cEl = document.getElementById('lb_e_content_' + entry.id);
      if (tEl) entry.title = tEl.value.trim();
      if (kEl) entry.keys = kEl.value;
      if (dEl) entry.depth = Math.max(0, parseInt(dEl.value || '4', 10) || 0);
      if (cEl) entry.content = cEl.value;
    });
    saveBooks(books);
  }

  function renderDetailEntries() {
    var books = getBooks(), book = books.find(function (b) { return b.id === activeBookId; });
    if (!book) return;
    document.getElementById('lbDetailTitleInput').value = book.name || '';
    renderDetailMeta(book);
    var listEl = document.getElementById('lbEntryList'), entries = book.entries || [];
    if (!entries.length) {
      listEl.innerHTML = '<div class="lb-empty" style="padding:32px 20px;"><div class="lb-empty-sub">暂无词条，点击上方「+ 添加词条」开始设定</div></div>';
      return;
    }
    listEl.innerHTML = entries.map(function (e) {
      var isOpen = !!openEntryIds[e.id], lightCls = !e.enabled ? 'off' : (e.constant ? 'blue' : 'green');
      var posLabel = e.position === 'before' ? '角色前' : (e.position === 'depth' ? ('深度 ' + (e.depth || 4)) : '角色后');
      return (
        '<div class="lb-entry-card' + (isOpen ? ' open' : '') + '">' +
          '<div class="lb-entry-head" data-toggle-entry="' + escapeHtml(e.id) + '">' +
            '<div class="lb-entry-head-left"><span class="lb-light ' + lightCls + '"></span><div class="lb-entry-title">' + escapeHtml(e.title || '未命名词条') + '</div><span class="lb-entry-badge">' + escapeHtml(posLabel) + '</span></div>' +
            '<div class="lb-switch' + (e.enabled ? ' on' : '') + '" data-toggle-entry-enable="' + escapeHtml(e.id) + '"><div class="lb-switch-thumb"></div></div>' +
          '</div>' +
          '<div class="lb-entry-body">' +
            '<div><div class="lb-field-label">词条标题</div><div class="lb-input-box"><input type="text" class="lb-input" autocomplete="off" id="lb_e_title_' + escapeHtml(e.id) + '" value="' + escapeHtml(e.title) + '" placeholder="如：背景 / 语气 / 画风词"></div></div>' +
            '<div><div class="lb-field-label">触发方式</div><div class="lb-seg"><div class="lb-seg-btn' + (!e.constant ? ' active' : '') + '" data-set-const="' + escapeHtml(e.id) + '" data-val="0">关键词触发（绿灯）</div><div class="lb-seg-btn' + (e.constant ? ' active' : '') + '" data-set-const="' + escapeHtml(e.id) + '" data-val="1">常驻生效（蓝灯）</div></div></div>' +
            (!e.constant ? '<div><div class="lb-field-label">关键词（用逗号隔开）</div><div class="lb-input-box"><input type="text" class="lb-input" autocomplete="off" id="lb_e_keys_' + escapeHtml(e.id) + '" value="' + escapeHtml(e.keys || '') + '" placeholder="例如：钟楼, 怀表, 深夜"></div></div>' : '') +
            '<div><div class="lb-field-label">插入位置</div><div class="lb-seg"><div class="lb-seg-btn' + (e.position === 'before' ? ' active' : '') + '" data-set-pos="' + escapeHtml(e.id) + '" data-val="before">角色前</div><div class="lb-seg-btn' + (e.position === 'after' ? ' active' : '') + '" data-set-pos="' + escapeHtml(e.id) + '" data-val="after">角色后</div><div class="lb-seg-btn' + (e.position === 'depth' ? ' active' : '') + '" data-set-pos="' + escapeHtml(e.id) + '" data-val="depth">深度插入</div></div></div>' +
            (e.position === 'depth' ? '<div><div class="lb-field-label">插入深度（Depth，默认 4）</div><div class="lb-input-box"><input type="number" class="lb-input" id="lb_e_depth_' + escapeHtml(e.id) + '" value="' + (e.depth !== undefined ? e.depth : 4) + '" min="0" max="99"></div></div>' : '') +
            '<div><div class="lb-field-label">设定内容</div><div class="lb-input-box"><textarea class="lb-textarea" id="lb_e_content_' + escapeHtml(e.id) + '" placeholder="写下具体设定内容...">' + escapeHtml(e.content || '') + '</textarea></div></div>' +
            '<div class="lb-entry-foot"><div class="lb-del-btn" data-del-entry="' + escapeHtml(e.id) + '">删除词条</div></div>' +
          '</div>' +
        '</div>'
      );
    }).join('');
  }

  function buildExportPayload(book) {
    var entriesObj = {};
    (book.entries || []).forEach(function (e, idx) {
      var posNum = e.position === 'before' ? 0 : (e.position === 'depth' ? 4 : 1);
      entriesObj[String(idx)] = {
        uid: idx, key: String(e.keys || '').split(/[,，\n]+/).map(function (x) { return x.trim(); }).filter(Boolean),
        keysecondary: [], comment: e.title || '', content: e.content || '', constant: !!e.constant,
        selective: true, order: 100 - idx, position: posNum, disable: !e.enabled, depth: e.depth !== undefined ? e.depth : 4
      };
    });
    return { name: book.name || '世界书', category: getBookCategory(book), scope: book.scope || 'global', scene: book.scene || 'all', entries: entriesObj };
  }

  function exportBookJson(book) {
    var blob = new Blob([JSON.stringify(buildExportPayload(book), null, 2)], { type: 'application/json;charset=utf-8' });
    var url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = (book.name || 'lorebook').replace(/[\\/:*?"<>|]/g, '_') + '.json';
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 3000);
    showToast('已导出 JSON');
  }

  function crc32(bytes) {
    var c = 0xffffffff;
    for (var i = 0; i < bytes.length; i++) {
      c ^= bytes[i];
      for (var k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    return (c ^ 0xffffffff) >>> 0;
  }
  function embedTextInPng(pngBuf, keyword, text) {
    var src = new Uint8Array(pngBuf), kw = new TextEncoder().encode(keyword), val = new TextEncoder().encode(text);
    var data = new Uint8Array(kw.length + 1 + val.length);
    data.set(kw, 0); data[kw.length] = 0; data.set(val, kw.length + 1);
    var chunk = new Uint8Array(12 + data.length), dv = new DataView(chunk.buffer);
    dv.setUint32(0, data.length); chunk.set([116, 69, 88, 116], 4); chunk.set(data, 8);
    dv.setUint32(8 + data.length, crc32(chunk.subarray(4, 8 + data.length)));
    var insertAt = src.length - 12, out = new Uint8Array(src.length + chunk.length);
    out.set(src.subarray(0, insertAt), 0); out.set(chunk, insertAt); out.set(src.subarray(insertAt), insertAt + chunk.length);
    return new Blob([out], { type: 'image/png' });
  }
  function extractTextFromPng(buf, keyword) {
    var u8 = new Uint8Array(buf), dv = new DataView(buf), pos = 8;
    while (pos + 12 <= u8.length) {
      var len = dv.getUint32(pos), type = String.fromCharCode(u8[pos + 4], u8[pos + 5], u8[pos + 6], u8[pos + 7]);
      if (type === 'tEXt') {
        var chunkData = u8.subarray(pos + 8, pos + 8 + len), zero = chunkData.indexOf(0);
        if (zero !== -1 && new TextDecoder().decode(chunkData.subarray(0, zero)) === keyword) {
          return new TextDecoder().decode(chunkData.subarray(zero + 1));
        }
      }
      pos += 12 + len;
    }
    return '';
  }

  function exportBookPng(book) {
    var W = 720, H = 1020, c = document.createElement('canvas'); c.width = W; c.height = H;
    var ctx = c.getContext('2d'), cat = getBookCategory(book), pal = COVER_PALETTES[getBookTheme(book)] || COVER_PALETTES[0];
    var drawCard = function (imgObj) {
      ctx.fillStyle = '#efefef'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(44, 44, W - 88, H - 88, 36); ctx.fill();
      var cx = 180, cy = 110, cw = 360, ch = 540;
      ctx.save(); ctx.beginPath(); ctx.roundRect(cx, cy, cw, ch, 16); ctx.clip();
      if (imgObj) {
        var r = Math.max(cw / imgObj.width, ch / imgObj.height), dw = imgObj.width * r, dh = imgObj.height * r;
        ctx.drawImage(imgObj, cx + (cw - dw) / 2, cy + (ch - dh) / 2, dw, dh);
      } else {
        var g = ctx.createLinearGradient(cx, cy, cx + cw, cy + ch); g.addColorStop(0, pal.bg1); g.addColorStop(1, pal.bg2);
        ctx.fillStyle = g; ctx.fillRect(cx, cy, cw, ch);
        ctx.fillStyle = pal.fg; ctx.globalAlpha = 0.55; ctx.font = '700 22px -apple-system, sans-serif'; ctx.fillText(catEnTag(cat), cx + 32, cy + 56);
        ctx.globalAlpha = 1; ctx.font = '700 38px -apple-system, "PingFang SC", sans-serif'; ctx.fillText(String(book.name || '世界书').slice(0, 12), cx + 32, cy + 114);
      }
      ctx.restore();
      ctx.fillStyle = '#111111'; ctx.textAlign = 'center'; ctx.font = '700 40px -apple-system, "PingFang SC", sans-serif';
      ctx.fillText(String(book.name || '世界书').slice(0, 18), W / 2, 728);
      ctx.fillStyle = '#8e8e93'; ctx.font = '500 24px -apple-system, "PingFang SC", sans-serif';
      ctx.fillText(catLabel(cat) + ' · ' + (book.scope === 'local' ? '局部绑定' : '全局') + ' · ' + (book.entries || []).length + ' 条词条', W / 2, 782);
      ctx.fillStyle = '#aeaeb2'; ctx.font = '500 20px -apple-system, sans-serif'; ctx.fillText('LOREBOOK CARD · PNG', W / 2, 916);
      c.toBlob(function (blob) {
        if (!blob) return;
        blob.arrayBuffer().then(function (buf) {
          var b64 = btoa(unescape(encodeURIComponent(JSON.stringify(buildExportPayload(book)))));
          var url = URL.createObjectURL(embedTextInPng(buf, 'lorebook_json', b64)), a = document.createElement('a');
          a.href = url; a.download = (book.name || 'lorebook').replace(/[\\/:*?"<>|]/g, '_') + '.png';
          document.body.appendChild(a); a.click(); document.body.removeChild(a);
          setTimeout(function () { URL.revokeObjectURL(url); }, 3000);
          showToast('已导出 PNG 书卡');
        });
      }, 'image/png');
    };
    var cov = coverMap[book.id];
    if (cov) { var im = new Image(); im.onload = function () { drawCard(im); }; im.onerror = function () { drawCard(null); }; im.src = cov; }
    else drawCard(null);
  }

  function importBookJson(rawObj, fallbackName) {
    var rawEntries = [];
    if (rawObj && rawObj.entries && !Array.isArray(rawObj.entries) && typeof rawObj.entries === 'object') rawEntries = Object.keys(rawObj.entries).map(function (k) { return rawObj.entries[k]; });
    else if (rawObj && Array.isArray(rawObj.entries)) rawEntries = rawObj.entries;
    else if (Array.isArray(rawObj)) rawEntries = rawObj;
    if (!rawEntries.length) { showToast('未识别到有效词条'); return; }
    var mapped = rawEntries.map(function (item, idx) {
      var keysArr = Array.isArray(item.key) ? item.key : (item.keys ? String(item.keys).split(/[,，]+/) : []);
      var pos = (item.position === 0 || item.position === 'before') ? 'before' : ((item.position === 4 || item.position === 'depth') ? 'depth' : 'after');
      return {
        id: 'ent_' + Date.now() + '_' + idx, title: item.comment || item.title || ('词条 ' + (idx + 1)),
        keys: keysArr.join(', '), constant: !!item.constant,
        enabled: item.disable !== undefined ? !item.disable : (item.enabled !== undefined ? !!item.enabled : true),
        position: pos, depth: item.depth !== undefined ? item.depth : 4, content: item.content || ''
      };
    });
    var cat = (rawObj && (rawObj.category === 'voice' || rawObj.category === 'image' || rawObj.category === 'general')) ? rawObj.category : activeCategory;
    var books = getBooks();
    books.unshift({
      id: 'lb_' + Date.now(), name: (rawObj && rawObj.name) ? rawObj.name : (fallbackName || '导入的世界书'),
      category: cat, defaultCover: pickRandomTheme(), enabled: true,
      scope: (rawObj && rawObj.scope) || 'global', scene: (rawObj && rawObj.scene) || 'all',
      charIds: [], entries: mapped
    });
    saveBooks(books); activeCategory = cat; syncBottomTabs(); renderBookList(); showToast('已导入 ' + mapped.length + ' 条词条');
  }

  function syncBottomTabs() {
    root.querySelectorAll('.lb-tab-btn').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-lb-cat') === activeCategory); });
  }
  function loadCovers() {
    Promise.all(getBooks().map(function (b) {
      return PhoneDB.get('lorebook_cover_' + b.id).then(function (url) { if (url) coverMap[b.id] = url; });
    })).then(renderBookList);
  }
  loadCovers();

  var newModal = document.getElementById('lbNewModal'), newCoverBox = document.getElementById('lbNewCoverBox'), detailEl = document.getElementById('lbDetail');
  function syncNewCoverUI() {
    if (tempNewCoverUrl) { newCoverBox.style.backgroundImage = 'url("' + tempNewCoverUrl + '")'; newCoverBox.classList.add('has-img'); }
    else { newCoverBox.style.backgroundImage = ''; newCoverBox.classList.remove('has-img'); }
  }

  document.getElementById('lbBottomBar').addEventListener('click', function (e) {
    var btn = e.target.closest('.lb-tab-btn'); if (!btn) return;
    activeCategory = btn.getAttribute('data-lb-cat') || 'general'; syncBottomTabs(); renderBookList();
  });
  document.getElementById('lbNewBookBtn').addEventListener('click', function () {
    tempNewCoverUrl = ''; syncNewCoverUI();
    document.getElementById('lbNewDialogTitle').textContent = '新建「' + catLabel(activeCategory) + '」世界书';
    document.getElementById('lbNewBookName').value = '';
    newModal.classList.add('open'); syncKbViewport();
  });
  document.getElementById('lbCloseNewModal').addEventListener('click', function () {
    document.getElementById('lbNewBookName').blur(); newModal.classList.remove('open'); syncKbViewport();
  });
  newCoverBox.addEventListener('click', function () { document.getElementById('lbInputNewCover').click(); });
  document.getElementById('lbInputNewCover').addEventListener('change', function () {
    var file = this.files && this.files[0]; if (!file) return;
    compressCover(file, function (url) { if (url) { tempNewCoverUrl = url; syncNewCoverUI(); } });
    this.value = '';
  });
  document.getElementById('lbCreateBookBtn').addEventListener('click', function () {
    var inp = document.getElementById('lbNewBookName'), name = inp.value.trim() || ('新建' + catLabel(activeCategory) + '书');
    inp.blur();
    var books = getBooks(), id = 'lb_' + Date.now();
    books.unshift({ id: id, name: name, category: activeCategory, defaultCover: pickRandomTheme(), enabled: true, scope: 'global', scene: 'all', charIds: [], entries: [] });
    saveBooks(books);
    if (tempNewCoverUrl) { coverMap[id] = tempNewCoverUrl; PhoneDB.set('lorebook_cover_' + id, tempNewCoverUrl); }
    newModal.classList.remove('open'); renderBookList();
    activeBookId = id; openEntryIds = {}; renderDetailEntries(); detailEl.classList.add('open'); syncKbViewport();
  });
  document.getElementById('lbImportBtn').addEventListener('click', function () { document.getElementById('lbInputImport').click(); });
  document.getElementById('lbInputImport').addEventListener('change', function () {
    var file = this.files && this.files[0]; if (!file) return;
    var baseName = file.name.replace(/\.(json|png)$/i, '');
    if (/\.png$/i.test(file.name) || file.type === 'image/png') {
      var fr = new FileReader();
      fr.onload = function () {
        try {
          var b64 = extractTextFromPng(fr.result, 'lorebook_json');
          if (!b64) { showToast('这张 PNG 里没有世界书数据'); return; }
          importBookJson(JSON.parse(decodeURIComponent(escape(atob(b64)))), baseName);
        } catch (e) { showToast('PNG 世界书解析失败'); }
      };
      fr.readAsArrayBuffer(file);
    } else {
      var reader = new FileReader();
      reader.onload = function () { try { importBookJson(JSON.parse(reader.result), baseName); } catch (e) { showToast('JSON 格式有误'); } };
      reader.readAsText(file, 'utf-8');
    }
    this.value = '';
  });
  document.getElementById('lbInputCover').addEventListener('change', function () {
    var file = this.files && this.files[0]; if (!file || !editingCoverBookId) return;
    var bid = editingCoverBookId;
    compressCover(file, function (url) {
      if (!url) return;
      coverMap[bid] = url; PhoneDB.set('lorebook_cover_' + bid, url);
      renderBookList(); if (activeBookId === bid) renderDetailEntries(); showToast('封面已更新');
    });
    this.value = '';
  });
  document.getElementById('lbBookList').addEventListener('click', function (e) {
    var card = e.target.closest('[data-open-book]');
    if (card) { activeBookId = card.getAttribute('data-open-book'); openEntryIds = {}; renderDetailEntries(); detailEl.classList.add('open'); syncKbViewport(); }
  });
  document.getElementById('lbMetaCard').addEventListener('click', function (e) {
    var books = getBooks(), book = books.find(function (b) { return b.id === activeBookId; });
    if (!book) return;
    if (e.target.closest('#lbDetailEnableSwitch')) { book.enabled = !book.enabled; saveBooks(books); renderDetailMeta(book); renderBookList(); return; }
    var catBtn = e.target.closest('[data-set-cat]');
    if (catBtn) { book.category = catBtn.getAttribute('data-set-cat'); saveBooks(books); activeCategory = book.category; syncBottomTabs(); renderDetailMeta(book); renderBookList(); return; }
    var scopeBtn = e.target.closest('[data-set-scope]');
    if (scopeBtn) { book.scope = scopeBtn.getAttribute('data-set-scope'); saveBooks(books); renderDetailMeta(book); renderBookList(); return; }
    var sceneBtn = e.target.closest('[data-set-scene]');
    if (sceneBtn) { book.scene = sceneBtn.getAttribute('data-set-scene'); saveBooks(books); renderDetailMeta(book); renderBookList(); return; }
    if (e.target.closest('#lbUploadCoverBtn')) { editingCoverBookId = book.id; document.getElementById('lbInputCover').click(); return; }
    if (e.target.closest('#lbRandCoverBtn')) {
      book.defaultCover = (getBookTheme(book) + 1 + Math.floor(Math.random() * (COVER_THEME_COUNT - 1))) % COVER_THEME_COUNT;
      saveBooks(books); delete coverMap[book.id]; PhoneDB.del('lorebook_cover_' + book.id);
      renderDetailMeta(book); renderBookList(); showToast('已随机更换默认书封'); return;
    }
    if (e.target.closest('#lbClearCoverBtn')) {
      delete coverMap[book.id]; PhoneDB.del('lorebook_cover_' + book.id);
      renderDetailMeta(book); renderBookList(); showToast('已恢复默认书封'); return;
    }
    var charChip = e.target.closest('[data-toggle-char]');
    if (charChip) {
      var cid = charChip.getAttribute('data-toggle-char');
      book.charIds = Array.isArray(book.charIds) ? book.charIds : [];
      var idx = book.charIds.indexOf(cid);
      if (idx !== -1) book.charIds.splice(idx, 1); else book.charIds.push(cid);
      saveBooks(books); renderDetailMeta(book);
    }
  });
  document.getElementById('lbCloseDetail').addEventListener('click', function () {
    syncActiveEntriesInputs(); detailEl.classList.remove('open'); syncKbViewport(); renderBookList();
  });
  document.getElementById('lbDetailTitleInput').addEventListener('blur', function () { syncActiveEntriesInputs(); renderBookList(); });
  document.getElementById('lbExportSelect').addEventListener('change', function () {
    var v = this.value; this.value = ''; syncActiveEntriesInputs();
    var book = getBooks().find(function (b) { return b.id === activeBookId; });
    if (!book) return;
    if (v === 'json') exportBookJson(book); else if (v === 'png') exportBookPng(book);
  });
  document.getElementById('lbDeleteBookBtn').addEventListener('click', function () {
    saveBooks(getBooks().filter(function (b) { return b.id !== activeBookId; }));
    delete coverMap[activeBookId]; PhoneDB.del('lorebook_cover_' + activeBookId);
    detailEl.classList.remove('open'); syncKbViewport(); renderBookList(); showToast('已删除世界书');
  });
  document.getElementById('lbAddEntryBtn').addEventListener('click', function () {
    syncActiveEntriesInputs();
    var books = getBooks(), book = books.find(function (b) { return b.id === activeBookId; });
    if (!book) return;
    var eid = 'ent_' + Date.now();
    book.entries = book.entries || [];
    book.entries.unshift({ id: eid, title: '新词条', keys: '', constant: false, enabled: true, position: 'after', depth: 4, content: '' });
    saveBooks(books); openEntryIds[eid] = true; renderDetailEntries();
  });
  document.getElementById('lbEntryList').addEventListener('input', syncActiveEntriesInputs);
  document.getElementById('lbEntryList').addEventListener('click', function (e) {
    var sw = e.target.closest('[data-toggle-entry-enable]');
    if (sw) {
      e.stopPropagation(); syncActiveEntriesInputs();
      var books = getBooks(), book = books.find(function (b) { return b.id === activeBookId; }), entry = book && (book.entries || []).find(function (x) { return x.id === sw.getAttribute('data-toggle-entry-enable'); });
      if (entry) { entry.enabled = !entry.enabled; saveBooks(books); renderDetailEntries(); }
      return;
    }
    var constBtn = e.target.closest('[data-set-const]');
    if (constBtn) {
      syncActiveEntriesInputs();
      var books2 = getBooks(), book2 = books2.find(function (b) { return b.id === activeBookId; }), entry2 = book2 && (book2.entries || []).find(function (x) { return x.id === constBtn.getAttribute('data-set-const'); });
      if (entry2) { entry2.constant = constBtn.getAttribute('data-val') === '1'; saveBooks(books2); renderDetailEntries(); }
      return;
    }
    var posBtn = e.target.closest('[data-set-pos]');
    if (posBtn) {
      syncActiveEntriesInputs();
      var books3 = getBooks(), book3 = books3.find(function (b) { return b.id === activeBookId; }), entry3 = book3 && (book3.entries || []).find(function (x) { return x.id === posBtn.getAttribute('data-set-pos'); });
      if (entry3) { entry3.position = posBtn.getAttribute('data-val'); saveBooks(books3); renderDetailEntries(); }
      return;
    }
    var delBtn = e.target.closest('[data-del-entry]');
    if (delBtn) {
      syncActiveEntriesInputs();
      var books4 = getBooks(), book4 = books4.find(function (b) { return b.id === activeBookId; });
      if (book4) { book4.entries = (book4.entries || []).filter(function (x) { return x.id !== delBtn.getAttribute('data-del-entry'); }); saveBooks(books4); delete openEntryIds[delBtn.getAttribute('data-del-entry')]; renderDetailEntries(); }
      return;
    }
    var head = e.target.closest('[data-toggle-entry]');
    if (head) { syncActiveEntriesInputs(); var tid = head.getAttribute('data-toggle-entry'); openEntryIds[tid] = !openEntryIds[tid]; renderDetailEntries(); }
  });
})();