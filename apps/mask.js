/* apps/mask.js ?v=2 - 面具（档案同款 PNG 面具卡导出、实时预览、搜索置顶默认与三态深色适配） */
(function () {
  'use strict';

  const STORAGE_KEY = 'phone_masks_v1';
  const AVATAR_PREFIX = 'mask_avatar_';
  const DEFAULT_RULE = '禁止二改二传';
  const NO_AUTO = 'autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"';

  const screenEl = document.getElementById('app-mask');
  if (!screenEl) return;

  let masks = [], avatarCache = {}, charAvatarCache = {};
  let fabOpen = false, searchOpen = false, searchQuery = '', editingId = null;
  let draftAvatar = '', draftCleared = false, draftBoundIds = [];
  let pendingBundle = null, pendingSafeName = 'mask', lastPngBlob = null, toastTimer = null;

  const SVG = {
    back: '<svg viewBox="0 0 24 24"><polyline points="15 18 9 12 15 6"/></svg>',
    close: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
    search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><line x1="20" y1="20" x2="16.2" y2="16.2"/></svg>',
    more: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg>',
    pin: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16h14v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/></svg>',
    chev: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>',
    check: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
    exportIc: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg>',
    importIc: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
    plus: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
    plusSm: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
    cam: '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>',
    maskEmpty: '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7c0-1.5 3.6-3 8-3s8 1.5 8 3v4c0 5-3.4 8.6-8 10-4.6-1.4-8-5-8-10V7z"/><path d="M8.5 11.2c.6-.7 1.9-.7 2.5 0"/><path d="M13 11.2c.6-.7 1.9-.7 2.5 0"/><path d="M9.5 15.5c1.5 1 3.5 1 5 0"/></svg>'
  };

  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const genId = () => 'msk_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
  const getChars = () => (window.PhoneArchive && typeof window.PhoneArchive.getChars === 'function') ? (window.PhoneArchive.getChars() || []) : [];

  function loadMasks() {
    try { const arr = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); masks = Array.isArray(arr) ? arr : []; }
    catch (_) { masks = []; }
  }
  function saveMasks() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(masks)); } catch (_) {}
    window.dispatchEvent(new CustomEvent('phone-mask-updated'));
  }

  function fetchMaskAvatar(id) {
    if (!id) return Promise.resolve('');
    if (avatarCache[id] !== undefined) return Promise.resolve(avatarCache[id]);
    if (!window.PhoneDB || typeof window.PhoneDB.get !== 'function') return Promise.resolve(avatarCache[id] = '');
    return Promise.resolve(window.PhoneDB.get(AVATAR_PREFIX + id)).then(u => (avatarCache[id] = u || '')).catch(() => (avatarCache[id] = ''));
  }

  function fetchCharAvatar(c) {
    if (!c || !c.id) return Promise.resolve('');
    if (charAvatarCache[c.id] !== undefined) return Promise.resolve(charAvatarCache[c.id]);
    if (window.PhoneArchive && typeof window.PhoneArchive.getCharAvatar === 'function') {
      try {
        const res = window.PhoneArchive.getCharAvatar(c.id);
        if (res && typeof res.then === 'function') return res.then(u => (charAvatarCache[c.id] = u || '')).catch(() => '');
        if (typeof res === 'string') return Promise.resolve(charAvatarCache[c.id] = res);
      } catch (_) {}
    }
    return Promise.resolve(charAvatarCache[c.id] = '');
  }

  function bindPress(root) {
    const SEL = 'button, .msk-card, .msk-portrait-box, .msk-bind-row, .msk-export-opt, .msk-card-more';
    let activeEl = null, sx = 0, sy = 0, tmr = null;
    const clear = () => { if (!activeEl) return; const el = activeEl; activeEl = null; clearTimeout(tmr); tmr = setTimeout(() => el.classList.remove('is-pressed'), 90); };
    root.addEventListener('touchstart', e => {
      const t = e.target.closest(SEL);
      if (!t || t.disabled) return;
      if (activeEl) activeEl.classList.remove('is-pressed');
      activeEl = t; sx = e.touches[0].clientX; sy = e.touches[0].clientY; t.classList.add('is-pressed');
    }, { passive: true });
    root.addEventListener('touchmove', e => {
      if (activeEl && (Math.abs(e.touches[0].clientX - sx) > 10 || Math.abs(e.touches[0].clientY - sy) > 10)) {
        activeEl.classList.remove('is-pressed'); activeEl = null;
      }
    }, { passive: true });
    root.addEventListener('touchend', clear, { passive: true });
    root.addEventListener('touchcancel', clear, { passive: true });
  }

  // 立即挂载轻骨架 DOM，防 app.js 打开死锁
  screenEl.innerHTML =
    `<div class="msk-app">` +
      `<header class="msk-header"><div class="msk-header-left"><button type="button" class="mu-back-sm" id="mskHomeBack" data-close-app aria-label="返回">${SVG.back}</button><h1 class="msk-title">面具</h1></div><div class="msk-header-actions"><span class="msk-count-badge" id="mskCountBadge">0 个</span><button type="button" class="msk-icon-btn" id="mskSearchBtn" aria-label="搜索">${SVG.search}</button></div></header>` +
      `<div class="msk-search-wrap" id="mskSearchWrap"><div class="msk-search-box">${SVG.search}<input type="text" class="msk-search-input" id="mskSearchInp" placeholder="搜索面具姓名、设定或绑定角色" ${NO_AUTO}><button type="button" class="msk-search-clear" id="mskSearchClear" aria-label="清空">${SVG.close}</button></div></div>` +
      `<main class="msk-scroll" id="mskListScroll"></main>` +
      `<div class="msk-fab-scrim" id="mskFabScrim"></div>` +
      `<div class="msk-fab-wrap" id="mskFabWrap"><div class="msk-fab-actions"><button type="button" class="msk-fab-action" id="mskImportBtn"><span class="msk-fab-action-ic">${SVG.importIc}</span><span>导入<span class="msk-fab-action-sub">PNG / JSON</span></span></button><button type="button" class="msk-fab-action" id="mskAddBtn"><span class="msk-fab-action-ic">${SVG.plusSm}</span><span>新建面具</span></button></div><button type="button" class="msk-fab-btn" id="mskFabBtn" aria-label="展开操作">${SVG.plus}</button></div>` +
      `<section class="msk-editor" id="mskEditor">` +
        `<header class="msk-editor-header"><div class="msk-editor-header-left"><button type="button" class="mu-back-sm" id="mskEditorBack" aria-label="返回">${SVG.back}</button><h2 class="msk-editor-title" id="mskEditorTitle">新建面具</h2></div><div class="msk-editor-header-right"><button type="button" class="msk-top-pill-btn" id="mskExportTopBtn">${SVG.exportIc}<span>导出</span></button><button type="button" class="msk-save-btn" id="mskSaveBtn">保存</button></div></header>` +
        `<div class="msk-editor-scroll" id="mskEditorScroll">` +
          `<div class="msk-profile-top"><div class="msk-portrait-box" id="mskAvatarPicker" role="button" tabindex="0" aria-label="上传头像"><div class="msk-portrait-inner" id="mskAvatarPreview"></div><button type="button" class="msk-portrait-clear" id="mskAvatarClear" aria-label="移除头像">${SVG.close}</button></div>` +
          `<div class="msk-profile-fields"><div class="msk-field"><label class="msk-field-label" for="mskNameInput">姓名</label><input class="msk-input" id="mskNameInput" type="text" placeholder="人设姓名" ${NO_AUTO}></div><div class="msk-field"><label class="msk-field-label" for="mskGenderInput">性别</label><input class="msk-input" id="mskGenderInput" type="text" placeholder="女 / 男 / 其他" ${NO_AUTO}></div><div class="msk-field"><label class="msk-field-label" for="mskAgeInput">年龄</label><input class="msk-input" id="mskAgeInput" type="text" placeholder="例如：21" ${NO_AUTO}></div></div></div>` +
          `<div class="msk-setting-card"><label class="msk-field-label" for="mskSettingInput">设定</label><textarea class="msk-textarea" id="mskSettingInput" placeholder="填写外貌特征、性格、身份背景与关系设定" ${NO_AUTO}></textarea></div>` +
          `<div class="msk-section-label"><span>绑定角色</span><span id="mskBindCount">已选 0 个</span></div>` +
          `<div class="msk-bind-card" id="mskBindList"></div>` +
          `<button type="button" class="msk-delete-btn" id="mskDeleteBtn" style="display:none;">删除面具</button>` +
        `</div>` +
      `</section>` +
      `<div class="msk-modal-mask" id="mskExportModal"><div class="msk-dialog"><button type="button" class="msk-dialog-close" id="mskCloseExport" aria-label="关闭">${SVG.close}</button><h3 class="msk-dialog-title" id="mskExportTitle">选择导出格式</h3><div class="msk-export-list" id="mskExportFmtList"><button type="button" class="msk-export-opt" data-export-fmt="png"><div class="msk-export-name">PNG 面具卡图</div><div class="msk-export-desc">档案同款海报卡片，含完整人设并支持无损再导入</div></button><button type="button" class="msk-export-opt" data-export-fmt="json"><div class="msk-export-name">JSON 完整备份</div><div class="msk-export-desc">含全部资料、设定与头像数据</div></button><button type="button" class="msk-export-opt" data-export-fmt="md"><div class="msk-export-name">Markdown 文本版</div><div class="msk-export-desc">排版清晰的纯文本设定，便于备忘录留存</div></button></div><div class="msk-png-form" id="mskPngForm"><div class="msk-png-preview-box"><img class="msk-png-preview-img" id="mskPngPreviewImg" alt="面具卡预览"></div><input type="text" class="msk-dialog-input" id="mskPngAuthorInp" placeholder="作者署名（第 3 行 By 后面）" ${NO_AUTO}><select class="msk-dialog-select" id="mskPngRuleSelect"><option value="禁止二改二传">禁止二改二传</option><option value="禁止二传">禁止二传</option><option value="禁止二改">禁止二改</option><option value="允许二传">允许二传</option><option value="允许二改">允许二改</option><option value="需要标源">需要标源</option><option value="允许私下改">允许私下改</option><option value="允许二改 · 需要标源">允许二改 · 需要标源</option><option value="允许私下改 · 禁止二传">允许私下改 · 禁止二传</option></select><input type="text" class="msk-dialog-input" id="mskPngTagsInp" placeholder="词条标签（空格隔开，如：面具 人设 温柔）" ${NO_AUTO}><div class="msk-modal-btns"><button type="button" class="msk-modal-btn is-cancel" id="mskPngBackBtn">返回</button><button type="button" class="msk-modal-btn is-primary" id="mskPngSaveBtn">保存 / 分享 PNG</button></div></div></div></div>` +
      `<div class="msk-modal-mask" id="mskDeleteModal"><div class="msk-dialog"><h3 class="msk-dialog-title">确认删除面具</h3><div class="msk-modal-desc" id="mskDeleteDesc">删除后将解除已绑定角色的关联，且不可恢复。</div><div class="msk-modal-btns"><button type="button" class="msk-modal-btn is-cancel" id="mskDeleteCancel">取消</button><button type="button" class="msk-modal-btn is-confirm" id="mskDeleteConfirm">确认删除</button></div></div></div>` +
      `<div class="msk-toast" id="mskToast"></div>` +
      `<input type="file" id="mskAvatarFile" accept="image/*" style="display:none;"><input type="file" id="mskImportFile" accept=".png,.json,image/png,application/json" style="display:none;">` +
    `</div>`;

  const $ = id => document.getElementById(id);
  const els = {
    app: screenEl.querySelector('.msk-app'), countBadge: $('mskCountBadge'), searchBtn: $('mskSearchBtn'),
    searchWrap: $('mskSearchWrap'), searchInp: $('mskSearchInp'), searchClear: $('mskSearchClear'),
    listScroll: $('mskListScroll'), fabScrim: $('mskFabScrim'), fabWrap: $('mskFabWrap'),
    editor: $('mskEditor'), editorTitle: $('mskEditorTitle'), editorScroll: $('mskEditorScroll'),
    avatarPreview: $('mskAvatarPreview'), avatarClear: $('mskAvatarClear'),
    nameInp: $('mskNameInput'), genderInp: $('mskGenderInput'), ageInp: $('mskAgeInput'), settingInp: $('mskSettingInput'),
    bindCount: $('mskBindCount'), bindList: $('mskBindList'), delBtn: $('mskDeleteBtn'),
    exportModal: $('mskExportModal'), exportTitle: $('mskExportTitle'), exportFmtList: $('mskExportFmtList'),
    pngForm: $('mskPngForm'), pngImg: $('mskPngPreviewImg'), pngAuthor: $('mskPngAuthorInp'),
    pngRule: $('mskPngRuleSelect'), pngTags: $('mskPngTagsInp'),
    delModal: $('mskDeleteModal'), delDesc: $('mskDeleteDesc'), toast: $('mskToast'),
    avatarFile: $('mskAvatarFile'), importFile: $('mskImportFile')
  };

  bindPress(els.app);

  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.toast.classList.remove('is-show'), 1900);
  }

  function setFabOpen(open) {
    fabOpen = !!open;
    els.fabWrap.classList.toggle('is-open', fabOpen);
    els.fabScrim.classList.toggle('is-open', fabOpen);
  }

  function compressImage(file, maxSide) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          let w = img.width || 1, h = img.height || 1, lim = maxSide || 720;
          if (w > lim || h > lim) { if (w >= h) { h = Math.round(h * lim / w); w = lim; } else { w = Math.round(w * lim / h); h = lim; } }
          const c = document.createElement('canvas'); c.width = w; c.height = h;
          c.getContext('2d').drawImage(img, 0, 0, w, h);
          try { resolve(c.toDataURL('image/jpeg', 0.86)); } catch (_) { resolve(reader.result || ''); }
        };
        img.onerror = () => reject(new Error('load failed'));
        img.src = reader.result;
      };
      reader.onerror = () => reject(new Error('read failed'));
      reader.readAsDataURL(file);
    });
  }

  // PNG tEXt 编解码（支持 phone_mask / chara / ccv3）
  const CRC_TABLE = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1); t[n] = c >>> 0; }
    return t;
  })();
  const crc32 = bytes => { let c = 0xffffffff; for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const utf8ToB64 = s => { const b = new TextEncoder().encode(String(s || '')); let bin = ''; for (let i = 0; i < b.length; i++) bin += String.fromCharCode(b[i]); return btoa(bin); };
  const b64ToUtf8 = b64 => { const bin = atob(String(b64 || '').replace(/\s+/g, '')), b = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i); return new TextDecoder('utf-8').decode(b); };

  function extractPngChunks(buf) {
    const view = new DataView(buf), bytes = new Uint8Array(buf), out = {};
    if (bytes.length < 8 || bytes[0] !== 137 || bytes[1] !== 80 || bytes[2] !== 78 || bytes[3] !== 71) return out;
    let off = 8;
    while (off + 12 <= bytes.length) {
      const len = view.getUint32(off, false);
      const type = String.fromCharCode(bytes[off + 4], bytes[off + 5], bytes[off + 6], bytes[off + 7]);
      const start = off + 8, end = start + len;
      if (end > bytes.length) break;
      if (type === 'tEXt') {
        const nul = bytes.subarray(start, end).indexOf(0);
        if (nul > 0) out[new TextDecoder('latin1').decode(bytes.subarray(start, start + nul))] = new TextDecoder('latin1').decode(bytes.subarray(start + nul + 1, end));
      } else if (type === 'iTXt') {
        const z1 = bytes.subarray(start, end).indexOf(0);
        if (z1 > 0 && start + z1 + 3 < end && bytes[start + z1 + 1] === 0) {
          let p = start + z1 + 3;
          while (p < end && bytes[p] !== 0) p++; p++;
          while (p < end && bytes[p] !== 0) p++; p++;
          if (p <= end) out[new TextDecoder('latin1').decode(bytes.subarray(start, start + z1))] = new TextDecoder('utf-8').decode(bytes.subarray(p, end));
        }
      }
      off = end + 4;
      if (type === 'IEND') break;
    }
    return out;
  }

  function injectPngChunk(buf, keyword, textVal) {
    const src = new Uint8Array(buf), view = new DataView(buf);
    const kb = new TextEncoder().encode(keyword), vb = new TextEncoder().encode(textVal);
    const data = new Uint8Array(kb.length + 1 + vb.length);
    data.set(kb, 0); data[kb.length] = 0; data.set(vb, kb.length + 1);
    const td = new Uint8Array(4 + data.length);
    td[0] = 116; td[1] = 69; td[2] = 88; td[3] = 116; td.set(data, 4);
    const chunk = new Uint8Array(12 + data.length), cv = new DataView(chunk.buffer);
    cv.setUint32(0, data.length, false); chunk.set(td, 4); cv.setUint32(8 + data.length, crc32(td), false);
    let pos = 8, iend = src.length;
    while (pos + 12 <= src.length) {
      const len = view.getUint32(pos, false);
      const t = String.fromCharCode(src[pos + 4], src[pos + 5], src[pos + 6], src[pos + 7]);
      if (t === 'IEND') { iend = pos; break; }
      pos += 12 + len;
    }
    const out = new Uint8Array(src.length + chunk.length);
    out.set(src.subarray(0, iend), 0); out.set(chunk, iend); out.set(src.subarray(iend), iend + chunk.length);
    return new Blob([out], { type: 'image/png' });
  }

  // 档案同款 1080×1920 白卡海报绘制
  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function fitText(ctx, text, maxW) {
    let s = String(text || '');
    if (ctx.measureText(s).width <= maxW) return s;
    while (s.length > 1 && ctx.measureText(s + '...').width > maxW) s = s.slice(0, -1);
    return s + '...';
  }
  function drawFallbackFace(ctx, cx, cy) {
    ctx.fillStyle = '#0d0d0d';
    [-124, 124].forEach(dx => {
      const ex = cx + dx, topY = cy - 64, botY = cy + 36;
      ctx.beginPath(); ctx.moveTo(ex - 45, topY); ctx.lineTo(ex + 45, topY);
      ctx.bezierCurveTo(ex + 50, topY + 62, ex + 30, botY, ex, botY);
      ctx.bezierCurveTo(ex - 30, botY, ex - 50, topY + 62, ex - 45, topY);
      ctx.closePath(); ctx.fill();
    });
    roundRectPath(ctx, cx - 39, cy + 58, 78, 13, 3); ctx.fill();
  }

  function buildMaskPosterBuffer(bundle, meta) {
    return new Promise(resolve => {
      const W = 1080, H = 1920, canvas = document.createElement('canvas');
      canvas.width = W; canvas.height = H;
      const ctx = canvas.getContext('2d'), fs = '-apple-system, BlinkMacSystemFont, "PingFang SC", "Helvetica Neue", sans-serif';
      function render(img) {
        const bg = ctx.createLinearGradient(0, 0, W, H);
        bg.addColorStop(0, '#f4f4f6'); bg.addColorStop(1, '#eaeaef');
        ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
        const cx = 96, cy = 120, cw = 888, ch = 1680;
        ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.06)'; ctx.shadowBlur = 44; ctx.shadowOffsetY = 16;
        roundRectPath(ctx, cx, cy, cw, ch, 68); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.restore();
        const bx = cx + 64, by = cy + 64, bw = cw - 128, bh = 440;
        ctx.save(); roundRectPath(ctx, bx, by, bw, bh, 38); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.clip();
        if (img) {
          const sc = Math.max(bw / img.width, bh / img.height), dw = img.width * sc, dh = img.height * sc;
          ctx.drawImage(img, bx + (bw - dw) / 2, by + (bh - dh) / 2, dw, dh);
        } else drawFallbackFace(ctx, bx + bw / 2, by + bh / 2);
        ctx.restore();
        roundRectPath(ctx, bx, by, bw, bh, 38); ctx.lineWidth = 2; ctx.strokeStyle = '#ebebef'; ctx.stroke();

        const title = (bundle.name || 'MASK').replace(/\.png$/i, '') + '.PNG';
        ctx.fillStyle = '#111111'; ctx.font = '700 46px ' + fs; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.fillText(fitText(ctx, title, bw), bx, by + bh + 88);

        const now = new Date(), dStr = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')}`;
        const rows = ['Mask Card · PNG', dStr, 'By ' + (meta.author || '77'), meta.rule || DEFAULT_RULE, 'From 77 Phone'];
        rows.forEach((txt, i) => {
          const ry = by + bh + 178 + i * 96;
          roundRectPath(ctx, bx, ry - 24, 48, 48, 12); ctx.fillStyle = '#111111'; ctx.fill();
          ctx.fillStyle = '#ffffff'; ctx.font = '700 25px ' + fs; ctx.textAlign = 'center'; ctx.fillText(String(i + 1), bx + 24, ry + 1);
          ctx.fillStyle = '#1c1c1e'; ctx.font = '400 33px ' + fs; ctx.textAlign = 'left'; ctx.fillText(fitText(ctx, txt, bw - 116), bx + 74, ry + 1);
          ctx.fillStyle = '#d1d1d6'; ctx.beginPath(); const tx = bx + bw - 10; ctx.moveTo(tx - 14, ry - 8); ctx.lineTo(tx, ry); ctx.lineTo(tx - 14, ry + 8); ctx.closePath(); ctx.fill();
        });

        let curY = by + bh + 178 + 5 * 96 + 8;
        const tags = (meta.tags || '').split(/[\s,，、]+/).filter(Boolean).slice(0, 8);
        if (tags.length) {
          let txCur = bx; ctx.font = '600 28px ' + fs;
          tags.forEach(tg => {
            const tw = ctx.measureText(tg).width + 30;
            if (txCur + tw > bx + bw) { txCur = bx; curY += 58; }
            if (curY < cy + ch - 270) {
              roundRectPath(ctx, txCur, curY, tw, 46, 11); ctx.fillStyle = '#ebebef'; ctx.fill();
              ctx.fillStyle = '#2c2c2e'; ctx.textAlign = 'left'; ctx.fillText(tg, txCur + 15, curY + 24);
              txCur += tw + 10;
            }
          });
          curY += 68;
        }
        const bio = (bundle.setting || '').trim();
        if (bio && curY < cy + ch - 220) {
          ctx.fillStyle = '#8e8e93'; ctx.font = '400 28px ' + fs; ctx.textAlign = 'left';
          let line = '', lines = [];
          for (let i = 0; i < bio.length; i++) {
            const test = line + bio[i];
            if (ctx.measureText(test).width > bw) { lines.push(line); line = bio[i]; if (lines.length >= 3) break; }
            else line = test;
          }
          if (line && lines.length < 3) lines.push(line);
          lines.forEach((ln, li) => ctx.fillText(ln, bx, curY + li * 40));
        }
        const btnY = cy + ch - 64 - 116;
        roundRectPath(ctx, bx, btnY, bw, 116, 58); ctx.fillStyle = '#111111'; ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.font = '600 35px ' + fs; ctx.textAlign = 'center';
        ctx.fillText('IMPORT', bx + bw / 2, btnY + 59);
        canvas.toBlob(blob => blob.arrayBuffer().then(resolve), 'image/png');
      }
      if (bundle.avatar) {
        const img = new Image(); img.onload = () => render(img); img.onerror = () => render(null); img.src = bundle.avatar;
      } else render(null);
    });
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2500);
  }

  function refreshPngPreview() {
    if (!pendingBundle) return;
    const meta = {
      author: els.pngAuthor.value.trim() || '77',
      rule: els.pngRule.value || DEFAULT_RULE,
      tags: els.pngTags.value.trim()
    };
    localStorage.setItem('phone_mask_png_author', meta.author);
    localStorage.setItem('phone_mask_png_rule', meta.rule);
    localStorage.setItem('phone_mask_png_tags_' + pendingBundle.id, meta.tags);
    const payload = {
      type: 'phone_mask_v1', name: pendingBundle.name, gender: pendingBundle.gender,
      age: pendingBundle.age, setting: pendingBundle.setting
    };
    buildMaskPosterBuffer(pendingBundle, meta).then(buf => {
      lastPngBlob = injectPngChunk(buf, 'phone_mask', utf8ToB64(JSON.stringify(payload)));
      const r = new FileReader(); r.onload = () => { els.pngImg.src = r.result; }; r.readAsDataURL(lastPngBlob);
    });
  }

  function renderList() {
    els.countBadge.textContent = masks.length + ' 个';
    const chars = getChars(), charMap = Object.create(null);
    chars.forEach(c => { charMap[c.id] = c; });
    const q = searchQuery.trim().toLowerCase();

    let visible = masks.filter(m => {
      if (!q) return true;
      const boundNames = (m.boundCharIds || []).map(cid => charMap[cid]?.name || '').join(' ');
      return `${m.name || ''} ${m.gender || ''} ${m.age || ''} ${m.setting || ''} ${boundNames}`.toLowerCase().includes(q);
    });
    visible = visible.slice().sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));

    if (!visible.length) {
      els.listScroll.innerHTML = `<div class="msk-empty"><div class="msk-empty-icon">${SVG.maskEmpty}</div><div class="msk-empty-title">${q ? '未找到匹配面具' : '暂无面具人设'}</div><div class="msk-empty-sub">${q ? '可尝试更换关键词或清空搜索条件' : '点击右下角加号新建人设，或导入 PNG / JSON 面具卡'}</div></div>`;
      return;
    }

    els.listScroll.innerHTML = visible.map(m => {
      const init = (m.name || '面').trim().charAt(0).toUpperCase();
      const validBound = (m.boundCharIds || []).filter(cid => !!charMap[cid]);
      const pills = validBound.length ? validBound.map(cid => {
        const cn = charMap[cid].name || '未命名';
        return `<span class="msk-bound-pill"><span class="msk-bound-pill-av" data-char-av="${esc(cid)}">${esc(cn.charAt(0))}</span><span class="msk-bound-pill-name">${esc(cn)}</span></span>`;
      }).join('') : '<span class="msk-bound-none">未绑定角色</span>';

      return `<div class="msk-card" data-mask-id="${esc(m.id)}"><div class="msk-card-top"><div class="msk-card-avatar" data-mask-av="${esc(m.id)}">${esc(init)}</div><div class="msk-card-info"><div class="msk-card-name-row">${m.pinned ? `<span class="msk-pin-badge" aria-label="已置顶">${SVG.pin}</span>` : ''}<span class="msk-card-name">${esc(m.name || '未命名面具')}</span>${m.isDefault ? '<span class="msk-card-tag is-default">默认</span>' : ''}${m.gender ? `<span class="msk-card-tag">${esc(m.gender)}</span>` : ''}${m.age ? `<span class="msk-card-tag">${esc(m.age)}</span>` : ''}</div><div class="msk-card-setting">${esc(m.setting || '暂无设定')}</div></div><div class="msk-card-more" aria-label="更多操作">${SVG.more}<select class="msk-native-select" data-mask-menu="${esc(m.id)}"><option value="" disabled selected hidden>操作</option><option value="pin">${m.pinned ? '取消置顶' : '置顶面具'}</option><option value="default">${m.isDefault ? '取消默认' : '设为默认'}</option><option value="dup">复制面具</option><option value="edit">编辑</option></select></div></div><div class="msk-card-footer"><div class="msk-bound-pills">${pills}</div><span class="msk-card-chevron">${SVG.chev}</span></div></div>`;
    }).join('');

    visible.forEach(m => fetchMaskAvatar(m.id).then(url => {
      if (!url) return;
      const el = els.listScroll.querySelector(`.msk-card-avatar[data-mask-av="${m.id}"]`);
      if (el) el.innerHTML = `<img src="${url}" alt="">`;
    }));
    chars.forEach(c => fetchCharAvatar(c).then(url => {
      if (!url) return;
      els.listScroll.querySelectorAll(`.msk-bound-pill-av[data-char-av="${c.id}"]`).forEach(el => { el.innerHTML = `<img src="${url}" alt="">`; });
    }));
  }

  function renderEditorAvatar() {
    if (draftAvatar) {
      els.avatarPreview.innerHTML = `<img src="${draftAvatar}" alt="">`;
      els.avatarClear.classList.add('is-show');
    } else {
      els.avatarPreview.innerHTML = `${SVG.cam}<span class="msk-portrait-hint">上传头像</span>`;
      els.avatarClear.classList.remove('is-show');
    }
  }

  function renderBindList() {
    const chars = getChars();
    els.bindCount.textContent = `已选 ${draftBoundIds.length} 个`;
    if (!chars.length) {
      els.bindList.innerHTML = '<div class="msk-bind-empty">档案中暂无角色，创建角色后可在此绑定面具。</div>';
      return;
    }
    const otherMap = Object.create(null);
    masks.forEach(m => { if (m.id !== editingId) (m.boundCharIds || []).forEach(cid => { otherMap[cid] = m.name || '未命名面具'; }); });
    els.bindList.innerHTML = chars.map(c => {
      const sel = draftBoundIds.includes(c.id), other = otherMap[c.id] || '';
      const hint = sel ? '已绑定当前面具' : (other ? `当前绑定「${other}」，点击改绑` : '未绑定面具');
      return `<div class="msk-bind-row${sel ? ' is-selected' : ''}" data-bind-cid="${esc(c.id)}"><div class="msk-bind-av" data-bind-av="${esc(c.id)}">${esc((c.name || '角').charAt(0))}</div><div class="msk-bind-meta"><div class="msk-bind-name">${esc(c.name || '未命名角色')}</div><div class="msk-bind-hint${(!sel && other) ? ' is-other' : ''}">${esc(hint)}</div></div><div class="msk-check">${SVG.check}</div></div>`;
    }).join('');
    chars.forEach(c => fetchCharAvatar(c).then(url => {
      if (!url) return;
      const el = els.bindList.querySelector(`.msk-bind-av[data-bind-av="${c.id}"]`);
      if (el) el.innerHTML = `<img src="${url}" alt="">`;
    }));
  }

  function openEditor(id, prefill) {
    setFabOpen(false);
    editingId = id || null;
    draftCleared = false;
    if (editingId) {
      const t = masks.find(m => m.id === editingId);
      if (!t) return;
      els.editorTitle.textContent = '编辑面具';
      els.nameInp.value = t.name || ''; els.genderInp.value = t.gender || '';
      els.ageInp.value = t.age || ''; els.settingInp.value = t.setting || '';
      draftBoundIds = Array.isArray(t.boundCharIds) ? t.boundCharIds.slice() : [];
      draftAvatar = avatarCache[editingId] || '';
      els.delBtn.style.display = '';
      renderEditorAvatar();
      fetchMaskAvatar(editingId).then(url => { if (editingId === t.id && !draftCleared) { draftAvatar = url || ''; renderEditorAvatar(); } });
    } else {
      els.editorTitle.textContent = '新建面具';
      els.nameInp.value = prefill?.name || ''; els.genderInp.value = prefill?.gender || '';
      els.ageInp.value = prefill?.age || ''; els.settingInp.value = prefill?.setting || '';
      draftBoundIds = []; draftAvatar = prefill?.avatar || '';
      els.delBtn.style.display = 'none';
      renderEditorAvatar();
    }
    renderBindList();
    els.editorScroll.scrollTop = 0;
    els.editor.classList.add('is-open');
    syncViewport();
  }

  function closeEditor() {
    if (document.activeElement && els.editor.contains(document.activeElement)) document.activeElement.blur();
    els.editor.classList.remove('is-open');
    els.editor.style.height = '';
    editingId = null;
  }

  function saveCurrent() {
    const name = els.nameInp.value.trim(), gender = els.genderInp.value.trim(), age = els.ageInp.value.trim(), setting = els.settingInp.value.trim();
    if (!name) { showToast('请填写姓名'); els.nameInp.focus(); return; }
    const now = Date.now(), id = editingId || genId();
    const uniq = Array.from(new Set(draftBoundIds.filter(Boolean)));
    masks.forEach(m => { if (m.id !== id && Array.isArray(m.boundCharIds)) m.boundCharIds = m.boundCharIds.filter(cid => !uniq.includes(cid)); });

    if (editingId) {
      const t = masks.find(m => m.id === editingId);
      if (t) Object.assign(t, { name, gender, age, setting, boundCharIds: uniq, updatedAt: now });
    } else {
      masks.unshift({ id, name, gender, age, setting, boundCharIds: uniq, pinned: false, isDefault: false, createdAt: now, updatedAt: now });
    }

    let task = Promise.resolve();
    if (draftAvatar) { avatarCache[id] = draftAvatar; if (window.PhoneDB?.set) task = window.PhoneDB.set(AVATAR_PREFIX + id, draftAvatar); }
    else if (draftCleared) { avatarCache[id] = ''; if (window.PhoneDB?.del) task = window.PhoneDB.del(AVATAR_PREFIX + id); }
    task.then(() => { saveMasks(); renderList(); closeEditor(); showToast('面具已保存'); });
  }

  function duplicateMask(id) {
    const src = masks.find(m => m.id === id);
    if (!src) return;
    const newId = genId(), now = Date.now();
    const copy = { id: newId, name: (src.name || '面具') + ' 副本', gender: src.gender || '', age: src.age || '', setting: src.setting || '', boundCharIds: [], pinned: false, isDefault: false, createdAt: now, updatedAt: now };
    masks.unshift(copy);
    fetchMaskAvatar(id).then(url => {
      if (!url) return;
      avatarCache[newId] = url;
      if (window.PhoneDB?.set) return window.PhoneDB.set(AVATAR_PREFIX + newId, url);
    }).then(() => { saveMasks(); renderList(); showToast('已复制为新面具'); });
  }

  function normalizeImported(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const d = (raw.data && typeof raw.data === 'object') ? raw.data : raw;
    const name = String(d.name || raw.name || '').trim(), gender = String(d.gender || raw.gender || '').trim(), age = String(d.age || raw.age || '').trim();
    let setting = (typeof d.setting === 'string' && d.setting.trim()) ? d.setting.trim() : ((typeof raw.setting === 'string' && raw.setting.trim()) ? raw.setting.trim() : '');
    if (!setting) setting = [d.description, d.personality, d.scenario].map(x => String(x || '').trim()).filter(Boolean).join('\n\n');
    const avatar = typeof raw.avatar === 'string' ? raw.avatar : '';
    if (!name && !setting && !avatar) return null;
    return { name: name || '导入面具', gender, age, setting, avatar };
  }

  function handleImportFile(file) {
    if (!file) return;
    const isPng = file.type === 'image/png' || /\.png$/i.test(file.name || '');
    if (isPng) {
      Promise.all([file.arrayBuffer(), compressImage(file, 720)]).then(([buf, avUrl]) => {
        const chunks = extractPngChunks(buf), rawStr = chunks.phone_mask || chunks.ccv3 || chunks.chara || '';
        let payload = null;
        if (rawStr) { try { payload = JSON.parse(b64ToUtf8(rawStr)); } catch (_) { try { payload = JSON.parse(rawStr); } catch (_) {} } }
        const norm = payload ? normalizeImported(payload) : null;
        if (norm) {
          const newId = genId(), now = Date.now();
          masks.unshift({ id: newId, name: norm.name, gender: norm.gender, age: norm.age, setting: norm.setting, boundCharIds: [], pinned: false, isDefault: false, createdAt: now, updatedAt: now });
          avatarCache[newId] = avUrl || norm.avatar || '';
          const p = (avatarCache[newId] && window.PhoneDB?.set) ? window.PhoneDB.set(AVATAR_PREFIX + newId, avatarCache[newId]) : Promise.resolve();
          p.then(() => { saveMasks(); renderList(); showToast(`已导入面具「${norm.name}」`); });
        } else {
          openEditor(null, { avatar: avUrl });
          showToast('已载入 PNG 头像，请补充信息');
        }
      }).catch(() => showToast('PNG 读取失败'));
      return;
    }
    const r = new FileReader();
    r.onload = () => {
      try {
        const parsed = JSON.parse(r.result), list = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.masks) ? parsed.masks : [parsed]);
        let added = 0; const tasks = [];
        list.forEach(it => {
          const norm = normalizeImported(it);
          if (!norm) return;
          const newId = genId(), now = Date.now();
          masks.unshift({ id: newId, name: norm.name, gender: norm.gender, age: norm.age, setting: norm.setting, boundCharIds: [], pinned: false, isDefault: false, createdAt: now, updatedAt: now });
          if (norm.avatar) { avatarCache[newId] = norm.avatar; if (window.PhoneDB?.set) tasks.push(window.PhoneDB.set(AVATAR_PREFIX + newId, norm.avatar)); }
          added++;
        });
        Promise.all(tasks).then(() => { if (added) { saveMasks(); renderList(); showToast(`已导入 ${added} 个面具`); } else showToast('未识别到有效面具数据'); });
      } catch (_) { showToast('JSON 格式有误'); }
    };
    r.readAsText(file, 'utf-8');
  }

  function syncViewport() {
    if (!window.visualViewport) return;
    const vh = window.visualViewport.height, kbd = (window.innerHeight - vh) > 100;
    if (els.editor.classList.contains('is-open')) { els.editor.style.height = kbd ? `${vh}px` : ''; window.scrollTo(0, 0); }
    if (els.exportModal.classList.contains('is-open')) {
      els.exportModal.classList.toggle('is-kbd-open', kbd);
      els.exportModal.style.height = kbd ? `${vh}px` : '';
    }
  }
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', syncViewport);
    window.visualViewport.addEventListener('scroll', syncViewport);
  }

  // 事件绑定
  els.app.addEventListener('change', e => {
    const sel = e.target.closest('[data-mask-menu]');
    if (!sel) return;
    const act = sel.value, mid = sel.dataset.maskMenu; sel.value = '';
    const t = masks.find(m => m.id === mid); if (!t) return;
    if (act === 'pin') { t.pinned = !t.pinned; saveMasks(); renderList(); showToast(t.pinned ? '已置顶' : '已取消置顶'); }
    else if (act === 'default') { const next = !t.isDefault; masks.forEach(m => { m.isDefault = false; }); t.isDefault = next; saveMasks(); renderList(); showToast(next ? '已设为默认面具' : '已取消默认'); }
    else if (act === 'dup') duplicateMask(mid);
    else if (act === 'edit') openEditor(mid);
  });

  els.app.addEventListener('click', e => {
    if (e.target === els.exportModal) { els.exportModal.classList.remove('is-open', 'is-kbd-open'); return; }
    if (e.target === els.delModal) { els.delModal.classList.remove('is-open'); return; }
    if (e.target === els.fabScrim) { setFabOpen(false); return; }
    if (e.target.closest('.msk-card-more')) return;

    const card = e.target.closest('.msk-card[data-mask-id]');
    if (card) return openEditor(card.dataset.maskId);

    const bindRow = e.target.closest('.msk-bind-row[data-bind-cid]');
    if (bindRow) {
      const cid = bindRow.dataset.bindCid, i = draftBoundIds.indexOf(cid);
      if (i >= 0) draftBoundIds.splice(i, 1); else draftBoundIds.push(cid);
      return renderBindList();
    }

    const fmtOpt = e.target.closest('[data-export-fmt]');
    if (fmtOpt) {
      const fmt = fmtOpt.dataset.exportFmt;
      const bundle = { id: editingId || 'draft', name: els.nameInp.value.trim() || '未命名面具', gender: els.genderInp.value.trim(), age: els.ageInp.value.trim(), setting: els.settingInp.value.trim(), avatar: draftAvatar || '' };
      const safe = bundle.name.replace(/[\\/:*?"<>|]/g, '_');
      if (fmt === 'json') {
        els.exportModal.classList.remove('is-open');
        const blob = new Blob([JSON.stringify({ type: 'phone_mask_v1', ...bundle }, null, 2)], { type: 'application/json;charset=utf-8' });
        downloadBlob(blob, safe + '.json'); showToast('已导出 JSON');
      } else if (fmt === 'md') {
        els.exportModal.classList.remove('is-open');
        const md = [`# ${bundle.name}`, '', `- **性别**：${bundle.gender || '未填写'}`, `- **年龄**：${bundle.age || '未填写'}`, '', '## 设定', bundle.setting || '（暂无）'].join('\n');
        downloadBlob(new Blob([md], { type: 'text/markdown;charset=utf-8' }), safe + '.md'); showToast('已导出 Markdown');
      } else if (fmt === 'png') {
        pendingBundle = bundle; pendingSafeName = safe;
        els.pngAuthor.value = localStorage.getItem('phone_mask_png_author') || '77';
        els.pngRule.value = localStorage.getItem('phone_mask_png_rule') || DEFAULT_RULE;
        els.pngTags.value = localStorage.getItem('phone_mask_png_tags_' + bundle.id) || '';
        els.exportTitle.textContent = 'PNG 面具卡设置'; els.exportFmtList.style.display = 'none'; els.pngForm.classList.add('is-open');
        refreshPngPreview();
      }
      return;
    }

    const btn = e.target.closest('button, #mskAvatarPicker');
    if (!btn) return;
    const id = btn.id;
    if (id === 'mskHomeBack') { setFabOpen(false); screenEl.classList.remove('open'); }
    else if (id === 'mskSearchBtn') {
      searchOpen = !searchOpen; els.searchWrap.classList.toggle('is-open', searchOpen); els.searchBtn.classList.toggle('is-active', searchOpen);
      if (searchOpen) setTimeout(() => els.searchInp.focus(), 60);
      else { searchQuery = ''; els.searchInp.value = ''; els.searchClear.classList.remove('is-show'); renderList(); }
    }
    else if (id === 'mskSearchClear') { searchQuery = ''; els.searchInp.value = ''; els.searchClear.classList.remove('is-show'); renderList(); els.searchInp.focus(); }
    else if (id === 'mskFabBtn') setFabOpen(!fabOpen);
    else if (id === 'mskAddBtn') openEditor(null);
    else if (id === 'mskImportBtn') { setFabOpen(false); els.importFile.value = ''; els.importFile.click(); }
    else if (id === 'mskEditorBack') closeEditor();
    else if (id === 'mskSaveBtn') saveCurrent();
    else if (id === 'mskExportTopBtn') { els.exportTitle.textContent = '选择导出格式'; els.exportFmtList.style.display = 'flex'; els.pngForm.classList.remove('is-open'); els.exportModal.classList.add('is-open'); }
    else if (id === 'mskCloseExport') els.exportModal.classList.remove('is-open', 'is-kbd-open');
    else if (id === 'mskPngBackBtn') { els.exportTitle.textContent = '选择导出格式'; els.exportFmtList.style.display = 'flex'; els.pngForm.classList.remove('is-open'); }
    else if (id === 'mskPngSaveBtn' && lastPngBlob) {
      if (navigator.share && navigator.canShare) {
        const sf = new File([lastPngBlob], pendingSafeName + '.png', { type: 'image/png' });
        if (navigator.canShare({ files: [sf] })) { navigator.share({ files: [sf] }).catch(() => {}); return; }
      }
      downloadBlob(lastPngBlob, pendingSafeName + '.png'); showToast('已导出 PNG 面具卡');
    }
    else if (id === 'mskAvatarClear') { e.stopPropagation(); draftAvatar = ''; draftCleared = true; renderEditorAvatar(); }
    else if (id === 'mskAvatarPicker') { els.avatarFile.value = ''; els.avatarFile.click(); }
    else if (id === 'mskDeleteBtn' && editingId) {
      const t = masks.find(m => m.id === editingId);
      els.delDesc.textContent = `删除「${t?.name || '该面具'}」后将解除已绑定角色的关联，且不可恢复。`;
      els.delModal.classList.add('is-open');
    }
    else if (id === 'mskDeleteCancel') els.delModal.classList.remove('is-open');
    else if (id === 'mskDeleteConfirm' && editingId) {
      const delId = editingId; masks = masks.filter(m => m.id !== delId); delete avatarCache[delId];
      (window.PhoneDB?.del ? window.PhoneDB.del(AVATAR_PREFIX + delId) : Promise.resolve()).then(() => {
        saveMasks(); renderList(); els.delModal.classList.remove('is-open'); closeEditor(); showToast('已删除面具');
      });
    }
  });

  els.searchInp.addEventListener('input', () => { searchQuery = els.searchInp.value; els.searchClear.classList.toggle('is-show', !!searchQuery); renderList(); });
  [els.pngAuthor, els.pngTags, els.pngRule].forEach(el => el.addEventListener('change', refreshPngPreview));
  els.avatarFile.addEventListener('change', () => { const f = els.avatarFile.files?.[0]; if (f) compressImage(f, 720).then(u => { draftAvatar = u; draftCleared = false; renderEditorAvatar(); }).catch(() => showToast('图片处理失败')); });
  els.importFile.addEventListener('change', () => { const f = els.importFile.files?.[0]; if (f) handleImportFile(f); });

  window.addEventListener('phone-archive-updated', () => { charAvatarCache = {}; renderList(); if (els.editor.classList.contains('is-open')) renderBindList(); });
  new MutationObserver(() => {
    if (screenEl.classList.contains('open')) { loadMasks(); renderList(); }
    else setFabOpen(false);
  }).observe(screenEl, { attributes: true, attributeFilter: ['class'] });

  loadMasks();
  renderList();

  window.PhoneMask = {
    getMasks: () => masks.map(m => ({ ...m, gender: m.gender || '', boundCharIds: Array.isArray(m.boundCharIds) ? m.boundCharIds.slice() : [] })),
    getMaskById: id => { const f = masks.find(m => m.id === id); return f ? { ...f, gender: f.gender || '', boundCharIds: (f.boundCharIds || []).slice() } : null; },
    getMaskForChar: cid => { const f = cid ? masks.find(m => Array.isArray(m.boundCharIds) && m.boundCharIds.includes(cid)) : null; return f ? { ...f, gender: f.gender || '', boundCharIds: (f.boundCharIds || []).slice() } : null; },
    getDefaultMask: () => { const f = masks.find(m => m.isDefault) || masks[0] || null; return f ? { ...f, gender: f.gender || '', boundCharIds: (f.boundCharIds || []).slice() } : null; },
    getMaskAvatar: id => fetchMaskAvatar(id),
    open: () => screenEl.classList.add('open'),
    close: () => { closeEditor(); screenEl.classList.remove('open'); }
  };
})();