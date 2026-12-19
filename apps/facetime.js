/* ============================================================
   小手机 · FaceTime 视讯应用 (apps/facetime.js ?v=5)
   - 与 apps/facetime.css?v=3 类名 1:1 严格对齐
   - 顶栏右侧 Lucide settings-2 管理键 + 原生三横线筛选键（联络人页自动隐藏）
   - 52px 分体液态玻璃绿底栏（视讯/联络人 + 独立搜索圆键）与底部搜索层
   - 角色头像/立绘全链路兜底：传 ch.id + 内存缓存 + PhoneDB 异步补图
   - 零提示词：视讯开场/回复与 [SCENE:...] 解析全部托管至 chat-ai.js?v=4
   ============================================================ */
(function () {
  const STORAGE_RECORDS_KEY = 'phone_facetime_records_v1';
  const MAX_RECORDS = 120;
  const SNAP_PREFIX = 'ft_snap_';

  const PRESS_SEL = [
    '.ft-back', '.ft-icon-btn', '.ft-redial-btn', '.ft-poster-call-btn',
    '.ft-dock-search', '.ft-search-close', '.ft-search-clear', '.ft-row-check',
    '.ft-send-btn', '.ft-ctrl-btn', '.ft-detail-act-btn', '.ft-modal-btn',
    '.ft-pill-btn', '.ft-dock-tab', '.ft-poster-card', '.ft-snap-thumb',
    '.ft-row', '.ft-row-main', '.ft-search-head-action'
  ].join(',');

  const SVG = {
    back: '<svg viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg>',
    manage: '<svg viewBox="0 0 24 24"><path d="M20 7h-9"/><path d="M14 17H5"/><circle cx="17" cy="17" r="3"/><circle cx="7" cy="7" r="3"/></svg>',
    check: '<svg viewBox="0 0 24 24"><path d="M20 6L9 17l-5-5"/></svg>',
    filter: '<svg viewBox="0 0 24 24"><path d="M3 6h18"/><path d="M7 12h10"/><path d="M10 18h4"/></svg>',
    video: '<svg viewBox="0 0 24 24"><path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5"/><rect x="2" y="6" width="14" height="12" rx="2"/></svg>',
    videoSolid: '<svg viewBox="0 0 24 24"><path d="M15 8a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2v-1.7l5.22 3.48A.6.6 0 0 0 21 17.3V6.7a.6.6 0 0 0-.78-.48L15 9.7V8z"/></svg>',
    videoOff: '<svg viewBox="0 0 24 24"><path d="M10.66 6H14a2 2 0 0 1 2 2v2.5l5.248-3.062A.5.5 0 0 1 22 7.87v8.196"/><path d="M16 16a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h2"/><path d="m2 2 20 20"/></svg>',
    user: '<svg viewBox="0 0 24 24"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
    search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>',
    mic: '<svg viewBox="0 0 24 24"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/></svg>',
    micOff: '<svg viewBox="0 0 24 24"><line x1="2" x2="22" y1="2" y2="22"/><path d="M18.89 13.23A7.12 7.12 0 0 0 19 12v-2"/><path d="M5 10v2a7 7 0 0 0 12 5"/><path d="M15 9.34V5a3 3 0 0 0-5.68-1.33"/><path d="M9 9v3a3 3 0 0 0 5.12 2.12"/><line x1="12" x2="12" y1="19" y2="22"/></svg>',
    volume: '<svg viewBox="0 0 24 24"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>',
    volumeOff: '<svg viewBox="0 0 24 24"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="22" x2="16" y1="9" y2="15"/><line x1="16" x2="22" y1="9" y2="15"/></svg>',
    camera: '<svg viewBox="0 0 24 24"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></svg>',
    hangup: '<svg viewBox="0 0 24 24"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>',
    send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5"/><path d="m5 12 7-7 7 7"/></svg>',
    x: '<svg viewBox="0 0 24 24"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>'
  };

  const state = {
    tab: 'recents',
    filter: 'all',
    editMode: false,
    selectedIds: new Set(),
    searchOpen: false,
    searchQuery: '',
    detailCharId: null,
    records: [],
    activeCall: null,
    modalConfirmCb: null
  };

  const avatarMemCache = Object.create(null);
  const avatarPending = Object.create(null);
  const snapMemCache = Object.create(null);

  let rootEl = null;
  let toastTimer = null;
  let activeAudio = null;

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function isValidImgSrc(v) {
    if (!v || typeof v !== 'string') return false;
    const s = v.trim();
    if (!s || s === '__db__' || s === 'null' || s === 'undefined') return false;
    return /^(https?:|data:image\/|blob:|icons\/|\.\/|\/)/i.test(s);
  }

  function loadRecords() {
    try {
      const raw = localStorage.getItem(STORAGE_RECORDS_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      state.records = Array.isArray(arr) ? arr : [];
    } catch (e) {
      state.records = [];
    }
  }

  function saveRecords() {
    try {
      if (state.records.length > MAX_RECORDS) {
        const dropped = state.records.slice(MAX_RECORDS);
        state.records = state.records.slice(0, MAX_RECORDS);
        dropped.forEach(cleanupRecordSnapshots);
      }
      localStorage.setItem(STORAGE_RECORDS_KEY, JSON.stringify(state.records));
    } catch (e) {}
  }

  function cleanupRecordSnapshots(rec) {
    if (!rec || !Array.isArray(rec.snapshots) || !window.PhoneDB) return;
    rec.snapshots.forEach((key) => {
      if (typeof key === 'string' && key.startsWith(SNAP_PREFIX)) {
        delete snapMemCache[key];
        try { window.PhoneDB.delete(key); } catch (e) {}
      }
    });
  }

  function getArchiveChars() {
    try {
      if (window.PhoneArchive && typeof window.PhoneArchive.getChars === 'function') {
        const list = window.PhoneArchive.getChars();
        return Array.isArray(list) ? list : [];
      }
    } catch (e) {}
    return [];
  }

  function getCharById(charId) {
    if (!charId) return null;
    try {
      if (window.PhoneArchive && typeof window.PhoneArchive.getCharById === 'function') {
        const c = window.PhoneArchive.getCharById(charId);
        if (c) return c;
      }
    } catch (e) {}
    return getArchiveChars().find((c) => c && c.id === charId) || null;
  }

  function getCharAvatarSync(ch, fallbackId) {
    const cid = (ch && ch.id) || fallbackId || '';
    if (cid && isValidImgSrc(avatarMemCache[cid])) return avatarMemCache[cid];
    if (window.PhoneArchive && typeof window.PhoneArchive.getCharAvatar === 'function') {
      try {
        if (cid) {
          const byId = window.PhoneArchive.getCharAvatar(cid);
          if (isValidImgSrc(byId)) {
            avatarMemCache[cid] = byId;
            return byId;
          }
        }
        if (ch) {
          const byObj = window.PhoneArchive.getCharAvatar(ch);
          if (isValidImgSrc(byObj)) {
            if (cid) avatarMemCache[cid] = byObj;
            return byObj;
          }
        }
      } catch (e) {}
    }
    if (ch && isValidImgSrc(ch.avatar)) {
      if (cid) avatarMemCache[cid] = ch.avatar;
      return ch.avatar;
    }
    if (cid === 'assistant-shuixiaojiu') return 'icons/IMG_0288.jpeg';
    return '';
  }

  function renderAvatarBox(cls, ch, name, fallbackUrl, fallbackId) {
    const cid = (ch && ch.id) || fallbackId || '';
    let src = getCharAvatarSync(ch, cid);
    if (!isValidImgSrc(src) && isValidImgSrc(fallbackUrl)) src = fallbackUrl;
    const initial = esc(((name || '?').trim().charAt(0) || '?').toUpperCase());
    const attr = cid ? ` data-avatar-char="${esc(cid)}"` : '';
    if (isValidImgSrc(src)) {
      return `<div class="${cls}"${attr}><img src="${esc(src)}" alt="" loading="lazy"/></div>`;
    }
    return `<div class="${cls}"${attr}>${initial}</div>`;
  }

  function hydrateCharAvatars(container) {
    if (!container || !window.PhoneDB || typeof window.PhoneDB.get !== 'function') return;
    const nodes = container.querySelectorAll('[data-avatar-char]');
    const needIds = new Set();
    nodes.forEach((el) => {
      const cid = el.getAttribute('data-avatar-char');
      if (!cid || el.querySelector('img')) return;
      if (isValidImgSrc(avatarMemCache[cid])) {
        el.innerHTML = `<img src="${esc(avatarMemCache[cid])}" alt="" loading="lazy"/>`;
        return;
      }
      needIds.add(cid);
    });
    needIds.forEach((cid) => {
      if (avatarPending[cid]) return;
      avatarPending[cid] = true;
      Promise.resolve(window.PhoneDB.get('archive_char_avatar_' + cid))
        .then((val) => {
          const url = typeof val === 'string' ? val : (val && val.data) || '';
          if (!isValidImgSrc(url)) return;
          avatarMemCache[cid] = url;
          if (!rootEl) return;
          rootEl.querySelectorAll(`[data-avatar-char="${CSS.escape(cid)}"]`).forEach((el) => {
            if (el.isConnected && !el.querySelector('img')) {
              el.innerHTML = `<img src="${esc(url)}" alt="" loading="lazy"/>`;
            }
          });
        })
        .catch(() => {})
        .finally(() => {
          delete avatarPending[cid];
        });
    });
  }

  function hydrateSnapshots(container) {
    if (!container || !window.PhoneDB || typeof window.PhoneDB.get !== 'function') return;
    container.querySelectorAll('[data-snap-key]').forEach((btn) => {
      const key = btn.getAttribute('data-snap-key');
      if (!key || btn.querySelector('img')) return;
      if (isValidImgSrc(snapMemCache[key])) {
        btn.innerHTML = `<img src="${esc(snapMemCache[key])}" alt="" loading="lazy"/>`;
        return;
      }
      Promise.resolve(window.PhoneDB.get(key))
        .then((val) => {
          const url = typeof val === 'string' ? val : (val && val.data) || '';
          if (!isValidImgSrc(url)) return;
          snapMemCache[key] = url;
          if (btn.isConnected && !btn.querySelector('img')) {
            btn.innerHTML = `<img src="${esc(url)}" alt="" loading="lazy"/>`;
          }
        })
        .catch(() => {});
    });
  }

  function formatDuration(sec) {
    const s = Math.max(0, Math.floor(Number(sec) || 0));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  function formatRelTime(ts) {
    if (!ts) return '';
    const d = new Date(ts);
    const now = new Date();
    const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const startTarget = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    const diffDays = Math.round((startToday - startTarget) / 86400000);
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    if (diffDays === 0) return `${hh}:${mm}`;
    if (diffDays === 1) return '昨天';
    if (diffDays > 1 && diffDays < 7) return ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][d.getDay()];
    return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`;
  }

  function formatShortDate(ts) {
    if (!ts) return '未通话';
    const d = new Date(ts);
    return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`;
  }

  function showToast(msg) {
    if (!rootEl || !msg) return;
    const el = rootEl.querySelector('#ftToast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-open');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-open'), 2400);
  }

  function openConfirmModal(title, desc, confirmText, onConfirm) {
    if (!rootEl) return;
    const mask = rootEl.querySelector('#ftModalMask');
    if (!mask) return;
    mask.querySelector('#ftModalTitle').textContent = title;
    mask.querySelector('#ftModalBody').innerHTML = `<div class="ft-snap-caption" style="margin-top:0;text-align:center;">${esc(desc)}</div>`;
    mask.querySelector('#ftModalActions').innerHTML = `
      <button type="button" class="ft-modal-btn" data-action="modal-close">取消</button>
      <button type="button" class="ft-modal-btn is-primary" data-action="modal-ok">${esc(confirmText || '确定')}</button>`;
    state.modalConfirmCb = onConfirm;
    mask.classList.add('is-open');
  }

  function openSnapModal(snapKey, caption) {
    if (!rootEl || !snapKey) return;
    const src = snapMemCache[snapKey];
    if (!isValidImgSrc(src)) {
      showToast('截屏图片加载中');
      return;
    }
    const mask = rootEl.querySelector('#ftModalMask');
    if (!mask) return;
    mask.querySelector('#ftModalTitle').textContent = '视讯截屏';
    mask.querySelector('#ftModalBody').innerHTML = `
      <img class="ft-snap-full" src="${esc(src)}" alt=""/>
      ${caption ? `<div class="ft-snap-caption">${esc(caption)}</div>` : ''}`;
    mask.querySelector('#ftModalActions').innerHTML = `
      <button type="button" class="ft-modal-btn is-primary" data-action="modal-close">关闭</button>`;
    state.modalConfirmCb = null;
    mask.classList.add('is-open');
  }

  function closeModal() {
    if (!rootEl) return;
    const mask = rootEl.querySelector('#ftModalMask');
    if (mask) mask.classList.remove('is-open', 'kb-open');
    state.modalConfirmCb = null;
  }

  function getMissedCount() {
    return state.records.filter((r) => r && r.status === 'missed').length;
  }

  function getFilteredRecords() {
    if (state.filter === 'missed') {
      return state.records.filter((r) => r && r.status === 'missed');
    }
    return state.records.slice();
  }

  function groupRecordsByChar(list) {
    const map = new Map();
    list.forEach((r) => {
      if (!r) return;
      const key = r.charId || r.charName || r.id;
      if (!map.has(key)) {
        map.set(key, { latest: r, count: 1, items: [r] });
      } else {
        const g = map.get(key);
        g.count += 1;
        g.items.push(r);
      }
    });
    return Array.from(map.values());
  }

  function updateHeaderAndDock() {
    if (!rootEl) return;
    const titleEl = rootEl.querySelector('#ftTitle');
    const rightEl = rootEl.querySelector('#ftTopRight');
    const manageBtn = rootEl.querySelector('#ftManageBtn');
    const editBar = rootEl.querySelector('#ftEditBar');
    const dockPill = rootEl.querySelector('#ftDockPill');
    const missed = getMissedCount();

    if (titleEl) titleEl.textContent = state.tab === 'recents' ? 'FaceTime' : '联络人';
    if (rightEl) rightEl.classList.toggle('is-hidden', state.tab !== 'recents');

    if (manageBtn) {
      manageBtn.innerHTML = state.editMode ? SVG.check : SVG.manage;
      manageBtn.classList.toggle('is-active', state.editMode);
      manageBtn.setAttribute('aria-label', state.editMode ? '完成' : '管理');
    }

    if (editBar) {
      editBar.classList.toggle('is-open', state.tab === 'recents' && state.editMode);
      const cnt = rootEl.querySelector('#ftEditCount');
      if (cnt) cnt.textContent = `已选 ${state.selectedIds.size} 项`;
      const delBtn = rootEl.querySelector('#ftDelSelectedBtn');
      if (delBtn) delBtn.disabled = state.selectedIds.size === 0;
    }

    const filterBadge = rootEl.querySelector('#ftFilterBadge');
    if (filterBadge) {
      filterBadge.textContent = missed > 99 ? '99+' : String(missed);
      filterBadge.hidden = missed === 0;
    }
    const dockBadge = rootEl.querySelector('#ftDockMissedBadge');
    if (dockBadge) {
      dockBadge.textContent = missed > 99 ? '99+' : String(missed);
      dockBadge.hidden = missed === 0;
    }

    if (dockPill) dockPill.setAttribute('data-active-tab', state.tab);
    rootEl.querySelectorAll('.ft-dock-tab').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.tab === state.tab);
    });

    const pRecents = rootEl.querySelector('#ftPanelRecents');
    const pContacts = rootEl.querySelector('#ftPanelContacts');
    if (pRecents) pRecents.classList.toggle('is-active', state.tab === 'recents');
    if (pContacts) pContacts.classList.toggle('is-active', state.tab === 'contacts');
  }

  function renderRecents() {
    const mount = rootEl.querySelector('#ftRecentsMount');
    if (!mount) return;
    const list = getFilteredRecords();

    if (list.length === 0) {
      const isMissed = state.filter === 'missed';
      mount.innerHTML = `
        <div class="ft-empty">
          <div class="ft-empty-icon">${SVG.video}</div>
          <div class="ft-empty-title">${isMissed ? '暂无未接视讯' : '暂无视讯记录'}</div>
          <div class="ft-empty-sub">${isMissed ? '所有 FaceTime 视讯通话均已接听。' : '切换到联络人选择角色，即可发起 FaceTime 视讯通话。'}</div>
        </div>`;
      return;
    }

    if (state.editMode) {
      const rows = list.map((r) => {
        const ch = getCharById(r.charId);
        const name = (ch && ch.name) || r.charName || '未知联络人';
        const checked = state.selectedIds.has(r.id);
        const isMissed = r.status === 'missed';
        const subText = isMissed
          ? '↙ 未接视讯'
          : `${r.direction === 'in' ? '↙ 来电视讯' : '↗ 呼出视讯'} · ${formatDuration(r.duration)}`;
        return `
          <div class="ft-row is-editing" data-action="toggle-select" data-rec-id="${esc(r.id)}">
            <span class="ft-row-check${checked ? ' is-selected' : ''}">${checked ? SVG.check : ''}</span>
            <div class="ft-row-main">
              ${renderAvatarBox('ft-avatar', ch, name, r.charAvatar, r.charId)}
              <div class="ft-row-info">
                <div class="ft-row-title-line">
                  <span class="ft-row-name${isMissed ? ' is-missed' : ''}">${esc(name)}</span>
                </div>
                <div class="ft-row-sub${isMissed ? ' is-missed' : ''}">${esc(subText)}</div>
              </div>
            </div>
            <span class="ft-row-time">${esc(formatRelTime(r.startedAt))}</span>
          </div>`;
      }).join('');
      mount.innerHTML = `<div class="ft-group-card">${rows}</div>`;
      hydrateCharAvatars(mount);
      return;
    }

    const groups = groupRecordsByChar(list);
    const rows = groups.map((g) => {
      const r = g.latest;
      const ch = getCharById(r.charId);
      const name = (ch && ch.name) || r.charName || '未知联络人';
      const isMissed = r.status === 'missed';
      const subText = isMissed
        ? '↙ 未接视讯'
        : `${r.direction === 'in' ? '↙ 来电视讯' : '↗ 呼出视讯'} · ${formatDuration(r.duration)}`;
      return `
        <div class="ft-row">
          <button type="button" class="ft-row-main" data-action="open-detail" data-char-id="${esc(r.charId || '')}">
            ${renderAvatarBox('ft-avatar', ch, name, r.charAvatar, r.charId)}
            <div class="ft-row-info">
              <div class="ft-row-title-line">
                <span class="ft-row-name${isMissed ? ' is-missed' : ''}">${esc(name)}</span>
                ${g.count > 1 ? `<span class="ft-row-count">(${g.count})</span>` : ''}
              </div>
              <div class="ft-row-sub${isMissed ? ' is-missed' : ''}">${esc(subText)}</div>
            </div>
          </button>
          <span class="ft-row-time">${esc(formatRelTime(r.startedAt))}</span>
          <button type="button" class="ft-redial-btn" data-action="call-char" data-char-id="${esc(r.charId || '')}" aria-label="发起视讯">${SVG.videoSolid}</button>
        </div>`;
    }).join('');
    mount.innerHTML = `<div class="ft-group-card">${rows}</div>`;
    hydrateCharAvatars(mount);
  }

  function renderContacts() {
    const mount = rootEl.querySelector('#ftContactsMount');
    if (!mount) return;
    const chars = getArchiveChars();

    if (chars.length === 0) {
      mount.innerHTML = `
        <div class="ft-empty">
          <div class="ft-empty-icon">${SVG.user}</div>
          <div class="ft-empty-title">暂无联络人</div>
          <div class="ft-empty-sub">前往「档案」创建角色后，即可在此发起 FaceTime 视讯通话。</div>
        </div>`;
      return;
    }

    const latestByChar = Object.create(null);
    state.records.forEach((r) => {
      if (r && r.charId && !latestByChar[r.charId]) latestByChar[r.charId] = r;
    });

    const cards = chars.map((ch) => {
      const last = latestByChar[ch.id];
      const isMissed = !!(last && last.status === 'missed');
      const typeLabel = last
        ? (isMissed ? '↙ 未接视讯' : (last.direction === 'in' ? '↙ 视讯' : '↗ 视讯'))
        : 'FaceTime 视讯';
      const dateLabel = last ? formatShortDate(last.startedAt) : '随时可连线';
      return `
        <div class="ft-poster-card" data-action="open-detail" data-char-id="${esc(ch.id)}">
          <div class="ft-poster-name${isMissed ? ' is-missed' : ''}">${esc(ch.name || '未命名角色')}</div>
          <div class="ft-poster-avatar-wrap">
            ${renderAvatarBox('ft-poster-avatar', ch, ch.name, '', ch.id)}
          </div>
          <div class="ft-poster-foot">
            <div class="ft-poster-meta">
              <div class="ft-poster-type${isMissed ? ' is-missed' : ''}">${esc(typeLabel)}</div>
              <div class="ft-poster-date">${esc(dateLabel)}</div>
            </div>
            <button type="button" class="ft-poster-call-btn" data-action="call-char" data-char-id="${esc(ch.id)}" aria-label="发起视讯">${SVG.videoSolid}</button>
          </div>
        </div>`;
    }).join('');

    mount.innerHTML = `<div class="ft-poster-grid">${cards}</div>`;
    hydrateCharAvatars(mount);
  }

  function renderMain() {
    if (!rootEl) return;
    updateHeaderAndDock();
    renderRecents();
    renderContacts();
  }

  function renderSearchResults() {
    if (!rootEl) return;
    const box = rootEl.querySelector('#ftSearchResults');
    if (!box) return;
    const q = state.searchQuery.trim().toLowerCase();
    const chars = getArchiveChars();
    const matched = q
      ? chars.filter((c) => (c.name || '').toLowerCase().includes(q) || (c.bio || c.persona || '').toLowerCase().includes(q))
      : chars.slice(0, 10);

    if (matched.length === 0) {
      box.innerHTML = `
        <div class="ft-empty">
          <div class="ft-empty-icon">${SVG.search}</div>
          <div class="ft-empty-title">未找到匹配的联络人</div>
          <div class="ft-empty-sub">请尝试输入其他名称或关键词。</div>
        </div>`;
      return;
    }

    const rows = matched.map((ch) => `
      <div class="ft-row">
        <button type="button" class="ft-row-main" data-action="open-detail" data-char-id="${esc(ch.id)}">
          ${renderAvatarBox('ft-avatar', ch, ch.name, '', ch.id)}
          <div class="ft-row-info">
            <div class="ft-row-title-line"><span class="ft-row-name">${esc(ch.name || '未命名角色')}</span></div>
            <div class="ft-row-sub">FaceTime 视讯通话</div>
          </div>
        </button>
        <button type="button" class="ft-redial-btn" data-action="call-char" data-char-id="${esc(ch.id)}" aria-label="发起视讯">${SVG.videoSolid}</button>
      </div>`).join('');

    box.innerHTML = `<div class="ft-section-label">${q ? '匹配联络人' : '推荐联络人'}</div><div class="ft-group-card">${rows}</div>`;
    hydrateCharAvatars(box);
  }

  function openSearch() {
    if (!rootEl) return;
    state.searchOpen = true;
    state.searchQuery = '';
    const ov = rootEl.querySelector('#ftSearchOverlay');
    const inp = rootEl.querySelector('#ftSearchInput');
    const clr = rootEl.querySelector('#ftSearchClear');
    if (ov) ov.classList.add('is-open');
    if (clr) clr.hidden = true;
    if (inp) {
      inp.value = '';
      setTimeout(() => inp.focus(), 60);
    }
    renderSearchResults();
  }

  function closeSearch() {
    if (!rootEl) return;
    state.searchOpen = false;
    const ov = rootEl.querySelector('#ftSearchOverlay');
    const inp = rootEl.querySelector('#ftSearchInput');
    if (inp) inp.blur();
    if (ov) {
      ov.classList.remove('is-open', 'is-kb-open');
      ov.style.height = '';
    }
  }

  function openDetailPage(charId) {
    if (!rootEl || !charId) return;
    closeSearch();
    state.detailCharId = charId;
    const page = rootEl.querySelector('#ftDetailPage');
    const scroll = rootEl.querySelector('#ftDetailScroll');
    if (!page || !scroll) return;

    const ch = getCharById(charId);
    const charRecords = state.records.filter((r) => r && r.charId === charId);
    const name = (ch && ch.name) || (charRecords[0] && charRecords[0].charName) || '未知联络人';
    const bio = (ch && (ch.signature || ch.tagline || ch.bio)) || 'FaceTime 视讯联络人';

    const listHtml = charRecords.length === 0
      ? '<div class="ft-detail-item"><div class="ft-detail-top"><span>暂无历史视讯记录</span></div></div>'
      : charRecords.map((r) => {
          const isMissed = r.status === 'missed';
          const label = isMissed
            ? '未接视讯'
            : `${r.direction === 'in' ? '来电视讯' : '呼出视讯'} · ${formatDuration(r.duration)}`;
          const lines = Array.isArray(r.transcript) && r.transcript.length
            ? r.transcript.slice(-6).map((t) =>
                `<div class="ft-detail-line">${esc(t.role === 'me' ? '我' : name)}：${esc(t.text || '')}</div>`
              ).join('')
            : '';
          const snaps = Array.isArray(r.snapshots) && r.snapshots.length
            ? `<div class="ft-snap-strip">${r.snapshots.map((k) =>
                `<button type="button" class="ft-snap-thumb" data-action="view-snap" data-snap-key="${esc(k)}" data-snap-caption="${esc(name + ' · ' + formatRelTime(r.startedAt))}"></button>`
              ).join('')}</div>`
            : '';
          return `
            <div class="ft-detail-item">
              <div class="ft-detail-top">
                <span style="${isMissed ? 'color:var(--ft-danger);font-weight:600;' : ''}">${esc(label)} · ${esc(formatRelTime(r.startedAt))}</span>
                <button type="button" class="ft-detail-del" data-action="del-one-rec" data-rec-id="${esc(r.id)}">删除</button>
              </div>
              ${lines}
              ${snaps}
            </div>`;
        }).join('');

    scroll.innerHTML = `
      <div class="ft-detail-hero">
        ${renderAvatarBox('ft-avatar', ch, name, charRecords[0] && charRecords[0].charAvatar, charId)}
        <div class="ft-detail-name">${esc(name)}</div>
        <div class="ft-detail-meta">${esc(bio)}</div>
        <div class="ft-detail-actions">
          <button type="button" class="ft-detail-act-btn is-primary" data-action="call-char" data-char-id="${esc(charId)}">${SVG.videoSolid}<span>发起视讯</span></button>
          <button type="button" class="ft-detail-act-btn is-danger" data-action="clear-char-recs" data-char-id="${esc(charId)}"${charRecords.length === 0 ? ' disabled' : ''}>清空记录</button>
        </div>
      </div>
      <div class="ft-section-label">历史记录 (${charRecords.length})</div>
      <div class="ft-detail-list">${listHtml}</div>`;

    hydrateCharAvatars(scroll);
    hydrateSnapshots(scroll);
    page.classList.add('is-open');
  }

  function closeDetailPage() {
    if (!rootEl) return;
    state.detailCharId = null;
    const page = rootEl.querySelector('#ftDetailPage');
    if (page) page.classList.remove('is-open');
  }

  function checkApiReady() {
    if (!window.PhoneChatAI || typeof window.PhoneChatAI.requestFaceTimeReply !== 'function') {
      showToast('对话引擎未就绪，请检查 chat-ai.js');
      return false;
    }
    if (typeof window.PhoneChatAI.hasLlmConfig === 'function' && !window.PhoneChatAI.hasLlmConfig()) {
      showToast('请先在「API」中配置接口地址、密钥与模型');
      return false;
    }
    if (typeof window.PhoneChatAI.getEffectiveLlmSlot === 'function') {
      const slot = window.PhoneChatAI.getEffectiveLlmSlot();
      if (!slot || !slot.url || !slot.key || !slot.model) {
        showToast('API 接口地址、密钥或模型名未填写完整');
        return false;
      }
    }
    return true;
  }

  function stopVoicePlayback() {
    if (activeAudio) {
      try { activeAudio.pause(); } catch (e) {}
      activeAudio = null;
    }
  }

  function playTtsIfEnabled(text, charId) {
    const call = state.activeCall;
    if (!call || call.speakerOff || !text) return;
    if (!window.PhoneChatAI || typeof window.PhoneChatAI.synthesizeTTS !== 'function') return;
    Promise.resolve(window.PhoneChatAI.synthesizeTTS(text, { charId }))
      .then((audioUrl) => {
        if (!audioUrl || !state.activeCall || state.activeCall.id !== call.id || state.activeCall.speakerOff) return;
        stopVoicePlayback();
        const audio = new Audio(audioUrl);
        activeAudio = audio;
        audio.play().catch(() => {});
      })
      .catch(() => {});
  }

  function applyCallVisual(imgUrl) {
    if (!rootEl || !isValidImgSrc(imgUrl)) return;
    const bg = rootEl.querySelector('#ftCallBg');
    const img = rootEl.querySelector('#ftCallPortrait');
    if (bg) bg.style.backgroundImage = `url("${imgUrl.replace(/"/g, '\\"')}")`;
    if (img) {
      img.src = imgUrl;
      img.hidden = false;
    }
  }

  function appendCallLine(role, text) {
    const call = state.activeCall;
    if (!call || !text) return;
    call.transcript.push({ role, text, ts: Date.now() });
    const box = rootEl && rootEl.querySelector('#ftSubtitleBox');
    if (!box) return;
    const line = document.createElement('div');
    line.style.marginTop = box.children.length ? '6px' : '0';
    line.textContent = `${role === 'me' ? '我' : call.charName}：${text}`;
    box.appendChild(line);
    box.classList.add('is-show');
    box.scrollTop = box.scrollHeight;
  }

  function updateCallControls() {
    if (!rootEl || !state.activeCall) return;
    const c = state.activeCall;
    const camBtn = rootEl.querySelector('#ftCtrlCam');
    const micBtn = rootEl.querySelector('#ftCtrlMic');
    const spkBtn = rootEl.querySelector('#ftCtrlSpeaker');
    const pip = rootEl.querySelector('#ftPip');
    const pipTag = rootEl.querySelector('#ftPipTag');

    if (camBtn) {
      camBtn.innerHTML = c.camOff ? SVG.videoOff : SVG.video;
      camBtn.classList.toggle('is-active', c.camOff);
    }
    if (micBtn) {
      micBtn.innerHTML = c.muted ? SVG.micOff : SVG.mic;
      micBtn.classList.toggle('is-active', c.muted);
    }
    if (spkBtn) {
      spkBtn.innerHTML = c.speakerOff ? SVG.volumeOff : SVG.volume;
      spkBtn.classList.toggle('is-active', c.speakerOff);
    }
    if (pip) pip.classList.toggle('is-cam-off', c.camOff);
    if (pipTag) pipTag.textContent = c.camOff ? '镜头已关' : '前置镜头';
  }

  function requestPeerTurn(userText, isOpening) {
    const call = state.activeCall;
    if (!call || call.requesting) return;
    call.requesting = true;

    const statusEl = rootEl && rootEl.querySelector('#ftCallStatus');
    if (statusEl && isOpening) statusEl.textContent = '正在呼叫…';
    const sendBtn = rootEl && rootEl.querySelector('#ftSendBtn');
    if (sendBtn) sendBtn.disabled = true;

    Promise.resolve(window.PhoneChatAI.requestFaceTimeReply({
      charId: call.charId,
      isOpening: !!isOpening,
      userText: userText || '',
      camOff: !!call.camOff,
      history: call.transcript.slice(-16)
    }))
      .then((res) => {
        if (!state.activeCall || state.activeCall.id !== call.id) return;
        if (!call.connected) {
          call.connected = true;
          call.connectedAt = Date.now();
          call.timer = setInterval(() => {
            if (!state.activeCall || state.activeCall.id !== call.id) return;
            call.duration = Math.floor((Date.now() - call.connectedAt) / 1000);
            const st = rootEl && rootEl.querySelector('#ftCallStatus');
            if (st) st.textContent = formatDuration(call.duration);
          }, 1000);
          if (statusEl) statusEl.textContent = '00:00';
        }
        const scene = res && res.scene ? String(res.scene).trim() : '';
        const speech = res && res.speech ? String(res.speech).trim() : (typeof res === 'string' ? res.trim() : '');
        const imageUrl = res && res.imageUrl ? String(res.imageUrl).trim() : '';
        if (isValidImgSrc(imageUrl)) {
          call.latestVisual = imageUrl;
          applyCallVisual(imageUrl);
        }
        if (scene) {
          const pill = rootEl && rootEl.querySelector('#ftScenePill');
          if (pill) {
            pill.textContent = scene;
            pill.classList.add('is-show');
          }
        }
        if (speech) {
          appendCallLine('ai', speech);
          playTtsIfEnabled(speech, call.charId);
        }
      })
      .catch((err) => {
        if (!state.activeCall || state.activeCall.id !== call.id) return;
        const msg = (window.PhoneChatAI && typeof window.PhoneChatAI.formatApiError === 'function')
          ? window.PhoneChatAI.formatApiError(err)
          : (err && err.message) || '视讯连接失败';
        showToast(msg);
        if (isOpening && !call.connected) endActiveCall(true);
      })
      .finally(() => {
        if (state.activeCall && state.activeCall.id === call.id) call.requesting = false;
        if (sendBtn) sendBtn.disabled = false;
      });
  }

  function startCall(charId, opts) {
    if (!rootEl) init();
    if (!checkApiReady()) return;

    const ch = getCharById(charId);
    if (!ch) {
      showToast('未找到对应角色');
      return;
    }

    if (state.activeCall) endActiveCall(false);
    closeSearch();

    const call = {
      id: 'ft_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      charId: ch.id,
      charName: ch.name || '未命名角色',
      direction: (opts && opts.direction) || 'out',
      startedAt: Date.now(),
      connectedAt: 0,
      connected: false,
      duration: 0,
      muted: false,
      camOff: false,
      speakerOff: false,
      requesting: false,
      transcript: [],
      snapshots: [],
      latestVisual: '',
      timer: null
    };
    state.activeCall = call;

    const layer = rootEl.querySelector('#ftCallLayer');
    const bg = rootEl.querySelector('#ftCallBg');
    const portrait = rootEl.querySelector('#ftCallPortrait');
    const nameEl = rootEl.querySelector('#ftCallName');
    const statusEl = rootEl.querySelector('#ftCallStatus');
    const scenePill = rootEl.querySelector('#ftScenePill');
    const subBox = rootEl.querySelector('#ftSubtitleBox');
    const inp = rootEl.querySelector('#ftCallInput');

    if (nameEl) nameEl.textContent = call.charName;
    if (statusEl) statusEl.textContent = '正在呼叫…';
    if (scenePill) { scenePill.textContent = ''; scenePill.classList.remove('is-show'); }
    if (subBox) { subBox.innerHTML = ''; subBox.classList.remove('is-show'); }
    if (inp) inp.value = '';
    if (bg) bg.style.backgroundImage = '';
    if (portrait) { portrait.removeAttribute('src'); portrait.hidden = true; }

    const syncAvatar = getCharAvatarSync(ch, ch.id);
    if (isValidImgSrc(syncAvatar)) {
      call.latestVisual = syncAvatar;
      applyCallVisual(syncAvatar);
    }

    const loadPortrait = async () => {
      let src = '';
      if (window.PhoneArchive && typeof window.PhoneArchive.getCharPortraitAsync === 'function') {
        try { src = await window.PhoneArchive.getCharPortraitAsync(ch.id); } catch (e) {}
      }
      if (!isValidImgSrc(src) && window.PhoneDB && typeof window.PhoneDB.get === 'function') {
        try {
          const p = await window.PhoneDB.get('archive_char_portrait_' + ch.id);
          src = typeof p === 'string' ? p : (p && p.data) || '';
        } catch (e) {}
      }
      if (!isValidImgSrc(src) && window.PhoneDB && typeof window.PhoneDB.get === 'function') {
        try {
          const a = await window.PhoneDB.get('archive_char_avatar_' + ch.id);
          src = typeof a === 'string' ? a : (a && a.data) || '';
        } catch (e) {}
      }
      if (isValidImgSrc(src) && state.activeCall && state.activeCall.id === call.id) {
        call.latestVisual = src;
        applyCallVisual(src);
      }
    };
    loadPortrait();

    updateCallControls();
    if (layer) layer.classList.add('is-open');
    requestPeerTurn('', true);
  }

  function captureSnapshot() {
    const call = state.activeCall;
    if (!call || !isValidImgSrc(call.latestVisual)) {
      showToast('当前暂无可截屏画面');
      return;
    }
    const shutter = rootEl && rootEl.querySelector('#ftShutter');
    if (shutter) {
      shutter.classList.remove('is-flash');
      void shutter.offsetWidth;
      shutter.classList.add('is-flash');
      setTimeout(() => shutter.classList.remove('is-flash'), 300);
    }
    if (!window.PhoneDB || typeof window.PhoneDB.put !== 'function') {
      showToast('已记录当前画面');
      return;
    }
    const key = SNAP_PREFIX + Date.now();
    Promise.resolve(window.PhoneDB.put(key, call.latestVisual))
      .then(() => {
        snapMemCache[key] = call.latestVisual;
        call.snapshots.push(key);
        showToast('已保存视讯截屏');
      })
      .catch(() => showToast('保存截屏失败'));
  }

  function endActiveCall(markMissed) {
    const call = state.activeCall;
    if (!call) return;
    if (call.timer) clearInterval(call.timer);
    stopVoicePlayback();

    const ch = getCharById(call.charId);
    const syncAvatar = getCharAvatarSync(ch, call.charId);
    const safeAvatar = (isValidImgSrc(syncAvatar) && !syncAvatar.startsWith('data:')) ? syncAvatar : '';

    const rec = {
      id: call.id,
      charId: call.charId,
      charName: call.charName,
      charAvatar: safeAvatar,
      direction: call.direction,
      status: (markMissed || !call.connected) ? 'missed' : 'completed',
      startedAt: call.startedAt,
      duration: call.connected ? Math.max(1, call.duration) : 0,
      transcript: call.transcript.slice(-30),
      snapshots: call.snapshots.slice(0, 6)
    };
    state.records.unshift(rec);
    saveRecords();

    state.activeCall = null;
    const layer = rootEl && rootEl.querySelector('#ftCallLayer');
    if (layer) {
      layer.classList.remove('is-open', 'is-kb-open');
      layer.style.height = '';
    }

    renderMain();
    if (state.detailCharId === rec.charId) openDetailPage(rec.charId);
  }

  function bindViewport() {
    if (!window.visualViewport || bindViewport._bound) return;
    bindViewport._bound = true;
    const sync = () => {
      if (!rootEl) return;
      const vv = window.visualViewport;
      const kbOpen = window.innerHeight - vv.height > 110;
      const h = `${Math.round(vv.height)}px`;

      const ov = rootEl.querySelector('#ftSearchOverlay');
      if (ov && state.searchOpen) {
        ov.classList.toggle('is-kb-open', kbOpen);
        ov.style.height = kbOpen ? h : '';
      }
      const callLayer = rootEl.querySelector('#ftCallLayer');
      if (callLayer && state.activeCall) {
        callLayer.classList.toggle('is-kb-open', kbOpen);
        callLayer.style.height = kbOpen ? h : '';
      }
      const mask = rootEl.querySelector('#ftModalMask');
      if (mask && mask.classList.contains('is-open')) {
        mask.classList.toggle('kb-open', kbOpen);
      }
    };
    window.visualViewport.addEventListener('resize', sync);
    window.visualViewport.addEventListener('scroll', sync);
  }

  function bindTouchPress() {
    if (!rootEl) return;
    let activeEl = null;
    let startX = 0;
    let startY = 0;

    const release = (delay) => {
      const el = activeEl;
      activeEl = null;
      if (!el) return;
      if (delay) setTimeout(() => el.classList.remove('is-pressed'), 75);
      else el.classList.remove('is-pressed');
    };

    rootEl.addEventListener('touchstart', (e) => {
      const t = e.touches && e.touches[0];
      if (!t) return;
      const el = e.target.closest(PRESS_SEL);
      if (!el) return;
      if (activeEl) activeEl.classList.remove('is-pressed');
      activeEl = el;
      startX = t.clientX;
      startY = t.clientY;
      el.classList.add('is-pressed');
    }, { passive: true });

    rootEl.addEventListener('touchmove', (e) => {
      if (!activeEl) return;
      const t = e.touches && e.touches[0];
      if (!t) return;
      if (Math.hypot(t.clientX - startX, t.clientY - startY) > 10) release(false);
    }, { passive: true });

    rootEl.addEventListener('touchend', () => release(true), { passive: true });
    rootEl.addEventListener('touchcancel', () => release(false), { passive: true });
  }

  function bindPipDrag() {
    const pip = rootEl && rootEl.querySelector('#ftPip');
    const layer = rootEl && rootEl.querySelector('#ftCallLayer');
    if (!pip || !layer) return;
    let dragging = false, ox = 0, oy = 0, sx = 0, sy = 0;

    pip.addEventListener('pointerdown', (e) => {
      dragging = true;
      const rect = pip.getBoundingClientRect();
      const lRect = layer.getBoundingClientRect();
      ox = rect.left - lRect.left;
      oy = rect.top - lRect.top;
      sx = e.clientX;
      sy = e.clientY;
      pip.style.right = 'auto';
      pip.style.left = `${ox}px`;
      pip.style.top = `${oy}px`;
      try { pip.setPointerCapture(e.pointerId); } catch (err) {}
    });

    pip.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const lRect = layer.getBoundingClientRect();
      const nx = Math.max(10, Math.min(lRect.width - pip.offsetWidth - 10, ox + (e.clientX - sx)));
      const ny = Math.max(60, Math.min(lRect.height - pip.offsetHeight - 150, oy + (e.clientY - sy)));
      pip.style.left = `${nx}px`;
      pip.style.top = `${ny}px`;
    });

    const stop = () => { dragging = false; };
    pip.addEventListener('pointerup', stop);
    pip.addEventListener('pointercancel', stop);
  }

  function buildDOM() {
    const screen = document.getElementById('app-facetime');
    if (!screen) return null;
    screen.innerHTML = `
      <div class="ft-root">
        <header class="ft-topbar">
          <div class="ft-topbar-left">
            <button type="button" class="ft-back" data-close-app aria-label="返回">${SVG.back}</button>
            <h1 class="ft-title" id="ftTitle">FaceTime</h1>
          </div>
          <div class="ft-topbar-right" id="ftTopRight">
            <button type="button" class="ft-icon-btn" id="ftManageBtn" aria-label="管理">${SVG.manage}</button>
            <div class="ft-filter-wrap">
              <button type="button" class="ft-icon-btn" aria-label="筛选">${SVG.filter}</button>
              <span class="ft-filter-badge" id="ftFilterBadge" hidden>0</span>
              <select class="ft-filter-select" id="ftFilterSelect" aria-label="筛选视讯记录">
                <option value="all">全部视讯</option>
                <option value="missed">未接视讯</option>
              </select>
            </div>
          </div>
        </header>

        <main class="ft-body">
          <section class="ft-panel is-active" id="ftPanelRecents">
            <div class="ft-edit-bar" id="ftEditBar">
              <span class="ft-edit-count" id="ftEditCount">已选 0 项</span>
              <div class="ft-edit-btns">
                <button type="button" class="ft-pill-btn" id="ftClearAllBtn">清空</button>
                <button type="button" class="ft-pill-btn is-danger" id="ftDelSelectedBtn" disabled>删除所选</button>
              </div>
            </div>
            <div id="ftRecentsMount" style="display:flex;flex-direction:column;flex:1 0 auto;"></div>
          </section>
          <section class="ft-panel" id="ftPanelContacts">
            <div id="ftContactsMount" style="display:flex;flex-direction:column;flex:1 0 auto;"></div>
          </section>
        </main>

        <nav class="ft-dock" id="ftDock" aria-label="FaceTime 导航">
          <div class="ft-dock-pill lg-bottom-bar" id="ftDockPill" data-active-tab="recents">
            <div class="ft-dock-indicator"></div>
            <button type="button" class="ft-dock-tab is-active" data-tab="recents">
              ${SVG.video}
              <span>视讯</span>
              <span class="ft-tab-badge" id="ftDockMissedBadge" hidden>0</span>
            </button>
            <button type="button" class="ft-dock-tab" data-tab="contacts">
              ${SVG.user}
              <span>联络人</span>
            </button>
          </div>
          <button type="button" class="ft-dock-search lg-bottom-bar" id="ftSearchBtn" aria-label="搜索">${SVG.search}</button>
        </nav>

        <div class="ft-search-overlay" id="ftSearchOverlay">
          <div class="ft-search-head">
            <span class="ft-search-head-title">搜索</span>
            <button type="button" class="ft-search-head-action" id="ftSearchCancelTop">取消</button>
          </div>
          <div class="ft-search-results" id="ftSearchResults"></div>
          <div class="ft-search-float">
            <div class="ft-search-pill lg-bottom-bar">
              ${SVG.search}
              <input type="text" class="ft-search-input" id="ftSearchInput" placeholder="搜索联络人" autocomplete="off"/>
              <button type="button" class="ft-search-clear" id="ftSearchClear" hidden aria-label="清空">${SVG.x}</button>
            </div>
            <button type="button" class="ft-search-close lg-bottom-bar" id="ftSearchClose" aria-label="关闭搜索">${SVG.x}</button>
          </div>
        </div>

        <section class="ft-detail-page" id="ftDetailPage">
          <header class="ft-topbar">
            <div class="ft-topbar-left">
              <button type="button" class="ft-back" id="ftDetailBack" aria-label="返回">${SVG.back}</button>
              <h2 class="ft-title">详情</h2>
            </div>
          </header>
          <div class="ft-detail-scroll" id="ftDetailScroll"></div>
        </section>

        <section class="ft-call-layer" id="ftCallLayer">
          <div class="ft-call-bg" id="ftCallBg"></div>
          <img class="ft-call-portrait" id="ftCallPortrait" alt="" hidden/>
          <div class="ft-call-scrim"></div>
          <div class="ft-call-top">
            <div class="ft-call-name" id="ftCallName"></div>
            <div class="ft-call-status" id="ftCallStatus">正在呼叫…</div>
          </div>
          <div class="ft-scene-pill" id="ftScenePill"></div>
          <div class="ft-pip" id="ftPip">
            <span class="ft-pip-tag" id="ftPipTag">前置镜头</span>
          </div>
          <div class="ft-call-spacer"></div>
          <div class="ft-subtitle-box" id="ftSubtitleBox"></div>
          <div class="ft-call-dock">
            <form class="ft-call-composer" id="ftCallComposer">
              <input type="text" class="ft-call-input" id="ftCallInput" placeholder="说点什么…" autocomplete="off"/>
              <button type="submit" class="ft-send-btn" id="ftSendBtn" aria-label="发送">${SVG.send}</button>
            </form>
            <div class="ft-ctrl-row">
              <div class="ft-ctrl-item">
                <button type="button" class="ft-ctrl-btn" id="ftCtrlCam" aria-label="摄像头">${SVG.video}</button>
                <span class="ft-ctrl-label">镜头</span>
              </div>
              <div class="ft-ctrl-item">
                <button type="button" class="ft-ctrl-btn" id="ftCtrlMic" aria-label="静音">${SVG.mic}</button>
                <span class="ft-ctrl-label">静音</span>
              </div>
              <div class="ft-ctrl-item">
                <button type="button" class="ft-ctrl-btn" id="ftCtrlSpeaker" aria-label="扬声器">${SVG.volume}</button>
                <span class="ft-ctrl-label">声音</span>
              </div>
              <div class="ft-ctrl-item">
                <button type="button" class="ft-ctrl-btn" id="ftSnapBtn" aria-label="截屏">${SVG.camera}</button>
                <span class="ft-ctrl-label">截屏</span>
              </div>
              <div class="ft-ctrl-item">
                <button type="button" class="ft-ctrl-btn is-hangup" id="ftCtrlHangup" aria-label="挂断">${SVG.hangup}</button>
                <span class="ft-ctrl-label">挂断</span>
              </div>
            </div>
          </div>
          <div class="ft-shutter" id="ftShutter"></div>
        </section>

        <div class="ft-modal-mask" id="ftModalMask">
          <div class="ft-modal">
            <div class="ft-modal-title" id="ftModalTitle"></div>
            <div class="ft-modal-body" id="ftModalBody"></div>
            <div class="ft-modal-actions" id="ftModalActions"></div>
          </div>
        </div>

        <div class="ft-toast" id="ftToast"></div>
      </div>`;
    return screen;
  }

  function bindEvents() {
    if (!rootEl) return;

    rootEl.addEventListener('click', (e) => {
      const target = e.target;

      if (target.id === 'ftModalMask' || target.closest('[data-action="modal-close"]')) {
        closeModal();
        return;
      }
      if (target.closest('[data-action="modal-ok"]')) {
        const cb = state.modalConfirmCb;
        closeModal();
        if (typeof cb === 'function') cb();
        return;
      }

      const callBtn = target.closest('[data-action="call-char"]');
      if (callBtn) {
        e.stopPropagation();
        startCall(callBtn.dataset.charId);
        return;
      }

      const snapBtn = target.closest('[data-action="view-snap"]');
      if (snapBtn) {
        openSnapModal(snapBtn.dataset.snapKey, snapBtn.dataset.snapCaption);
        return;
      }

      const delOne = target.closest('[data-action="del-one-rec"]');
      if (delOne) {
        const rid = delOne.dataset.recId;
        const rec = state.records.find((r) => r && r.id === rid);
        if (rec) cleanupRecordSnapshots(rec);
        state.records = state.records.filter((r) => r && r.id !== rid);
        saveRecords();
        renderMain();
        if (state.detailCharId) openDetailPage(state.detailCharId);
        showToast('已删除该条记录');
        return;
      }

      const clearChar = target.closest('[data-action="clear-char-recs"]');
      if (clearChar) {
        const cid = clearChar.dataset.charId;
        openConfirmModal('清空记录', '确定清空该联络人的全部视讯记录吗？', '清空', () => {
          const kept = [];
          state.records.forEach((r) => {
            if (r && r.charId === cid) cleanupRecordSnapshots(r);
            else kept.push(r);
          });
          state.records = kept;
          saveRecords();
          renderMain();
          openDetailPage(cid);
          showToast('已清空该联络人记录');
        });
        return;
      }

      const selRow = target.closest('[data-action="toggle-select"]');
      if (selRow && state.editMode) {
        const rid = selRow.dataset.recId;
        if (state.selectedIds.has(rid)) state.selectedIds.delete(rid);
        else state.selectedIds.add(rid);
        renderMain();
        return;
      }

      const detailBtn = target.closest('[data-action="open-detail"]');
      if (detailBtn) {
        openDetailPage(detailBtn.dataset.charId);
        return;
      }

      const dockTab = target.closest('.ft-dock-tab');
      if (dockTab) {
        const nextTab = dockTab.dataset.tab;
        if (nextTab && nextTab !== state.tab) {
          state.tab = nextTab;
          if (state.tab !== 'recents') {
            state.editMode = false;
            state.selectedIds.clear();
          }
          renderMain();
        }
        return;
      }

      if (target.closest('#ftManageBtn')) {
        if (state.records.length === 0 && !state.editMode) {
          showToast('暂无可管理的视讯记录');
          return;
        }
        state.editMode = !state.editMode;
        state.selectedIds.clear();
        renderMain();
        return;
      }

      if (target.closest('#ftDelSelectedBtn')) {
        if (state.selectedIds.size === 0) return;
        const count = state.selectedIds.size;
        openConfirmModal('删除所选记录', `确定删除已选择的 ${count} 条视讯记录吗？`, '删除', () => {
          const kept = [];
          state.records.forEach((r) => {
            if (state.selectedIds.has(r.id)) cleanupRecordSnapshots(r);
            else kept.push(r);
          });
          state.records = kept;
          state.selectedIds.clear();
          state.editMode = false;
          saveRecords();
          renderMain();
          showToast('已删除所选记录');
        });
        return;
      }

      if (target.closest('#ftClearAllBtn')) {
        if (state.records.length === 0) return;
        openConfirmModal('清空全部记录', '确定清空所有 FaceTime 视讯记录与截屏吗？', '清空', () => {
          state.records.forEach(cleanupRecordSnapshots);
          state.records = [];
          state.selectedIds.clear();
          state.editMode = false;
          saveRecords();
          renderMain();
          showToast('已清空全部视讯记录');
        });
        return;
      }

      if (target.closest('#ftSearchBtn')) { openSearch(); return; }
      if (target.closest('#ftSearchCancelTop') || target.closest('#ftSearchClose')) { closeSearch(); return; }
      if (target.closest('#ftSearchClear')) {
        state.searchQuery = '';
        const inp = rootEl.querySelector('#ftSearchInput');
        if (inp) { inp.value = ''; inp.focus(); }
        const clr = rootEl.querySelector('#ftSearchClear');
        if (clr) clr.hidden = true;
        renderSearchResults();
        return;
      }
      if (target.closest('#ftDetailBack')) { closeDetailPage(); return; }

      if (target.closest('#ftCtrlCam') && state.activeCall) {
        state.activeCall.camOff = !state.activeCall.camOff;
        updateCallControls();
        return;
      }
      if (target.closest('#ftCtrlMic') && state.activeCall) {
        state.activeCall.muted = !state.activeCall.muted;
        updateCallControls();
        return;
      }
      if (target.closest('#ftCtrlSpeaker') && state.activeCall) {
        state.activeCall.speakerOff = !state.activeCall.speakerOff;
        if (state.activeCall.speakerOff) stopVoicePlayback();
        updateCallControls();
        return;
      }
      if (target.closest('#ftSnapBtn')) { captureSnapshot(); return; }
      if (target.closest('#ftCtrlHangup')) { endActiveCall(false); return; }
    });

    const filterSelect = rootEl.querySelector('#ftFilterSelect');
    if (filterSelect) {
      filterSelect.addEventListener('change', () => {
        state.filter = filterSelect.value === 'missed' ? 'missed' : 'all';
        state.selectedIds.clear();
        renderMain();
      });
    }

    const searchInput = rootEl.querySelector('#ftSearchInput');
    if (searchInput) {
      searchInput.addEventListener('input', () => {
        state.searchQuery = searchInput.value;
        const clr = rootEl.querySelector('#ftSearchClear');
        if (clr) clr.hidden = !state.searchQuery;
        renderSearchResults();
      });
    }

    const composer = rootEl.querySelector('#ftCallComposer');
    if (composer) {
      composer.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!state.activeCall || state.activeCall.requesting) return;
        const inp = rootEl.querySelector('#ftCallInput');
        const text = (inp && inp.value || '').trim();
        if (!text) return;
        inp.value = '';
        appendCallLine('me', text);
        requestPeerTurn(text, false);
      });
    }

    const observer = new MutationObserver(() => {
      if (rootEl.classList.contains('open')) {
        loadRecords();
        renderMain();
      }
    });
    observer.observe(rootEl, { attributes: true, attributeFilter: ['class'] });
  }

  function init() {
    if (rootEl) return;
    loadRecords();
    rootEl = buildDOM();
    if (!rootEl) return;
    bindEvents();
    bindTouchPress();
    bindPipDrag();
    bindViewport();
    renderMain();
  }

  window.PhoneFaceTime = {
    startCall(charId, opts) {
      init();
      const screen = document.getElementById('app-facetime');
      if (screen && !screen.classList.contains('open')) {
        screen.classList.add('open');
      }
      startCall(charId, opts);
    },
    getRecords() {
      loadRecords();
      return state.records.slice();
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();