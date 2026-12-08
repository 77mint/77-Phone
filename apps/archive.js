/* =========================================================
   档案 App (apps/archive.js)
   - 首页不展示社媒签名 + 名字对齐头像上缘
   - 首页分组胶囊支持长按液态玻璃菜单（编辑/删除）与直接拖动排序
   - 「其他」页立绘上传（PhoneDB）+ 生图锁脸（默认 | 自定义）+ iOS 键盘适配
   ========================================================= */
(function () {
  var root = document.getElementById('app-archive');
  if (!root) return;

  var CHARS_KEY = 'phone_archive_chars';
  var GROUPS_KEY = 'phone_archive_groups';
  var BUILTIN_SEEDED_KEY = 'phone_archive_builtin_seeded';
  var BUILTIN_VER_KEY = 'phone_archive_builtin_ver';
  var BUILTIN_VER = '2';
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
    bio: '耐心在线｜前端 · 美化 · AIRP · 酒馆 · 小手机',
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
    isBuiltin: true,
    updatedAt: Date.now()
  };

  var charAvatarCache = {}, charPortraitCache = {}, npcAvatarCache = {};
  var editingCharId = '', tempCharAvatar = '', tempCharPortrait = '', clearPortraitFlag = false;
  var tempFaceLockEnabled = false, tempFaceLockMode = 'builtin';
  var currentSubTab = 'info', activeHomeTab = 'char', tempGender = '女', tempGroup = 'Default';
  var tempNpcs = [], tempCharRels = [], openNpcIds = {};
  var activeGroupFilter = '全部', netCharId = '', selectedNpcId = '', pickingNpcAvatarId = '';
  var pendingPngBundle = null, pendingPngSafeName = 'char', lastPngBlob = null;
  var menuTargetGroup = '';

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
    if (idx === -1 && !seeded) { list.unshift(JSON.parse(JSON.stringify(BUILTIN_CHAR))); saveChars(list); }
    else if (idx !== -1 && ver !== BUILTIN_VER) { list[idx].persona = BUILTIN_CHAR.persona; saveChars(list); }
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
  var SVG_EDIT = '<svg viewBox="0 0 24 24"><path d="M12 20h9"></path><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"></path></svg>';
  var SVG_TRASH = '<svg viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path><path d="M10 11v6"></path><path d="M14 11v6"></path></svg>';

  root.innerHTML =
    '<div class="ar-shell" id="arShell">' +
      '<div class="ar-header">' +
        '<div class="ar-header-left">' +
          '<div class="mu-back-sm ar-back" data-close-app><svg viewBox="0 0 24 24"><polyline points="15 18 9 12 15 6"></polyline></svg></div>' +
          '<div class="ar-title" id="arHomeTitle">Char</div>' +
        '</div>' +
        '<div class="ar-header-actions">' +
          '<div class="ar-add-btn" id="arImportBtn">' + SVG_IMPORT + '<span>导入</span></div>' +
          '<div class="ar-add-btn" id="arAddCharBtn"><svg viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg><span>新建</span></div>' +
        '</div>' +
      '</div>' +
      '<div class="ar-body">' +
        '<div class="ar-home-panel active" id="arPanelChar"><div class="ar-pills-row" id="arGroupFilterBar"></div><div class="ar-list" id="arCharList"></div></div>' +
        '<div class="ar-home-panel" id="arPanelNetwork"><div id="arNetworkContent"></div></div>' +
      '</div>' +
      '<div class="lg-bottom-bar ar-bottom-bar" id="arBottomBar">' +
        '<div class="ar-tab-indicator"></div>' +
        '<div class="ar-tab active" data-ar-home="char">Char</div>' +
        '<div class="ar-tab" data-ar-home="network">关系网</div>' +
      '</div>' +
      '<div class="ar-glass-mask" id="arGroupMenuMask">' +
        '<div class="ar-glass-menu" id="arGroupMenu">' +
          '<div class="ar-glass-item" id="arGroupMenuEdit"><span>编辑</span>' + SVG_EDIT + '</div>' +
          '<div class="ar-glass-item is-danger" id="arGroupMenuDel"><span>删除</span>' + SVG_TRASH + '</div>' +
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
  var PRESS_SEL = '.ar-back, .ar-add-btn, .ar-pill-btn, .ar-card, .ar-tab, .ar-top-tab, .ar-icon-circle, .ar-rand-btn, .ar-group-chip, .ar-seg-btn, .ar-npc-add, .ar-npc-head, .ar-npc-del, .ar-primary-btn, .ar-danger-btn, .ar-export-opt, .ar-dialog-close, .ar-portrait-box, .ar-mini-pill, .ar-glass-item';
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

  /* ---------------- 首页分组长按液态玻璃菜单 + 拖动排序 ---------------- */
  var groupMenuMask = document.getElementById('arGroupMenuMask');
  var groupMenu = document.getElementById('arGroupMenu');
  var filterBar = document.getElementById('arGroupFilterBar');

  function openGroupMenu(groupName, anchorEl) {
    if (!groupName || groupName === '全部' || groupName === 'Default') return;
    menuTargetGroup = groupName;
    var shellRect = document.getElementById('arShell').getBoundingClientRect();
    var rect = anchorEl.getBoundingClientRect();
    var left = Math.max(14, Math.min(rect.left - shellRect.left, shellRect.width - 166));
    var top = Math.min(rect.bottom - shellRect.top + 8, shellRect.height - 120);
    groupMenu.style.left = left + 'px';
    groupMenu.style.top = top + 'px';
    groupMenuMask.classList.add('open');
  }

  function closeGroupMenu() {
    groupMenuMask.classList.remove('open');
    menuTargetGroup = '';
  }

  groupMenuMask.addEventListener('click', function (e) {
    if (e.target === groupMenuMask) closeGroupMenu();
  });

  function closeRenameModal() {
    renameModal.classList.remove('open', 'is-kb-open');
    renameModal.style.height = '';
    renameModal.style.bottom = '';
  }

  document.getElementById('arGroupMenuEdit').addEventListener('click', function () {
    var gName = menuTargetGroup;
    closeGroupMenu();
    if (!gName) return;
    menuTargetGroup = gName;
    var inp = document.getElementById('arRenameGroupInp');
    inp.value = gName;
    renameModal.classList.add('open');
    setTimeout(function () { inp.focus(); syncArchiveKbViewport(); }, 80);
  });

  document.getElementById('arCloseRenameGroup').addEventListener('click', closeRenameModal);
  document.getElementById('arRenameGroupCancel').addEventListener('click', closeRenameModal);
  document.getElementById('arRenameGroupOk').addEventListener('click', function () {
    var oldName = menuTargetGroup;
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
    if (tempGroup === oldName) tempGroup = newName;
    renderCharsList(); renderEditorGroups();
    showToast('已重命名为「' + newName + '」');
  });

  document.getElementById('arGroupMenuDel').addEventListener('click', function () {
    var gName = menuTargetGroup;
    closeGroupMenu();
    if (!gName || gName === 'Default') return;
    if (!confirm('确定删除分组「' + gName + '」吗？该分组下的角色将归回 Default。')) return;
    saveGroups(getGroups().filter(function (x) { return x !== gName; }));
    var chars = getChars(), changed = false;
    chars.forEach(function (c) { if (c.group === gName) { c.group = 'Default'; changed = true; } });
    if (changed) saveChars(chars);
    if (activeGroupFilter === gName) activeGroupFilter = '全部';
    if (tempGroup === gName) tempGroup = 'Default';
    renderCharsList(); renderEditorGroups();
    showToast('已删除分组「' + gName + '」');
  });

  (function bindGroupPillGestures() {
    var holdTimer = null, holdPill = null, dragReady = false, didDrag = false, suppressClick = false, sx = 0, sy = 0;
    function clearHold() {
      if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; }
      if (holdPill) { holdPill.classList.remove('is-holding'); }
    }
    filterBar.addEventListener('touchstart', function (e) {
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
      }, 360);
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
        if (tx < mid && (holdPill.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_PRECEDING)) {
          filterBar.insertBefore(holdPill, other); break;
        }
        if (tx > mid && (holdPill.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING)) {
          filterBar.insertBefore(holdPill, other.nextSibling); break;
        }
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
      } else {
        openGroupMenu(pill.getAttribute('data-filter-group'), pill);
      }
    }

    filterBar.addEventListener('touchend', finishGesture, { passive: true });
    filterBar.addEventListener('touchcancel', finishGesture, { passive: true });
    filterBar.addEventListener('contextmenu', function (e) {
      var pill = e.target.closest('.ar-pill-btn[data-filter-group]');
      if (!pill) return;
      var g = pill.getAttribute('data-filter-group');
      if (g === '全部' || g === 'Default') return;
      e.preventDefault();
      openGroupMenu(g, pill);
    });
    filterBar.addEventListener('click', function (e) {
      if (suppressClick) { suppressClick = false; e.stopPropagation(); e.preventDefault(); return; }
      var pill = e.target.closest('[data-filter-group]');
      if (pill) { activeGroupFilter = pill.getAttribute('data-filter-group'); renderCharsList(); }
    });
  })();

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
          var txCur = boxX;
          ctx.font = '600 28px ' + fontStack;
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

  function importParsedData(parsed, fallbackAvatarUrl) {
    var cData = null;
    if (parsed && parsed.format === 'xiaoshouji_archive_v1' && parsed.char) cData = parsed.char;
    else if (parsed && parsed.data && parsed.data.extensions && parsed.data.extensions.xiaoshouji_archive && parsed.data.extensions.xiaoshouji_archive.char) cData = parsed.data.extensions.xiaoshouji_archive.char;
    else if (parsed && (parsed.data || parsed.name)) {
      var d = parsed.data || parsed;
      cData = { avatar: fallbackAvatarUrl || '', nickname: d.name || '导入角色', bio: d.personality || '', handle: genHandle(), password: genPassword(), group: (Array.isArray(d.tags) && d.tags[0]) ? d.tags[0] : 'Default', name: d.name || '', age: '', gender: '女', persona: [d.description, d.scenario].filter(Boolean).join('\n\n'), npcs: [], charRels: [] };
    }
    if (!cData) { showToast('无法识别该文件格式'); return; }

    var newId = 'char_' + Date.now(), targetGroup = cData.group || 'Default', groups = getGroups();
    if (groups.indexOf(targetGroup) === -1) { groups.push(targetGroup); saveGroups(groups); }

    var cleanNpcs = (Array.isArray(cData.npcs) ? cData.npcs : []).map(function (n, idx) {
      var nid = 'npc_' + Date.now() + '_' + idx;
      if (n.avatar) { npcAvatarCache[nid] = n.avatar; PhoneDB.set('archive_npc_avatar_' + nid, n.avatar); }
      return { id: nid, name: n.name || 'NPC', relation: n.relation || '', desc: n.desc || '', hasSocial: !!n.hasSocial, handle: n.handle || '', bio: n.bio || '' };
    });

    var newChar = {
      id: newId, nickname: cData.nickname || cData.name || '导入角色', bio: cData.bio || '',
      handle: cData.handle || genHandle(), password: cData.password || genPassword(), group: targetGroup,
      name: cData.name || '', age: cData.age || '', gender: cData.gender || '女', persona: cData.persona || '',
      npcs: cleanNpcs, charRels: Array.isArray(cData.charRels) ? cData.charRels : [],
      faceLockEnabled: !!cData.faceLockEnabled,
      faceLockMode: cData.faceLockMode === 'custom' ? 'custom' : 'builtin',
      faceLockCustomPrompt: cData.faceLockCustomPrompt || '',
      updatedAt: Date.now()
    };

    var list = getChars(); list.unshift(newChar); saveChars(list);
    var avUrl = cData.avatar || fallbackAvatarUrl || '';
    if (avUrl) { charAvatarCache[newId] = avUrl; PhoneDB.set('archive_char_avatar_' + newId, avUrl); }
    if (cData.portrait) { charPortraitCache[newId] = cData.portrait; PhoneDB.set('archive_char_portrait_' + newId, cData.portrait); }
    try { window.dispatchEvent(new CustomEvent('phone-archive-updated')); } catch (e) {}

    netCharId = newId; selectedNpcId = ''; renderCharsList();
    if (activeHomeTab === 'network') renderNetwork();
    showToast('已导入「' + (newChar.name || newChar.nickname) + '」');
  }

  /* ---------------- 列表、关系网与编辑器渲染 ---------------- */
  function renderCharsList() {
    var list = getChars(), groups = getGroups();
    if (activeGroupFilter !== '全部' && groups.indexOf(activeGroupFilter) === -1) activeGroupFilter = '全部';
    filterBar.innerHTML = ['全部'].concat(groups).map(function (g) {
      return '<div class="ar-pill-btn' + (activeGroupFilter === g ? ' active' : '') + '" data-filter-group="' + escapeHtml(g) + '">' + escapeHtml(g) + '</div>';
    }).join('');

    var filtered = activeGroupFilter === '全部' ? list : list.filter(function (c) { return (c.group || 'Default') === activeGroupFilter; });
    var box = document.getElementById('arCharList');
    if (!filtered.length) {
      box.innerHTML = '<div class="ar-empty"><div class="ar-empty-title">' + (list.length ? '该分组暂无角色' : '还没有角色档案') + '</div><div class="ar-empty-sub">点击右上角「+ 新建」或「导入」添加角色</div></div>';
      return;
    }

    box.innerHTML = filtered.map(function (c) {
      var av = getCharAvatar(c.id), displayName = c.name || c.nickname || '未命名';
      return (
        '<div class="ar-card" data-edit-char="' + escapeHtml(c.id) + '">' +
          '<div class="ar-avatar' + (av ? ' has-img' : '') + '"' + (av ? ' style="background-image:url(\'' + av + '\')"' : '') + '>' + (av ? '' : escapeHtml(displayName.slice(0, 1))) + '</div>' +
          '<div class="ar-card-info"><div class="ar-card-top"><div class="ar-card-name">' + escapeHtml(displayName) + '</div><span class="ar-card-tag">' + escapeHtml(c.group || 'Default') + '</span></div></div>' +
          SVG_CHEVRON +
        '</div>'
      );
    }).join('');
  }

  function renderNetwork() {
    var list = getChars(), box = document.getElementById('arNetworkContent');
    if (!list.length) { box.innerHTML = '<div class="ar-empty"><div class="ar-empty-title">暂无关系网</div><div class="ar-empty-sub">先在「Char」页面新建并保存角色，这里会自动生成关系图谱</div></div>'; return; }
    var activeChar = list.find(function (c) { return c.id === netCharId; }) || list[0];
    netCharId = activeChar.id;
    var pillsHtml = list.length > 1 ? '<div class="ar-pills-row">' + list.map(function (c) { return '<div class="ar-pill-btn' + (c.id === activeChar.id ? ' active' : '') + '" data-net-char="' + escapeHtml(c.id) + '">' + escapeHtml(c.name || c.nickname || '未命名') + '</div>'; }).join('') + '</div>' : '';
    var centerName = activeChar.name || activeChar.nickname || '主角', centerAv = getCharAvatar(activeChar.id);
    var linesSvg = '', relLabelsHtml = '';
    var nodesHtml = '<div class="ar-net-node is-center" style="left:50%;top:50%;" data-net-center="' + escapeHtml(activeChar.id) + '"><div class="ar-net-circle' + (centerAv ? ' has-img' : '') + '"' + (centerAv ? ' style="background-image:url(\'' + centerAv + '\')"' : '') + '>' + (centerAv ? '' : escapeHtml(centerName.slice(0, 1))) + '</div><div class="ar-net-label">' + escapeHtml(centerName) + '</div></div>';
    var peers = [];
    (Array.isArray(activeChar.charRels) ? activeChar.charRels : []).forEach(function (cr) {
      var target = list.find(function (c) { return c.id === cr.targetId; });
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
    box.innerHTML = pillsHtml + '<div class="ar-net-card"><div class="ar-net-stage"><svg class="ar-net-svg">' + linesSvg + '</svg>' + relLabelsHtml + nodesHtml + '</div></div>';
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

  var shellEl = document.getElementById('arShell'), bottomBar = document.getElementById('arBottomBar'), homeTitle = document.getElementById('arHomeTitle');
  root.querySelectorAll('.ar-tab').forEach(function (tab) {
    tab.addEventListener('click', function () {
      activeHomeTab = tab.getAttribute('data-ar-home');
      var isNet = activeHomeTab === 'network';
      root.querySelectorAll('.ar-tab').forEach(function (t) { t.classList.toggle('active', t === tab); });
      bottomBar.classList.toggle('is-network', isNet);
      shellEl.classList.toggle('is-subtab', isNet);
      homeTitle.textContent = isNet ? '关系网' : 'Char';
      document.getElementById('arPanelChar').classList.toggle('active', !isNet);
      document.getElementById('arPanelNetwork').classList.toggle('active', isNet);
      if (isNet) renderNetwork();
    });
  });

  function closeEditor() {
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

  document.getElementById('arCloseEditor').addEventListener('click', closeEditor);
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

  document.getElementById('arCharList').addEventListener('click', function (e) {
    var card = e.target.closest('[data-edit-char]'); if (!card) return;
    var target = getChars().find(function (c) { return c.id === card.getAttribute('data-edit-char'); });
    if (target) openEditor(target);
  });

  document.getElementById('arNetworkContent').addEventListener('click', function (e) {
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
    var obj = {
      id: id, nickname: nickname, bio: document.getElementById('arCharBio').value.trim(),
      handle: document.getElementById('arCharHandle').value.trim(), password: document.getElementById('arCharPassword').value.trim(),
      group: tempGroup || 'Default', name: name, age: document.getElementById('arCharAge').value.trim(),
      gender: tempGender, persona: document.getElementById('arCharPersona').value.trim(),
      npcs: tempNpcs, charRels: tempCharRels,
      faceLockEnabled: !!tempFaceLockEnabled,
      faceLockMode: tempFaceLockMode === 'custom' ? 'custom' : 'builtin',
      faceLockCustomPrompt: (document.getElementById('arFaceLockCustomInput').value || '').trim(),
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

    saveChars(list); netCharId = id; selectedNpcId = ''; closeEditor();
    renderCharsList(); if (activeHomeTab === 'network') renderNetwork();
    showToast('已保存档案');
  });

  document.getElementById('arDeleteCharBtn').addEventListener('click', function () {
    if (!editingCharId) return;
    var oldChar = getChars().find(function (c) { return c.id === editingCharId; });
    if (oldChar && Array.isArray(oldChar.npcs)) {
      oldChar.npcs.forEach(function (n) { delete npcAvatarCache[n.id]; PhoneDB.del('archive_npc_avatar_' + n.id); });
    }
    saveChars(getChars().filter(function (c) { return c.id !== editingCharId; }));
    delete charAvatarCache[editingCharId]; PhoneDB.del('archive_char_avatar_' + editingCharId);
    delete charPortraitCache[editingCharId]; PhoneDB.del('archive_char_portrait_' + editingCharId);
    closeEditor(); renderCharsList(); if (activeHomeTab === 'network') renderNetwork();
    showToast('已删除档案');
  });
})();