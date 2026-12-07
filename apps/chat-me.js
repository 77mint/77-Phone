/* =========================================================
   Chat 我的页（P2 顶部左 ID 签名 + 右圆头像 / P3 圆角分组卡片 + Tabler 图标）
   - 底栏英文同步（Chats / Contacts / Discover / Me）+ 未读红点角标
   - 附带 iOS Safari 底栏按钮捕获级命中兜底
   ========================================================= */
(function () {
  var rendering = false, pageStack = [], overlayEl = null, modalBackdropEl = null, toastEl = null, toastTimer = null;
  var avatarCache = {}, stickerImgCache = {}, coverCache = {};
  var KEY_ACCOUNTS = 'chat_user_accounts_v1', KEY_ACTIVE_ACC = 'chat_active_account_id_v1';
  var KEY_WALLET_BAL = 'chat_wallet_balance_v1', KEY_WALLET_LOGS = 'chat_wallet_logs_v1';
  var KEY_FAVORITES = 'chat_favorites_v1', KEY_STICKERS = 'chat_sticker_packs_v1';
  var KEY_PREFS = 'chat_me_prefs_v1', KEY_CHAR_PASSCODES = 'chat_char_passcodes_v1';

  var WALLET_ITEM = {
    id: 'wallet', label: '钱包',
    icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5 8.6 8.6 0 0 1-3.6-.8L4 20.5l1.2-4.2A8.5 8.5 0 1 1 21 11.5z"/><polyline points="8.8 11.8 11 14 15.6 9.4"/></svg>'
  };
  var GROUP_ITEMS = [
    { id: 'favorites', label: '收藏', icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19h-7a2 2 0 0 1 -2 -2v-11a2 2 0 0 1 2 -2h4l3 3h7a2 2 0 0 1 2 2v3.5"/><path d="M16 19h6"/><path d="M19 16v6"/></svg>' },
    { id: 'stickers', label: '表情包', icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 16a3 3 0 1 0 6 0a3 3 0 1 0 -6 0"/><path d="M14 19a2 2 0 1 0 4 0a2 2 0 1 0 -4 0"/><path d="M10 7.5a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0 -9 0"/></svg>' },
    { id: 'moments', label: '朋友圈', icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h3a1 1 0 0 0 1 -1v-1a2 2 0 0 1 4 0v1a1 1 0 0 0 1 1h3a1 1 0 0 1 1 1v3a1 1 0 0 0 1 1h1a2 2 0 0 1 0 4h-1a1 1 0 0 0 -1 1v3a1 1 0 0 1 -1 1h-3a1 1 0 0 1 -1 -1v-1a2 2 0 0 0 -4 0v1a1 1 0 0 1 -1 1h-3a1 1 0 0 1 -1 -1v-3a1 1 0 0 1 1 -1h1a2 2 0 0 0 0 -4h-1a1 1 0 0 1 -1 -1v-3a1 1 0 0 1 1 -1"/></svg>' }
  ];
  var SETTINGS_ITEM = {
    id: 'settings', label: '设置',
    icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 7a4 4 0 1 0 8 0a4 4 0 0 0 -8 0"/><path d="M6 21v-2a4 4 0 0 1 4 -4h2.5"/><path d="M17.001 19a2 2 0 1 0 4 0a2 2 0 1 0 -4 0"/><path d="M19.001 15.5v1.5"/><path d="M19.001 21v1.5"/><path d="M22.032 17.25l-1.299 .75"/><path d="M17.27 20l-1.3 .75"/><path d="M15.97 17.25l1.3 .75"/><path d="M20.733 20l1.3 .75"/></svg>'
  };

  var SVG_ARROW = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>';
  var SVG_BACK = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>';
  var SVG_USER = '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>';
  var SVG_SEARCH = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>';
  var SVG_LOCK = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>';
  var SVG_EYE = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';

  function readJSON(k, fb) { try { var r = localStorage.getItem(k); if (!r) return fb; var p = JSON.parse(r); return p == null ? fb : p; } catch (e) { return fb; } }
  function writeJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function genId(p) { return (p || 'id') + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7); }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function formatTime(ts) {
    var d = new Date(ts || Date.now());
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }

  function dbGet(k) {
    if (!k) return Promise.resolve('');
    if (window.PhoneDB && typeof window.PhoneDB.get === 'function') return Promise.resolve(window.PhoneDB.get(k)).catch(function () { return ''; });
    try { return Promise.resolve(localStorage.getItem('phonedb_fb_' + k) || ''); } catch (e) { return Promise.resolve(''); }
  }
  function dbSet(k, v) {
    if (!k) return Promise.resolve();
    if (window.PhoneDB && typeof window.PhoneDB.set === 'function') return Promise.resolve(window.PhoneDB.set(k, v)).catch(function () {});
    try { localStorage.setItem('phonedb_fb_' + k, v); } catch (e) {}
    return Promise.resolve();
  }
  function dbRemove(k) {
    if (!k) return Promise.resolve();
    if (window.PhoneDB) {
      var fn = window.PhoneDB.del || window.PhoneDB.remove || window.PhoneDB.delete;
      if (typeof fn === 'function') return Promise.resolve(fn.call(window.PhoneDB, k)).catch(function () {});
    }
    try { localStorage.removeItem('phonedb_fb_' + k); } catch (e) {}
    return Promise.resolve();
  }

  function fileToDataUrl(file, maxEdge, keepGif) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onerror = function () { reject(new Error('read_failed')); };
      reader.onload = function () {
        var rawUrl = reader.result;
        if (keepGif && file.type === 'image/gif') return resolve(rawUrl);
        var img = new Image();
        img.onerror = function () { resolve(rawUrl); };
        img.onload = function () {
          var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height, limit = maxEdge || 512;
          if (!w || !h || (w <= limit && h <= limit && file.size < 320 * 1024)) return resolve(rawUrl);
          var r = Math.min(limit / w, limit / h, 1), cw = Math.max(1, Math.round(w * r)), ch = Math.max(1, Math.round(h * r));
          var c = document.createElement('canvas'); c.width = cw; c.height = ch;
          c.getContext('2d').drawImage(img, 0, 0, cw, ch);
          var isPng = file.type === 'image/png' || file.type === 'image/webp';
          try { resolve(isPng ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', 0.86)); } catch (e) { resolve(rawUrl); }
        };
        img.src = rawUrl;
      };
      reader.readAsDataURL(file);
    });
  }
  function bytesToDataUrl(u8, mime) {
    return new Promise(function (res) {
      var rd = new FileReader();
      rd.onload = function () { res(rd.result || ''); };
      rd.onerror = function () { res(''); };
      rd.readAsDataURL(new Blob([u8], { type: mime || 'image/png' }));
    });
  }
  function guessImageMime(p) {
    var l = String(p || '').toLowerCase();
    if (l.endsWith('.jpg') || l.endsWith('.jpeg')) return 'image/jpeg';
    if (l.endsWith('.gif')) return 'image/gif';
    if (l.endsWith('.webp')) return 'image/webp';
    return 'image/png';
  }

  function unzipDocxEntries(buffer) {
    var bytes = new Uint8Array(buffer), view = new DataView(buffer), eocd = -1, minOff = Math.max(0, bytes.length - 65558);
    for (var i = bytes.length - 22; i >= minOff; i--) {
      if (bytes[i] === 0x50 && bytes[i + 1] === 0x4b && bytes[i + 2] === 0x05 && bytes[i + 3] === 0x06) { eocd = i; break; }
    }
    if (eocd < 0) return Promise.reject(new Error('not_zip'));
    var total = view.getUint16(eocd + 10, true), ptr = view.getUint32(eocd + 16, true), dec = new TextDecoder('utf-8'), entries = {}, tasks = [];
    for (var idx = 0; idx < total && ptr + 46 <= bytes.length; idx++) {
      if (view.getUint32(ptr, true) !== 0x02014b50) break;
      var method = view.getUint16(ptr + 10, true), compSize = view.getUint32(ptr + 20, true);
      var nameLen = view.getUint16(ptr + 28, true), extraLen = view.getUint16(ptr + 30, true), cmtLen = view.getUint16(ptr + 32, true);
      var localOff = view.getUint32(ptr + 42, true), entryName = dec.decode(bytes.subarray(ptr + 46, ptr + 46 + nameLen));
      ptr += 46 + nameLen + extraLen + cmtLen;
      if (!entryName || entryName.endsWith('/') || localOff + 30 > bytes.length) continue;
      var dataStart = localOff + 30 + view.getUint16(localOff + 26, true) + view.getUint16(localOff + 28, true);
      var compSlice = bytes.subarray(dataStart, dataStart + compSize);
      (function (name, m, slice) {
        if (m === 0) entries[name] = slice;
        else if (m === 8 && typeof DecompressionStream === 'function') {
          tasks.push(new Response(new Blob([slice]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer().then(function (ab) { entries[name] = new Uint8Array(ab); }).catch(function () {}));
        }
      })(entryName, method, compSlice);
    }
    return Promise.all(tasks).then(function () { return entries; });
  }

  function getMasksSafe() {
    if (window.PhoneMask && typeof window.PhoneMask.getMasks === 'function') {
      try { var l = window.PhoneMask.getMasks(); return Array.isArray(l) ? l : []; } catch (e) {}
    }
    var raw = readJSON('phone_masks_v1', []); return Array.isArray(raw) ? raw : [];
  }
  function getMaskAvatarSafe(id) {
    if (!id) return Promise.resolve('');
    if (window.PhoneMask && typeof window.PhoneMask.getMaskAvatar === 'function') return Promise.resolve(window.PhoneMask.getMaskAvatar(id)).catch(function () { return ''; });
    return dbGet('mask_avatar_' + id);
  }
  function getCharsSafe() {
    if (window.PhoneArchive && typeof window.PhoneArchive.getChars === 'function') {
      try { var l = window.PhoneArchive.getChars(); return Array.isArray(l) ? l : []; } catch (e) {}
    }
    return [];
  }
  function getCharAvatarSafe(id) {
    if (!id) return Promise.resolve('');
    if (window.PhoneArchive && typeof window.PhoneArchive.getCharAvatar === 'function') return Promise.resolve(window.PhoneArchive.getCharAvatar(id)).catch(function () { return ''; });
    return Promise.resolve('');
  }

  function getAccounts() {
    var list = readJSON(KEY_ACCOUNTS, null);
    if (!Array.isArray(list) || !list.length) {
      list = [{ id: 'acc_default', type: 'main', maskId: '', charId: '', name: '我', chatId: '', signature: '', avatarDbKey: '' }];
      writeJSON(KEY_ACCOUNTS, list);
      localStorage.setItem(KEY_ACTIVE_ACC, 'acc_default');
    }
    return list;
  }
  function saveAccounts(l) { writeJSON(KEY_ACCOUNTS, l); }
  function getActiveAccount() {
    var list = getAccounts(), activeId = localStorage.getItem(KEY_ACTIVE_ACC) || list[0].id;
    var found = list.find(function (a) { return a.id === activeId; }) || list[0];
    if (found.id !== activeId) localStorage.setItem(KEY_ACTIVE_ACC, found.id);
    return found;
  }
  function setActiveAccount(id) {
    var found = getAccounts().find(function (a) { return a.id === id; });
    if (!found) return false;
    localStorage.setItem(KEY_ACTIVE_ACC, found.id);
    try { window.dispatchEvent(new CustomEvent('phone:chat-account-changed', { detail: found })); } catch (e) {}
    return true;
  }

  function getCharPasscodeStore() { var m = readJSON(KEY_CHAR_PASSCODES, {}); return (m && typeof m === 'object') ? m : {}; }
  function saveCharPasscodeStore(m) { writeJSON(KEY_CHAR_PASSCODES, m); }
  function isShuixiaojiu(id, nm) { return id === 'assistant-shuixiaojiu' || nm === '水小九'; }
  function getCharPasscode(cid, cnm) {
    if (!cid) return '';
    var map = getCharPasscodeStore();
    if (!map[cid] || !map[cid].code) {
      map[cid] = { code: isShuixiaojiu(cid, cnm) ? 'shuixiaojiu009' : String(Math.floor(1000 + Math.random() * 9000)), unlocked: false, resetAllowed: false, loginMode: 'stealth', changedByChar: false, updatedAt: Date.now() };
      saveCharPasscodeStore(map);
    } else if (isShuixiaojiu(cid, cnm) && !map[cid].changedByChar && !map[cid].unlocked && map[cid].code !== 'shuixiaojiu009') {
      map[cid].code = 'shuixiaojiu009'; saveCharPasscodeStore(map);
    }
    return map[cid].code;
  }
  function isCharUnlocked(cid) { var m = getCharPasscodeStore(); return !!(cid && m[cid] && m[cid].unlocked); }
  function getCharLoginMode(cid) { var m = getCharPasscodeStore(); return (cid && m[cid] && m[cid].loginMode === 'normal') ? 'normal' : 'stealth'; }
  function isCharResetAllowed(cid) { var m = getCharPasscodeStore(); return !!(cid && m[cid] && m[cid].resetAllowed); }
  function setCharResetAllowed(cid, ok) { if (!cid) return false; getCharPasscode(cid); var m = getCharPasscodeStore(); m[cid].resetAllowed = !!ok; saveCharPasscodeStore(m); return true; }
  function verifyCharPasscode(cid, cnm, code, mode) {
    if (!cid) return false;
    if (String(code || '').trim() === String(getCharPasscode(cid, cnm)).trim()) {
      var m = getCharPasscodeStore();
      m[cid].unlocked = true; m[cid].loginMode = mode === 'normal' ? 'normal' : 'stealth'; m[cid].lastLoginAt = Date.now();
      saveCharPasscodeStore(m); return true;
    }
    return false;
  }
  function setCharPasscode(cid, newCode, relock) {
    if (!getPrefs().allowCharChangePasscode) return false;
    var clean = String(newCode || '').trim(); if (!clean) return false;
    getCharPasscode(cid);
    var m = getCharPasscodeStore();
    m[cid].code = clean; m[cid].unlocked = relock === false ? !!m[cid].unlocked : false; m[cid].updatedAt = Date.now(); m[cid].changedByChar = true;
    saveCharPasscodeStore(m);
    if (relock !== false) {
      var act = getActiveAccount();
      if (act && act.type === 'char' && act.charId === cid) {
        var fb = getAccounts().find(function (a) { return a.type !== 'char'; });
        if (fb) setActiveAccount(fb.id);
        showToast((act.name || '对方') + ' 偷偷改掉了密码，已重新上锁');
      }
    }
    return true;
  }
  function forceResetCharPasscode(cid, newCode) {
    if (!cid || !isCharResetAllowed(cid)) return false;
    var clean = String(newCode || '').trim(); if (!clean) return false;
    getCharPasscode(cid);
    var m = getCharPasscodeStore();
    m[cid].code = clean; m[cid].unlocked = true; m[cid].updatedAt = Date.now(); m[cid].changedByChar = true;
    saveCharPasscodeStore(m); return true;
  }
  function getOrCreateCharAccount(ch) {
    var list = getAccounts(), ex = list.find(function (a) { return a.type === 'char' && a.charId === ch.id; });
    if (ex) return ex;
    var c = { id: 'acc_char_' + ch.id, type: 'char', maskId: '', charId: ch.id, name: ch.name || 'Char', chatId: '', signature: ch.tagline || '', avatarDbKey: '' };
    list.push(c); saveAccounts(list); return c;
  }

  function scopedKey(base, aid) { var id = aid || getActiveAccount().id; return (!id || id === 'acc_default') ? base : (base + '_' + id); }
  function getWalletBalance() { var n = parseFloat(localStorage.getItem(scopedKey(KEY_WALLET_BAL))); return isFinite(n) ? n : 0; }
  function setWalletBalance(v) { var n = Math.max(0, Math.round((parseFloat(v) || 0) * 100) / 100); localStorage.setItem(scopedKey(KEY_WALLET_BAL), n.toFixed(2)); return n; }
  function getWalletLogs() { var l = readJSON(scopedKey(KEY_WALLET_LOGS), []); return Array.isArray(l) ? l : []; }
  function addWalletLog(type, amount, title) {
    var key = scopedKey(KEY_WALLET_LOGS), logs = readJSON(key, []);
    if (!Array.isArray(logs)) logs = [];
    logs.unshift({ id: genId('bill'), type: type === 'out' ? 'out' : 'in', amount: Math.abs(parseFloat(amount) || 0), title: title || (type === 'out' ? '支出' : '入账'), createdAt: Date.now() });
    if (logs.length > 200) logs = logs.slice(0, 200);
    writeJSON(key, logs);
  }
  function getFavorites() { var l = readJSON(scopedKey(KEY_FAVORITES), []); return Array.isArray(l) ? l : []; }
  function saveFavorites(l) { writeJSON(scopedKey(KEY_FAVORITES), l); }
  function getStickerPacks() { var l = readJSON(KEY_STICKERS, []); return Array.isArray(l) ? l : []; }
  function saveStickerPacks(l) { writeJSON(KEY_STICKERS, l); }
  function getPrefs() { return Object.assign({ enterToSend: false, notifySound: true, showWalletBalance: true, allowCharChangePasscode: true }, readJSON(KEY_PREFS, {}) || {}); }
  function savePrefs(p) { writeJSON(KEY_PREFS, p); }

  var PRESS_SELECTOR = '.ctme-row, .ctme-profile, .ctme-back-btn, .ctme-pill-btn, .ctme-item, .ctme-btn, .ctme-wallet-btn, .ctme-fav-card, .ctme-pack-row, .ctme-sticker-cell, .ctme-action-btn, .ctme-mini-pill, .ctme-quick-amt, .ctme-mask-quick, .ctme-chip, .ctme-acc-top, .ctme-switch, .ctme-avatar-lg, .ctme-album-cover, .ctme-pwd-eye, .ctme-sheet-close';
  function bindPressFeedback(root) {
    if (!root || root._ctmePressDelegated) return;
    root._ctmePressDelegated = true;
    var active = null;
    function clear() { if (active) { active.classList.remove('is-pressed'); active = null; } }
    root.addEventListener('touchstart', function (e) {
      var t = e.target && e.target.closest ? e.target.closest(PRESS_SELECTOR) : null;
      if (t) { clear(); active = t; active.classList.add('is-pressed'); }
    }, { passive: true });
    root.addEventListener('touchmove', clear, { passive: true });
    root.addEventListener('touchend', clear, { passive: true });
    root.addEventListener('touchcancel', clear, { passive: true });
  }

  function showToast(msg) {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'ctme-toast'; document.body.appendChild(toastEl); }
    toastEl.textContent = msg; toastEl.classList.add('is-show');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { toastEl.classList.remove('is-show'); }, 1900);
  }
  function syncViewportHeight() {
    var vv = window.visualViewport;
    if (vv && modalBackdropEl && modalBackdropEl.classList.contains('is-open')) {
      modalBackdropEl.style.height = vv.height + 'px'; modalBackdropEl.style.top = '0px'; window.scrollTo(0, 0);
    }
  }
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', syncViewportHeight);
    window.visualViewport.addEventListener('scroll', syncViewportHeight);
  }
  function keepInputVisible(container) {
    if (!container) return;
    container.querySelectorAll('input, textarea').forEach(function (inp) {
      if (inp._ctmeFocusBound) return;
      inp._ctmeFocusBound = true;
      inp.addEventListener('focus', function () {
        setTimeout(function () {
          syncViewportHeight();
          var sc = inp.closest('.ctme-sheet-body, .ctme-sub-scroll');
          if (!sc) return;
          var sr = sc.getBoundingClientRect(), ir = inp.getBoundingClientRect();
          if (ir.bottom > sr.bottom - 18) sc.scrollTop += (ir.bottom - sr.bottom + 28);
          else if (ir.top < sr.top + 12) sc.scrollTop -= (sr.top - ir.top + 20);
        }, 260);
      });
    });
  }

  function ensureModal() {
    if (modalBackdropEl) return modalBackdropEl;
    modalBackdropEl = document.createElement('div');
    modalBackdropEl.className = 'ctme-modal-backdrop';
    modalBackdropEl.innerHTML = '<div class="ctme-sheet" role="dialog"><div class="ctme-sheet-head"><div class="ctme-sheet-title" id="ctmeSheetTitle"></div><button type="button" class="ctme-sheet-close" id="ctmeSheetClose" aria-label="关闭">✕</button></div><div class="ctme-sheet-body" id="ctmeSheetBody"></div></div>';
    document.body.appendChild(modalBackdropEl);
    bindPressFeedback(modalBackdropEl);
    modalBackdropEl.addEventListener('click', function (e) { if (e.target === modalBackdropEl) closeSheet(); });
    modalBackdropEl.querySelector('#ctmeSheetClose').addEventListener('click', closeSheet);
    return modalBackdropEl;
  }
  function openSheet(title, bodyHtml, onReady) {
    var bd = ensureModal(), body = bd.querySelector('#ctmeSheetBody');
    bd.querySelector('#ctmeSheetTitle').textContent = title || '';
    body.innerHTML = bodyHtml || ''; body.scrollTop = 0;
    bd.style.height = (window.visualViewport ? window.visualViewport.height + 'px' : '100%'); bd.style.top = '0px';
    requestAnimationFrame(function () { bd.classList.add('is-open'); });
    keepInputVisible(body);
    if (typeof onReady === 'function') onReady(body);
  }
  function closeSheet() { if (modalBackdropEl) modalBackdropEl.classList.remove('is-open'); }
  function openConfirm(title, message, label, onYes) {
    openSheet(title,
      '<div style="font-size:var(--app-font-size,15px);color:#3a3a3c;line-height:1.5;padding:4px 2px 6px;">' + esc(message) + '</div>' +
      '<button type="button" class="ctme-action-btn is-danger" id="ctmeConfirmYes">' + esc(label || '确认') + '</button>' +
      '<button type="button" class="ctme-action-btn" id="ctmeConfirmNo">取消</button>',
      function (body) {
        body.querySelector('#ctmeConfirmYes').addEventListener('click', function () { closeSheet(); if (typeof onYes === 'function') onYes(); });
        body.querySelector('#ctmeConfirmNo').addEventListener('click', closeSheet);
      });
  }

  function ensureOverlay() {
    var appEl = document.querySelector('#app-chat .ct-app');
    if (!appEl) return null;
    if (overlayEl && appEl.contains(overlayEl)) return overlayEl;
    overlayEl = document.createElement('div'); overlayEl.className = 'ctme-overlay'; overlayEl.id = 'ctmeOverlay';
    appEl.appendChild(overlayEl); bindPressFeedback(overlayEl);
    return overlayEl;
  }
  function pushPage(p) { pageStack.push(p); renderTopPage(); }
  function popPage() {
    pageStack.pop();
    if (!pageStack.length) { if (overlayEl) overlayEl.classList.remove('is-open'); renderMePage(); return; }
    renderTopPage();
  }
  function closeAllPages() { pageStack = []; if (overlayEl) overlayEl.classList.remove('is-open'); }
  function renderSubShell(title, rightHtml, bodyHtml) {
    var ov = ensureOverlay(); if (!ov) return null;
    ov.innerHTML = '<div class="ctme-sub-header"><div class="ctme-sub-header-left"><button type="button" class="ctme-back-btn" id="ctmeSubBack" aria-label="返回">' + SVG_BACK + '</button><div class="ctme-sub-title">' + esc(title) + '</div></div><div class="ctme-sub-header-right">' + (rightHtml || '') + '</div></div><div class="ctme-sub-scroll" id="ctmeSubScroll">' + (bodyHtml || '') + '</div>';
    ov.querySelector('#ctmeSubBack').addEventListener('click', popPage);
    requestAnimationFrame(function () { ov.classList.add('is-open'); });
    keepInputVisible(ov); return ov;
  }
  function renderTopPage() {
    if (!pageStack.length) return;
    var cur = pageStack[pageStack.length - 1];
    if (cur.id === 'profile') renderProfilePage(cur.accountId);
    else if (cur.id === 'wallet') renderWalletPage(cur.filter || 'all');
    else if (cur.id === 'favorites') renderFavoritesPage(cur.query || '');
    else if (cur.id === 'stickers') renderStickersPage();
    else if (cur.id === 'sticker-pack') renderStickerPackDetail(cur.packId);
    else if (cur.id === 'moments') renderMomentsAlbumPage();
    else if (cur.id === 'settings') renderSettingsPage();
    else if (cur.id === 'accounts') renderAccountsPage();
    else if (cur.id === 'blocklist') renderBlocklistPage();
  }

  function resolveLinkedAvatar(acc) {
    if (acc.maskId) return getMaskAvatarSafe(acc.maskId);
    if (acc.charId) return getCharAvatarSafe(acc.charId);
    return Promise.resolve('');
  }
  function resolveAccountAvatar(acc) {
    if (!acc) return Promise.resolve('');
    if (acc.avatarDbKey) {
      if (avatarCache[acc.avatarDbKey]) return Promise.resolve(avatarCache[acc.avatarDbKey]);
      return dbGet(acc.avatarDbKey).then(function (u) {
        if (u) { avatarCache[acc.avatarDbKey] = u; return u; }
        return resolveLinkedAvatar(acc);
      });
    }
    return resolveLinkedAvatar(acc);
  }
  function loadAccountAvatarInto(acc, el) {
    if (!acc || !el) return;
    resolveAccountAvatar(acc).then(function (u) { if (u && el) el.innerHTML = '<img src="' + u + '" alt="' + esc(acc.name || '') + '">'; });
  }

  function renderProfilePage(targetAccountId) {
    var accounts = getAccounts(), acc = targetAccountId ? (accounts.find(function (a) { return a.id === targetAccountId; }) || getActiveAccount()) : getActiveAccount();
    var masks = getMasksSafe(), pendingAvatarUrl = null, clearAvatarFlag = false, isCharAcc = acc.type === 'char';
    var maskSelectHtml = !isCharAcc
      ? '<div class="ctme-field"><label class="ctme-field-label">所属「面具」角色卡</label><select class="ctme-select" id="ctmeProfMaskSelect"><option value="">不绑定面具（默认）</option>' +
        masks.map(function (m) { return '<option value="' + esc(m.id) + '" ' + (acc.maskId === m.id ? 'selected' : '') + '>' + esc(m.name || '未命名面具') + '</option>'; }).join('') + '</select></div>' : '';

    var ov = renderSubShell(
      targetAccountId && targetAccountId !== getActiveAccount().id ? '编辑账号资料' : '个人资料',
      '<button type="button" class="ctme-pill-btn is-primary" id="ctmeProfileSave">保存</button>',
      '<div class="ctme-card"><div class="ctme-profile-edit-head"><div class="ctme-avatar-lg" id="ctmeProfileAvaPreview">' + SVG_USER + '</div><div class="ctme-avatar-actions"><button type="button" class="ctme-mini-pill" id="ctmeProfileUploadAva">更换头像</button><button type="button" class="ctme-mini-pill is-danger" id="ctmeProfileClearAva">清除头像</button></div><input type="file" id="ctmeProfileAvaInput" accept="image/*" style="display:none;"></div></div>' +
      '<div class="ctme-card ctme-card-pad">' + maskSelectHtml +
      '<div class="ctme-field"><label class="ctme-field-label">网名</label><input type="text" class="ctme-input" id="ctmeProfName" value="' + esc(acc.name) + '" placeholder="输入网名"></div>' +
      '<div class="ctme-field"><label class="ctme-field-label">Chat ID</label><input type="text" class="ctme-input" id="ctmeProfChatId" value="' + esc(acc.chatId) + '" placeholder="例如：mint_77"></div>' +
      '<div class="ctme-field"><label class="ctme-field-label">个性签名</label><input type="text" class="ctme-input" id="ctmeProfSig" value="' + esc(acc.signature) + '" placeholder="写一句简短的签名"></div></div>'
    );
    if (!ov) return;
    var preview = ov.querySelector('#ctmeProfileAvaPreview');
    loadAccountAvatarInto(acc, preview);
    var maskSel = ov.querySelector('#ctmeProfMaskSelect');
    if (maskSel) maskSel.addEventListener('change', function () {
      var mid = maskSel.value, m = masks.find(function (x) { return x.id === mid; });
      if (!m) return;
      var ni = ov.querySelector('#ctmeProfName');
      if (ni && (!ni.value || ni.value === '我')) ni.value = m.name || '我';
      if (!pendingAvatarUrl && !acc.avatarDbKey) getMaskAvatarSafe(mid).then(function (u) { if (u) preview.innerHTML = '<img src="' + u + '" alt="avatar">'; });
    });
    var fileInput = ov.querySelector('#ctmeProfileAvaInput'), trigger = function () { fileInput.click(); };
    preview.addEventListener('click', trigger);
    ov.querySelector('#ctmeProfileUploadAva').addEventListener('click', trigger);
    ov.querySelector('#ctmeProfileClearAva').addEventListener('click', function () { pendingAvatarUrl = null; clearAvatarFlag = true; preview.innerHTML = SVG_USER; });
    fileInput.addEventListener('change', function () {
      var f = fileInput.files && fileInput.files[0]; if (!f) return;
      fileToDataUrl(f, 480, false).then(function (u) { pendingAvatarUrl = u; clearAvatarFlag = false; preview.innerHTML = '<img src="' + u + '" alt="avatar">'; }).catch(function () { showToast('图片读取失败'); });
      fileInput.value = '';
    });
    ov.querySelector('#ctmeProfileSave').addEventListener('click', function () {
      var newName = (ov.querySelector('#ctmeProfName').value || '').trim() || '我';
      var newChatId = (ov.querySelector('#ctmeProfChatId').value || '').trim();
      var newSig = (ov.querySelector('#ctmeProfSig').value || '').trim();
      var newMaskId = maskSel ? maskSel.value : (acc.maskId || '');
      var list = getAccounts(), idx = list.findIndex(function (a) { return a.id === acc.id; });
      if (idx < 0) return;
      function saveRest(avatarDbKey) {
        list[idx] = Object.assign({}, list[idx], { maskId: newMaskId, name: newName, chatId: newChatId, signature: newSig, avatarDbKey: avatarDbKey });
        saveAccounts(list);
        if (list[idx].id === getActiveAccount().id) { try { window.dispatchEvent(new CustomEvent('phone:chat-account-changed', { detail: list[idx] })); } catch (e) {} }
        showToast('资料已保存'); popPage();
      }
      if (pendingAvatarUrl) { var k = 'chat_me_avatar_' + acc.id; avatarCache[k] = pendingAvatarUrl; dbSet(k, pendingAvatarUrl).then(function () { saveRest(k); }); }
      else if (clearAvatarFlag && acc.avatarDbKey) { delete avatarCache[acc.avatarDbKey]; dbRemove(acc.avatarDbKey).then(function () { saveRest(''); }); }
      else saveRest(acc.avatarDbKey || '');
    });
  }

  function renderWalletPage(filter) {
    var bal = getWalletBalance(), filtered = getWalletLogs().filter(function (i) { return filter === 'in' ? i.type === 'in' : (filter === 'out' ? i.type === 'out' : true); });
    var billsHtml = filtered.length ? filtered.map(function (b) {
      return '<div class="ctme-bill-row"><div><div class="ctme-bill-title">' + esc(b.title) + '</div><div class="ctme-bill-time">' + esc(formatTime(b.createdAt)) + '</div></div><div class="ctme-bill-val ' + (b.type === 'out' ? 'is-out' : 'is-in') + '">' + (b.type === 'out' ? '-' : '+') + '¥' + (Number(b.amount) || 0).toFixed(2) + '</div></div>';
    }).join('') : '<div class="ctme-empty">暂无账单记录</div>';
    var ov = renderSubShell('钱包', '',
      '<div class="ctme-wallet-hero"><div><div class="ctme-wallet-label">我的零钱</div><div class="ctme-wallet-amount">¥' + bal.toFixed(2) + '</div></div><div class="ctme-wallet-actions"><button type="button" class="ctme-wallet-btn is-white" id="ctmeWalletTopup">充值</button><button type="button" class="ctme-wallet-btn is-ghost" id="ctmeWalletWithdraw">提现</button></div></div>' +
      '<div class="ctme-section-label">账单明细</div><div class="ctme-chip-bar"><button type="button" class="ctme-chip ' + (filter === 'all' ? 'is-active' : '') + '" data-wfilter="all">全部</button><button type="button" class="ctme-chip ' + (filter === 'in' ? 'is-active' : '') + '" data-wfilter="in">收入</button><button type="button" class="ctme-chip ' + (filter === 'out' ? 'is-active' : '') + '" data-wfilter="out">支出</button></div><div class="ctme-card">' + billsHtml + '</div>'
    );
    if (!ov) return;
    ov.querySelectorAll('[data-wfilter]').forEach(function (btn) { btn.addEventListener('click', function () { pageStack[pageStack.length - 1].filter = btn.getAttribute('data-wfilter'); renderTopPage(); }); });
    ov.querySelector('#ctmeWalletTopup').addEventListener('click', function () {
      openSheet('零钱充值',
        '<div class="ctme-quick-grid"><button type="button" class="ctme-quick-amt" data-amt="50">¥50</button><button type="button" class="ctme-quick-amt" data-amt="100">¥100</button><button type="button" class="ctme-quick-amt" data-amt="500">¥500</button><button type="button" class="ctme-quick-amt" data-amt="1000">¥1000</button></div>' +
        '<div class="ctme-field"><label class="ctme-field-label">充值金额（元）</label><input type="number" step="0.01" min="0.01" class="ctme-input" id="ctmeTopupAmt" placeholder="输入金额"></div>' +
        '<div class="ctme-field"><label class="ctme-field-label">备注（可选）</label><input type="text" class="ctme-input" id="ctmeTopupNote" placeholder="默认：零钱充值"></div>' +
        '<button type="button" class="ctme-action-btn is-primary" id="ctmeTopupConfirm">确认充值</button>',
        function (body) {
          var ai = body.querySelector('#ctmeTopupAmt');
          body.querySelectorAll('.ctme-quick-amt').forEach(function (b) { b.addEventListener('click', function () { ai.value = b.getAttribute('data-amt'); }); });
          body.querySelector('#ctmeTopupConfirm').addEventListener('click', function () {
            var val = parseFloat(ai.value); if (!isFinite(val) || val <= 0) return showToast('请输入有效金额');
            setWalletBalance(getWalletBalance() + val); addWalletLog('in', val, (body.querySelector('#ctmeTopupNote').value || '').trim() || '零钱充值');
            closeSheet(); showToast('已充值 ¥' + val.toFixed(2)); renderTopPage();
          });
        });
    });
    ov.querySelector('#ctmeWalletWithdraw').addEventListener('click', function () {
      openSheet('零钱提现',
        '<div class="ctme-field"><label class="ctme-field-label">提现金额（当前可用 ¥' + getWalletBalance().toFixed(2) + '）</label><input type="number" step="0.01" min="0.01" class="ctme-input" id="ctmeWdAmt" placeholder="输入提现金额"></div><button type="button" class="ctme-action-btn is-primary" id="ctmeWdConfirm">确认提现</button>',
        function (body) {
          body.querySelector('#ctmeWdConfirm').addEventListener('click', function () {
            var val = parseFloat(body.querySelector('#ctmeWdAmt').value), cur = getWalletBalance();
            if (!isFinite(val) || val <= 0) return showToast('请输入有效金额');
            if (val > cur) return showToast('零钱余额不足');
            setWalletBalance(cur - val); addWalletLog('out', val, '零钱提现');
            closeSheet(); showToast('已提现 ¥' + val.toFixed(2)); renderTopPage();
          });
        });
    });
  }

  function renderFavoritesPage(query) {
    var q = (query || '').trim().toLowerCase(), filtered = getFavorites().filter(function (it) {
      return !q || (it.title || '').toLowerCase().indexOf(q) !== -1 || (it.content || '').toLowerCase().indexOf(q) !== -1 || (it.tag || '').toLowerCase().indexOf(q) !== -1;
    });
    var cardsHtml = filtered.length ? filtered.map(function (it) {
      return '<div class="ctme-fav-card" data-fav-id="' + esc(it.id) + '">' + (it.title ? '<div class="ctme-fav-title">' + esc(it.title) + '</div>' : '') + '<div class="ctme-fav-body">' + esc(it.content) + '</div><div class="ctme-fav-foot"><span>' + esc(it.source || it.tag || '笔记') + '</span><span>' + esc(formatTime(it.createdAt)) + '</span></div></div>';
    }).join('') : '<div class="ctme-card"><div class="ctme-empty">' + (q ? '没有匹配的收藏内容' : '暂无收藏内容，点右上角可新建笔记') + '</div></div>';
    var ov = renderSubShell('收藏', '<button type="button" class="ctme-pill-btn is-primary" id="ctmeFavAdd">新建</button>', '<div class="ctme-search-box">' + SVG_SEARCH + '<input type="search" class="ctme-search-input" id="ctmeFavSearch" value="' + esc(query) + '" placeholder="搜索收藏内容或标签"></div>' + cardsHtml);
    if (!ov) return;
    var si = ov.querySelector('#ctmeFavSearch');
    si.addEventListener('input', function () {
      pageStack[pageStack.length - 1].query = si.value; var pos = si.selectionStart; renderTopPage();
      var ni = overlayEl && overlayEl.querySelector('#ctmeFavSearch'); if (ni) { ni.focus(); try { ni.setSelectionRange(pos, pos); } catch (e) {} }
    });
    ov.querySelector('#ctmeFavAdd').addEventListener('click', function () {
      openSheet('新建收藏笔记',
        '<div class="ctme-field"><label class="ctme-field-label">标题（可选）</label><input type="text" class="ctme-input" id="ctmeFavNewTitle" placeholder="给这条收藏起个标题"></div>' +
        '<div class="ctme-field"><label class="ctme-field-label">内容</label><textarea class="ctme-textarea" id="ctmeFavNewBody" placeholder="写下你想保存的句子、灵感或摘录"></textarea></div>' +
        '<div class="ctme-field"><label class="ctme-field-label">标签（可选）</label><input type="text" class="ctme-input" id="ctmeFavNewTag" placeholder="例如：语录 / 备忘"></div><button type="button" class="ctme-action-btn is-primary" id="ctmeFavNewSave">保存到收藏</button>',
        function (body) {
          body.querySelector('#ctmeFavNewSave').addEventListener('click', function () {
            var content = (body.querySelector('#ctmeFavNewBody').value || '').trim(); if (!content) return showToast('请输入收藏内容');
            var cur = getFavorites(); cur.unshift({ id: genId('fav'), title: (body.querySelector('#ctmeFavNewTitle').value || '').trim(), content: content, tag: (body.querySelector('#ctmeFavNewTag').value || '').trim() || '笔记', source: getActiveAccount().name, createdAt: Date.now() });
            saveFavorites(cur); closeSheet(); showToast('已添加到收藏'); renderTopPage();
          });
        });
    });
    ov.querySelectorAll('.ctme-fav-card[data-fav-id]').forEach(function (card) {
      card.addEventListener('click', function () {
        var id = card.getAttribute('data-fav-id'), item = getFavorites().find(function (x) { return x.id === id; }); if (!item) return;
        openSheet(item.title || '收藏详情',
          '<div style="font-size:var(--app-font-size,15px);color:#111;line-height:1.55;white-space:pre-wrap;word-break:break-word;background:#f7f7fa;padding:14px;border-radius:14px;">' + esc(item.content) + '</div>' +
          '<div style="font-size:calc(var(--app-font-size,15px) - 3px);color:#8e8e93;">来源：' + esc(item.source || '笔记') + ' · ' + esc(formatTime(item.createdAt)) + '</div>' +
          '<button type="button" class="ctme-action-btn" id="ctmeFavCopy">复制全文</button><button type="button" class="ctme-action-btn is-danger" id="ctmeFavDel">删除此收藏</button>',
          function (body) {
            body.querySelector('#ctmeFavCopy').addEventListener('click', function () {
              if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(item.content).then(function () { showToast('已复制到剪贴板'); }).catch(function () { showToast('复制失败'); });
              else showToast('当前环境不支持自动复制');
              closeSheet();
            });
            body.querySelector('#ctmeFavDel').addEventListener('click', function () {
              saveFavorites(getFavorites().filter(function (x) { return x.id !== id; })); closeSheet(); showToast('已删除'); renderTopPage();
            });
          });
      });
    });
  }

  function loadStickerImage(k, img) {
    if (!k || !img) return;
    if (stickerImgCache[k]) { img.src = stickerImgCache[k]; return; }
    dbGet(k).then(function (u) { if (u) { stickerImgCache[k] = u; img.src = u; } });
  }
  function renderStickersPage() {
    var packs = getStickerPacks(), totalCount = packs.reduce(function (s, p) { return s + (Array.isArray(p.items) ? p.items.length : 0); }, 0);
    var listHtml = packs.length ? '<div class="ctme-card">' + packs.map(function (p) {
      var items = Array.isArray(p.items) ? p.items : [], fk = items[0] && items[0].dbKey ? items[0].dbKey : '';
      return '<div class="ctme-pack-row" data-pack-id="' + esc(p.id) + '"><div class="ctme-pack-thumb">' + (fk ? '<img data-sticker-key="' + esc(fk) + '" alt="">' : '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M8.5 14s1.3 2 3.5 2 3.5-2 3.5-2"/><circle cx="9" cy="9.5" r="1" fill="currentColor" stroke="none"/><circle cx="15" cy="9.5" r="1" fill="currentColor" stroke="none"/></svg>') + '</div><div class="ctme-pack-info"><div class="ctme-pack-name">' + esc(p.name) + '</div><div class="ctme-pack-count">共 ' + items.length + ' 张表情</div></div><span class="ctme-row-arrow">' + SVG_ARROW + '</span></div>';
    }).join('') + '</div>' : '<div class="ctme-card"><div class="ctme-empty">还没有表情包<br>点击右上角「导入」批量上传图片、JSON 或 Word 文档</div></div>';
    var ov = renderSubShell('表情包', '<button type="button" class="ctme-pill-btn is-primary" id="ctmeStickerImportBtn">导入</button>',
      '<div class="ctme-section-label">已安装分组（' + packs.length + ' 组 · 共 ' + totalCount + ' 张）</div>' + listHtml +
      '<input type="file" id="ctmeStickerBatchFile" accept="image/png,image/jpeg,image/webp,image/gif" multiple style="display:none;"><input type="file" id="ctmeStickerJsonFile" accept=".json,application/json" style="display:none;"><input type="file" id="ctmeStickerDocxFile" accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document" style="display:none;">');
    if (!ov) return;
    ov.querySelectorAll('img[data-sticker-key]').forEach(function (i) { loadStickerImage(i.getAttribute('data-sticker-key'), i); });
    ov.querySelectorAll('.ctme-pack-row[data-pack-id]').forEach(function (r) { r.addEventListener('click', function () { pushPage({ id: 'sticker-pack', packId: r.getAttribute('data-pack-id') }); }); });
    var bi = ov.querySelector('#ctmeStickerBatchFile'), ji = ov.querySelector('#ctmeStickerJsonFile'), di = ov.querySelector('#ctmeStickerDocxFile'), targetPack = null;
    bi.addEventListener('change', function () { var fs = Array.prototype.slice.call(bi.files || []); bi.value = ''; if (fs.length) importImageFilesToPack(fs, targetPack); });
    ji.addEventListener('change', function () { var f = ji.files && ji.files[0]; ji.value = ''; if (f) importStickerJsonFile(f); });
    di.addEventListener('change', function () { var f = di.files && di.files[0]; di.value = ''; if (f) importStickerDocxFile(f, targetPack); });
    ov.querySelector('#ctmeStickerImportBtn').addEventListener('click', function () {
      var curPacks = getStickerPacks(), opts = curPacks.map(function (p) { return '<option value="' + esc(p.id) + '">' + esc(p.name) + '（' + (p.items ? p.items.length : 0) + ' 张）</option>'; }).join('');
      openSheet('导入表情包',
        '<div class="ctme-field"><label class="ctme-field-label">导入到分组</label><select class="ctme-select" id="ctmeImportTargetPack"><option value="__new__">+ 新建分组</option>' + opts + '</select></div>' +
        '<div class="ctme-field" id="ctmeNewPackNameWrap"><label class="ctme-field-label">新分组名称</label><input type="text" class="ctme-input" id="ctmeNewPackNameInput" placeholder="例如：猫猫日常（留空默认「我的表情包」）"></div>' +
        '<button type="button" class="ctme-action-btn is-primary" id="ctmeDoBatchImg">批量选择图片导入（PNG / JPG / GIF / WebP）</button>' +
        '<button type="button" class="ctme-action-btn" id="ctmeDoImportDocx">导入 Word 文档 (.docx)</button><button type="button" class="ctme-action-btn" id="ctmeDoImportJson">导入表情包 JSON 文件</button><button type="button" class="ctme-action-btn" id="ctmeDoCreateEmptyPack">仅新建空白分组</button>',
        function (body) {
          var sel = body.querySelector('#ctmeImportTargetPack'), nw = body.querySelector('#ctmeNewPackNameWrap'), ni = body.querySelector('#ctmeNewPackNameInput');
          if (curPacks.length) { sel.value = curPacks[0].id; nw.style.display = 'none'; }
          sel.addEventListener('change', function () { nw.style.display = sel.value === '__new__' ? '' : 'none'; });
          function readT(def) { return sel.value === '__new__' ? { createNew: true, name: (ni.value || '').trim() || def || '' } : { createNew: false, packId: sel.value }; }
          body.querySelector('#ctmeDoBatchImg').addEventListener('click', function () { targetPack = readT('我的表情包'); closeSheet(); bi.click(); });
          body.querySelector('#ctmeDoImportDocx').addEventListener('click', function () { targetPack = readT(''); closeSheet(); di.click(); });
          body.querySelector('#ctmeDoImportJson').addEventListener('click', function () { closeSheet(); ji.click(); });
          body.querySelector('#ctmeDoCreateEmptyPack').addEventListener('click', function () {
            var name = (ni.value || '').trim(); if (!name) { sel.value = '__new__'; nw.style.display = ''; ni.focus(); return showToast('请先输入分组名称'); }
            var all = getStickerPacks(); all.unshift({ id: genId('pack'), name: name, createdAt: Date.now(), items: [] }); saveStickerPacks(all);
            closeSheet(); showToast('已创建分组「' + name + '」'); renderTopPage();
          });
        });
    });
  }

  function importImageFilesToPack(files, target) {
    showToast('正在导入 ' + files.length + ' 张表情...');
    var packs = getStickerPacks(), pack = (target && !target.createNew && target.packId) ? packs.find(function (p) { return p.id === target.packId; }) : null;
    if (!pack) { pack = { id: genId('pack'), name: (target && target.name) || '我的表情包', createdAt: Date.now(), items: [] }; packs.unshift(pack); }
    if (!Array.isArray(pack.items)) pack.items = [];
    Promise.all(files.map(function (file) {
      return fileToDataUrl(file, 420, true).then(function (u) {
        var sid = genId('stk'), dk = 'chat_sticker_img_' + sid, bn = (file.name || '表情').replace(/\.[^.]+$/, '').trim() || '表情';
        stickerImgCache[dk] = u;
        return dbSet(dk, u).then(function () { pack.items.push({ id: sid, name: bn, tag: bn, dbKey: dk, createdAt: Date.now() }); });
      }).catch(function () {});
    })).then(function () { saveStickerPacks(packs); showToast('已导入 ' + files.length + ' 张表情到「' + pack.name + '」'); renderTopPage(); });
  }

  function importStickerDocxFile(file, target) {
    showToast('正在解析 Word 文档...');
    var docTitle = (file.name || 'Word表情包').replace(/\.docx$/i, '').trim() || 'Word表情包', rd = new FileReader();
    rd.onerror = function () { showToast('Word 文件读取失败'); };
    rd.onload = function () {
      unzipDocxEntries(rd.result).then(function (entries) {
        var dec = new TextDecoder('utf-8'), relsMap = {}, collected = [], seen = {};
        if (entries['word/_rels/document.xml.rels']) {
          new DOMParser().parseFromString(dec.decode(entries['word/_rels/document.xml.rels']), 'application/xml').querySelectorAll('Relationship').forEach(function (rel) {
            var id = rel.getAttribute('Id'), tgt = rel.getAttribute('Target') || '';
            if (id && tgt) relsMap[id] = { path: tgt.startsWith('/') ? tgt.slice(1) : ('word/' + tgt.replace(/^\.\//, '')), target: tgt };
          });
        }
        if (entries['word/document.xml']) {
          var docXml = new DOMParser().parseFromString(dec.decode(entries['word/document.xml']), 'application/xml');
          var paras = Array.prototype.slice.call(docXml.getElementsByTagNameNS('*', 'p'));
          function getPT(p) { var t = [], ts = p.getElementsByTagNameNS('*', 't'); for (var i = 0; i < ts.length; i++) t.push(ts[i].textContent || ''); return t.join('').trim(); }
          function getPR(p) {
            var r = [], bs = p.getElementsByTagNameNS('*', 'blip'), is = p.getElementsByTagNameNS('*', 'imagedata');
            for (var i = 0; i < bs.length; i++) { var e = bs[i].getAttribute('r:embed') || bs[i].getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'embed'); if (e) r.push(e); }
            for (var j = 0; j < is.length; j++) { var d = is[j].getAttribute('r:id') || is[j].getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id'); if (d) r.push(d); }
            return r;
          }
          for (var pi = 0; pi < paras.length; pi++) {
            var pt = getPT(paras[pi]), rids = getPR(paras[pi]);
            if (rids.length) {
              var nt = (!pt && paras[pi + 1] && !getPR(paras[pi + 1]).length) ? getPT(paras[pi + 1]) : '';
              var lbl = pt || (nt && nt.length <= 24 ? nt : '');
              rids.forEach(function (rid) { var ri = relsMap[rid]; if (ri && entries[ri.path] && !seen[ri.path]) { seen[ri.path] = true; collected.push({ name: lbl, bytes: entries[ri.path], path: ri.path }); } });
            }
            if (pt && /https?:\/\/\S+/i.test(pt)) {
              var mu = pt.match(/(https?:\/\/[^\s"'<>]+\.(?:png|jpe?g|gif|webp)(?:\?[^\s"'<>]*)?)/i);
              if (mu) collected.push({ name: pt.replace(mu[1], '').replace(/[:：\-\s]+$/g, '').replace(/^[:：\-\s]+/g, '').trim() || '表情', dataUrl: mu[1] });
            }
          }
        }
        Object.keys(entries).forEach(function (k) { if (/^word\/media\/.+\.(png|jpe?g|gif|webp)$/i.test(k) && !seen[k]) { seen[k] = true; collected.push({ name: k.split('/').pop().replace(/\.[^.]+$/, ''), bytes: entries[k], path: k }); } });
        if (!collected.length) return showToast('Word 中未找到图片或表情链接');
        var packs = getStickerPacks(), pack = (target && !target.createNew && target.packId) ? packs.find(function (p) { return p.id === target.packId; }) : null;
        if (!pack) { pack = { id: genId('pack'), name: (target && target.name) || docTitle, createdAt: Date.now(), items: [] }; packs.unshift(pack); }
        if (!Array.isArray(pack.items)) pack.items = [];
        Promise.all(collected.map(function (it, idx) {
          return (it.dataUrl ? Promise.resolve(it.dataUrl) : bytesToDataUrl(it.bytes, guessImageMime(it.path))).then(function (src) {
            if (!src) return;
            var sid = genId('stk'), dk = 'chat_sticker_img_' + sid, nm = (it.name || ('表情' + (idx + 1))).slice(0, 24);
            stickerImgCache[dk] = src;
            return dbSet(dk, src).then(function () { pack.items.push({ id: sid, name: nm, tag: nm, dbKey: dk, createdAt: Date.now() }); });
          });
        })).then(function () { saveStickerPacks(packs); showToast('已从 Word 导入 ' + collected.length + ' 张表情到「' + pack.name + '」'); renderTopPage(); });
      }).catch(function () { showToast('仅支持标准 .docx 格式的 Word 文档'); });
    };
    rd.readAsArrayBuffer(file);
  }

  function importStickerJsonFile(file) {
    var rd = new FileReader();
    rd.onload = function () {
      try {
        var data = JSON.parse(rd.result), incoming = Array.isArray(data) ? data : [data], existing = getStickerPacks(), tasks = [], cnt = 0;
        incoming.forEach(function (rp) {
          if (!rp || typeof rp !== 'object') return;
          var rawItems = Array.isArray(rp.items) ? rp.items : (Array.isArray(rp.stickers) ? rp.stickers : []);
          var np = { id: genId('pack'), name: String(rp.name || rp.title || '导入的表情包'), createdAt: Date.now(), items: [] };
          rawItems.forEach(function (it) {
            if (!it) return;
            var src = it.dataUrl || it.url || it.src || ''; if (!src) return;
            var sid = genId('stk'), dk = 'chat_sticker_img_' + sid, nm = String(it.name || it.tag || '表情');
            stickerImgCache[dk] = src; cnt += 1;
            tasks.push(dbSet(dk, src).then(function () { np.items.push({ id: sid, name: nm, tag: String(it.tag || nm), dbKey: dk, createdAt: Date.now() }); }));
          });
          existing.unshift(np);
        });
        Promise.all(tasks).then(function () { saveStickerPacks(existing); showToast('JSON 导入完成，共 ' + cnt + ' 张表情'); renderTopPage(); });
      } catch (e) { showToast('JSON 格式无法解析'); }
    };
    rd.readAsText(file);
  }

  function renderStickerPackDetail(packId) {
    var pack = getStickerPacks().find(function (p) { return p.id === packId; }); if (!pack) return popPage();
    var items = Array.isArray(pack.items) ? pack.items : [];
    var gridHtml = items.length ? '<div class="ctme-card"><div class="ctme-sticker-grid">' + items.map(function (st) {
      return '<div class="ctme-sticker-cell" data-stk-id="' + esc(st.id) + '"><div class="ctme-sticker-img-wrap"><img data-sticker-key="' + esc(st.dbKey) + '" alt="' + esc(st.name) + '"></div><div class="ctme-sticker-label">' + esc(st.name || '表情') + '</div></div>';
    }).join('') + '</div></div>' : '<div class="ctme-card"><div class="ctme-empty">这个分组里还没有表情，点右上角「导入」添加图片</div></div>';
    var ov = renderSubShell(pack.name, '<button type="button" class="ctme-pill-btn is-primary" id="ctmePackImportHere">导入</button>',
      '<div class="ctme-pack-toolbar"><button type="button" class="ctme-mini-pill" id="ctmePackRename">重命名分组</button><button type="button" class="ctme-mini-pill" id="ctmePackExport">导出 JSON</button><button type="button" class="ctme-mini-pill is-danger" id="ctmePackDelete">删除分组</button></div>' + gridHtml +
      '<input type="file" id="ctmePackDirectFile" accept="image/png,image/jpeg,image/webp,image/gif" multiple style="display:none;">');
    if (!ov) return;
    ov.querySelectorAll('img[data-sticker-key]').forEach(function (i) { loadStickerImage(i.getAttribute('data-sticker-key'), i); });
    var df = ov.querySelector('#ctmePackDirectFile');
    ov.querySelector('#ctmePackImportHere').addEventListener('click', function () { df.click(); });
    df.addEventListener('change', function () { var fs = Array.prototype.slice.call(df.files || []); df.value = ''; if (fs.length) importImageFilesToPack(fs, { createNew: false, packId: pack.id }); });
    ov.querySelector('#ctmePackRename').addEventListener('click', function () {
      openSheet('重命名分组', '<div class="ctme-field"><label class="ctme-field-label">分组名称</label><input type="text" class="ctme-input" id="ctmeRenameVal" value="' + esc(pack.name) + '"></div><button type="button" class="ctme-action-btn is-primary" id="ctmeRenameOk">保存</button>', function (body) {
        body.querySelector('#ctmeRenameOk').addEventListener('click', function () {
          var n = (body.querySelector('#ctmeRenameVal').value || '').trim(); if (!n) return;
          var all = getStickerPacks(), t = all.find(function (p) { return p.id === pack.id; }); if (t) t.name = n;
          saveStickerPacks(all); closeSheet(); renderTopPage();
        });
      });
    });
    ov.querySelector('#ctmePackExport').addEventListener('click', function () {
      showToast('正在打包导出...');
      Promise.all(items.map(function (st) { return dbGet(st.dbKey).then(function (u) { return { name: st.name, tag: st.tag || st.name, dataUrl: u || '' }; }); })).then(function (arr) {
        var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ name: pack.name, exportedAt: Date.now(), items: arr })], { type: 'application/json' }));
        a.download = (pack.name || 'stickers') + '.json'; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1200); showToast('已导出 JSON');
      });
    });
    ov.querySelector('#ctmePackDelete').addEventListener('click', function () {
      openConfirm('删除表情包分组', '将删除「' + pack.name + '」及其中的 ' + items.length + ' 张表情，操作不可恢复。', '确认删除', function () {
        items.forEach(function (st) { delete stickerImgCache[st.dbKey]; dbRemove(st.dbKey); });
        saveStickerPacks(getStickerPacks().filter(function (p) { return p.id !== pack.id; })); showToast('已删除分组'); popPage();
      });
    });
    ov.querySelectorAll('.ctme-sticker-cell[data-stk-id]').forEach(function (cell) {
      cell.addEventListener('click', function () {
        var sid = cell.getAttribute('data-stk-id'), st = items.find(function (x) { return x.id === sid; }); if (!st) return;
        openSheet('编辑表情',
          '<div class="ctme-sticker-preview-box"><img id="ctmeStkEditImg" alt=""></div><div class="ctme-field"><label class="ctme-field-label">表情名称 / 含义标注（供角色读取与联想搜图）</label><input type="text" class="ctme-input" id="ctmeStkNameInp" value="' + esc(st.name || '') + '" placeholder="例如：无语 / 贴贴 / 晚安"></div>' +
          '<button type="button" class="ctme-action-btn is-primary" id="ctmeStkSave">保存标注</button><button type="button" class="ctme-action-btn is-danger" id="ctmeStkDel">删除这张表情</button>',
          function (body) {
            loadStickerImage(st.dbKey, body.querySelector('#ctmeStkEditImg'));
            body.querySelector('#ctmeStkSave').addEventListener('click', function () {
              var v = (body.querySelector('#ctmeStkNameInp').value || '').trim() || '表情', all = getStickerPacks(), p = all.find(function (x) { return x.id === pack.id; }), t = p && p.items.find(function (x) { return x.id === sid; });
              if (t) { t.name = v; t.tag = v; saveStickerPacks(all); }
              closeSheet(); showToast('已更新标注'); renderTopPage();
            });
            body.querySelector('#ctmeStkDel').addEventListener('click', function () {
              var all = getStickerPacks(), p = all.find(function (x) { return x.id === pack.id; });
              if (p) { p.items = p.items.filter(function (x) { return x.id !== sid; }); saveStickerPacks(all); }
              delete stickerImgCache[st.dbKey]; dbRemove(st.dbKey); closeSheet(); showToast('已删除表情'); renderTopPage();
            });
          });
      });
    });
  }

  function renderMomentsAlbumPage() {
    var acc = getActiveAccount(), coverKey = 'chat_me_moments_cover_' + acc.id;
    var allMoments = readJSON('chat_moments_v1', []); if (!Array.isArray(allMoments)) allMoments = [];
    var myMoments = allMoments.filter(function (m) { return m && (m.isSelf || m.author === '我' || m.author === acc.name || m.accountId === acc.id); });
    var postsHtml = myMoments.length ? '<div class="ctme-card">' + myMoments.map(function (m) {
      return '<div class="ctme-moment-row"><div class="ctme-moment-text">' + esc(m.text || m.content || '') + '</div><div class="ctme-moment-time">' + esc(m.time || formatTime(m.createdAt)) + '</div></div>';
    }).join('') + '</div>' : '<div class="ctme-card"><div class="ctme-empty">当前账号还没有发布过朋友圈动态</div></div>';
    var ov = renderSubShell('我的朋友圈', '<button type="button" class="ctme-pill-btn" id="ctmeJumpMoments">全部动态</button>',
      '<div class="ctme-album-cover" id="ctmeAlbumCover"><img id="ctmeAlbumCoverImg" style="display:none;" alt=""><div class="ctme-album-cover-mask"><div class="ctme-album-user"><div class="ctme-album-ava" id="ctmeAlbumAva">' + esc((acc.name || '我').slice(0, 1)) + '</div><div><div style="font-weight:700;font-size:calc(var(--app-font-size,15px) + 2px);">' + esc(acc.name) + '</div>' + (acc.signature ? '<div style="font-size:calc(var(--app-font-size,15px) - 3px);opacity:0.85;">' + esc(acc.signature) + '</div>' : '') + '</div></div><span class="ctme-album-hint">点击换封面</span></div></div><input type="file" id="ctmeCoverFile" accept="image/*" style="display:none;"><div class="ctme-section-label">我的动态（' + myMoments.length + '）</div>' + postsHtml);
    if (!ov) return;
    loadAccountAvatarInto(acc, ov.querySelector('#ctmeAlbumAva'));
    var cImg = ov.querySelector('#ctmeAlbumCoverImg');
    function applyC(u) { if (u) { cImg.src = u; cImg.style.display = 'block'; } }
    if (coverCache[coverKey]) applyC(coverCache[coverKey]);
    else dbGet(coverKey).then(function (u) { if (u) { coverCache[coverKey] = u; applyC(u); } });
    var cf = ov.querySelector('#ctmeCoverFile');
    ov.querySelector('#ctmeAlbumCover').addEventListener('click', function () { cf.click(); });
    cf.addEventListener('change', function () {
      var f = cf.files && cf.files[0]; cf.value = ''; if (!f) return;
      fileToDataUrl(f, 960, false).then(function (u) { coverCache[coverKey] = u; dbSet(coverKey, u); applyC(u); showToast('已更新相册封面'); });
    });
    ov.querySelector('#ctmeJumpMoments').addEventListener('click', function () {
      closeAllPages(); var mt = document.querySelector('#app-chat .ct-tab-btn[data-tab="moments"]'); if (mt) mt.click();
    });
  }

  function renderSettingsPage() {
    var acc = getActiveAccount(), allAccs = getAccounts(), chars = getCharsSafe(), prefs = getPrefs(), ts = readJSON('chat_thread_settings_v1', {});
    var blockedCount = Object.keys(ts || {}).filter(function (tid) { return ts[tid] && ts[tid].blocked; }).length;
    var accRoleHint = acc.type === 'char' ? 'Char 视角' : (acc.type === 'alt' ? '小号' : '主号');
    var ov = renderSubShell('设置', '',
      '<div class="ctme-section-label">账号与身份</div><div class="ctme-card">' +
      '<div class="ctme-item" id="ctmeSetSwitchAcc"><div><div class="ctme-item-label">切换账号</div><div class="ctme-item-desc">当前：' + esc(acc.name) + '（' + accRoleHint + ' · ' + allAccs.length + ' 个自建 / ' + chars.length + ' 个角色）</div></div><div class="ctme-item-right"><span>管理</span>' + SVG_ARROW + '</div></div>' +
      '<div class="ctme-item" data-pref-toggle="allowCharChangePasscode"><div><div class="ctme-item-label">允许 Char 自主修改密码</div><div class="ctme-item-desc">开启后，Char 可在对话中自己改掉微信密码并重新上锁</div></div><button type="button" class="ctme-switch ' + (prefs.allowCharChangePasscode ? 'is-on' : '') + '"></button></div></div>' +
      '<div class="ctme-section-label">消息与隐私</div><div class="ctme-card">' +
      '<div class="ctme-item" id="ctmeSetBlocklist"><div class="ctme-item-label">黑名单管理</div><div class="ctme-item-right"><span>' + (blockedCount ? blockedCount + ' 人' : '无') + '</span>' + SVG_ARROW + '</div></div>' +
      '<div class="ctme-item" data-pref-toggle="enterToSend"><div><div class="ctme-item-label">回车键直接发送</div><div class="ctme-item-desc">关闭时回车键用于换行</div></div><button type="button" class="ctme-switch ' + (prefs.enterToSend ? 'is-on' : '') + '"></button></div>' +
      '<div class="ctme-item" data-pref-toggle="notifySound"><div class="ctme-item-label">新消息提示音</div><button type="button" class="ctme-switch ' + (prefs.notifySound ? 'is-on' : '') + '"></button></div>' +
      '<div class="ctme-item" data-pref-toggle="showWalletBalance"><div class="ctme-item-label">「我的」页面显示零钱余额</div><button type="button" class="ctme-switch ' + (prefs.showWalletBalance ? 'is-on' : '') + '"></button></div></div>' +
      '<div class="ctme-section-label">数据与备份</div><div class="ctme-card">' +
      '<div class="ctme-item" id="ctmeSetExportBackup"><div class="ctme-item-label">导出「我的」数据备份 (JSON)</div><div class="ctme-item-right">' + SVG_ARROW + '</div></div>' +
      '<div class="ctme-item" id="ctmeSetClearBills"><div class="ctme-item-label" style="color:#ff3b30;">清空当前账号账单记录</div><div class="ctme-item-right">' + SVG_ARROW + '</div></div></div>'
    );
    if (!ov) return;
    ov.querySelector('#ctmeSetSwitchAcc').addEventListener('click', function () { pushPage({ id: 'accounts' }); });
    ov.querySelector('#ctmeSetBlocklist').addEventListener('click', function () { pushPage({ id: 'blocklist' }); });
    ov.querySelectorAll('[data-pref-toggle]').forEach(function (row) {
      row.addEventListener('click', function () { var k = row.getAttribute('data-pref-toggle'), n = getPrefs(); n[k] = !n[k]; savePrefs(n); renderTopPage(); });
    });
    ov.querySelector('#ctmeSetExportBackup').addEventListener('click', function () {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify({ exportedAt: Date.now(), activeAccountId: getActiveAccount().id, accounts: getAccounts(), walletBalance: getWalletBalance(), walletLogs: getWalletLogs(), favorites: getFavorites(), prefs: getPrefs() }, null, 2)], { type: 'application/json' }));
      a.download = 'chat-me-backup-' + new Date().toISOString().slice(0, 10) + '.json'; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1200); showToast('已导出备份文件');
    });
    ov.querySelector('#ctmeSetClearBills').addEventListener('click', function () {
      openConfirm('清空账单记录', '仅清空当前账号的历史账单流水，不会影响零钱余额。', '确认清空', function () { writeJSON(scopedKey(KEY_WALLET_LOGS), []); showToast('已清空账单记录'); });
    });
  }

  function openCharPasswordSheet(ch) {
    getCharPasscode(ch.id, ch.name); var lastMode = getCharLoginMode(ch.id);
    openSheet('登录「' + (ch.name || 'Char') + '」的账号',
      '<div class="ctme-hint-box">登录 TA 的账号需要输入专属密码，密码只有 TA 自己知道——去聊天里问问 TA 吧。</div>' +
      '<div class="ctme-field"><label class="ctme-field-label">登录方式</label><select class="ctme-select" id="ctmeCharLoginMode"><option value="stealth" ' + (lastMode === 'stealth' ? 'selected' : '') + '>悄悄偷看（隐身登录，不留通知痕迹）</option><option value="normal" ' + (lastMode === 'normal' ? 'selected' : '') + '>正常登录（会给 TA 发登录提醒，可能会顶号）</option></select></div>' +
      '<div class="ctme-field"><label class="ctme-field-label">账号密码</label><div class="ctme-pwd-wrap"><input type="password" class="ctme-input" id="ctmeCharPwdInput" placeholder="输入从 TA 

全改好了！这一轮依然只动 **`apps/chat.css`** 和 **`apps/chat-me.js`** 这 2 份文件（不用碰 `apps/chat.js`）：

1. **换上你发来的 5 个 Tabler 极简图标**：底栏第 1 个换成了 `message-circle`，`收藏` / `表情包` / `朋友圈` / `设置` 也全部替换成你挑好的图标（修掉了之前「设置」那颗像小蜘蛛的旧齿轮）；
2. **修掉「设置」底下多余灰影**：把 `.ctme-list` 的厚阴影和多余边距清干净了，现在白色圆角卡片边缘利落；
3. **底栏瘦身 + 真正通透的液态玻璃**：高度压薄收紧不再鼓囊囊，底色调透并开了单条允许的 `backdrop-filter: blur(18px) saturate(180%)`，滑过列表时能透出底下的内容；
4. **底栏改英文 + 仿图 2 红色未读角标**：自动同步成 **`Chats` / `Contacts` / `Discover` / `Me`**，有未读消息时会在 `Chats` 图标右上角亮起红色小药丸角标（超过 99 显示 `99+`）。

---

### 1. `apps/chat.css`（完整覆盖）

```css
/* =========================================================
   Chat 主页 & 聊天窗口 (apps/chat.css)
   - 纤薄通透液态玻璃底栏（上图标下英文 + 红色未读角标，适配日夜三态）
   - 「我的」页面浅灰底 #efefef + P2 顶部个人区 + P3 白底圆角分组卡片
   - 全文字跟随「外观」--app-font-size 全局缩放
   ========================================================= */

#app-chat {
    background: #ffffff;
    color: #111111;
    font-family: var(--app-font, -apple-system, system-ui, BlinkMacSystemFont, "PingFang SC", sans-serif);
    font-size: var(--app-font-size, 15px);
    font-weight: normal;
    -webkit-font-smoothing: auto;
}

.ct-app {
    position: relative;
    width: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    background: #ffffff;
}

.ct-topbar {
    position: relative;
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: calc(env(safe-area-inset-top) + 4px) 14px 8px;
    background: rgba(255, 255, 255, 0.94);
    backdrop-filter: blur(18px);
    -webkit-backdrop-filter: blur(18px);
    z-index: 15;
}

.ct-topbar-left {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
}

.ct-glass-circle {
    width: 32px;
    height: 32px;
    border-radius: 8px;
    border: none;
    background: transparent;
    color: #111111;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    flex-shrink: 0;
    font-family: inherit;
    -webkit-tap-highlight-color: transparent;
    transition: opacity 0.16s ease, transform 0.22s cubic-bezier(0.32, 0.72, 0, 1);
}

.ct-glass-circle:active,
.ct-glass-circle.is-pressed {
    opacity: 0.55;
    transform: scale(0.88);
}

.ct-glass-circle.is-hidden { display: none; }

.ct-title {
    font-size: calc(var(--app-font-size, 15px) + 4px);
    font-weight: 700;
    letter-spacing: -0.3px;
    color: #111111;
}

.ct-plus-menu {
    position: absolute;
    top: calc(env(safe-area-inset-top) + 42px);
    right: 14px;
    width: 156px;
    background: #ffffff;
    border-radius: 18px;
    padding: 6px;
    box-shadow: 0 10px 28px rgba(0, 0, 0, 0.12);
    z-index: 40;
    display: none;
    flex-direction: column;
    gap: 2px;
}

.ct-plus-menu.open { display: flex; }

.ct-plus-item {
    border: none;
    background: transparent;
    border-radius: 12px;
    padding: 10px 12px;
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: calc(var(--app-font-size, 15px) - 1px);
    font-weight: 600;
    color: #111111;
    cursor: pointer;
    text-align: left;
    font-family: inherit;
    -webkit-tap-highlight-color: transparent;
    transition: background-color 0.15s ease, transform 0.2s cubic-bezier(0.32, 0.72, 0, 1);
}

.ct-plus-item:active,
.ct-plus-item.is-pressed {
    background: #f2f2f7;
    transform: scale(0.96);
}

.ct-scroll {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
    padding: 2px 0 110px;
    background: #ffffff;
}

.ct-scroll.is-gray {
    background: #efefef;
    padding: 8px 16px 110px;
}

.ct-scroll::-webkit-scrollbar { display: none; }

.ct-search-bar {
    padding: 2px 16px 10px;
    background: #ffffff;
}

.ct-search-wrap {
    background: #f2f2f7;
    border-radius: 12px;
    padding: 8px 12px;
    display: flex;
    align-items: center;
    gap: 8px;
    color: #8e8e93;
}

.ct-search-input {
    flex: 1;
    border: none;
    outline: none;
    background: transparent;
    font-size: max(16px, var(--app-font-size, 15px));
    color: #111111;
    font-family: inherit;
}

.ct-search-input::placeholder {
    font-size: calc(var(--app-font-size, 15px) - 1px);
    color: #8e8e93;
}

.ct-flat-list { background: #ffffff; }

.ct-row {
    position: relative;
    display: flex;
    align-items: flex-start;
    gap: 12px;
    padding: 12px 16px;
    cursor: pointer;
    background: #ffffff;
    -webkit-tap-highlight-color: transparent;
    transition: background-color 0.14s ease;
}

.ct-row::after {
    content: "";
    position: absolute;
    left: 76px;
    right: 0;
    bottom: 0;
    height: 0.5px;
    background: rgba(0, 0, 0, 0.08);
}

.ct-row:last-child::after { display: none; }
.ct-row:active,
.ct-row.is-pressed { background: #f5f5f7; }

.ct-avatar {
    width: 48px;
    height: 48px;
    border-radius: 6px;
    background: #f2f2f7;
    color: #111111;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    overflow: hidden;
    font-weight: 700;
    font-size: calc(var(--app-font-size, 15px) + 1px);
}

.ct-avatar img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
}

.ct-row-main {
    flex: 1;
    min-width: 0;
    padding-top: 1px;
}

.ct-thread-row .ct-row-main {
    height: 48px;
    padding: 1px 0 2px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
}

.ct-row-top {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 8px;
}

.ct-row-name {
    font-size: calc(var(--app-font-size, 15px) + 1px);
    font-weight: 600;
    line-height: 1.2;
    color: #111111;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.ct-row-time {
    font-size: calc(var(--app-font-size, 15px) - 4px);
    line-height: 1.3;
    color: #8e8e93;
    flex-shrink: 0;
}

.ct-row-sub {
    font-size: calc(var(--app-font-size, 15px) - 2px);
    line-height: 1.25;
    color: #8e8e93;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.ct-card {
    background: #ffffff;
    border-radius: 22px;
    overflow: hidden;
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.04);
    margin-bottom: 14px;
}

.ct-card .ct-row { align-items: center; }
.ct-card .ct-row::after { left: 16px; }

.ct-me-card {
    background: #ffffff;
    border-radius: 24px;
    padding: 18px;
    display: flex;
    align-items: flex-start;
    gap: 14px;
    margin-bottom: 14px;
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.04);
}

.ct-me-avatar {
    width: 60px;
    height: 60px;
    border-radius: 8px;
    background: #f2f2f7;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #111111;
    flex-shrink: 0;
}

.ct-me-name {
    font-size: calc(var(--app-font-size, 15px) + 2px);
    font-weight: 700;
    line-height: 1.25;
    color: #111111;
}

.ct-me-bio {
    margin-top: 6px;
    font-size: calc(var(--app-font-size, 15px) - 3px);
    color: #8e8e93;
}

.ct-empty {
    text-align: center;
    padding: 58px 24px;
    color: #8e8e93;
    font-size: calc(var(--app-font-size, 15px) - 2px);
    line-height: 1.6;
}

/* =========================================================
   底部 4 格液态玻璃胶囊（纤薄高度 + 真实毛玻璃 + 红色未读角标）
   ========================================================= */
.ct-bottom-bar {
    position: absolute;
    left: 50%;
    bottom: max(18px, env(safe-area-inset-bottom));
    transform: translateX(-50%);
    width: min(334px, calc(100% - 28px));
    display: flex;
    align-items: center;
    gap: 2px;
    padding: 4px;
    border-radius: 999px;
    border: none;
    background: linear-gradient(135deg, rgba(255, 255, 255, 0.72) 0%, rgba(246, 246, 249, 0.56) 50%, rgba(255, 255, 255, 0.68) 100%);
    box-shadow:
        0 6px 18px rgba(0, 0, 0, 0.08),
        0 1px 4px rgba(0, 0, 0, 0.04),
        inset 0 1px 1px rgba(255, 255, 255, 0.9),
        inset 0 -1px 2px rgba(0, 0, 0, 0.04);
    backdrop-filter: blur(18px) saturate(180%);
    -webkit-backdrop-filter: blur(18px) saturate(180%);
    z-index: 35;
}

.ct-bottom-bar::before {
    content: "";
    position: absolute;
    inset: 0;
    padding: 1.2px;
    border-radius: inherit;
    background: linear-gradient(
        135deg,
        rgba(255, 255, 255, 0.98) 0%,
        rgba(255, 255, 255, 0.42) 24%,
        rgba(0, 0, 0, 0.04) 50%,
        rgba(255, 255, 255, 0.36) 78%,
        rgba(255, 255, 255, 0.94) 100%
    );
    -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
    -webkit-mask-composite: xor;
    mask-composite: exclude;
    pointer-events: none;
}

.ct-tab-btn {
    position: relative;
    z-index: 1;
    flex: 1;
    min-height: 44px;
    border: none;
    background: transparent;
    padding: 5px 4px;
    border-radius: 999px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    font-family: inherit;
    font-size: calc(var(--app-font-size, 15px) - 5px);
    line-height: 1.1;
    font-weight: 500;
    color: #555555;
    cursor: pointer;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
    transition: transform 0.22s cubic-bezier(0.32, 0.72, 0, 1), background-color 0.18s ease, color 0.18s ease;
    white-space: nowrap;
}

.ct-tab-btn::before {
    content: "";
    display: block;
    width: 19px;
    height: 19px;
    background-color: currentColor;
    -webkit-mask-position: center;
    -webkit-mask-repeat: no-repeat;
    -webkit-mask-size: contain;
    mask-position: center;
    mask-repeat: no-repeat;
    mask-size: contain;
    flex-shrink: 0;
    pointer-events: none;
}

.ct-tab-btn:nth-child(1)::before {
    -webkit-mask-image: url("data:image/svg+xml,%3Csvg xmlns='[http://www.w3.org/2000/svg](http://www.w3.org/2000/svg)' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M3 20l1.3 -3.9c-2.324 -3.437 -1.426 -7.872 2.1 -10.374c3.526 -2.501 8.59 -2.296 11.845 .48c3.255 2.777 3.695 7.266 1.029 10.501c-2.666 3.235 -7.615 4.215 -11.574 2.293l-4.7 1'/%3E%3C/svg%3E");
    mask-image: url("data:image/svg+xml,%3Csvg xmlns='[http://www.w3.org/2000/svg](http://www.w3.org/2000/svg)' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M3 20l1.3 -3.9c-2.324 -3.437 -1.426 -7.872 2.1 -10.374c3.526 -2.501 8.59 -2.296 11.845 .48c3.255 2.777 3.695 7.266 1.029 10.501c-2.666 3.235 -7.615 4.215 -11.574 2.293l-4.7 1'/%3E%3C/svg%3E");
}

.ct-tab-btn:nth-child(2)::before {
    -webkit-mask-image: url("data:image/svg+xml,%3Csvg xmlns='[http://www.w3.org/2000/svg](http://www.w3.org/2000/svg)' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2'/%3E%3Ccircle cx='9' cy='7' r='4'/%3E%3Cpath d='M22 21v-2a4 4 0 0 0-3-3.87'/%3E%3Cpath d='M16 3.13a4 4 0 0 1 0 7.75'/%3E%3C/svg%3E");
    mask-image: url("data:image/svg+xml,%3Csvg xmlns='[http://www.w3.org/2000/svg](http://www.w3.org/2000/svg)' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2'/%3E%3Ccircle cx='9' cy='7' r='4'/%3E%3Cpath d='M22 21v-2a4 4 0 0 0-3-3.87'/%3E%3Cpath d='M16 3.13a4 4 0 0 1 0 7.75'/%3E%3C/svg%3E");
}

.ct-tab-btn:nth-child(3)::before {
    -webkit-mask-image: url("data:image/svg+xml,%3Csvg xmlns='[http://www.w3.org/2000/svg](http://www.w3.org/2000/svg)' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='12' cy='12' r='9'/%3E%3Cpolygon points='16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76'/%3E%3C/svg%3E");
    mask-image: url("data:image/svg+xml,%3Csvg xmlns='[http://www.w3.org/2000/svg](http://www.w3.org/2000/svg)' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='12' cy='12' r='9'/%3E%3Cpolygon points='16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76'/%3E%3C/svg%3E");
}

.ct-tab-btn:nth-child(4)::before {
    -webkit-mask-image: url("data:image/svg+xml,%3Csvg xmlns='[http://www.w3.org/2000/svg](http://www.w3.org/2000/svg)' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2'/%3E%3Ccircle cx='12' cy='7' r='4'/%3E%3C/svg%3E");
    mask-image: url("data:image/svg+xml,%3Csvg xmlns='[http://www.w3.org/2000/svg](http://www.w3.org/2000/svg)' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2'/%3E%3Ccircle cx='12' cy='7' r='4'/%3E%3C/svg%3E");
}

.ct-tab-btn:active,
.ct-tab-btn.is-pressed { transform: scale(0.92); }

.ct-tab-btn.active {
    background: rgba(0, 0, 0, 0.065);
    box-shadow:
        inset 0 1px 1px rgba(255, 255, 255, 0.75),
        0 1px 2px rgba(0, 0, 0, 0.04);
    color: #111111;
    font-weight: 600;
}

.ct-tab-badge {
    position: absolute;
    top: 2px;
    left: 50%;
    transform: translateX(4px);
    min-width: 16px;
    height: 15px;
    padding: 0 4px;
    border-radius: 999px;
    background: #ff3b30;
    color: #ffffff;
    font-size: 10px;
    font-weight: 700;
    line-height: 15px;
    text-align: center;
    box-sizing: border-box;
    pointer-events: none;
    box-shadow: 0 1px 3px rgba(255, 59, 48, 0.35);
}

/* =========================================================
   「我的」新界面（浅灰底 #efefef + P2 顶部 + P3 白色圆角分组卡片）
   ========================================================= */
#app-chat .ct-app.is-me-tab,
#app-chat .ct-app.is-me-tab .ct-scroll,
#app-chat .ct-app.is-me-tab .ctme-wrap {
    background: #efefef !important;
}

#app-chat .ct-app.is-me-tab .ctme-wrap {
    padding: calc(env(safe-area-inset-top) + 18px) 16px 116px !important;
    min-height: 100%;
    box-sizing: border-box;
}

#app-chat .ct-app.is-me-tab .ctme-profile {
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    padding: 14px 8px 22px;
    margin: 0;
    background: transparent !important;
    border-radius: 20px;
    box-shadow: none !important;
    cursor: pointer;
    transition: opacity 0.16s ease, transform 0.2s cubic-bezier(0.32, 0.72, 0, 1);
}

#app-chat .ct-app.is-me-tab .ctme-profile:active,
#app-chat .ct-app.is-me-tab .ctme-profile.is-pressed {
    opacity: 0.72;
    transform: scale(0.985);
}

#app-chat .ct-app.is-me-tab .ctme-profile-info {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 5px;
}

#app-chat .ct-app.is-me-tab .ctme-name-row {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
}

#app-chat .ct-app.is-me-tab .ctme-name {
    font-size: calc(var(--app-font-size, 15px) + 7px);
    font-weight: 700;
    letter-spacing: -0.3px;
    line-height: 1.2;
    color: #111111;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

#app-chat .ct-app.is-me-tab .ctme-sub-id {
    font-size: calc(var(--app-font-size, 15px) - 2px);
    color: #8e8e93;
    line-height: 1.3;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

#app-chat .ct-app.is-me-tab .ctme-sub-sig {
    font-size: calc(var(--app-font-size, 15px) - 2px);
    color: #636366;
    line-height: 1.35;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

#app-chat .ct-app.is-me-tab .ctme-sub-sig.is-placeholder { color: #8e8e93; }

#app-chat .ct-app.is-me-tab .ctme-avatar {
    width: 64px;
    height: 64px;
    border-radius: 50% !important;
    overflow: hidden;
    flex-shrink: 0;
    background: #e2e2e7;
    color: #8e8e93;
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 4px 14px rgba(0, 0, 0, 0.08);
}

#app-chat .ct-app.is-me-tab .ctme-avatar img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
}

#app-chat .ct-app.is-me-tab .ctme-gap {
    height: 12px;
    background: transparent !important;
}

#app-chat .ct-app.is-me-tab .ctme-list {
    padding: 0 !important;
    margin: 0 !important;
    background: #ffffff !important;
    border-radius: 20px !important;
    overflow: hidden;
    box-shadow: 0 1px 6px rgba(0, 0, 0, 0.03) !important;
}

#app-chat .ct-app.is-me-tab .ctme-row {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 15px 16px;
    margin: 0 !important;
    background: #ffffff !important;
    color: #111111;
    font-size: var(--app-font-size, 15px);
    font-weight: 500;
    cursor: pointer;
    transition: background-color 0.14s ease;
}

#app-chat .ct-app.is-me-tab .ctme-row::after {
    content: "";
    position: absolute;
    left: 50px;
    right: 16px;
    bottom: 0;
    height: 0.5px;
    background: rgba(0, 0, 0, 0.06);
}

#app-chat .ct-app.is-me-tab .ctme-row:last-child::after { display: none; }

#app-chat .ct-app.is-me-tab .ctme-row:active,
#app-chat .ct-app.is-me-tab .ctme-row.is-pressed {
    background: #f5f5f7 !important;
}

#app-chat .ct-app.is-me-tab .ctme-row-left {
    display: flex;
    align-items: center;
    gap: 13px;
}

#app-chat .ct-app.is-me-tab .ctme-row-icon {
    width: 22px;
    height: 22px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    color: #111111;
    flex-shrink: 0;
}

#app-chat .ct-app.is-me-tab .ctme-row-right {
    display: flex;
    align-items: center;
    gap: 6px;
    color: #aeaeb2;
}

#app-chat .ct-app.is-me-tab .ctme-row-meta {
    font-size: calc(var(--app-font-size, 15px) - 2px);
    color: #8e8e93;
}

/* =========================================================
   全屏聊天窗口
   ========================================================= */
.ct-room {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: #ededed;
    z-index: 45;
    display: none;
    flex-direction: column;
}

.ct-room.open { display: flex; }

.ct-room-head {
    flex-shrink: 0;
    display: grid;
    grid-template-columns: 32px 1fr 32px;
    align-items: center;
    padding: calc(env(safe-area-inset-top) + 4px) 12px 8px;
    background: #ededed;
    border-bottom: 0.5px solid rgba(0, 0, 0, 0.08);
}

.ct-room.is-kb-open .ct-room-head { padding-top: 6px; }

.ct-room-title {
    font-size: calc(var(--app-font-size, 15px) + 2px);
    font-weight: 600;
    color: #111111;
    text-align: center;
    padding: 0 8px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.ct-room-title.is-typing {
    font-size: calc(var(--app-font-size, 15px) + 1px);
    font-weight: 600;
    color: #111111;
    animation: none;
}

.ct-room-messages {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    overflow-x: hidden;
    -webkit-overflow-scrolling: touch;
    padding: 14px 12px 16px;
    display: flex;
    flex-direction: column;
    gap: 14px;
    background: #ededed;
}

.ct-room-messages > * { flex-shrink: 0; }
.ct-room-messages::-webkit-scrollbar { display: none; }

.ct-msg-time {
    text-align: center;
    font-size: calc(var(--app-font-size, 15px) - 3px);
    color: #9e9e9e;
    margin: 2px 0;
    line-height: 1.2;
}

.ct-msg-group {
    display: flex;
    flex-direction: column;
    gap: 5px;
    will-change: transform;
}

.ct-cot-wrap {
    align-self: flex-start;
    margin-left: 50px;
    margin-bottom: 1px;
    max-width: 72%;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
}

.ct-cot-pill {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 3px 9px;
    border-radius: 999px;
    border: 0.5px solid rgba(0, 0, 0, 0.08);
    background: rgba(255, 255, 255, 0.86);
    color: #555555;
    font-size: calc(var(--app-font-size, 15px) - 4px);
    font-weight: 500;
    line-height: 1.3;
    font-family: inherit;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
    transition: transform 0.2s cubic-bezier(0.32, 0.72, 0, 1), background-color 0.16s ease, opacity 0.16s ease;
}

.ct-cot-pill:active,
.ct-cot-pill.is-pressed {
    transform: scale(0.94);
    opacity: 0.75;
}

.ct-cot-chevron {
    flex-shrink: 0;
    transition: transform 0.24s cubic-bezier(0.32, 0.72, 0, 1);
}

.ct-cot-wrap.open .ct-cot-chevron { transform: rotate(90deg); }

.ct-cot-body {
    display: grid;
    grid-template-rows: 0fr;
    opacity: 0;
    margin-top: 0;
    width: 100%;
    transition: grid-template-rows 0.26s cubic-bezier(0.32, 0.72, 0, 1), opacity 0.2s ease, margin-top 0.22s ease;
}

.ct-cot-wrap.open .ct-cot-body {
    grid-template-rows: 1fr;
    opacity: 1;
    margin-top: 5px;
}

.ct-cot-inner {
    overflow: hidden;
    min-height: 0;
}

.ct-cot-card {
    background: rgba(255, 255, 255, 0.9);
    border-left: 2px solid #c7c7cc;
    border-radius: 3px 7px 7px 3px;
    padding: 7px 10px;
    font-size: calc(var(--app-font-size, 15px) - 2px);
    line-height: 1.5;
    color: #555555;
    word-break: break-word;
    white-space: pre-wrap;
    user-select: text;
    -webkit-user-select: text;
}

.ct-msg-row {
    display: flex;
    align-items: flex-start;
    gap: 10px;
}

.ct-msg-row.me { flex-direction: row-reverse; }

.ct-msg-avatar {
    width: 40px;
    height: 40px;
    border-radius: 5px;
    background: #ffffff;
    color: #111111;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: calc(var(--app-font-size, 15px) - 1px);
    font-weight: 700;
    overflow: hidden;
    flex-shrink: 0;
}

.ct-msg-avatar img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
}

.ct-msg-bubble {
    position: relative;
    display: inline-flex;
    align-items: center;
    max-width: 70%;
    min-height: 40px;
    min-width: 40px;
    padding: 9px 12px;
    box-sizing: border-box;
    border-radius: 5px;
    font-family: var(--app-font, -apple-system, system-ui, BlinkMacSystemFont, "PingFang SC", sans-serif) !important;
    font-size: var(--app-font-size, 15px);
    font-weight: normal !important;
    line-height: 1.45;
    background: #ffffff;
    color: #111111;
    word-break: break-word;
    white-space: pre-wrap;
    text-align: left;
    user-select: none;
    -webkit-user-select: none;
}

.ct-msg-bubble::before {
    content: "";
    position: absolute;
    top: 15px;
    left: -5px;
    width: 0;
    height: 0;
    border-style: solid;
    border-width: 5px 6px 5px 0;
    border-color: transparent #ffffff transparent transparent;
}

.ct-msg-row.me .ct-msg-bubble {
    background: #95ec69;
    color: #111111;
    font-family: var(--app-font, -apple-system, system-ui, BlinkMacSystemFont, "PingFang SC", sans-serif) !important;
    font-weight: normal !important;
}

.ct-msg-row.me .ct-msg-bubble::before {
    left: auto;
    right: -5px;
    border-width: 5px 0 5px 6px;
    border-color: transparent transparent transparent #95ec69;
}

.ct-msg-bubble.ct-gift-bubble,
.ct-msg-bubble.ctp-gift-bubble {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: stretch;
    width: 236px;
    max-width: 74%;
    min-height: 92px;
    padding: 0 !important;
    border-radius: 7px !important;
    background-color: #16468a !important;
    background-image:
        radial-gradient(1.3px 1.3px at 14% 22%, rgba(255, 255, 255, 0.85) 0, transparent 100%),
        radial-gradient(1px 1px at 26% 74%, rgba(255, 255, 255, 0.55) 0, transparent 100%),
        radial-gradient(1.5px 1.5px at 44% 18%, rgba(255, 255, 255, 0.78) 0, transparent 100%),
        radial-gradient(1px 1px at 56% 52%, rgba(255, 255, 255, 0.5) 0, transparent 100%),
        radial-gradient(1.4px 1.4px at 69% 28%, rgba(255, 255, 255, 0.82) 0, transparent 100%),
        radial-gradient(1px 1px at 78% 72%, rgba(255, 255, 255, 0.6) 0, transparent 100%),
        radial-gradient(1.2px 1.2px at 88% 36%, rgba(255, 255, 255, 0.75) 0, transparent 100%),
        radial-gradient(1px 1px at 36% 86%, rgba(255, 255, 255, 0.45) 0, transparent 100%),
        linear-gradient(160deg, #1b4f99 0%, #144080 58%, #10366e 100%) !important;
    color: #f3dfb7 !important;
    overflow: visible;
    cursor: pointer;
    box-shadow: 0 2px 8px rgba(16, 54, 110, 0.18);
    transition: transform 0.2s cubic-bezier(0.32, 0.72, 0, 1), opacity 0.2s ease;
}

.ct-msg-bubble.ct-gift-bubble:active,
.ct-msg-bubble.ct-gift-bubble.is-pressed,
.ct-msg-bubble.ctp-gift-bubble:active,
.ct-msg-bubble.ctp-gift-bubble.is-pressed { transform: scale(0.97); }

.ct-msg-bubble.ct-gift-bubble::before,
.ct-msg-bubble.ctp-gift-bubble::before {
    top: 15px !important;
    left: -5px !important;
    right: auto !important;
    border-width: 5px 6px 5px 0 !important;
    border-color: transparent #184a90 transparent transparent !important;
}

.ct-msg-row.me .ct-msg-bubble.ct-gift-bubble::before,
.ct-msg-row.me .ct-msg-bubble.ctp-gift-bubble::before {
    left: auto !important;
    right: -5px !important;
    border-width: 5px 0 5px 6px !important;
    border-color: transparent transparent transparent #144080 !important;
}

.ct-gift-main {
    position: relative;
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 15px 14px 12px 18px;
    min-height: 66px;
    box-sizing: border-box;
}

.ct-gift-ribbon {
    position: relative;
    width: 36px;
    height: 46px;
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #ebd3a3;
}

.ct-gift-ribbon::before {
    content: "";
    position: absolute;
    top: -15px;
    bottom: -10px;
    left: 50%;
    width: 4px;
    transform: translateX(-50%);
    background: linear-gradient(180deg, rgba(235, 211, 163, 0) 0%, rgba(235, 211, 163, 0.92) 34%, rgba(235, 211, 163, 0.92) 66%, rgba(235, 211, 163, 0) 100%);
    pointer-events: none;
}

.ct-gift-text-wrap {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
}

.ct-gift-title {
    font-size: calc(var(--app-font-size, 15px) + 1px);
    font-weight: 600;
    color: #f4dfb4;
    line-height: 1.3;
    letter-spacing: 0.3px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.ct-gift-sub {
    font-size: calc(var(--app-font-size, 15px) - 3px);
    color: rgba(244, 223, 180, 0.78);
    line-height: 1.3;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.ct-gift-foot {
    padding: 5px 14px 7px;
    font-size: calc(var(--app-font-size, 15px) - 3px);
    color: rgba(255, 255, 255, 0.78);
    line-height: 1.25;
}

.ct-msg-bubble.ct-gift-bubble.is-claimed,
.ct-msg-bubble.ctp-gift-bubble.is-claimed { opacity: 0.62; }

.ct-msg-bubble.is-voice-msg {
    display: flex;
    align-items: center;
    padding: 0 11px;
    cursor: pointer;
}

.ct-voice-bubble {
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: flex-start;
    gap: 5px;
}

.ct-msg-row.me .ct-voice-bubble { justify-content: flex-end; }

.ct-voice-sec {
    font-size: calc(var(--app-font-size, 15px) - 1px);
    font-weight: normal;
    color: #111111;
}

.ct-msg-bubble.is-voice-msg.is-playing .ct-vw-arc1 { animation: ctVoiceBlink 0.9s steps(1, end) infinite; }
.ct-msg-bubble.is-voice-msg.is-playing .ct-vw-arc2 { animation: ctVoiceBlink 0.9s steps(1, end) infinite 0.3s; }

@keyframes ctVoiceBlink {
    0%, 40% { opacity: 0.15; }
    41%, 100% { opacity: 1; }
}

.ct-msg-quote {
    align-self: flex-start;
    margin-left: 50px;
    max-width: 68%;
    background: #e1e1e1;
    color: #666666;
    font-size: calc(var(--app-font-size, 15px) - 3px);
    line-height: 1.35;
    padding: 5px 9px;
    border-radius: 5px;
    word-break: break-word;
}

.ct-msg-group.me .ct-msg-quote {
    align-self: flex-end;
    margin-left: 0;
    margin-right: 50px;
}

.ct-msg-subcard {
    align-self: flex-start;
    margin-left: 50px;
    max-width: 72%;
    background: #ffffff;
    color: #111111;
    border-radius: 5px;
    padding: 9px 12px;
    box-sizing: border-box;
    font-size: var(--app-font-size, 15px);
    line-height: 1.48;
    word-break: break-word;
}

.ct-msg-group.me .ct-msg-subcard {
    align-self: flex-end;
    margin-left: 0;
    margin-right: 50px;
}

.ct-msg-subdivider {
    height: 0.5px;
    background: rgba(0, 0, 0, 0.08);
    margin: 8px 0;
}

.ct-msg-trans-foot {
    display: flex;
    align-items: center;
    gap: 5px;
    margin-top: 7px;
    font-size: calc(var(--app-font-size, 15px) - 3px);
    color: #9e9e9e;
    line-height: 1.2;
}

.ct-msg-trans-check {
    width: 13px;
    height: 13px;
    border-radius: 50%;
    background: #c7c7cc;
    color: #ffffff;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
}

.ct-room-footer {
    flex-shrink: 0;
    background: #f7f7f7;
    border-top: 0.5px solid rgba(0, 0, 0, 0.08);
    padding-bottom: max(8px, calc(env(safe-area-inset-bottom, 0px) - 18px));
}

.ct-room.is-kb-open .ct-room-footer { padding-bottom: 6px; }

.ct-room-input-bar {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 10px 4px;
}

.ct-room-icon-btn {
    width: 28px;
    height: 28px;
    border-radius: 50%;
    border: none;
    background: transparent;
    color: #181818;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    flex-shrink: 0;
    padding: 0;
    font-family: inherit;
    -webkit-tap-highlight-color: transparent;
    transition: opacity 0.15s ease, transform 0.2s cubic-bezier(0.32, 0.72, 0, 1);
}

.ct-room-icon-btn:active,
.ct-room-icon-btn.is-pressed {
    opacity: 0.5;
    transform: scale(0.88);
}

.ct-room-input {
    flex: 1;
    min-width: 0;
    height: 36px;
    box-sizing: border-box;
    border: none;
    background: #ffffff;
    border-radius: 6px;
    padding: 7px 11px;
    font-size: max(16px, var(--app-font-size, 15px));
    color: #111111;
    outline: none;
    font-family: inherit;
    text-align: left;
}

.ct-room-input::placeholder {
    color: #b2b2b2;
    text-align: center;
    font-size: calc(var(--app-font-size, 15px) - 1px);
}

.ct-hold-talk-btn {
    flex: 1;
    min-width: 0;
    height: 36px;
    border: none;
    background: #ffffff;
    border-radius: 999px;
    font-size: var(--app-font-size, 15px);
    font-weight: 700;
    color: #111111;
    display: none;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    touch-action: none;
    user-select: none;
    -webkit-user-select: none;
    font-family: inherit;
    transition: transform 0.16s cubic-bezier(0.32, 0.72, 0, 1), background-color 0.14s ease;
}

.ct-hold-talk-btn:active,
.ct-hold-talk-btn.pressing {
    background: #e5e5ea;
    transform: scale(0.98);
}

.ct-room-footer.is-voice-mode .ct-room-input { display: none; }
.ct-room-footer.is-voice-mode .ct-hold-talk-btn { display: flex; }

.ct-quote-bar {
    display: none;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin: 4px 46px 4px 46px;
    padding: 6px 10px;
    background: #e6e6e6;
    border-radius: 6px;
    font-size: calc(var(--app-font-size, 15px) - 3px);
    color: #555555;
}

.ct-quote-bar.show { display: flex; }

.ct-quote-bar-text {
    flex: 1;
    min-width: 0;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    line-height: 1.35;
}

.ct-quote-bar-close {
    width: 18px;
    height: 18px;
    border-radius: 50%;
    border: none;
    background: #b5b5b5;
    color: #ffffff;
    font-family: inherit;
    font-size: calc(var(--app-font-size, 15px) - 3px);
    line-height: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    cursor: pointer;
    padding: 0;
}

.ct-voice-overlay {
    position: absolute;
    inset: 0;
    background: rgba(0, 0, 0, 0.56);
    z-index: 70;
    display: none;
    flex-direction: column;
    justify-content: space-between;
    align-items: center;
    overflow: hidden;
    touch-action: none;
    user-select: none;
    -webkit-user-select: none;
}

.ct-voice-overlay.open { display: flex; }

.ct-vo-center {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 14px;
    width: 100%;
    padding: 40px 28px 0;
    box-sizing: border-box;
}

.ct-vo-bubble {
    position: relative;
    min-width: 148px;
    max-width: 82%;
    min-height: 68px;
    padding: 16px 24px;
    border-radius: 14px;
    background: #95ec69;
    color: #111111;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: calc(var(--app-font-size, 15px) + 2px);
    font-weight: 500;
    text-align: center;
    word-break: break-word;
    box-sizing: border-box;
}

.ct-vo-bubble.is-voice::after {
    content: "";
    position: absolute;
    bottom: -7px;
    left: 50%;
    transform: translateX(-50%);
    width: 0;
    height: 0;
    border-style: solid;
    border-width: 8px 8px 0 8px;
    border-color: #95ec69 transparent transparent transparent;
}

.ct-vo-bubble.is-cancel {
    background: #ff4d4f;
    color: #ffffff;
}

.ct-vo-bubble.is-voice.is-cancel::after { border-color: #ff4d4f transparent transparent transparent; }

.ct-vo-waves {
    display: flex;
    align-items: center;
    gap: 3px;
    height: 28px;
}

.ct-vo-waves span {
    width: 2.5px;
    border-radius: 2px;
    background: rgba(17, 17, 17, 0.52);
    animation: ctWaveAnim 0.8s ease-in-out infinite;
}

.ct-vo-waves span:nth-child(odd) { height: 10px; animation-delay: 0.1s; }
.ct-vo-waves span:nth-child(2n) { height: 22px; animation-delay: 0.25s; }
.ct-vo-waves span:nth-child(3n) { height: 14px; animation-delay: 0.4s; }
.ct-vo-waves span:nth-child(5n) { height: 28px; animation-delay: 0.15s; }

@keyframes ctWaveAnim {
    0%, 100% { transform: scaleY(0.55); }
    50% { transform: scaleY(1.1); }
}

.ct-vo-hint {
    font-size: calc(var(--app-font-size, 15px) - 1px);
    color: rgba(255, 255, 255, 0.72);
    font-weight: 500;
}

.ct-vo-bottom {
    position: relative;
    width: 100%;
    height: 176px;
    flex-shrink: 0;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    align-items: center;
}

.ct-vo-actions {
    width: 100%;
    display: flex;
    justify-content: space-between;
    padding: 0 6px;
    box-sizing: border-box;
    margin-bottom: 18px;
    z-index: 2;
}

.ct-vo-pill {
    width: 44%;
    height: 58px;
    border-radius: 999px;
    background: rgba(90, 90, 90, 0.72);
    color: #ffffff;
    font-size: calc(var(--app-font-size, 15px) - 1px);
    font-weight: 500;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.15s ease;
}

.ct-vo-pill.left { transform: rotate(-10deg) translateX(-10px); }
.ct-vo-pill.right { transform: rotate(10deg) translateX(10px); }

.ct-vo-pill.active {
    background: rgba(255, 255, 255, 0.92);
    color: #111111;
    font-weight: 600;
}

.ct-vo-dome {
    width: 130%;
    height: 96px;
    background: #d2d2d2;
    border-radius: 50% 50% 0 0 / 100% 100% 0 0;
    box-shadow: 0 -2px 12px rgba(0, 0, 0, 0.18);
}

.ct-modal-mask {
    position: absolute;
    inset: 0;
    background: rgba(0, 0, 0, 0.35);
    backdrop-filter: blur(4px);
    -webkit-backdrop-filter: blur(4px);
    z-index: 60;
    display: none;
    align-items: flex-end;
    justify-content: center;
}

.ct-modal-mask.open { display: flex; }

.ct-modal {
    width: 100%;
    background: #ffffff;
    border-radius: 26px 26px 0 0;
    padding: 18px 16px calc(env(safe-area-inset-bottom) + 18px);
    max-height: 78%;
    display: flex;
    flex-direction: column;
    box-shadow: 0 -8px 32px rgba(0, 0, 0, 0.14);
}

.ct-modal-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 12px;
    flex-shrink: 0;
}

.ct-modal-title {
    font-size: calc(var(--app-font-size, 15px) + 2px);
    font-weight: 700;
    color: #111111;
}

.ct-modal-close {
    width: 28px;
    height: 28px;
    border-radius: 50%;
    border: none;
    background: #f2f2f7;
    color: #111111;
    font-family: inherit;
    font-size: calc(var(--app-font-size, 15px) + 1px);
    cursor: pointer;
    transition: transform 0.18s cubic-bezier(0.32, 0.72, 0, 1);
}

.ct-modal-close:active,
.ct-modal-close.is-pressed { transform: scale(0.88); }

.ct-modal-input {
    width: 100%;
    box-sizing: border-box;
    border: none;
    background: #f2f2f7;
    border-radius: 14px;
    padding: 10px 12px;
    font-size: max(16px, var(--app-font-size, 15px));
    color: #111111;
    outline: none;
    font-family: inherit;
    margin-bottom: 10px;
    flex-shrink: 0;
}

.ct-modal-input::placeholder { font-size: calc(var(--app-font-size, 15px) - 1px); }

.ct-modal-list {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
}

.ct-modal-list::-webkit-scrollbar { display: none; }

.ct-pick-row {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 10px;
    padding: 10px 4px;
    border-bottom: 0.5px solid rgba(0, 0, 0, 0.06);
}

.ct-pick-row:last-child { border-bottom: none; }

.ct-pick-left {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    min-width: 0;
    flex: 1;
}

.ct-pill-btn {
    border: none;
    background: #111111;
    color: #ffffff;
    border-radius: 999px;
    padding: 6px 14px;
    font-family: inherit;
    font-size: calc(var(--app-font-size, 15px) - 3px);
    font-weight: 600;
    cursor: pointer;
    flex-shrink: 0;
    transition: transform 0.18s cubic-bezier(0.32, 0.72, 0, 1), opacity 0.15s ease;
}

.ct-pill-btn:active,
.ct-pill-btn.is-pressed {
    transform: scale(0.92);
    opacity: 0.85;
}

.ct-pill-btn.done {
    background: #f2f2f7;
    color: #8e8e93;
}

.ct-check-circle {
    width: 22px;
    height: 22px;
    border-radius: 50%;
    border: 1.5px solid #c7c7cc;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    color: #ffffff;
    transition: transform 0.24s cubic-bezier(0.34, 1.5, 0.64, 1), background-color 0.18s ease, border-color 0.18s ease;
}

.ct-check-circle.checked {
    background: #111111;
    border-color: #111111;
    transform: scale(1.04);
}

.ct-primary-btn {
    width: 100%;
    margin-top: 12px;
    border: none;
    background: #111111;
    color: #ffffff;
    border-radius: 16px;
    padding: 13px;
    font-family: inherit;
    font-size: var(--app-font-size, 15px);
    font-weight: 700;
    cursor: pointer;
    flex-shrink: 0;
    transition: transform 0.2s cubic-bezier(0.32, 0.72, 0, 1), opacity 0.16s ease;
}

.ct-primary-btn:active,
.ct-primary-btn.is-pressed {
    transform: scale(0.96);
    opacity: 0.88;
}

.ct-profile-head {
    display: flex;
    align-items: flex-start;
    gap: 14px;
    padding-bottom: 14px;
    border-bottom: 0.5px solid rgba(0, 0, 0, 0.08);
    margin-bottom: 12px;
}

.ct-profile-body {
    font-size: calc(var(--app-font-size, 15px) - 2px);
    line-height: 1.65;
    color: #3a3a3c;
    white-space: pre-wrap;
    overflow-y: auto;
    max-height: 220px;
}

.ct-toast {
    position: absolute;
    left: 50%;
    bottom: calc(env(safe-area-inset-bottom) + 84px);
    transform: translateX(-50%);
    background: rgba(17, 17, 17, 0.86);
    color: #ffffff;
    padding: 8px 16px;
    border-radius: 999px;
    font-size: calc(var(--app-font-size, 15px) - 3px);
    font-weight: 500;
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.2s ease;
    z-index: 80;
    white-space: nowrap;
}

.ct-toast.show { opacity: 1; }

/* =========================================================
   深色模式：手动深色 + 跟随系统深色（日夜三态）
   ========================================================= */
html[data-theme="dark"] #app-chat,
html[data-theme="dark"] .ct-app,
html[data-theme="dark"] .ct-scroll,
html[data-theme="dark"] .ct-search-bar,
html[data-theme="dark"] .ct-flat-list,
html[data-theme="dark"] .ct-row { background: #111111; color: #f2f2f7; }

html[data-theme="dark"] .ct-scroll.is-gray,
html[data-theme="dark"] #app-chat .ct-app.is-me-tab,
html[data-theme="dark"] #app-chat .ct-app.is-me-tab .ct-scroll,
html[data-theme="dark"] #app-chat .ct-app.is-me-tab .ctme-wrap { background: #0b0b0c !important; }

html[data-theme="dark"] #app-chat .ct-app.is-me-tab .ctme-name,
html[data-theme="dark"] #app-chat .ct-app.is-me-tab .ctme-row,
html[data-theme="dark"] #app-chat .ct-app.is-me-tab .ctme-row-icon { color: #f2f2f7; }

html[data-theme="dark"] #app-chat .ct-app.is-me-tab .ctme-sub-sig { color: #a1a1a6; }
html[data-theme="dark"] #app-chat .ct-app.is-me-tab .ctme-sub-sig.is-placeholder { color: #636366; }
html[data-theme="dark"] #app-chat .ct-app.is-me-tab .ctme-avatar { background: #242426; color: #8e8e93; }
html[data-theme="dark"] #app-chat .ct-app.is-me-tab .ctme-list,
html[data-theme="dark"] #app-chat .ct-app.is-me-tab .ctme-row { background: #1c1c1e !important; box-shadow: none !important; }
html[data-theme="dark"] #app-chat .ct-app.is-me-tab .ctme-row::after { background: rgba(255, 255, 255, 0.08); }
html[data-theme="dark"] #app-chat .ct-app.is-me-tab .ctme-row:active,
html[data-theme="dark"] #app-chat .ct-app.is-me-tab .ctme-row.is-pressed { background: #2c2c2e !important; }

html[data-theme="dark"] .ct-bottom-bar {
    background: linear-gradient(135deg, rgba(44, 44, 48, 0.68) 0%, rgba(28, 28, 32, 0.56) 50%, rgba(40, 40, 46, 0.64) 100%);
    box-shadow:
        0 8px 22px rgba(0, 0, 0, 0.42),
        inset 0 1px 1px rgba(255, 255, 255, 0.24),
        inset 0 -1px 2px rgba(0, 0, 0, 0.35);
}

html[data-theme="dark"] .ct-bottom-bar::before {
    background: linear-gradient(
        135deg,
        rgba(255, 255, 255, 0.42) 0%,
        rgba(255, 255, 255, 0.14) 24%,
        rgba(255, 255, 255, 0) 46%,
        rgba(255, 255, 255, 0) 56%,
        rgba(255, 255, 255, 0.14) 78%,
        rgba(255, 255, 255, 0.36) 100%
    );
}

html[data-theme="dark"] .ct-tab-btn { color: #a1a1a6; }
html[data-theme="dark"] .ct-tab-btn.active {
    background: rgba(255, 255, 255, 0.14);
    box-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.2);
    color: #ffffff;
}

@media (prefers-color-scheme: dark) {
    html:not([data-theme="light"]) #app-chat,
    html:not([data-theme="light"]) .ct-app,
    html:not([data-theme="light"]) .ct-scroll,
    html:not([data-theme="light"]) .ct-search-bar,
    html:not([data-theme="light"]) .ct-flat-list,
    html:not([data-theme="light"]) .ct-row {
        background: #111111;
        color: #f2f2f7;
    }

    html:not([data-theme="light"]) .ct-scroll.is-gray,
    html:not([data-theme="light"]) #app-chat .ct-app.is-me-tab,
    html:not([data-theme="light"]) #app-chat .ct-app.is-me-tab .ct-scroll,
    html:not([data-theme="light"]) #app-chat .ct-app.is-me-tab .ctme-wrap {
        background: #0b0b0c !important;
    }

    html:not([data-theme="light"]) #app-chat .ct-app.is-me-tab .ctme-name,
    html:not([data-theme="light"]) #app-chat .ct-app.is-me-tab .ctme-row,
    html:not([data-theme="light"]) #app-chat .ct-app.is-me-tab .ctme-row-icon {
        color: #f2f2f7;
    }

    html:not([data-theme="light"]) #app-chat .ct-app.is-me-tab .ctme-sub-sig { color: #a1a1a6; }
    html:not([data-theme="light"]) #app-chat .ct-app.is-me-tab .ctme-sub-sig.is-placeholder { color: #636366; }
    html:not([data-theme="light"]) #app-chat .ct-app.is-me-tab .ctme-avatar { background: #242426; color: #8e8e93; }
    html:not([data-theme="light"]) #app-chat .ct-app.is-me-tab .ctme-list,
    html:not([data-theme="light"]) #app-chat .ct-app.is-me-tab .ctme-row { background: #1c1c1e !important; box-shadow: none !important; }
    html:not([data-theme="light"]) #app-chat .ct-app.is-me-tab .ctme-row::after { background: rgba(255, 255, 255, 0.08); }
    html:not([data-theme="light"]) #app-chat .ct-app.is-me-tab .ctme-row:active,
    html:not([data-theme="light"]) #app-chat .ct-app.is-me-tab .ctme-row.is-pressed { background: #2c2c2e !important; }

    html:not([data-theme="light"]) .ct-topbar { background: rgba(17, 17, 17, 0.92); }

    html:not([data-theme="light"]) .ct-glass-circle,
    html:not([data-theme="light"]) .ct-title,
    html:not([data-theme="light"]) .ct-row-name,
    html:not([data-theme="light"]) .ct-me-name,
    html:not([data-theme="light"]) .ct-room-title,
    html:not([data-theme="light"]) .ct-room-title.is-typing,
    html:not([data-theme="light"]) .ct-modal-title,
    html:not([data-theme="light"]) .ct-plus-item { color: #f2f2f7; }

    html:not([data-theme="light"]) .ct-row::after { background: rgba(255, 255, 255, 0.08); }
    html:not([data-theme="light"]) .ct-row:active,
    html:not([data-theme="light"]) .ct-row.is-pressed { background: #1d1d1f; }

    html:not([data-theme="light"]) .ct-search-wrap,
    html:not([data-theme="light"]) .ct-avatar,
    html:not([data-theme="light"]) .ct-me-avatar,
    html:not([data-theme="light"]) .ct-modal-input,
    html:not([data-theme="light"]) .ct-modal-close,
    html:not([data-theme="light"]) .ct-pill-btn.done { background: #242426; color: #e5e5ea; }

    html:not([data-theme="light"]) .ct-search-input,
    html:not([data-theme="light"]) .ct-modal-input { color: #f2f2f7; }

    html:not([data-theme="light"]) .ct-card,
    html:not([data-theme="light"]) .ct-me-card,
    html:not([data-theme="light"]) .ct-plus-menu,
    html:not([data-theme="light"]) .ct-modal {
        background: #1c1c1e;
        box-shadow: 0 6px 24px rgba(0, 0, 0, 0.36);
    }

    html:not([data-theme="light"]) .ct-plus-item:active,
    html:not([data-theme="light"]) .ct-plus-item.is-pressed { background: #2c2c2e; }

    html:not([data-theme="light"]) .ct-bottom-bar {
        background: linear-gradient(135deg, rgba(44, 44, 48, 0.68) 0%, rgba(28, 28, 32, 0.56) 50%, rgba(40, 40, 46, 0.64) 100%);
        box-shadow:
            0 8px 22px rgba(0, 0, 0, 0.42),
            inset 0 1px 1px rgba(255, 255, 255, 0.24),
            inset 0 -1px 2px rgba(0, 0, 0, 0.35);
    }

    html:not([data-theme="light"]) .ct-bottom-bar::before {
        background: linear-gradient(
            135deg,
            rgba(255, 255, 255, 0.42) 0%,
            rgba(255, 255, 255, 0.14) 24%,
            rgba(255, 255, 255, 0) 46%,
            rgba(255, 255, 255, 0) 56%,
            rgba(255, 255, 255, 0.14) 78%,
            rgba(255, 255, 255, 0.36) 100%
        );
    }

    html:not([data-theme="light"]) .ct-tab-btn { color: #a1a1a6; }
    html:not([data-theme="light"]) .ct-tab-btn.active {
        background: rgba(255, 255, 255, 0.14);
        box-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.2);
        color: #ffffff;
    }

    html:not([data-theme="light"]) .ct-room,
    html:not([data-theme="light"]) .ct-room-messages { background: #111111; }
    html:not([data-theme="light"]) .ct-room-head { background: #111111; border-bottom-color: rgba(255, 255, 255, 0.08); }
    html:not([data-theme="light"]) .ct-msg-time { color: #6e6e73; }
    html:not([data-theme="light"]) .ct-cot-pill { background: #242426; border-color: rgba(255, 255, 255, 0.08); color: #a1a1a6; }
    html:not([data-theme="light"]) .ct-cot-card { background: #1c1c1e; border-left-color: #545458; color: #aeaeb2; }
    html:not([data-theme="light"]) .ct-msg-avatar { background: #2c2c2e; color: #f2f2f7; }
    html:not([data-theme="light"]) .ct-msg-bubble { background: #2c2c2e; color: #f2f2f7; }
    html:not([data-theme="light"]) .ct-msg-bubble::before { border-color: transparent #2c2c2e transparent transparent; }
    html:not([data-theme="light"]) .ct-msg-row.me .ct-msg-bubble { background: #3eb575; color: #111111; }
    html:not([data-theme="light"]) .ct-msg-row.me .ct-msg-bubble::before { border-color: transparent transparent transparent #3eb575; }
    html:not([data-theme="light"]) .ct-msg-row:not(.me) .ct-voice-sec { color: #f2f2f7; }
    html:not([data-theme="light"]) .ct-msg-quote { background: #242426; color: #a1a1a6; }
    html:not([data-theme="light"]) .ct-msg-subcard { background: #242426; color: #f2f2f7; }
    html:not([data-theme="light"]) .ct-msg-subdivider { background: rgba(255, 255, 255, 0.08); }
    html:not([data-theme="light"]) .ct-room-footer { background: #1c1c1e; border-top-color: rgba(255, 255, 255, 0.08); }
    html:not([data-theme="light"]) .ct-room-icon-btn { color: #e5e5ea; }
    html:not([data-theme="light"]) .ct-room-input,
    html:not([data-theme="light"]) .ct-hold-talk-btn { background: #2c2c2e; color: #f2f2f7; }
    html:not([data-theme="light"]) .ct-room-input::placeholder { color: #7c7c82; }
    html:not([data-theme="light"]) .ct-hold-talk-btn:active,
    html:not([data-theme="light"]) .ct-hold-talk-btn.pressing { background: #3a3a3c; }
    html:not([data-theme="light"]) .ct-quote-bar { background: #2c2c2e; color: #aeaeb2; }
    html:not([data-theme="light"]) .ct-quote-bar-close { background: #545458; }
    html:not([data-theme="light"]) .ct-pick-row { border-bottom-color: rgba(255, 255, 255, 0.08); }
    html:not([data-theme="light"]) .ct-pill-btn,
    html:not([data-theme="light"]) .ct-primary-btn,
    html:not([data-theme="light"]) .ct-check-circle.checked { background: #f2f2f7; color: #111111; border-color: #f2f2f7; }
    html:not([data-theme="light"]) .ct-profile-head { border-bottom-color: rgba(255, 255, 255, 0.08); }
    html:not([data-theme="light"]) .ct-profile-body { color: #d1d1d6; }
    html:not([data-theme="light"]) .ct-toast { background: rgba(44, 44, 46, 0.94); color: #ffffff; }
}