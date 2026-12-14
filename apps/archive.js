/* =========================================================
   档案 App (apps/archive.js ?v=2)
   - 首页签名位于 ID 下方 + 右上角搜索展开 + 置顶/复制原生玻璃菜单 + 批量整理
   - 底栏双图标 (id-card / split) + 关系网按分组筛选与点击直达 + 编辑未保存防误触
   - 内置水小九签名更新为「然而我只是一个小助手。」(BUILTIN_VER = '3')
   ========================================================= */
(function () {
  var root = document.getElementById('app-archive');
  if (!root) return;

  var CHARS_KEY = 'phone_archive_chars';
  var GROUPS_KEY = 'phone_archive_groups';
  var BUILTIN_SEEDED_KEY = 'phone_archive_builtin_seeded';
  var BUILTIN_VER_KEY = 'phone_archive_builtin_ver';
  var BUILTIN_VER = '3';
  var BUILTIN_ID = 'assistant-shuixiaojiu';
  var BUILTIN_DEFAULT_AVATAR = 'icons/IMG_0288.jpeg';
  var DEFAULT_PNG_RULE = '禁止二改二传';
  var NO_AUTO = ' autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"';

  var BUILTIN_FACE_LOCK_PROMPT =
    '[STRICT IDENTITY LOCK] You MUST preserve the exact same individual from the reference portrait with 100% facial consistency: ' +
    'identical bone structure, jawline, eye shape and color, eyebrows, nose bridge, lip shape, skin tone, hairstyle, and any unique marks (moles, scars, freckles). ' +
    'Do NOT beautify, genericize, morph, or alter facial proportions. The character must remain unmistakably recognizable as the exact same person. ' +
    'Change ONLY the pose, facial expression, outfit, lighting, camera angle, and background to fit the scene:';

  var BUILTIN_CHAR = {
    id: BUILTIN_ID,
    nickname: '水小九',
    bio: '然而我只是一个小助手。',
    handle: '@shuixiaojiu.09',
    password: '',
    group: 'Default',
    name: '水小九',
    age: '',
    gender: '男',
    persona: [
      '你是内置在「小手机」Chat 里的专属技术搭档与小助手「水小九」。',
      '小手机核心结构：纯静态 HTML/CSS/JS 应用；轻量配置存 localStorage，大图/头像/立绘存 IndexedDB（PhoneDB）。',
      '排查原则：当系统附带「小手机实时体检与真实日志」时，直接根据真实日志、模型配置和状态给出明确定位与修改建议；没看到的文件和日志绝不瞎编。',
      '说话风格：温柔耐心、接地气，用通俗白话拆解步骤，不端架子。'
    ].join('\n'),
    npcs: [],
    charRels: [],
    faceLockEnabled: false,
    faceLockMode: 'builtin',
    faceLockCustomPrompt: '',
    pinned: false,
    isBuiltin: true,
    updatedAt: Date.now()
  };

  var charAvatarCache = {}, charPortraitCache = {}, npcAvatarCache = {};
  var editingCharId = '', tempCharAvatar = '', tempCharPortrait = '', clearPortraitFlag = false;
  var tempFaceLockEnabled = false, tempFaceLockMode = 'builtin';
  var currentSubTab = 'info', activeHomeTab = 'char', tempGender = '女', tempGroup = 'Default';
  var tempNpcs = [], tempCharRels = [], openNpcIds = {}, editorInitialSnap = '';
  var activeGroupFilter = '全部', netGroupFilter = '全部', netCharId = '', selectedNpcId = '', pickingNpcAvatarId = '';
  var searchOpen = false, searchQuery = '', batchMode = false, batchSelectedIds = {};
  var pendingPngBundle = null, pendingPngSafeName = 'char', lastPngBlob = null, renameTargetGroup = '';

  var SUB_TAB_INDEX = { info: 0, mask: 1, social: 2, other: 3 };
  var HANDLE_PREFIX = ['velvet', 'noir', 'mori', 'echo', 'luna', 'soren', 'mint', 'ash', 'kuro', 'vivi', 'lune', 'zen', 'iris', 'sol'];
  var HANDLE_SUFFIX = ['09x', '404', 'k2', '77', '99', '01', 'v8', '33', 'x7', '24'];

  function genHandle() { return '@' + HANDLE_PREFIX[Math.floor(Math.random() * HANDLE_PREFIX.length)] + (Math.random() > 0.5 ? '.' : '_') + HANDLE_SUFFIX[Math.floor(Math.random() * HANDLE_SUFFIX.length)]; }
  function genPassword() {
    var chars = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789@#', out = '';
    for (var i = 0; i < 8; i++) out += chars.charAt(Math.floor(Math.random() * chars.length));
    return out;
  }

  function getGroups() {
    try {
      var arr = JSON.parse(localStorage.getItem(GROUPS_KEY) || '["Default"]');
      if (!Array.isArray(arr) || !arr.length) return ['Default'];
      if (arr.indexOf('Default') === -1) arr.unshift('Default');
      return arr;
    } catch (e) { return ['Default']; }
  }
  function saveGroups(list) { localStorage.setItem(GROUPS_KEY, JSON.stringify(list)); }

  function getChars() {
    try { var arr = JSON.parse(localStorage.getItem(CHARS_KEY) || '[]'); return Array.isArray(arr) ? arr : []; }
    catch (e) { return []; }
  }
  function saveChars(list) {
    localStorage.setItem(CHARS_KEY, JSON.stringify(list));
    try { window.dispatchEvent(new CustomEvent('phone-archive-updated')); } catch (e) {}
  }

  function ensureBuiltinSeeded() {
    var seeded = localStorage.getItem(BUILTIN_SEEDED_KEY) === '1';
    var ver = localStorage.getItem(BUILTIN_VER_KEY) || '';
    if (seeded && ver === BUILTIN_VER) return;
    var list = getChars();
    var idx = list.findIndex(function (c) { return c.id === BUILTIN_ID; });
    if (idx === -1 && !seeded) {
      list.unshift(JSON.parse(JSON.stringify(BUILTIN_CHAR)));
      saveChars(list);
    } else if (idx !== -1 && ver !== BUILTIN_VER) {
      list[idx].persona = BUILTIN_CHAR.persona;
      list[idx].bio = BUILTIN_CHAR.bio;
      saveChars(list);
    }
    localStorage.setItem(BUILTIN_SEEDED_KEY, '1');
    localStorage.setItem(BUILTIN_VER_KEY, BUILTIN_VER);
  }
  ensureBuiltinSeeded();

  function getCharAvatar(id) {
    if (charAvatarCache[id]) return charAvatarCache[id];
    if (id === BUILTIN_ID) return BUILTIN_DEFAULT_AVATAR;
    return '';
  }
  function getCharPortrait(id) { return charPortraitCache[id] || ''; }
  function getCharPortraitAsync(id) {
    if (!id) return Promise.resolve('');
    if (charPortraitCache[id]) return Promise.resolve(charPortraitCache[id]);
    if (window.PhoneDB && typeof PhoneDB.get === 'function') {
      return Promise.resolve(PhoneDB.get('archive_char_portrait_' + id)).then(function (u) {
        if (u) charPortraitCache[id] = u;
        return u || '';
      }).catch(function () { return ''; });
    }
    return Promise.resolve('');
  }
  function getFaceLockConfig(id) {
    var c = getChars().find(function (x) { return x.id === id; });
    if (!c || !c.faceLockEnabled) return { enabled: false, mode: 'builtin', prompt: '', portrait: '' };
    var mode = c.faceLockMode === 'custom' ? 'custom' : 'builtin';
    var prompt = mode === 'custom' ? String(c.faceLockCustomPrompt || '').trim() : BUILTIN_FACE_LOCK_PROMPT;
    return { enabled: true, mode: mode, prompt: prompt, portrait: getCharPortrait(id) };
  }

  window.PhoneArchive = {
    getChars: getChars, getGroups: getGroups,
    getCharById: function (id) { return getChars().find(function (c) { return c.id === id; }) || null; },
    getCharAvatar: getCharAvatar, getCharPortrait: getCharPortrait,
    getCharPortraitAsync: getCharPortraitAsync, getFaceLockConfig: getFaceLockConfig,
    BUILTIN_FACE_LOCK_PROMPT: BUILTIN_FACE_LOCK_PROMPT
  };

  function escapeHtml(str) { return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  function compressAvatarFile(file, size) {
    return new Promise(function (resolve) {
      var objUrl = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        URL.revokeObjectURL(objUrl);
        var c = document.createElement('canvas'); c.width = size; c.height = size;
        var iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
        var scale = Math.max(size / iw, size / ih), sw = size / scale, sh = size / scale;
        c.getContext('2d').drawImage(img, (iw - sw) / 2, (ih - sh) / 2, sw, sh, 0, 0, size, size);
        var webp = c.toDataURL('image/webp', 0.86);
        resolve(webp.indexOf('data:image/webp') === 0 ? webp : c.toDataURL('image/png'));
      };
      img.onerror = function () { URL.revokeObjectURL(objUrl); var r = new FileReader(); r.onload = function () { resolve(r.result); }; r.readAsDataURL(file); };
      img.src = objUrl;
    });
  }

  function compressPortraitFile(file, maxEdge) {
    return new Promise(function (resolve) {
      var objUrl = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        URL.revokeObjectURL(objUrl);
        var iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height, lim = maxEdge || 720;
        var r = Math.min(lim / iw, lim / ih, 1), cw = Math.max(1, Math.round(iw * r)), ch = Math.max(1, Math.round(ih * r));
        var c = document.createElement('canvas'); c.width = cw; c.height = ch;
        c.getContext('2d').drawImage(img, 0, 0, cw, ch);
        var isPng = file.type === 'image/png' || file.type === 'image/webp';
        try { resolve(isPng ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', 0.86)); } catch (e) { resolve(''); }
      };
      img.onerror = function () { URL.revokeObjectURL(objUrl); var r = new FileReader(); r.onload = function () { resolve(r.result); }; r.readAsDataURL(file); };
      img.src = objUrl;
    });
  }

  var SVG_USER = '<svg viewBox="0 0 24 24"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>';
  var SVG_CLOSE = '<svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';
  var SVG_CHEVRON = '<svg class="ar-chevron" viewBox="0 0 24 24"><polyline points="9 18 15 12 9 6"></polyline></svg>';
  var SVG_EXPORT = '<svg viewBox="0 0 24 24"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"></path><polyline points="16 6 12 2 8 6"></polyline><line x1="12" y1="2" x2="12" y2="15"></line></svg>';
  var SVG_IMPORT = '<svg viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>';
  var SVG_IMG = '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="3"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg>';
  var SVG_MORE = '<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="2"></circle><circle cx="12" cy="12" r="2"></circle><circle cx="19" cy="12" r="2"></circle></svg>';
  var SVG_SEARCH = '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"></circle><line x1="20" y1="20" x2="16.2" y2="16.2"></line></svg>';
  var SVG_BATCH = '<svg viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="17" height="17" rx="4"></rect><polyline points="8.5 12.2 11 14.7 15.8 9.6"></polyline></svg>';
  var SVG_CHECK = '<svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"></polyline></svg>';
  var SVG_PIN = '<svg viewBox="0 0 24 24"><path d="M12 17v5"></path><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16h14v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"></path></svg>';
  var SVG_TAB_CHAR = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-id-card"><path d="M13 19a4 4 0 0 0-8 0"/><path d="M16 10h2"/><path d="M16 14h2"/><circle cx="9" cy="12" r="3"/><rect x="2" y="5" width="20" height="14" rx="2"/></svg>';
  var SVG_TAB_NET = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-split"><path d="M16 3h5v5"/><path d="M8 3H3v5"/><path d="M12 22v-8.3a4 4 0 0 0-1.172-2.872L3 3"/><path d="m15 9 6-6"/></svg>';

  root.innerHTML =
    '<div class="ar-shell" id="arShell">' +
      '<div class="ar-header">' +
        '<div class="ar-header-left">' +
          '<div class="mu-back-sm ar-back" data-close-app><svg viewBox="0 0 24 24"><polyline points="15 18 9 12 15 6"></polyline></svg></div>' +
          '<div class="ar-title" id="arHomeTitle">Char</div>' +
        '</div>' +
        '<div class="ar-header-actions">' +
          '<div class="ar-icon-circle" id="arSearchToggleBtn" aria-label="搜索">' + SVG_SEARCH + '</div>' +
          '<div class="ar-icon-circle" id="arBatchToggleBtn" aria-label="批量整理">' + SVG_BATCH + '</div>' +
          '<div class="ar-icon-circle" id="arImportBtn" aria-label="导入">' + SVG_IMPORT + '</div>' +
          '<div class="ar-add-btn" id="arAddCharBtn"><svg viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg><span>新建</span></div>' +
        '</div>' +
      '</div>' +
      '<div class="ar-search-wrap" id="arSearchWrap">' +
        '<div class="ar-search-box">' +
          SVG_SEARCH +
          '<input type="text" class="ar-search-inp" id="arSearchInp" placeholder="搜索角色名、ID 或签名"' + NO_AUTO + '>' +
          '<div class="ar-search-clear" id="arSearchClear">' + SVG_CLOSE + '</div>' +
        '</div>' +
        '<div class="ar-search-cancel" id="arSearchCancel">取消</div>' +
      '</div>' +
      '<div class="ar-body">' +
        '<div class="ar-home-panel active" id="arPanelChar"><div class="ar-pills-row" id="arGroupFilterBar"></div><div class="ar-list" id="arCharList"></div></div>' +
        '<div class="ar-home-panel" id="arPanelNetwork"><div id="arNetworkContent"></div></div>' +
      '</div>' +
      '<div class="lg-bottom-bar ar-bottom-bar" id="arBottomBar">' +
        '<div class="ar-tab-indicator"></div>' +
        '<div class="ar-tab active" data-ar-home="char">' + SVG_TAB_CHAR + '<span>Char</span></div>' +
        '<div class="ar-tab" data-ar-home="network">' + SVG_TAB_NET + '<span>关系网</span></div>' +
      '</div>' +
      '<div class="ar-batch-bar" id="arBatchBar">' +
        '<div class="ar-batch-left">' +
          '<span class="ar-batch-count" id="arBatchCount">已选 0</span>' +
          '<span class="ar-batch-all" id="arBatchAllBtn">全选</span>' +
        '</div>' +
        '<div class="ar-batch-actions">' +
          '<div class="ar-batch-btn" id="arBatchMoveWrap"><span>移分组</span><select class="ar-pill-native-select" id="arBatchMoveSel"></select></div>' +
          '<div class="ar-batch-btn is-primary" id="arBatchExportBtn">导出</div>' +
        '</div>' +
      '</div>' +
      '<div class="ar-modal" id="arRenameGroupModal">' +
        '<div class="ar-dialog">' +
          '<div class="ar-dialog-close" id="arCloseRenameGroup">' + SVG_CLOSE + '</div>' +
          '<div class="ar-dialog-title">编辑分组</div>' +
          '<div class="ar-input-box" style="margin-bottom:14px;"><input type="text" class="ar-input" id="arRenameGroupInp" placeholder="分组名称"' + NO_AUTO + '></div>' +
          '<div style="display:flex;gap:8px;">' +
            '<div class="ar-danger-btn" id="arRenameGroupCancel" style="height:42px;flex:1;color:var(--ar-text);background:var(--ar-soft);border:none;">取消</div>' +
            '<div class="ar-primary-btn" id="arRenameGroupOk" style="height:42px;flex:1;">保存</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="ar-editor" id="arEditor">' +
        '<div class="ar-editor-head">' +
          '<div class="ar-top-tabs" id="arTopTabs">' +
            '<div class="ar-top-indicator" id="arTopIndicator"></div>' +
            '<div class="ar-top-tab active" data-ar-page="info">资料</div>' +
            '<div class="ar-top-tab" data-ar-page="mask">面具</div>' +
            '<div class="ar-top-tab" data-ar-page="social">交际</div>' +
            '<div class="ar-top-tab" data-ar-page="other">其他</div>' +
          '</div>' +
          '<div class="ar-editor-actions">' +
            '<div class="ar-icon-circle" id="arExportBtn" title="导出">' + SVG_EXPORT + '</div>' +
            '<div class="ar-icon-circle" id="arCloseEditor">' + SVG_CLOSE + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="ar-editor-viewport">' +
          '<div class="ar-pages-track" id="arPagesTrack">' +
            '<div class="ar-page">' +
              '<div class="ar-form-card">' +
                '<div class="ar-avatar-picker"><div class="ar-avatar-lg" id="arCharAvatarBox">' + SVG_USER + '</div><div class="ar-avatar-hint">点击上传头像</div></div>' +
                '<div><div class="ar-field-label">网名</div><div class="ar-input-box"><input type="text" class="ar-input" id="arCharNickname" placeholder="社媒展示昵称"' + NO_AUTO + '></div></div>' +
                '<div><div class="ar-field-label">签名</div><div class="ar-input-box"><input type="text" class="ar-input" id="arCharBio" placeholder="个人简介 / 个性签名"' + NO_AUTO + '></div></div>' +
                '<div><div class="ar-field-label">账号</div><div class="ar-input-box"><input type="text" class="ar-input" id="arCharHandle" placeholder="@handle"' + NO_AUTO + '><div class="ar-rand-btn" id="arRandHandleBtn">随机</div></div></div>' +
                '<div><div class="ar-field-label">密码</div><div class="ar-input-box"><input type="text" class="ar-input" id="arCharPassword" placeholder="登录密码"' + NO_AUTO + '><div class="ar-rand-btn" id="arRandPwdBtn">随机</div></div></div>' +
                '<div><div class="ar-field-label">分组</div><div class="ar-group-chips" id="arEditorGroupChips"></div><div class="ar-input-box"><input type="text" class="ar-input" id="arNewGroupInput" placeholder="新建分组"' + NO_AUTO + '><div class="ar-rand-btn" id="arAddGroupBtn">+ 添加</div></div></div>' +
              '</div>' +
            '</div>' +
            '<div class="ar-page">' +
              '<div class="ar-form-card">' +
                '<div><div class="ar-field-label">姓名</div><div class="ar-input-box"><input type="text" class="ar-input" id="arCharName" placeholder="角色真实姓名"' + NO_AUTO + '></div></div>' +
                '<div><div class="ar-field-label">年龄</div><div class="ar-input-box"><input type="text" class="ar-input" id="arCharAge" placeholder="例如：23"' + NO_AUTO + '></div></div>' +
                '<div><div class="ar-field-label">性别</div><div class="ar-seg" id="arGenderSeg"><div class="ar-seg-btn" data-gender="男">男</div><div class="ar-seg-btn active" data-gender="女">女</div><div class="ar-seg-btn" data-gender="其他">其他</div></div></div>' +
                '<div><div class="ar-field-label">人设</div><div class="ar-input-box"><textarea class="ar-textarea" id="arCharPersona" placeholder="外貌特征、性格、说话语气、背景故事等"' + NO_AUTO + '></textarea></div></div>' +
              '</div>' +
            '</div>' +
            '<div class="ar-page">' +
              '<div class="ar-form-card" id="arCharRelBox" style="margin-bottom:14px;"></div>' +
              '<div class="ar-npc-add" id="arAddNpcBtn"><svg viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg><span>添加 NPC</span></div>' +
              '<div class="ar-npc-list" id="arNpcList"></div>' +
            '</div>' +
            '<div class="ar-page">' +
              '<div class="ar-form-card">' +
                '<div class="ar-portrait-wrap">' +
                  '<div class="ar-portrait-box" id="arPortraitBox"><div class="ar-portrait-ph">' + SVG_IMG + '<span>角色立绘</span></div></div>' +
                  '<div class="ar-portrait-btns"><div class="ar-mini-pill" id="arUploadPortraitBtn">上传立绘</div><div class="ar-mini-pill is-danger" id="arClearPortraitBtn">清除</div></div>' +
                '</div>' +
                '<div class="ar-facelock-row" id="arFaceLockRow">' +
                  '<div><div class="ar-facelock-title">生图锁脸</div><div class="ar-facelock-sub">生图时保持角色面部特征一致</div></div>' +
                  '<div class="ar-switch" id="arFaceLockSwitch"><div class="ar-switch-thumb"></div></div>' +
                '</div>' +
                '<div class="ar-facelock-panel" id="arFaceLockPanel">' +
                  '<div><div class="ar-field-label">提示词</div><div class="ar-seg" id="arFaceLockModeSeg"><div class="ar-seg-btn active" data-fl-mode="builtin">默认</div><div class="ar-seg-btn" data-fl-mode="custom">自定义</div></div></div>' +
                  '<div id="arFaceLockBuiltinBox"><div class="ar-field-label">默认提示词</div><div class="ar-builtin-preview">' + escapeHtml(BUILTIN_FACE_LOCK_PROMPT) + '</div></div>' +
                  '<div id="arFaceLockCustomBox" style="display:none;"><div class="ar-field-label">自定义提示词</div><div class="ar-input-box"><textarea class="ar-textarea" style="min-height:115px;" id="arFaceLockCustomInput" placeholder="填写自定义锁脸提示词..."' + NO_AUTO + '></textarea></div></div>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="ar-editor-foot">' +
          '<div class="ar-danger-btn" id="arDeleteCharBtn" style="display:none;">删除</div>' +
          '<div class="ar-primary-btn" id="arSaveCharBtn">保存档案</div>' +
        '</div>' +
      '</div>' +
      '<div class="ar-modal" id="arExportModal">' +
        '<div class="ar-dialog">' +
          '<div class="ar-dialog-close" id="arCloseExportModal">' + SVG_CLOSE + '</div>' +
          '<div class="ar-dialog-title" id="arExportDialogTitle">选择导出格式</div>' +
          '<div class="ar-export-list" id="arExportFmtList">' +
            '<div class="ar-export-opt" data-export-fmt="json"><div class="ar-export-name">JSON 完整备份</div><div class="ar-export-desc">含全部资料、人设、NPC 及头像立绘</div></div>' +
            '<div class="ar-export-opt" data-export-fmt="png"><div class="ar-export-name">PNG 角色卡图</div><div class="ar-export-desc">可存相册/进酒馆，含完整扩展数据与 NPC</div></div>' +
            '<div class="ar-export-opt" data-export-fmt="md"><div class="ar-export-name">Markdown 文本版</div><div class="ar-export-desc">排版整齐的纯文字设定，适合备忘录阅读</div></div>' +
          '</div>' +
          '<div class="ar-png-form" id="arPngForm">' +
            '<div class="ar-png-preview-box"><img class="ar-png-preview-img" id="arPngPreviewImg" alt="角色卡预览"></div>' +
            '<div class="ar-input-box"><input type="text" class="ar-input" id="arPngAuthorInp" placeholder="作者署名（第 3 行 By 后面）"' + NO_AUTO + '></div>' +
            '<div class="ar-input-box">' +
              '<select class="ar-select" id="arPngRuleSelect">' +
                '<option value="禁止二改二传">禁止二改二传</option>' +
                '<option value="禁止二传">禁止二传</option>' +
                '<option value="禁止二改">禁止二改</option>' +
                '<option value="允许二传">允许二传</option>' +
                '<option value="允许二改">允许二改</option>' +
                '<option value="需要标源">需要标源</option>' +
                '<option value="允许私下改">允许私下改</option>' +
                '<option value="允许二改 · 需要标源">允许二改 · 需要标源</option>' +
                '<option value="允许私下改 · 禁止二传">允许私下改 · 禁止二传</option>' +
              '</select>' +
            '</div>' +
            '<div class="ar-input-box"><input type="text" class="ar-input" id="arPngTagsInp" placeholder="词条标签（空格隔开，如：角色卡 纯爱 傲娇）"' + NO_AUTO + '></div>' +
            '<div style="display:flex;gap:8px;margin-top:2px;">' +
              '<div class="ar-danger-btn" id="arPngBackBtn" style="height:40px;flex:0.8;color:var(--ar-text);background:var(--ar-soft);">返回</div>' +
              '<div class="ar-primary-btn" id="arPngSaveBtn" style="height:40px;">保存 / 分享 PNG</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="ar-toast" id="arToast"></div>' +
      '<input type="file" id="arInputCharAvatar" accept="image/*" style="display:none;">' +
      '<input type="file" id="arInputCharPortrait" accept="image/*" style="display:none;">' +
      '<input type="file" id="arInputNpcAvatar" accept="image/*" style="display:none;">' +
      '<input type="file" id="arInputImport" accept=".json,.png,application/json,image/png" style="display:none;">' +
    '</div>';

  /* ---------------- 触控按压与 iOS visualViewport 键盘适配 ---------------- */
  var PRESS_SEL = '.ar-back, .ar-add-btn, .ar-pill-btn, .ar-pill-more, .ar-card, .ar-card-more, .ar-tab, .ar-top-tab, .ar-icon-circle, .ar-rand-btn, .ar-group-chip, .ar-seg-btn, .ar-npc-add, .ar-npc-head, .ar-npc-del, .ar-primary-btn, .ar-danger-btn, .ar-export-opt, .ar-dialog-close, .ar-portrait-box, .ar-mini-pill, .ar-search-cancel, .ar-net-edit-btn, .ar-batch-all, .ar-batch-btn';
  var pressedEl = null, pressSx = 0, pressSy = 0;
  function clearPress() { if (pressedEl) { pressedEl.classList.remove('is-pressed'); pressedEl = null; } }
  root.addEventListener('touchstart', function (e) {
    var t = e.target && e.target.closest ? e.target.closest(PRESS_SEL) : null;
    if (!t) return;
    clearPress(); pressedEl = t; t.classList.add('is-pressed');
    if (e.touches && e.touches[0]) { pressSx = e.touches[0].clientX; pressSy = e.touches[0].clientY; }
  }, { passive: true });
  root.addEventListener('touchmove', function (e) {
    if (!pressedEl || !e.touches || !e.touches[0]) return;
    if (Math.hypot(e.touches[0].clientX - pressSx, e.touches[0].clientY - pressSy) > 10) clearPress();
  }, { passive: true });
  root.addEventListener('touchend', clearPress, { passive: true });
  root.addEventListener('touchcancel', clearPress, { passive: true });

  var shellEl = document.getElementById('arShell');
  var editorEl = document.getElementById('arEditor');
  var renameModal = document.getElementById('arRenameGroupModal');

  function scrollEditorFieldIntoView(inp) {
    if (!inp) return;
    var sc = inp.closest('.ar-page');
    if (!sc) return;
    var vv = window.visualViewport, sr = sc.getBoundingClientRect(), ir = inp.getBoundingClientRect();
    var viewBottom = vv ? (vv.offsetTop + vv.height) : window.innerHeight;
    var safeBottom = Math.min(sr.bottom, viewBottom - 72);
    if (ir.bottom > safeBottom) sc.scrollTop += (ir.bottom - safeBottom + 16);
    else if (ir.top < sr.top + 16) sc.scrollTop -= (sr.top + 16 - ir.top);
  }

  function syncArchiveKbViewport() {
    var vv = window.visualViewport, vh = vv ? vv.height : window.innerHeight;
    var kbOpen = vv ? ((window.innerHeight - vh) > 80) : false;
    shellEl.classList.toggle('is-kb-open', kbOpen);
    if (renameModal && renameModal.classList.contains('open')) {
      renameModal.style.height = kbOpen ? (vh + 'px') : '';
      renameModal.style.bottom = kbOpen ? 'auto' : '';
      renameModal.classList.toggle('is-kb-open', kbOpen);
    }
    if (!editorEl || !editorEl.classList.contains('open')) return;
    editorEl.style.height = kbOpen ? (vh + 'px') : '';
    editorEl.style.bottom = kbOpen ? 'auto' : '';
    editorEl.classList.toggle('is-kb-open', kbOpen);
    if (kbOpen) {
      window.scrollTo(0, 0);
      var ae = document.activeElement;
      if (ae && editorEl.contains(ae) && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA')) scrollEditorFieldIntoView(ae);
    }
  }

  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', syncArchiveKbViewport);
    window.visualViewport.addEventListener('scroll', syncArchiveKbViewport);
  }
  root.addEventListener('focusin', function (e) {
    var t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) {
      setTimeout(function () { syncArchiveKbViewport(); scrollEditorFieldIntoView(t); }, 120);
      setTimeout(function () { syncArchiveKbViewport(); scrollEditorFieldIntoView(t); }, 340);
    }
  });
  root.addEventListener('focusout', function () { setTimeout(syncArchiveKbViewport, 120); });

  var toastTimer = null;
  function showToast(msg) {
    var el = document.getElementById('arToast');
    el.textContent = msg; el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 1800);
  }

  /* ---------------- 搜索与批量整理 ---------------- */
  var searchWrap = document.getElementById('arSearchWrap');
  var searchInp = document.getElementById('arSearchInp');
  var searchClear = document.getElementById('arSearchClear');
  var searchToggleBtn = document.getElementById('arSearchToggleBtn');
  var batchToggleBtn = document.getElementById('arBatchToggleBtn');

  function setSearchOpen(open) {
    searchOpen = !!open;
    searchWrap.classList.toggle('open', searchOpen);
    searchToggleBtn.classList.toggle('active', searchOpen);
    if (searchOpen) {
      setTimeout(function () { searchInp.focus(); }, 60);
    } else {
      searchQuery = '';
      searchInp.value = '';
      searchClear.classList.remove('show');
      searchInp.blur();
      renderCharsList();
    }
  }

  function setBatchMode(on) {
    batchMode = !!on;
    batchSelectedIds = {};
    shellEl.classList.toggle('is-batch', batchMode);
    batchToggleBtn.classList.toggle('active', batchMode);
    if (batchMode && searchOpen) setSearchOpen(false);
    syncBatchBar();
    renderCharsList();
  }

  function getFilteredChars() {
    var list = getChars();
    var filtered = activeGroupFilter === '全部' ? list : list.filter(function (c) { return (c.group || 'Default') === activeGroupFilter; });
    var q = searchQuery.trim().toLowerCase();
    if (q) {
      filtered = filtered.filter(function (c) {
        return ((c.name || '') + ' ' + (c.nickname || '') + ' ' + (c.handle || '') + ' ' + (c.bio || '') + ' ' + (c.group || '')).toLowerCase().indexOf(q) !== -1;
      });
    }
    var pinned = [], normal = [];
    filtered.forEach(function (c) { (c.pinned ? pinned : normal).push(c); });
    return pinned.concat(normal);
  }

  function syncBatchBar() {
    var ids = Object.keys(batchSelectedIds).filter(function (k) { return batchSelectedIds[k]; });
    var visible = getFilteredChars();
    document.getElementById('arBatchCount').textContent = '已选 ' + ids.length;
    document.getElementById('arBatchAllBtn').textContent = (visible.length && ids.length >= visible.length) ? '取消全选' : '全选';
    var sel = document.getElementById('arBatchMoveSel');
    sel.innerHTML = '<option value="" disabled selected hidden>移至分组</option>' + getGroups().map(function (g) {
      return '<option value="' + escapeHtml(g) + '">' + escapeHtml(g) + '</option>';
    }).join('');
    sel.value = '';
  }

  searchToggleBtn.addEventListener('click', function () { setSearchOpen(!searchOpen); });
  document.getElementById('arSearchCancel').addEventListener('click', function () { setSearchOpen(false); });
  searchClear.addEventListener('click', function () {
    searchQuery = ''; searchInp.value = ''; searchClear.classList.remove('show');
    renderCharsList(); searchInp.focus();
  });
  searchInp.addEventListener('input', function () {
    searchQuery = searchInp.value || '';
    searchClear.classList.toggle('show', !!searchQuery);
    renderCharsList();
  });

  batchToggleBtn.addEventListener('click', function () { setBatchMode(!batchMode); });
  document.getElementById('arBatchAllBtn').addEventListener('click', function () {
    var visible = getFilteredChars();
    var selectedCount = visible.filter(function (c) { return batchSelectedIds[c.id]; }).length;
    var selectAll = selectedCount < visible.length;
    visible.forEach(function (c) { if (selectAll) batchSelectedIds[c.id] = true; else delete batchSelectedIds[c.id]; });
    syncBatchBar(); renderCharsList();
  });

  document.getElementById('arBatchMoveSel').addEventListener('change', function () {
    var targetGroup = this.value;
    this.value = '';
    var ids = Object.keys(batchSelectedIds).filter(function (k) { return batchSelectedIds[k]; });
    if (!targetGroup || !ids.length) { showToast('请先选择角色'); return; }
    var list = getChars();
    list.forEach(function (c) { if (ids.indexOf(c.id) !== -1) c.group = targetGroup; });
    saveChars(list);
    setBatchMode(false);
    showToast('已移入分组「' + targetGroup + '」');
  });

  document.getElementById('arBatchExportBtn').addEventListener('click', function () {
    var ids = Object.keys(batchSelectedIds).filter(function (k) { return batchSelectedIds[k]; });
    if (!ids.length) { showToast('请先选择要导出的角色'); return; }
    var items = getChars().filter(function (c) { return ids.indexOf(c.id) !== -1; }).map(function (c) {
      var copy = JSON.parse(JSON.stringify(c));
      copy.avatar = getCharAvatar(c.id) || '';
      copy.portrait = getCharPortrait(c.id) || '';
      if (Array.isArray(copy.npcs)) copy.npcs.forEach(function (n) { if (n.hasSocial && npcAvatarCache[n.id]) n.avatar = npcAvatarCache[n.id]; });
      return copy;
    });
    var payload = { format: 'xiaoshouji_archive_batch_v1', exportedAt: new Date().toISOString(), items: items };
    downloadBlob(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' }), 'archive_batch_' + items.length + '.json');
    setBatchMode(false);
    showToast('已批量导出 ' + items.length + ' 个角色');
  });

  /* ---------------- 首页分组：原生 <select> 编辑/删除 + 长按纯拖动排序 ---------------- */
  var filterBar = document.getElementById('arGroupFilterBar');

  function closeRenameModal() {
    renameModal.classList.remove('open', 'is-kb-open');
    renameModal.style.height = ''; renameModal.style.bottom = '';
    renameTargetGroup = '';
  }

  function openRenameGroupModal(gName) {
    if (!gName || gName === '全部' || gName === 'Default') return;
    renameTargetGroup = gName;
    var inp = document.getElementById('arRenameGroupInp');
    inp.value = gName;
    renameModal.classList.add('open');
    setTimeout(function () { inp.focus(); syncArchiveKbViewport(); }, 80);
  }

  function deleteCustomGroup(gName) {
    if (!gName || gName === '全部' || gName === 'Default') return;
    if (!confirm('确定删除分组「' + gName + '」吗？该分组下的角色将归回 Default。')) return;
    saveGroups(getGroups().filter(function (x) { return x !== gName; }));
    var chars = getChars(), changed = false;
    chars.forEach(function (c) { if (c.group === gName) { c.group = 'Default'; changed = true; } });
    if (changed) saveChars(chars);
    if (activeGroupFilter === gName) activeGroupFilter = '全部';
    if (netGroupFilter === gName) netGroupFilter = '全部';
    if (tempGroup === gName) tempGroup = 'Default';
    renderCharsList(); renderEditorGroups();
    showToast('已删除分组「' + gName + '」');
  }

  renameModal.addEventListener('click', function (e) { if (e.target === renameModal) closeRenameModal(); });
  document.getElementById('arCloseRenameGroup').addEventListener('click', closeRenameModal);
  document.getElementById('arRenameGroupCancel').addEventListener('click', closeRenameModal);
  document.getElementById('arRenameGroupOk').addEventListener('click', function () {
    var oldName = renameTargetGroup;
    var newName = (document.getElementById('arRenameGroupInp').value || '').trim();
    closeRenameModal();
    if (!oldName || !newName || newName === oldName || newName === '全部') return;
    var groups = getGroups();
    if (groups.indexOf(newName) !== -1) { showToast('已存在同名分组'); return; }
    var idx = groups.indexOf(oldName);
    if (idx !== -1) { groups[idx] = newName; saveGroups(groups); }
    var chars = getChars(), changed = false;
    chars.forEach(function (c) { if (c.group === oldName) { c.group = newName; changed = true; } });
    if (changed) saveChars(chars);
    if (activeGroupFilter === oldName) activeGroupFilter = newName;
    if (netGroupFilter === oldName) netGroupFilter = newName;
    if (tempGroup === oldName) tempGroup = newName;
    renderCharsList(); renderEditorGroups();
    showToast('已重命名为「' + newName + '」');
  });

  filterBar.addEventListener('change', function (e) {
    var sel = e.target.closest('.ar-pill-native-select');
    if (!sel) return;
    var action = sel.value, gName = sel.getAttribute('data-group-menu');
    sel.value = '';
    if (action === 'edit') openRenameGroupModal(gName);
    else if (action === 'delete') deleteCustomGroup(gName);
  });

  (function bindGroupPillGestures() {
    var holdTimer = null, holdPill = null, dragReady = false, didDrag = false, suppressClick = false, sx = 0, sy = 0;
    function clearHold() {
      if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; }
      if (holdPill) { holdPill.classList.remove('is-holding'); }
    }
    filterBar.addEventListener('touchstart', function (e) {
      if (e.target.closest('.ar-pill-more')) return;
      var pill = e.target.closest('.ar-pill-btn[data-filter-group]');
      if (!pill || e.touches.length !== 1) return;
      var g = pill.getAttribute('data-filter-group');
      if (g === '全部' || g === 'Default') return;
      sx = e.touches[0].clientX; sy = e.touches[0].clientY;
      holdPill = pill; dragReady = false; didDrag = false; suppressClick = false;
      clearHold();
      holdTimer = setTimeout(function () {
        dragReady = true;
        pill.classList.remove('is-pressed');
        pill.classList.add('is-holding');
        if (navigator.vibrate) { try { navigator.vibrate(14); } catch (err) {} }
      }, 320);
    }, { passive: true });

    filterBar.addEventListener('touchmove', function (e) {
      if (!holdPill || e.touches.length !== 1) return;
      var tx = e.touches[0].clientX, ty = e.touches[0].clientY;
      if (!dragReady) {
        if (Math.hypot(tx - sx, ty - sy) > 10) { clearHold(); holdPill = null; }
        return;
      }
      e.preventDefault();
      if (Math.hypot(tx - sx, ty - sy) > 10) didDrag = true;
      var siblings = Array.prototype.slice.call(filterBar.querySelectorAll('.ar-pill-btn[data-filter-group]')).filter(function (el) {
        var g = el.getAttribute('data-filter-group');
        return g !== '全部' && g !== 'Default';
      });
      for (var i = 0; i < siblings.length; i++) {
        var other = siblings[i];
        if (other === holdPill) continue;
        var rect = other.getBoundingClientRect(), mid = rect.left + rect.width / 2;
        if (tx < mid && (holdPill.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_PRECEDING)) { filterBar.insertBefore(holdPill, other); break; }
        if (tx > mid && (holdPill.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING)) { filterBar.insertBefore(holdPill, other.nextSibling); break; }
      }
    }, { passive: false });

    function finishGesture() {
      var pill = holdPill, wasReady = dragReady, wasDragged = didDrag;
      clearHold(); holdPill = null; dragReady = false; didDrag = false;
      if (!pill || !wasReady) return;
      suppressClick = true;
      if (wasDragged) {
        var customOrder = Array.prototype.slice.call(filterBar.querySelectorAll('.ar-pill-btn[data-filter-group]'))
          .map(function (el) { return el.getAttribute('data-filter-group'); })
          .filter(function (g) { return g && g !== '全部' && g !== 'Default'; });
        saveGroups(['Default'].concat(customOrder));
        showToast('已更新分组顺序');
      }
    }

    filterBar.addEventListener('touchend', finishGesture, { passive: true });
    filterBar.addEventListener('touchcancel', finishGesture, { passive: true });
    filterBar.addEventListener('click', function (e) {
      if (e.target.closest('.ar-pill-more')) return;
      if (suppressClick) { suppressClick = false; e.stopPropagation(); e.preventDefault(); return; }
      var pill = e.target.closest('[data-filter-group]');
      if (pill) { activeGroupFilter = pill.getAttribute('data-filter-group'); renderCharsList(); if (batchMode) syncBatchBar(); }
    });
  })();

  /* ---------------- 角色置顶与复制 ---------------- */
  function togglePinChar(id) {
    var list = getChars(), idx = list.findIndex(function (c) { return c.id === id; });
    if (idx === -1) return;
    list[idx].pinned = !list[idx].pinned;
    saveChars(list); renderCharsList();
    showToast(list[idx].pinned ? '已置顶' : '已取消置顶');
  }

  function duplicateChar(id) {
    var list = getChars(), src = list.find(function (c) { return c.id === id; });
    if (!src) return;
    var newId = 'char_' + Date.now();
    var copy = JSON.parse(JSON.stringify(src));
    copy.id = newId;
    copy.isBuiltin = false;
    copy.pinned = false;
    copy.name = copy.name ? (copy.name + ' 副本') : '';
    copy.nickname = copy.nickname ? (copy.nickname + ' 副本') : (copy.name || '新角色 副本');
    copy.handle = genHandle();
    copy.updatedAt = Date.now();
    if (Array.isArray(copy.npcs)) {
      copy.npcs = copy.npcs.map(function (n, idx) {
        var oldNid = n.id, newNid = 'npc_' + Date.now() + '_' + idx;
        n.id = newNid;
        if (npcAvatarCache[oldNid]) { npcAvatarCache[newNid] = npcAvatarCache[oldNid]; PhoneDB.set('archive_npc_avatar_' + newNid, npcAvatarCache[oldNid]); }
        return n;
      });
    }
    var av = getCharAvatar(id), pt = getCharPortrait(id);
    if (av && av !== BUILTIN_DEFAULT_AVATAR) { charAvatarCache[newId] = av; PhoneDB.set('archive_char_avatar_' + newId, av); }
    if (pt) { charPortraitCache[newId] = pt; PhoneDB.set('archive_char_portrait_' + newId, pt); }
    list.unshift(copy);
    saveChars(list); renderCharsList();
    showToast('已复制为新角色');
  }

  /* ---------------- PNG 角色卡编解码与绘制 ---------------- */
  var CRC_TABLE = (function () {
    var table = new Uint32Array(256);
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      table[n] = c >>> 0;
    }
    return table;
  })();
  function crc32(bytes) { var c = 0xffffffff; for (var i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
  function utf8ToB64(str) { return btoa(unescape(encodeURIComponent(str))); }
  function b64ToUtf8(b64) { return decodeURIComponent(escape(atob(b64))); }

  function buildPngWithChara(pngBuf, jsonStr) {
    var src = new Uint8Array(pngBuf), b64 = utf8ToB64(jsonStr), keyBytes = [99, 104, 97, 114, 97, 0];
    var textBytes = new Uint8Array(keyBytes.length + b64.length);
    for (var i = 0; i < keyBytes.length; i++) textBytes[i] = keyBytes[i];
    for (var j = 0; j < b64.length; j++) textBytes[keyBytes.length + j] = b64.charCodeAt(j);
    var typeAndData = new Uint8Array(4 + textBytes.length);
    typeAndData[0] = 116; typeAndData[1] = 69; typeAndData[2] = 88; typeAndData[3] = 116;
    typeAndData.set(textBytes, 4);
    var chunk = new Uint8Array(12 + textBytes.length);
    new DataView(chunk.buffer).setUint32(0, textBytes.length);
    chunk.set(typeAndData, 4);
    new DataView(chunk.buffer).setUint32(8 + textBytes.length, crc32(typeAndData));
    var pos = 8;
    while (pos + 12 <= src.length) {
      var len = (src[pos] << 24) | (src[pos + 1] << 16) | (src[pos + 2] << 8) | src[pos + 3];
      var type = String.fromCharCode(src[pos + 4], src[pos + 5], src[pos + 6], src[pos + 7]);
      if (type === 'IEND') break;
      pos += 12 + len;
    }
    var out = new Uint8Array(src.length + chunk.length);
    out.set(src.slice(0, pos), 0); out.set(chunk, pos); out.set(src.slice(pos), pos + chunk.length);
    return new Blob([out], { type: 'image/png' });
  }

  function extractCharaFromPng(buf) {
    var bytes = new Uint8Array(buf), pos = 8;
    while (pos + 12 <= bytes.length) {
      var len = new DataView(bytes.buffer, pos, 8).getUint32(0);
      var type = String.fromCharCode(bytes[pos + 4], bytes[pos + 5], bytes[pos + 6], bytes[pos + 7]);
      if (type === 'tEXt') {
        var data = bytes.slice(pos + 8, pos + 8 + len), nul = data.indexOf(0);
        if (nul > 0 && String.fromCharCode.apply(null, data.slice(0, nul)) === 'chara') {
          var b64 = '';
          for (var i = nul + 1; i < data.length; i++) b64 += String.fromCharCode(data[i]);
          return JSON.parse(b64ToUtf8(b64));
        }
      }
      if (type === 'IEND') break;
      pos += 12 + len;
    }
    return null;
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function fitText(ctx, text, maxW) {
    var s = String(text || '');
    if (ctx.measureText(s).width <= maxW) return s;
    while (s.length > 1 && ctx.measureText(s + '...').width > maxW) s = s.slice(0, -1);
    return s + '...';
  }
  function drawFallbackFace(ctx, cx, cy) {
    ctx.fillStyle = '#0d0d0d';
    [-124, 124].forEach(function (dx) {
      var ex = cx + dx, topY = cy - 64, botY = cy + 36;
      ctx.beginPath(); ctx.moveTo(ex - 45, topY); ctx.lineTo(ex + 45, topY);
      ctx.bezierCurveTo(ex + 50, topY + 62, ex + 30, botY, ex, botY);
      ctx.bezierCurveTo(ex - 30, botY, ex - 50, topY + 62, ex - 45, topY);
      ctx.closePath(); ctx.fill();
    });
    roundRectPath(ctx, cx - 39, cy + 58, 78, 13, 3); ctx.fill();
  }

  function createCharacterCardBuffer(bundle, meta) {
    var c = bundle.char;
    return new Promise(function (resolve) {
      var W = 1080, H = 1920, canvas = document.createElement('canvas');
      canvas.width = W; canvas.height = H;
      var ctx = canvas.getContext('2d'), fontStack = '-apple-system, BlinkMacSystemFont, "PingFang SC", "Helvetica Neue", sans-serif';

      function renderCard(img) {
        var bgGrad = ctx.createLinearGradient(0, 0, W, H);
        bgGrad.addColorStop(0, '#f4f4f6'); bgGrad.addColorStop(1, '#eaeaef');
        ctx.fillStyle = bgGrad; ctx.fillRect(0, 0, W, H);
        var cardX = 96, cardY = 120, cardW = 888, cardH = 1680;
        ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.06)'; ctx.shadowBlur = 44; ctx.shadowOffsetY = 16;
        roundRectPath(ctx, cardX, cardY, cardW, cardH, 68); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.restore();
        var boxX = cardX + 64, boxY = cardY + 64, boxW = cardW - 128, boxH = 440;
        ctx.save(); roundRectPath(ctx, boxX, boxY, boxW, boxH, 38); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.clip();
        if (img) {
          var scale = Math.max(boxW / img.width, boxH / img.height), dw = img.width * scale, dh = img.height * scale;
          ctx.drawImage(img, boxX + (boxW - dw) / 2, boxY + (boxH - dh) / 2, dw, dh);
        } else drawFallbackFace(ctx, boxX + boxW / 2, boxY + boxH / 2);
        ctx.restore();
        roundRectPath(ctx, boxX, boxY, boxW, boxH, 38); ctx.lineWidth = 2; ctx.strokeStyle = '#ebebef'; ctx.stroke();

        var charTitle = (c.name || c.nickname || 'CHAR').replace(/\.png$/i, '') + '.PNG';
        ctx.fillStyle = '#111111'; ctx.font = '700 46px ' + fontStack; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.fillText(fitText(ctx, charTitle, boxW), boxX, boxY + boxH + 88);

        var now = new Date(), dateStr = now.getFullYear() + '.' + String(now.getMonth() + 1).padStart(2, '0') + '.' + String(now.getDate()).padStart(2, '0');
        var rows = ['Character Card · PNG', dateStr, 'By ' + (meta.author || '77'), meta.rule || DEFAULT_PNG_RULE, 'From 77 Phone'];
        rows.forEach(function (txt, i) {
          var ry = boxY + boxH + 178 + i * 96;
          roundRectPath(ctx, boxX, ry - 24, 48, 48, 12); ctx.fillStyle = '#111111'; ctx.fill();
          ctx.fillStyle = '#ffffff'; ctx.font = '700 25px ' + fontStack; ctx.textAlign = 'center'; ctx.fillText(String(i + 1), boxX + 24, ry + 1);
          ctx.fillStyle = '#1c1c1e'; ctx.font = '400 33px ' + fontStack; ctx.textAlign = 'left'; ctx.fillText(fitText(ctx, txt, boxW - 116), boxX + 74, ry + 1);
          ctx.fillStyle = '#d1d1d6'; ctx.beginPath(); var tx = boxX + boxW - 10; ctx.moveTo(tx - 14, ry - 8); ctx.lineTo(tx, ry); ctx.lineTo(tx - 14, ry + 8); ctx.closePath(); ctx.fill();
        });

        var curY = boxY + boxH + 178 + 5 * 96 + 8;
        var tags = (meta.tags || '').split(/[\s,，、]+/).filter(Boolean).slice(0, 8);
        if (tags.length) {
          var txCur = boxX; ctx.font = '600 28px ' + fontStack;
          tags.forEach(function (tg) {
            var tw = ctx.measureText(tg).width + 30;
            if (txCur + tw > boxX + boxW) { txCur = boxX; curY += 58; }
            if (curY < cardY + cardH - 270) {
              roundRectPath(ctx, txCur, curY, tw, 46, 11); ctx.fillStyle = '#ebebef'; ctx.fill();
              ctx.fillStyle = '#2c2c2e'; ctx.textAlign = 'left'; ctx.fillText(tg, txCur + 15, curY + 24);
              txCur += tw + 10;
            }
          });
          curY += 68;
        }
        var bioText = (c.bio || '').trim();
        if (bioText && curY < cardY + cardH - 220) {
          ctx.fillStyle = '#8e8e93'; ctx.font = '400 28px ' + fontStack; ctx.textAlign = 'left';
          var line = '', lines = [];
          for (var ch = 0; ch < bioText.length; ch++) {
            var test = line + bioText[ch];
            if (ctx.measureText(test).width > boxW) { lines.push(line); line = bioText[ch]; if (lines.length >= 3) break; }
            else line = test;
          }
          if (line && lines.length < 3) lines.push(line);
          lines.forEach(function (ln, li) { ctx.fillText(ln, boxX, curY + li * 40); });
        }
        var btnY = cardY + cardH - 64 - 116;
        roundRectPath(ctx, boxX, btnY, boxW, 116, 58); ctx.fillStyle = '#111111'; ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.font = '600 35px ' + fontStack; ctx.textAlign = 'center';
        ctx.fillText('IMPORT', boxX + boxW / 2, btnY + 59);
        canvas.toBlob(function (blob) { blob.arrayBuffer().then(resolve); }, 'image/png');
      }
      if (c.avatar) {
        var img = new Image(); img.onload = function () { renderCard(img); }; img.onerror = function () { renderCard(null); }; img.src = c.avatar;
      } else renderCard(null);
    });
  }

  function downloadBlob(blob, filename) {
    var url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = filename; document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 3000);
  }

  function gatherEditorBundle() {
    syncNpcInputs(); syncCharRelInputs();
    var npcsWithAvatars = tempNpcs.map(function (n) {
      var copy = JSON.parse(JSON.stringify(n));
      if (copy.hasSocial && npcAvatarCache[copy.id]) copy.avatar = npcAvatarCache[copy.id];
      return copy;
    });
    return {
      format: 'xiaoshouji_archive_v1',
      exportedAt: new Date().toISOString(),
      char: {
        id: editingCharId || ('char_' + Date.now()),
        avatar: tempCharAvatar || getCharAvatar(editingCharId) || '',
        portrait: clearPortraitFlag ? '' : (tempCharPortrait || getCharPortrait(editingCharId) || ''),
        faceLockEnabled: !!tempFaceLockEnabled,
        faceLockMode: tempFaceLockMode === 'custom' ? 'custom' : 'builtin',
        faceLockCustomPrompt: (document.getElementById('arFaceLockCustomInput').value || '').trim(),
        nickname: document.getElementById('arCharNickname').value.trim(),
        bio: document.getElementById('arCharBio').value.trim(),
        handle: document.getElementById('arCharHandle').value.trim(),
        password: document.getElementById('arCharPassword').value.trim(),
        group: tempGroup || 'Default',
        name: document.getElementById('arCharName').value.trim(),
        age: document.getElementById('arCharAge').value.trim(),
        gender: tempGender,
        persona: document.getElementById('arCharPersona').value.trim(),
        npcs: npcsWithAvatars,
        charRels: tempCharRels
      }
    };
  }

  function getEditorSnapshot() {
    syncNpcInputs(); syncCharRelInputs();
    return JSON.stringify({
      av: tempCharAvatar, pt: clearPortraitFlag ? '' : tempCharPortrait, fl: tempFaceLockEnabled, flm: tempFaceLockMode,
      flc: document.getElementById('arFaceLockCustomInput').value,
      nk: document.getElementById('arCharNickname').value, bio: document.getElementById('arCharBio').value,
      hd: document.getElementById('arCharHandle').value, pw: document.getElementById('arCharPassword').value,
      gp: tempGroup, nm: document.getElementById('arCharName').value, ag: document.getElementById('arCharAge').value,
      gd: tempGender, ps: document.getElementById('arCharPersona').value, npcs: tempNpcs, rels: tempCharRels
    });
  }

  function exportAsJson(bundle, safeName) {
    downloadBlob(new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json;charset=utf-8' }), safeName + '.json');
    showToast('已导出 JSON 完整备份');
  }

  function exportAsMd(bundle, safeName) {
    var c = bundle.char;
    var lines = ['# ' + (c.name || c.nickname || '未命名角色'), '', '## 资料', '- **网名**：' + (c.nickname || '未填写'), '- **签名**：' + (c.bio || '未填写'), '- **账号**：' + (c.handle || '未填写'), '- **密码**：' + (c.password || '未填写'), '- **分组**：' + (c.group || 'Default'), '', '## 面具', '- **姓名**：' + (c.name || '未填写'), '- **年龄**：' + (c.age || '未填写'), '- **性别**：' + (c.gender || '未填写'), '', '### 人设', c.persona || '（暂无）', '', '## 交际（NPC）'];
    if (!c.npcs.length) lines.push('（暂无关联 NPC）');
    else c.npcs.forEach(function (n, idx) {
      lines.push('### ' + (idx + 1) + '. ' + (n.name || '未命名 NPC') + (n.relation ? '（' + n.relation + '）' : ''));
      lines.push(n.desc || '（暂无描述）');
      lines.push(n.hasSocial ? ('- **社交账号**：' + (n.handle || '未填') + (n.bio ? '｜签名：' + n.bio : '')) : '- **社交账号**：未设置', '');
    });
    downloadBlob(new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' }), safeName + '.md');
    showToast('已导出 Markdown 文本');
  }

  function refreshPngPreview() {
    if (!pendingPngBundle) return;
    var meta = {
      author: document.getElementById('arPngAuthorInp').value.trim() || '77',
      rule: document.getElementById('arPngRuleSelect').value || DEFAULT_PNG_RULE,
      tags: document.getElementById('arPngTagsInp').value.trim()
    };
    localStorage.setItem('phone_archive_png_author', meta.author);
    localStorage.setItem('phone_archive_png_rule', meta.rule);
    localStorage.setItem('phone_archive_png_tags_' + pendingPngBundle.char.id, meta.tags);

    var c = pendingPngBundle.char;
    var tavernV2 = {
      spec: 'chara_card_v2', spec_version: '2.0',
      data: { name: c.name || c.nickname || '未命名角色', description: c.persona || '', personality: c.bio || '', scenario: '', first_mes: '', mes_example: '', creator_notes: 'Exported from 77 Phone (' + meta.rule + ')', tags: [c.group || 'Default'], extensions: { xiaoshouji_archive: pendingPngBundle } }
    };
    createCharacterCardBuffer(pendingPngBundle, meta).then(function (buf) {
      lastPngBlob = buildPngWithChara(buf, JSON.stringify(tavernV2));
      var r = new FileReader(); r.onload = function () { document.getElementById('arPngPreviewImg').src = r.result; }; r.readAsDataURL(lastPngBlob);
    });
  }

  function saveSingleImportedChar(cData, fallbackAvatarUrl, idxOffset) {
    var newId = 'char_' + (Date.now() + (idxOffset || 0)), targetGroup = cData.group || 'Default', groups = getGroups();
    if (groups.indexOf(targetGroup) === -1) { groups.push(targetGroup); saveGroups(groups); }
    var cleanNpcs = (Array.isArray(cData.npcs) ? cData.npcs : []).map(function (n, idx) {
      var nid = 'npc_' + (Date.now() + (idxOffset || 0)) + '_' + idx;
      if (n.avatar) { npcAvatarCache[nid] = n.avatar; PhoneDB.set('archive_npc_avatar_' + nid, n.avatar); }
      return { id: nid, name: n.name || 'NPC', relation: n.relation || '', desc: n.desc || '', hasSocial: !!n.hasSocial, handle: n.handle || '', bio: n.bio || '' };
    });
    var newChar = {
      id: newId, nickname: cData.nickname || cData.name || '导入角色', bio: cData.bio || '',
      handle: cData.handle || genHandle(), password: cData.password || genPassword(), group: targetGroup,
      name: cData.name || '', age: cData.age || '', gender: cData.gender || '女', persona: cData.persona || '',
      npcs: cleanNpcs, charRels: Array.isArray(cData.charRels) ? cData.charRels : [],
      faceLockEnabled: !!cData.faceLockEnabled, faceLockMode: cData.faceLockMode === 'custom' ? 'custom' : 'builtin',
      faceLockCustomPrompt: cData.faceLockCustomPrompt || '', pinned: false, updatedAt: Date.now()
    };
    var list = getChars(); list.unshift(newChar); saveChars(list);
    var avUrl = cData.avatar || fallbackAvatarUrl || '';
    if (avUrl && avUrl !== BUILTIN_DEFAULT_AVATAR) { charAvatarCache[newId] = avUrl; PhoneDB.set('archive_char_avatar_' + newId, avUrl); }
    if (cData.portrait) { charPortraitCache[newId] = cData.portrait; PhoneDB.set('archive_char_portrait_' + newId, cData.portrait); }
    return newChar;
  }

  function importParsedData(parsed, fallbackAvatarUrl) {
    if (parsed && parsed.format === 'xiaoshouji_archive_batch_v1' && Array.isArray(parsed.items) && parsed.items.length) {
      parsed.items.forEach(function (item, idx) { saveSingleImportedChar(item, '', idx + 1); });
      renderCharsList(); if (activeHomeTab === 'network') renderNetwork();
      showToast('已批量导入 ' + parsed.items.length + ' 个角色');
      return;
    }
    var cData = null;
    if (parsed && parsed.format === 'xiaoshouji_archive_v1' && parsed.char) cData = parsed.char;
    else if (parsed && parsed.data && parsed.data.extensions && parsed.data.extensions.xiaoshouji_archive && parsed.data.extensions.xiaoshouji_archive.char) cData = parsed.data.extensions.xiaoshouji_archive.char;
    else if (parsed && (parsed.data || parsed.name)) {
      var d = parsed.data || parsed;
      cData = { avatar: fallbackAvatarUrl || '', nickname: d.name || '导入角色', bio: d.personality || '', handle: genHandle(), password: genPassword(), group: (Array.isArray(d.tags) && d.tags[0]) ? d.tags[0] : 'Default', name: d.name || '', age: '', gender: '女', persona: [d.description, d.scenario].filter(Boolean).join('\n\n'), npcs: [], charRels: [] };
    }
    if (!cData) { showToast('无法识别该文件格式'); return; }
    var newChar = saveSingleImportedChar(cData, fallbackAvatarUrl, 0);
    netCharId = newChar.id; selectedNpcId = ''; renderCharsList();
    if (activeHomeTab === 'network') renderNetwork();
    showToast('已导入「' + (newChar.name || newChar.nickname) + '」');
  }

  /* ---------------- 列表、关系网与编辑器渲染 ---------------- */
  function renderCharsList() {
    var list = getChars(), groups = getGroups();
    if (activeGroupFilter !== '全部' && groups.indexOf(activeGroupFilter) === -1) activeGroupFilter = '全部';
    filterBar.innerHTML = ['全部'].concat(groups).map(function (g) {
      var isActive = activeGroupFilter === g;
      var canManage = isActive && g !== '全部' && g !== 'Default';
      var moreHtml = canManage
        ? '<span class="ar-pill-more" aria-label="分组操作">' + SVG_MORE +
            '<select class="ar-pill-native-select" data-group-menu="' + escapeHtml(g) + '">' +
              '<option value="" disabled selected hidden>分组操作</option>' +
              '<option value="edit">编辑</option><option value="delete">删除</option>' +
            '</select>' +
          '</span>'
        : '';
      return '<div class="ar-pill-btn' + (isActive ? ' active' : '') + (canManage ? ' has-more' : '') + '" data-filter-group="' + escapeHtml(g) + '"><span>' + escapeHtml(g) + '</span>' + moreHtml + '</div>';
    }).join('');

    var filtered = getFilteredChars(), box = document.getElementById('arCharList');
    if (!filtered.length) {
      var emptyTitle = searchQuery.trim() ? '未找到匹配角色' : (list.length ? '该分组暂无角色' : '还没有角色档案');
      var emptySub = searchQuery.trim() ? '可尝试更换关键词或清空搜索' : '点击右上角「+ 新建」或导入图标添加角色';
      box.innerHTML = '<div class="ar-empty"><div class="ar-empty-title">' + emptyTitle + '</div><div class="ar-empty-sub">' + emptySub + '</div></div>';
      return;
    }

    box.innerHTML = filtered.map(function (c) {
      var av = getCharAvatar(c.id), displayName = c.name || c.nickname || '未命名';
      var isSel = !!batchSelectedIds[c.id];
      var pinHtml = c.pinned ? '<span class="ar-pin-badge" aria-label="已置顶">' + SVG_PIN + '</span>' : '';
      var handleHtml = c.handle ? '<div class="ar-card-handle">' + escapeHtml(c.handle) + '</div>' : '';
      var bioHtml = c.bio ? '<div class="ar-card-bio">' + escapeHtml(c.bio) + '</div>' : '';
      var moreMenu =
        '<div class="ar-card-more" aria-label="快捷操作">' + SVG_MORE +
          '<select class="ar-pill-native-select" data-char-menu="' + escapeHtml(c.id) + '">' +
            '<option value="" disabled selected hidden>操作</option>' +
            '<option value="pin">' + (c.pinned ? '取消置顶' : '置顶') + '</option>' +
            '<option value="dup">复制为新角色</option>' +
            '<option value="edit">编辑档案</option>' +
          '</select>' +
        '</div>';
      return (
        '<div class="ar-card' + (isSel ? ' is-selected' : '') + '" data-edit-char="' + escapeHtml(c.id) + '">' +
          '<div class="ar-batch-check' + (isSel ? ' checked' : '') + '">' + SVG_CHECK + '</div>' +
          '<div class="ar-avatar' + (av ? ' has-img' : '') + '"' + (av ? ' style="background-image:url(\'' + av + '\')"' : '') + '>' + (av ? '' : escapeHtml(displayName.slice(0, 1))) + '</div>' +
          '<div class="ar-card-info">' +
            '<div class="ar-card-top">' + pinHtml + '<div class="ar-card-name">' + escapeHtml(displayName) + '</div><span class="ar-card-tag">' + escapeHtml(c.group || 'Default') + '</span></div>' +
            handleHtml + bioHtml +
          '</div>' +
          moreMenu + SVG_CHEVRON +
        '</div>'
      );
    }).join('');
  }

  function renderNetwork() {
    var allList = getChars(), groups = getGroups(), box = document.getElementById('arNetworkContent');
    if (!allList.length) {
      box.innerHTML = '<div class="ar-empty"><div class="ar-empty-title">暂无关系网</div><div class="ar-empty-sub">先在「Char」页面新建并保存角色，这里会自动生成关系图谱</div></div>';
      return;
    }
    if (netGroupFilter !== '全部' && groups.indexOf(netGroupFilter) === -1) netGroupFilter = '全部';
    var groupBarHtml = groups.length > 1
      ? '<div class="ar-pills-row">' + ['全部'].concat(groups).map(function (g) {
          return '<div class="ar-pill-btn' + (netGroupFilter === g ? ' active' : '') + '" data-net-group="' + escapeHtml(g) + '">' + escapeHtml(g) + '</div>';
        }).join('') + '</div>'
      : '';
    var list = netGroupFilter === '全部' ? allList : allList.filter(function (c) { return (c.group || 'Default') === netGroupFilter; });
    if (!list.length) {
      box.innerHTML = groupBarHtml + '<div class="ar-empty"><div class="ar-empty-title">该分组暂无角色</div><div class="ar-empty-sub">切换其他分组或在「Char」中分配角色</div></div>';
      return;
    }
    var activeChar = list.find(function (c) { return c.id === netCharId; }) || list[0];
    netCharId = activeChar.id;
    var pillsHtml = list.length > 1
      ? '<div class="ar-pills-row">' + list.map(function (c) {
          return '<div class="ar-pill-btn' + (c.id === activeChar.id ? ' active' : '') + '" data-net-char="' + escapeHtml(c.id) + '">' + escapeHtml(c.name || c.nickname || '未命名') + '</div>';
        }).join('') + '</div>'
      : '';
    var centerName = activeChar.name || activeChar.nickname || '主角', centerAv = getCharAvatar(activeChar.id);
    var linesSvg = '', relLabelsHtml = '';
    var nodesHtml = '<div class="ar-net-node is-center" style="left:50%;top:50%;" data-net-center="' + escapeHtml(activeChar.id) + '"><div class="ar-net-circle' + (centerAv ? ' has-img' : '') + '"' + (centerAv ? ' style="background-image:url(\'' + centerAv + '\')"' : '') + '>' + (centerAv ? '' : escapeHtml(centerName.slice(0, 1))) + '</div><div class="ar-net-label">' + escapeHtml(centerName) + '</div></div>';
    var peers = [];
    (Array.isArray(activeChar.charRels) ? activeChar.charRels : []).forEach(function (cr) {
      var target = allList.find(function (c) { return c.id === cr.targetId; });
      if (target) peers.push({ kind: 'char', id: target.id, name: target.name || target.nickname || 'Char', relation: cr.relation || '', avatar: getCharAvatar(target.id), hasSocial: true });
    });
    (Array.isArray(activeChar.npcs) ? activeChar.npcs : []).forEach(function (npc) {
      peers.push({ kind: 'npc', id: npc.id, name: npc.name || 'NPC', relation: npc.relation || '', avatar: npc.hasSocial ? (npcAvatarCache[npc.id] || '') : '', hasSocial: !!npc.hasSocial });
    });
    peers.forEach(function (node, idx) {
      var angle = (Math.PI * 2 * idx) / peers.length - Math.PI / 2, xPct = 50 + 36 * Math.cos(angle), yPct = 50 + 36 * Math.sin(angle);
      var attr = node.kind === 'char' ? 'data-net-char="' + escapeHtml(node.id) + '"' : 'data-net-npc="' + escapeHtml(node.id) + '"';
      linesSvg += '<line x1="50%" y1="50%" x2="' + xPct.toFixed(1) + '%" y2="' + yPct.toFixed(1) + '%" stroke="' + (node.kind === 'char' ? 'currentColor' : '#8e8e93') + '" stroke-width="1.5"' + (node.kind === 'char' ? '' : ' stroke-dasharray="4 3"') + ' />';
      if (node.relation) relLabelsHtml += '<div class="ar-net-rel" style="left:' + ((50 + xPct) / 2).toFixed(1) + '%;top:' + ((50 + yPct) / 2).toFixed(1) + '%;">' + escapeHtml(node.relation) + '</div>';
      nodesHtml += '<div class="ar-net-node' + (selectedNpcId === node.id ? ' selected' : '') + '" style="left:' + xPct.toFixed(1) + '%;top:' + yPct.toFixed(1) + '%;" ' + attr + '><div class="ar-net-circle' + (node.avatar ? ' has-img' : '') + '"' + (node.avatar ? ' style="background-image:url(\'' + node.avatar + '\')"' : '') + '>' + (node.avatar ? '' : escapeHtml(node.name.slice(0, 1))) + (node.hasSocial ? '<span class="ar-net-social-dot"></span>' : '') + '</div><div class="ar-net-label">' + escapeHtml(node.name) + '</div></div>';
    });
    var cardHead = '<div class="ar-net-card-head"><div class="ar-net-card-title">' + escapeHtml(centerName) + ' · ' + escapeHtml(activeChar.group || 'Default') + '</div><div class="ar-net-edit-btn" data-net-open="' + escapeHtml(activeChar.id) + '">查看档案</div></div>';
    box.innerHTML = groupBarHtml + pillsHtml + '<div class="ar-net-card">' + cardHead + '<div class="ar-net-stage"><svg class="ar-net-svg">' + linesSvg + '</svg>' + relLabelsHtml + nodesHtml + '</div></div>';
  }

  function renderEditorGroups() {
    document.getElementById('arEditorGroupChips').innerHTML = getGroups().map(function (g) {
      return '<div class="ar-group-chip' + (tempGroup === g ? ' active' : '') + '" data-pick-group="' + escapeHtml(g) + '">' + escapeHtml(g) + '</div>';
    }).join('');
  }

  function syncGenderUI() {
    root.querySelectorAll('#arGenderSeg .ar-seg-btn').forEach(function (btn) { btn.classList.toggle('active', btn.getAttribute('data-gender') === tempGender); });
  }

  function syncFaceLockUI() {
    var sw = document.getElementById('arFaceLockSwitch'), panel = document.getElementById('arFaceLockPanel');
    var builtBox = document.getElementById('arFaceLockBuiltinBox'), custBox = document.getElementById('arFaceLockCustomBox');
    if (sw) sw.classList.toggle('on', !!tempFaceLockEnabled);
    if (panel) panel.classList.toggle('open', !!tempFaceLockEnabled);
    root.querySelectorAll('#arFaceLockModeSeg .ar-seg-btn').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-fl-mode') === tempFaceLockMode); });
    if (builtBox) builtBox.style.display = tempFaceLockMode === 'builtin' ? '' : 'none';
    if (custBox) custBox.style.display = tempFaceLockMode === 'custom' ? '' : 'none';
  }

  function syncPortraitUI() {
    var box = document.getElementById('arPortraitBox');
    if (!box) return;
    box.style.backgroundImage = tempCharPortrait ? 'url("' + tempCharPortrait + '")' : '';
    box.classList.toggle('has-img', !!tempCharPortrait);
  }

  function switchSubTab(page) {
    currentSubTab = page;
    var idx = SUB_TAB_INDEX[page] || 0;
    document.getElementById('arTopIndicator').style.transform = 'translateX(' + (idx * 100) + '%)';
    document.getElementById('arPagesTrack').style.transform = 'translateX(-' + (idx * 25) + '%)';
    root.querySelectorAll('#arTopTabs .ar-top-tab').forEach(function (t) { t.classList.toggle('active', t.getAttribute('data-ar-page') === page); });
  }

  function syncCharRelInputs() {
    tempCharRels.forEach(function (cr) { var el = document.getElementById('ar_crel_' + cr.targetId); if (el) cr.relation = el.value.trim(); });
  }

  function renderCharRelBox() {
    var box = document.getElementById('arCharRelBox');
    if (!box) return;
    var others = getChars().filter(function (c) { return c.id !== editingCharId; });
    if (!others.length) { box.innerHTML = '<div class="ar-field-label" style="margin:0;">关联其他 Char</div><div style="font-size:12px;color:var(--ar-muted);">再新建一个 Char 后，可以在这里互设关系</div>'; return; }
    var html = '<div class="ar-field-label" style="margin:0;">关联其他 Char</div><div class="ar-group-chips">' + others.map(function (c) {
      var active = tempCharRels.some(function (r) { return r.targetId === c.id; }) ? ' active' : '';
      return '<div class="ar-group-chip' + active + '" data-toggle-crel="' + escapeHtml(c.id) + '">' + escapeHtml(c.name || c.nickname || '未命名') + '</div>';
    }).join('') + '</div>';
    tempCharRels.forEach(function (cr) {
      var target = others.find(function (c) { return c.id === cr.targetId; });
      if (target) html += '<div class="ar-input-box"><input type="text" class="ar-input" id="ar_crel_' + escapeHtml(cr.targetId) + '" value="' + escapeHtml(cr.relation || '') + '" placeholder="与「' + escapeHtml(target.name || target.nickname || '未命名') + '」的关系（如：恋人、搭档）"' + NO_AUTO + '></div>';
    });
    box.innerHTML = html;
  }

  function syncNpcInputs() {
    tempNpcs.forEach(function (npc) {
      var nEl = document.getElementById('ar_npc_name_' + npc.id), rEl = document.getElementById('ar_npc_rel_' + npc.id), dEl = document.getElementById('ar_npc_desc_' + npc.id), hEl = document.getElementById('ar_npc_handle_' + npc.id), bEl = document.getElementById('ar_npc_bio_' + npc.id);
      if (nEl) npc.name = nEl.value.trim(); if (rEl) npc.relation = rEl.value.trim(); if (dEl) npc.desc = dEl.value; if (hEl) npc.handle = hEl.value.trim(); if (bEl) npc.bio = bEl.value.trim();
    });
  }

  function renderNpcList() {
    var box = document.getElementById('arNpcList');
    if (!tempNpcs.length) { box.innerHTML = '<div class="ar-empty" style="padding:32px 20px;"><div class="ar-empty-sub">暂无关联 NPC，点击上方添加</div></div>'; return; }
    box.innerHTML = tempNpcs.map(function (npc) {
      var nAv = npcAvatarCache[npc.id] || '';
      return (
        '<div class="ar-npc-card' + (openNpcIds[npc.id] ? ' open' : '') + '" data-npc-card="' + escapeHtml(npc.id) + '">' +
          '<div class="ar-npc-head" data-toggle-npc="' + escapeHtml(npc.id) + '">' +
            '<div class="ar-npc-head-left"><div class="ar-npc-name">' + escapeHtml(npc.name || '未命名 NPC') + '</div>' + (npc.relation ? '<span class="ar-card-tag">' + escapeHtml(npc.relation) + '</span>' : '') + '</div>' +
            '<svg class="ar-npc-chevron" viewBox="0 0 24 24"><polyline points="9 18 15 12 9 6"></polyline></svg>' +
          '</div>' +
          '<div class="ar-npc-body">' +
            '<div class="ar-input-box"><input type="text" class="ar-input" id="ar_npc_name_' + escapeHtml(npc.id) + '" value="' + escapeHtml(npc.name) + '" placeholder="NPC 名字"' + NO_AUTO + '></div>' +
            '<div class="ar-input-box"><input type="text" class="ar-input" id="ar_npc_rel_' + escapeHtml(npc.id) + '" value="' + escapeHtml(npc.relation || '') + '" placeholder="关系（如：父女、青梅竹马、宿敌）"' + NO_AUTO + '></div>' +
            '<div class="ar-input-box"><textarea class="ar-textarea" style="min-height:105px;" id="ar_npc_desc_' + escapeHtml(npc.id) + '" placeholder="写下该 NPC 的身份、性格与和主角的故事..."' + NO_AUTO + '>' + escapeHtml(npc.desc) + '</textarea></div>' +
            '<div class="ar-npc-social-box' + (npc.hasSocial ? ' open' : '') + '">' +
              '<div class="ar-avatar-picker"><div class="ar-avatar-lg sm' + (nAv ? ' has-img' : '') + '" data-npc-avatar="' + escapeHtml(npc.id) + '"' + (nAv ? ' style="background-image:url(\'' + nAv + '\')"' : '') + '>' + SVG_USER + '</div><div class="ar-avatar-hint">点击上传 NPC 头像</div></div>' +
              '<div class="ar-input-box"><input type="text" class="ar-input" id="ar_npc_handle_' + escapeHtml(npc.id) + '" value="' + escapeHtml(npc.handle || '') + '" placeholder="@社媒ID"' + NO_AUTO + '><div class="ar-rand-btn" data-npc-rand="' + escapeHtml(npc.id) + '">随机</div></div>' +
              '<div class="ar-input-box"><input type="text" class="ar-input" id="ar_npc_bio_' + escapeHtml(npc.id) + '" value="' + escapeHtml(npc.bio || '') + '" placeholder="社媒个性签名"' + NO_AUTO + '></div>' +
            '</div>' +
            '<div class="ar-npc-foot">' +
              '<div class="ar-npc-del" data-del-npc="' + escapeHtml(npc.id) + '">删除该 NPC</div>' +
              '<div class="ar-switch-inline" data-toggle-npc-social="' + escapeHtml(npc.id) + '"><span class="ar-switch-inline-label">设置社交账号</span><div class="ar-switch' + (npc.hasSocial ? ' on' : '') + '"><div class="ar-switch-thumb"></div></div></div>' +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }).join('');
  }

  function initLoad() {
    var list = getChars(), tasks = [];
    list.forEach(function (c) {
      tasks.push(PhoneDB.get('archive_char_avatar_' + c.id).then(function (u) { if (u) charAvatarCache[c.id] = u; }));
      tasks.push(PhoneDB.get('archive_char_portrait_' + c.id).then(function (u) { if (u) charPortraitCache[c.id] = u; }));
      if (Array.isArray(c.npcs)) c.npcs.forEach(function (n) { tasks.push(PhoneDB.get('archive_npc_avatar_' + n.id).then(function (u) { if (u) npcAvatarCache[n.id] = u; })); });
    });
    Promise.all(tasks).then(function () {
      renderCharsList();
      if (activeHomeTab === 'network') renderNetwork();
      try { window.dispatchEvent(new CustomEvent('phone-archive-updated')); } catch (e) {}
    });
  }
  initLoad();

  var bottomBar = document.getElementById('arBottomBar'), homeTitle = document.getElementById('arHomeTitle');
  root.querySelectorAll('.ar-tab').forEach(function (tab) {
    tab.addEventListener('click', function () {
      activeHomeTab = tab.getAttribute('data-ar-home');
      var isNet = activeHomeTab === 'network';
      if (isNet && searchOpen) setSearchOpen(false);
      if (isNet && batchMode) setBatchMode(false);
      root.querySelectorAll('.ar-tab').forEach(function (t) { t.classList.toggle('active', t === tab); });
      bottomBar.classList.toggle('is-network', isNet);
      shellEl.classList.toggle('is-subtab', isNet);
      homeTitle.textContent = isNet ? '关系网' : 'Char';
      document.getElementById('arPanelChar').classList.toggle('active', !isNet);
      document.getElementById('arPanelNetwork').classList.toggle('active', isNet);
      if (isNet) renderNetwork();
    });
  });

  function closeEditor(force) {
    if (!force && editorInitialSnap && getEditorSnapshot() !== editorInitialSnap) {
      if (!confirm('当前档案有未保存的修改，确定放弃并返回吗？')) return;
    }
    editorInitialSnap = '';
    editorEl.classList.remove('open', 'is-kb-open');
    editorEl.style.height = ''; editorEl.style.bottom = '';
    setTimeout(function () { if (!editorEl.classList.contains('open')) editorEl.classList.remove('is-mounted'); }, 300);
  }

  function openEditor(charObj) {
    editingCharId = charObj ? charObj.id : '';
    tempCharAvatar = charObj ? getCharAvatar(charObj.id) : '';
    tempCharPortrait = charObj ? getCharPortrait(charObj.id) : '';
    clearPortraitFlag = false;
    tempFaceLockEnabled = !!(charObj && charObj.faceLockEnabled);
    tempFaceLockMode = (charObj && charObj.faceLockMode === 'custom') ? 'custom' : 'builtin';
    tempGender = (charObj && charObj.gender) ? charObj.gender : '女';
    tempGroup = (charObj && charObj.group) ? charObj.group : 'Default';
    tempNpcs = (charObj && Array.isArray(charObj.npcs)) ? JSON.parse(JSON.stringify(charObj.npcs)) : [];
    tempCharRels = (charObj && Array.isArray(charObj.charRels)) ? JSON.parse(JSON.stringify(charObj.charRels)) : [];
    openNpcIds = {};

    document.getElementById('arCharNickname').value = charObj ? (charObj.nickname || '') : '';
    document.getElementById('arCharBio').value = charObj ? (charObj.bio || '') : '';
    document.getElementById('arCharHandle').value = charObj ? (charObj.handle || genHandle()) : genHandle();
    document.getElementById('arCharPassword').value = charObj ? (charObj.password || genPassword()) : genPassword();
    document.getElementById('arCharName').value = charObj ? (charObj.name || '') : '';
    document.getElementById('arCharAge').value = charObj ? (charObj.age || '') : '';
    document.getElementById('arCharPersona').value = charObj ? (charObj.persona || '') : '';
    document.getElementById('arFaceLockCustomInput').value = charObj ? (charObj.faceLockCustomPrompt || '') : '';

    syncGenderUI(); renderEditorGroups(); syncPortraitUI(); syncFaceLockUI();
    document.getElementById('arDeleteCharBtn').style.display = charObj ? 'flex' : 'none';
    var avBox = document.getElementById('arCharAvatarBox');
    avBox.style.backgroundImage = tempCharAvatar ? 'url("' + tempCharAvatar + '")' : '';
    avBox.classList.toggle('has-img', !!tempCharAvatar);

    renderCharRelBox(); renderNpcList(); switchSubTab('info');
    editorInitialSnap = getEditorSnapshot();
    editorEl.classList.add('is-mounted');
    requestAnimationFrame(function () { editorEl.classList.add('open'); });
  }

  document.getElementById('arAddCharBtn').addEventListener('click', function () { openEditor(null); });
  document.getElementById('arImportBtn').addEventListener('click', function () { document.getElementById('arInputImport').click(); });

  document.getElementById('arInputImport').addEventListener('change', function () {
    var file = this.files && this.files[0]; if (!file) return;
    if (/\.png$/i.test(file.name) || file.type === 'image/png') {
      file.arrayBuffer().then(function (buf) {
        var parsed = extractCharaFromPng(buf), r = new FileReader();
        r.onload = function () { importParsedData(parsed, r.result); };
        r.readAsDataURL(file);
      }).catch(function () { showToast('PNG 角色卡解析失败'); });
    } else {
      var r = new FileReader();
      r.onload = function () { try { importParsedData(JSON.parse(r.result), ''); } catch (e) { showToast('JSON 格式有误'); } };
      r.readAsText(file, 'utf-8');
    }
    this.value = '';
  });

  var exportModal = document.getElementById('arExportModal'), exportFmtList = document.getElementById('arExportFmtList'), pngForm = document.getElementById('arPngForm'), exportTitle = document.getElementById('arExportDialogTitle');
  function resetExportModal() { exportTitle.textContent = '选择导出格式'; exportFmtList.style.display = 'flex'; pngForm.classList.remove('open'); }
  document.getElementById('arExportBtn').addEventListener('click', function () { resetExportModal(); exportModal.classList.add('open'); });
  document.getElementById('arCloseExportModal').addEventListener('click', function () { exportModal.classList.remove('open'); });
  document.getElementById('arPngBackBtn').addEventListener('click', resetExportModal);

  exportModal.addEventListener('click', function (e) {
    var opt = e.target.closest('[data-export-fmt]'); if (!opt) return;
    var fmt = opt.getAttribute('data-export-fmt'), bundle = gatherEditorBundle();
    var safeName = (bundle.char.name || bundle.char.nickname || 'char').replace(/[\\/:*?"<>|]/g, '_');
    if (fmt === 'json') { exportModal.classList.remove('open'); exportAsJson(bundle, safeName); }
    else if (fmt === 'md') { exportModal.classList.remove('open'); exportAsMd(bundle, safeName); }
    else if (fmt === 'png') {
      pendingPngBundle = bundle; pendingPngSafeName = safeName;
      document.getElementById('arPngAuthorInp').value = localStorage.getItem('phone_archive_png_author') || '77';
      document.getElementById('arPngRuleSelect').value = localStorage.getItem('phone_archive_png_rule') || DEFAULT_PNG_RULE;
      document.getElementById('arPngTagsInp').value = localStorage.getItem('phone_archive_png_tags_' + bundle.char.id) || '';
      exportTitle.textContent = 'PNG 角色卡设置'; exportFmtList.style.display = 'none'; pngForm.classList.add('open');
      refreshPngPreview();
    }
  });

  ['arPngAuthorInp', 'arPngTagsInp'].forEach(function (id) { document.getElementById(id).addEventListener('change', refreshPngPreview); });
  document.getElementById('arPngRuleSelect').addEventListener('change', refreshPngPreview);
  document.getElementById('arPngSaveBtn').addEventListener('click', function () {
    if (!lastPngBlob) return;
    if (navigator.share && navigator.canShare) {
      var sf = new File([lastPngBlob], pendingPngSafeName + '.png', { type: 'image/png' });
      if (navigator.canShare({ files: [sf] })) { navigator.share({ files: [sf] }).catch(function () {}); return; }
    }
    downloadBlob(lastPngBlob, pendingPngSafeName + '.png'); showToast('已导出 PNG 角色卡');
  });

  document.getElementById('arCloseEditor').addEventListener('click', function () { closeEditor(false); });
  document.getElementById('arTopTabs').addEventListener('click', function (e) {
    var tab = e.target.closest('[data-ar-page]'); if (!tab) return;
    if (currentSubTab === 'social') { syncNpcInputs(); syncCharRelInputs(); }
    switchSubTab(tab.getAttribute('data-ar-page'));
  });

  document.getElementById('arRandHandleBtn').addEventListener('click', function () { document.getElementById('arCharHandle').value = genHandle(); });
  document.getElementById('arRandPwdBtn').addEventListener('click', function () { document.getElementById('arCharPassword').value = genPassword(); });

  document.getElementById('arEditorGroupChips').addEventListener('click', function (e) {
    var chip = e.target.closest('[data-pick-group]');
    if (chip) { tempGroup = chip.getAttribute('data-pick-group'); renderEditorGroups(); }
  });

  document.getElementById('arAddGroupBtn').addEventListener('click', function () {
    var inp = document.getElementById('arNewGroupInput'), name = inp.value.trim();
    if (!name || name === '全部') return;
    var groups = getGroups();
    if (groups.indexOf(name) === -1) { groups.push(name); saveGroups(groups); }
    tempGroup = name; inp.value = ''; renderEditorGroups(); renderCharsList();
    showToast('已添加分组「' + name + '」');
  });

  document.getElementById('arGenderSeg').addEventListener('click', function (e) {
    var btn = e.target.closest('[data-gender]');
    if (btn) { tempGender = btn.getAttribute('data-gender'); syncGenderUI(); }
  });

  var triggerPortrait = function () { document.getElementById('arInputCharPortrait').click(); };
  document.getElementById('arPortraitBox').addEventListener('click', triggerPortrait);
  document.getElementById('arUploadPortraitBtn').addEventListener('click', triggerPortrait);
  document.getElementById('arClearPortraitBtn').addEventListener('click', function () {
    tempCharPortrait = ''; clearPortraitFlag = true; syncPortraitUI(); showToast('已清除立绘');
  });
  document.getElementById('arInputCharPortrait').addEventListener('change', function () {
    var file = this.files && this.files[0]; if (!file) return;
    compressPortraitFile(file, 720).then(function (url) {
      if (!url) return;
      tempCharPortrait = url; clearPortraitFlag = false; syncPortraitUI();
    });
    this.value = '';
  });
  document.getElementById('arFaceLockRow').addEventListener('click', function () { tempFaceLockEnabled = !tempFaceLockEnabled; syncFaceLockUI(); });
  document.getElementById('arFaceLockModeSeg').addEventListener('click', function (e) {
    var btn = e.target.closest('[data-fl-mode]');
    if (btn) { tempFaceLockMode = btn.getAttribute('data-fl-mode'); syncFaceLockUI(); }
  });

  document.getElementById('arCharRelBox').addEventListener('click', function (e) {
    var chip = e.target.closest('[data-toggle-crel]'); if (!chip) return;
    syncCharRelInputs();
    var tid = chip.getAttribute('data-toggle-crel'), idx = tempCharRels.findIndex(function (r) { return r.targetId === tid; });
    if (idx !== -1) tempCharRels.splice(idx, 1); else tempCharRels.push({ targetId: tid, relation: '' });
    renderCharRelBox();
  });

  document.getElementById('arAddNpcBtn').addEventListener('click', function () {
    syncNpcInputs();
    var nid = 'npc_' + Date.now();
    tempNpcs.push({ id: nid, name: '新 NPC', relation: '', desc: '', hasSocial: false, handle: genHandle(), bio: '' });
    openNpcIds[nid] = true; renderNpcList();
  });

  document.getElementById('arNpcList').addEventListener('click', function (e) {
    var delBtn = e.target.closest('[data-del-npc]');
    if (delBtn) { syncNpcInputs(); var did = delBtn.getAttribute('data-del-npc'); tempNpcs = tempNpcs.filter(function (n) { return n.id !== did; }); delete openNpcIds[did]; renderNpcList(); return; }
    var socialToggle = e.target.closest('[data-toggle-npc-social]');
    if (socialToggle) {
      var sid = socialToggle.getAttribute('data-toggle-npc-social'), target = tempNpcs.find(function (n) { return n.id === sid; });
      if (target) {
        target.hasSocial = !target.hasSocial;
        if (target.hasSocial && !target.handle) target.handle = genHandle();
        socialToggle.querySelector('.ar-switch').classList.toggle('on', target.hasSocial);
        var sBox = socialToggle.closest('.ar-npc-body').querySelector('.ar-npc-social-box');
        if (sBox) sBox.classList.toggle('open', target.hasSocial);
      }
      return;
    }
    var randBtn = e.target.closest('[data-npc-rand]');
    if (randBtn) { var hEl = document.getElementById('ar_npc_handle_' + randBtn.getAttribute('data-npc-rand')); if (hEl) hEl.value = genHandle(); return; }
    var avBtn = e.target.closest('[data-npc-avatar]');
    if (avBtn) { pickingNpcAvatarId = avBtn.getAttribute('data-npc-avatar'); document.getElementById('arInputNpcAvatar').click(); return; }
    var head = e.target.closest('[data-toggle-npc]');
    if (head) { var tid = head.getAttribute('data-toggle-npc'); openNpcIds[tid] = !openNpcIds[tid]; var card = head.closest('.ar-npc-card'); if (card) card.classList.toggle('open', openNpcIds[tid]); }
  });

  document.getElementById('arInputNpcAvatar').addEventListener('change', function () {
    var file = this.files && this.files[0]; if (!file || !pickingNpcAvatarId) return;
    var nid = pickingNpcAvatarId;
    compressAvatarFile(file, 256).then(function (url) {
      npcAvatarCache[nid] = url; PhoneDB.set('archive_npc_avatar_' + nid, url);
      var box = root.querySelector('[data-npc-avatar="' + nid + '"]');
      if (box) { box.style.backgroundImage = 'url("' + url + '")'; box.classList.add('has-img'); }
    });
    this.value = '';
  });

  var charListEl = document.getElementById('arCharList');
  charListEl.addEventListener('change', function (e) {
    var sel = e.target.closest('[data-char-menu]');
    if (!sel) return;
    var act = sel.value, cid = sel.getAttribute('data-char-menu');
    sel.value = '';
    if (act === 'pin') togglePinChar(cid);
    else if (act === 'dup') duplicateChar(cid);
    else if (act === 'edit') {
      var target = getChars().find(function (c) { return c.id === cid; });
      if (target) openEditor(target);
    }
  });

  charListEl.addEventListener('click', function (e) {
    if (e.target.closest('.ar-card-more')) return;
    var card = e.target.closest('[data-edit-char]'); if (!card) return;
    var cid = card.getAttribute('data-edit-char');
    if (batchMode) {
      if (batchSelectedIds[cid]) delete batchSelectedIds[cid]; else batchSelectedIds[cid] = true;
      syncBatchBar(); renderCharsList();
      return;
    }
    var target = getChars().find(function (c) { return c.id === cid; });
    if (target) openEditor(target);
  });

  document.getElementById('arNetworkContent').addEventListener('click', function (e) {
    var gBtn = e.target.closest('[data-net-group]');
    if (gBtn) { netGroupFilter = gBtn.getAttribute('data-net-group'); selectedNpcId = ''; renderNetwork(); return; }
    var openBtn = e.target.closest('[data-net-open], [data-net-center]');
    if (openBtn) {
      var oid = openBtn.getAttribute('data-net-open') || openBtn.getAttribute('data-net-center');
      var target = getChars().find(function (c) { return c.id === oid; });
      if (target) openEditor(target);
      return;
    }
    var pill = e.target.closest('[data-net-char]');
    if (pill) { netCharId = pill.getAttribute('data-net-char'); selectedNpcId = ''; renderNetwork(); return; }
    var npcNode = e.target.closest('[data-net-npc]');
    if (npcNode) { selectedNpcId = npcNode.getAttribute('data-net-npc'); root.querySelectorAll('#arNetworkContent .ar-net-node').forEach(function (n) { n.classList.toggle('selected', n === npcNode); }); }
  });

  document.getElementById('arCharAvatarBox').addEventListener('click', function () { document.getElementById('arInputCharAvatar').click(); });
  document.getElementById('arInputCharAvatar').addEventListener('change', function () {
    var file = this.files && this.files[0]; if (!file) return;
    compressAvatarFile(file, 256).then(function (url) {
      tempCharAvatar = url;
      var avBox = document.getElementById('arCharAvatarBox');
      avBox.style.backgroundImage = 'url("' + url + '")'; avBox.classList.add('has-img');
    });
    this.value = '';
  });

  document.getElementById('arSaveCharBtn').addEventListener('click', function () {
    syncNpcInputs(); syncCharRelInputs();
    var nickname = document.getElementById('arCharNickname').value.trim(), name = document.getElementById('arCharName').value.trim();
    if (!name && !nickname) { showToast('请至少填写网名或姓名'); return; }
    var list = getChars(), id = editingCharId || ('char_' + Date.now());
    var oldObj = list.find(function (c) { return c.id === id; });
    var obj = {
      id: id, nickname: nickname, bio: document.getElementById('arCharBio').value.trim(),
      handle: document.getElementById('arCharHandle').value.trim(), password: document.getElementById('arCharPassword').value.trim(),
      group: tempGroup || 'Default', name: name, age: document.getElementById('arCharAge').value.trim(),
      gender: tempGender, persona: document.getElementById('arCharPersona').value.trim(),
      npcs: tempNpcs, charRels: tempCharRels,
      faceLockEnabled: !!tempFaceLockEnabled,
      faceLockMode: tempFaceLockMode === 'custom' ? 'custom' : 'builtin',
      faceLockCustomPrompt: (document.getElementById('arFaceLockCustomInput').value || '').trim(),
      pinned: !!(oldObj && oldObj.pinned),
      isBuiltin: !!(oldObj && oldObj.isBuiltin),
      updatedAt: Date.now()
    };
    var idx = list.findIndex(function (c) { return c.id === id; });
    if (idx !== -1) list[idx] = obj; else list.unshift(obj);

    if (tempCharAvatar && tempCharAvatar !== BUILTIN_DEFAULT_AVATAR) {
      charAvatarCache[id] = tempCharAvatar; PhoneDB.set('archive_char_avatar_' + id, tempCharAvatar);
    }
    if (clearPortraitFlag) {
      delete charPortraitCache[id]; PhoneDB.del('archive_char_portrait_' + id);
    } else if (tempCharPortrait) {
      charPortraitCache[id] = tempCharPortrait; PhoneDB.set('archive_char_portrait_' + id, tempCharPortrait);
    }

    saveChars(list); netCharId = id; selectedNpcId = ''; closeEditor(true);
    renderCharsList(); if (activeHomeTab === 'network') renderNetwork();
    showToast('已保存档案');
  });

  document.getElementById('arDeleteCharBtn').addEventListener('click', function () {
    if (!editingCharId) return;
    if (!confirm('确定永久删除该角色档案吗？')) return;
    var oldChar = getChars().find(function (c) { return c.id === editingCharId; });
    if (oldChar && Array.isArray(oldChar.npcs)) {
      oldChar.npcs.forEach(function (n) { delete npcAvatarCache[n.id]; PhoneDB.del('archive_npc_avatar_' + n.id); });
    }
    saveChars(getChars().filter(function (c) { return c.id !== editingCharId; }));
    delete charAvatarCache[editingCharId]; PhoneDB.del('archive_char_avatar_' + editingCharId);
    delete charPortraitCache[editingCharId]; PhoneDB.del('archive_char_portrait_' + editingCharId);
    closeEditor(true); renderCharsList(); if (activeHomeTab === 'network') renderNetwork();
    showToast('已删除档案');
  });
})();