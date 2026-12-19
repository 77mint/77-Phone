/* ============================================================
   小手机 · FaceTime 视讯应用 (apps/facetime.js ?v=4)
   - 与 apps/call.css?v=7 轻感通话 UI 对齐 + iOS 26 双列大竖卡联络人
   - 顶栏右侧 Lucide settings-2 管理键 + 三横线筛选键（联络人页自动隐藏）
   - 角色头像/立绘全链路兜底：传 ch.id + 内存缓存 + PhoneDB 异步补图
   - 零提示词：视讯开场/回复与 [SCENE:...] 解析全部托管至 chat-ai.js?v=4
   ============================================================ */
(function () {
  const STORAGE_RECORDS_KEY = 'phone_facetime_records_v1';
  const MAX_RECORDS = 120;
  const SNAP_PREFIX = 'ft_snap_';

  const SVG = {
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
    manage: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 7h-9"/><path d="M14 17H5"/><circle cx="17" cy="17" r="3"/><circle cx="7" cy="7" r="3"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>',
    filter: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M7 12h10"/><path d="M10 18h4"/></svg>',
    video: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5"/><rect x="2" y="6" width="14" height="12" rx="2"/></svg>',
    videoSolid: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M15 8a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2v-1.7l5.22 3.48A.6.6 0 0 0 21 17.3V6.7a.6.6 0 0 0-.78-.48L15 9.7V8z"/></svg>',
    videoOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.66 6H14a2 2 0 0 1 2 2v2.5l5.248-3.062A.5.5 0 0 1 22 7.87v8.196"/><path d="M16 16a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h2"/><path d="m2 2 20 20"/></svg>',
    user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>',
    mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/></svg>',
    micOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="2" x2="22" y1="2" y2="22"/><path d="M18.89 13.23A7.12 7.12 0 0 0 19 12v-2"/><path d="M5 10v2a7 7 0 0 0 12 5"/><path d="M15 9.34V5a3 3 0 0 0-5.68-1.33"/><path d="M9 9v3a3 3 0 0 0 5.12 2.12"/><line x1="12" x2="12" y1="19" y2="22"/></svg>',
    volume: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>',
    volumeOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="22" x2="16" y1="9" y2="15"/><line x1="16" x2="22" y1="9" y2="15"/></svg>',
    camera: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></svg>',
    hangup: '<svg viewBox="0 0 24 24" fill="currentColor" style="transform:rotate(135deg)"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>',
    send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5"/><path d="m5 12 7-7 7 7"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>'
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
    confirmCallback: null
  };

  const avatarMemCache = Object.create(null);
  const avatarPending = Object.create(null);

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
    return `<div class="${cls}"${attr}><span class="ft-avatar-ph">${initial}</span></div>`;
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
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
  }

  function openConfirm(title, desc, confirmText, isDanger, onConfirm) {
    if (!rootEl) return;
    const modal = rootEl.querySelector('#ftConfirmModal');
    if (!modal) return;
    modal.querySelector('#ftConfirmTitle').textContent = title;
    modal.querySelector('#ftConfirmDesc').textContent = desc;
    const okBtn = modal.querySelector('#ftConfirmOk');
    okBtn.textContent = confirmText || '确定';
    okBtn.className = 'ft-modal-btn ' + (isDanger ? 'is-danger' : 'is-confirm');
    state.confirmCallback = onConfirm;
    modal.classList.add('is-open');
    modal.hidden = false;
  }

  function closeConfirm() {
    if (!rootEl) return;
    const modal = rootEl.querySelector('#ftConfirmModal');
    if (!modal) return;
    modal.classList.remove('is-open');
    modal.hidden = true;
    state.confirmCallback = null;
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
    const missed = getMissedCount();

    if (titleEl) titleEl.textContent = state.tab === 'recents' ? 'FaceTime' : '联络人';
    if (rightEl) rightEl.hidden = state.tab !== 'recents';

    if (manageBtn) {
      manageBtn.innerHTML = state.editMode ? SVG.check : SVG.manage;
      manageBtn.classList.toggle('is-active', state.editMode);
      manageBtn.setAttribute('aria-label', state.editMode ? '完成' : '管理');
    }

    if (editBar) {
      editBar.hidden = !(state.tab === 'recents' && state.editMode);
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

    rootEl.querySelectorAll('.ft-dock-btn').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.tab === state.tab);
    });
    const ind = rootEl.querySelector('.ft-dock-indicator');
    if (ind) {
      ind.style.transform = state.tab === 'contacts' ? 'translateX(100%)' : 'translateX(0%)';
    }
  }

  function renderRecents() {
    const body = rootEl.querySelector('#ftBody');
    if (!body) return;
    const list = getFilteredRecords();

    if (list.length === 0) {
      const isMissed = state.filter === 'missed';
      body.innerHTML = `
        <div class="ft-empty">
          <div class="ft-empty-icon">${SVG.video}</div>
          <div class="ft-empty-title">${isMissed ? '暂无未接视讯' : '暂无视讯记录'}</div>
          <div class="ft-empty-desc">${isMissed ? '所有 FaceTime 视讯通话均已接听。' : '切换到联络人选择角色，即可发起 FaceTime 视讯通话。'}</div>
          ${isMissed ? '' : '<button type="button" class="ft-empty-btn" id="ftGoContactsBtn">前往联络人</button>'}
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
          <div class="ft-row${checked ? ' is-selected' : ''}" data-action="toggle-select" data-rec-id="${esc(r.id)}">
            <span class="ft-row-check">${checked ? SVG.check : ''}</span>
            ${renderAvatarBox('ft-avatar', ch, name, r.charAvatar, r.charId)}
            <div class="ft-row-main">
              <div class="ft-row-top">
                <span class="ft-row-name${isMissed ? ' is-missed' : ''}">${esc(name)}</span>
              </div>
              <div class="ft-row-sub">${esc(subText)}</div>
            </div>
            <div class="ft-row-right">
              <span class="ft-row-time">${esc(formatRelTime(r.startedAt))}</span>
            </div>
          </div>`;
      }).join('');
      body.innerHTML = `<div class="ft-list-card">${rows}</div>`;
      hydrateCharAvatars(body);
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
        <div class="ft-row" data-action="open-detail" data-char-id="${esc(r.charId || '')}">
          ${renderAvatarBox('ft-avatar', ch, name, r.charAvatar, r.charId)}
          <div class="ft-row-main">
            <div class="ft-row-top">
              <span class="ft-row-name${isMissed ? ' is-missed' : ''}">${esc(name)}</span>
              ${g.count > 1 ? `<span class="ft-row-count">(${g.count})</span>` : ''}
            </div>
            <div class="ft-row-sub">${esc(subText)}</div>
          </div>
          <div class="ft-row-right">
            <span class="ft-row-time">${esc(formatRelTime(r.startedAt))}</span>
            <button type="button" class="ft-redial-btn" data-action="call-char" data-char-id="${esc(r.charId || '')}" aria-label="发起视讯">${SVG.videoSolid}</button>
          </div>
        </div>`;
    }).join('');
    body.innerHTML = `<div class="ft-list-card">${rows}</div>`;
    hydrateCharAvatars(body);
  }

  function renderContacts() {
    const body = rootEl.querySelector('#ftBody');
    if (!body) return;
    const chars = getArchiveChars();

    if (chars.length === 0) {
      body.innerHTML = `
        <div class="ft-empty">
          <div class="ft-empty-icon">${SVG.user}</div>
          <div class="ft-empty-title">暂无联络人</div>
          <div class="ft-empty-desc">前往「档案」创建角色后，即可在此发起 FaceTime 视讯通话。</div>
        </div>`;
      return;
    }

    const latestByChar = Object.create(null);
    state.records.forEach((r) => {
      if (r && r.charId && !latestByChar[r.charId]) latestByChar[r.charId] = r;
    });

    const cards = chars.map((ch) => {
      const last = latestByChar[ch.id];
      const isMissed = last && last.status === 'missed';
      const typeLabel = last
        ? (isMissed ? '↙ 未接视讯' : (last.direction === 'in' ? '↙ 视讯' : '↗ 视讯'))
        : 'FaceTime 视讯';
      const dateLabel = last ? formatShortDate(last.startedAt) : '随时可连线';
      return `
        <div class="ft-poster-card" data-action="open-detail" data-char-id="${esc(ch.id)}">
          <div class="ft-poster-name${isMissed ? ' is-missed' : ''}">${esc(ch.name || '未命名角色')}</div>
          ${renderAvatarBox('ft-poster-avatar', ch, ch.name, '', ch.id)}
          <div class="ft-poster-foot">
            <div class="ft-poster-meta">
              <div class="ft-poster-type">${esc(typeLabel)}</div>
              <div class="ft-poster-date">${esc(dateLabel)}</div>
            </div>
            <button type="button" class="ft-poster-call-btn" data-action="call-char" data-char-id="${esc(ch.id)}" aria-label="发起视讯">${SVG.videoSolid}</button>
          </div>
        </div>`;
    }).join('');

    body.innerHTML = `<div class="ft-poster-grid">${cards}</div>`;
    hydrateCharAvatars(body);
  }

  function renderMain() {
    if (!rootEl) return;
    updateHeaderAndDock();
    if (state.tab === 'recents') renderRecents();
    else renderContacts();
  }

  function renderSearchResults() {
    if (!rootEl) return;
    const box = rootEl.querySelector('#ftSearchResults');
    if (!box) return;
    const q = state.searchQuery.trim().toLowerCase();
    const chars = getArchiveChars();
    const matchedChars = q
      ? chars.filter((c) => (c.name || '').toLowerCase().includes(q) || (c.bio || c.persona || '').toLowerCase().includes(q))
      : chars.slice(0, 8);

    if (matchedChars.length === 0) {
      box.innerHTML = '<div class="ft-search-empty">未找到匹配的联络人</div>';
      return;
    }

    const html = matchedChars.map((ch) => `
      <div class="ft-row" data-action="call-char" data-char-id="${esc(ch.id)}">
        ${renderAvatarBox('ft-avatar', ch, ch.name, '', ch.id)}
        <div class="ft-row-main">
          <div class="ft-row-top"><span class="ft-row-name">${esc(ch.name || '未命名角色')}</span></div>
          <div class="ft-row-sub">FaceTime 视讯通话</div>
        </div>
        <div class="ft-row-right">
          <button type="button" class="ft-redial-btn" data-action="call-char" data-char-id="${esc(ch.id)}" aria-label="发起视讯">${SVG.videoSolid}</button>
        </div>
      </div>`).join('');
    box.innerHTML = `<div class="ft-list-card">${html}</div>`;
    hydrateCharAvatars(box);
  }

  function openSearch() {
    if (!rootEl) return;
    state.searchOpen = true;
    state.searchQuery = '';
    const ov = rootEl.querySelector('#ftSearchOverlay');
    const inp = rootEl.querySelector('#ftSearchInput');
    if (ov) {
      ov.hidden = false;
      requestAnimationFrame(() => ov.classList.add('is-open'));
    }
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
      ov.classList.remove('is-open');
      setTimeout(() => { if (!state.searchOpen) ov.hidden = true; }, 220);
    }
  }

  function openDetailPage(charId) {
    if (!rootEl || !charId) return;
    state.detailCharId = charId;
    const page = rootEl.querySelector('#ftDetailPage');
    const body = rootEl.querySelector('#ftDetailBody');
    if (!page || !body) return;

    const ch = getCharById(charId);
    const charRecords = state.records.filter((r) => r && r.charId === charId);
    const name = (ch && ch.name) || (charRecords[0] && charRecords[0].charName) || '未知联络人';
    const bio = (ch && (ch.signature || ch.tagline || ch.bio)) || 'FaceTime 视讯联络人';

    const itemsHtml = charRecords.length === 0
      ? '<div class="ft-detail-empty">暂无历史视讯记录</div>'
      : charRecords.map((r) => {
          const isMissed = r.status === 'missed';
          const label = isMissed
            ? '未接视讯'
            : `${r.direction === 'in' ? '来电视讯' : '呼出视讯'} · ${formatDuration(r.duration)}`;
          const lines = Array.isArray(r.transcript) && r.transcript.length
            ? `<div class="ft-detail-transcript">${r.transcript.slice(-6).map((t) =>
                `<div class="ft-detail-line"><span>${esc(t.role === 'me' ? '我' : name)}：</span>${esc(t.text || '')}</div>`
              ).join('')}</div>`
            : '';
          return `
            <div class="ft-detail-item">
              <div class="ft-detail-item-top">
                <span class="${isMissed ? 'is-missed' : ''}">${esc(label)}</span>
                <span>${esc(formatRelTime(r.startedAt))}</span>
              </div>
              ${lines}
            </div>`;
        }).join('');

    body.innerHTML = `
      <div class="ft-detail-hero">
        ${renderAvatarBox('ft-detail-avatar', ch, name, charRecords[0] && charRecords[0].charAvatar, charId)}
        <div class="ft-detail-name">${esc(name)}</div>
        <div class="ft-detail-sub">${esc(bio)}</div>
        <button type="button" class="ft-detail-call-btn" data-action="call-char" data-char-id="${esc(charId)}">
          ${SVG.videoSolid}<span>发起 FaceTime 视讯</span>
        </button>
      </div>
      <div class="ft-detail-section">
        <div class="ft-detail-section-title">视讯记录 (${charRecords.length})</div>
        <div class="ft-detail-card">${itemsHtml}</div>
      </div>`;

    hydrateCharAvatars(body);
    page.hidden = false;
    requestAnimationFrame(() => page.classList.add('is-open'));
  }

  function closeDetailPage() {
    if (!rootEl) return;
    state.detailCharId = null;
    const page = rootEl.querySelector('#ftDetailPage');
    if (!page) return;
    page.classList.remove('is-open');
    setTimeout(() => { if (!state.detailCharId) page.hidden = true; }, 240);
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
    const img = rootEl.querySelector('#ftStagePhoto');
    if (img) {
      img.src = imgUrl;
      img.hidden = false;
    }
  }

  function appendSubtitle(role, text, isScene) {
    const call = state.activeCall;
    if (!call || !text) return;
    if (!isScene) {
      call.transcript.push({ role, text, ts: Date.now() });
    }
    const list = rootEl && rootEl.querySelector('#ftSubtitles');
    if (!list) return;
    const item = document.createElement('div');
    item.className = 'ft-sub-item ' + (isScene ? 'is-scene' : (role === 'me' ? 'is-me' : 'is-ai'));
    item.innerHTML = `<div class="ft-sub-bubble">${esc(text)}</div>`;
    list.appendChild(item);
    list.scrollTop = list.scrollHeight;
  }

  function updateCallControls() {
    if (!rootEl || !state.activeCall) return;
    const c = state.activeCall;
    const stage = rootEl.querySelector('#ftStage');
    if (stage) stage.classList.toggle('is-video-off', c.camOff);

    const micBtn = rootEl.querySelector('#ftCtrlMic');
    if (micBtn) {
      micBtn.innerHTML = c.muted ? SVG.micOff : SVG.mic;
      micBtn.classList.toggle('is-active', c.muted);
    }
    const camBtn = rootEl.querySelector('#ftCtrlCam');
    if (camBtn) {
      camBtn.innerHTML = c.camOff ? SVG.videoOff : SVG.video;
      camBtn.classList.toggle('is-active', c.camOff);
    }
    const spkBtn = rootEl.querySelector('#ftCtrlSpeaker');
    if (spkBtn) {
      spkBtn.innerHTML = c.speakerOff ? SVG.volumeOff : SVG.volume;
      spkBtn.classList.toggle('is-active', c.speakerOff);
    }
    const pip = rootEl.querySelector('#ftPip');
    if (pip) pip.hidden = c.camOff;
  }

  function requestPeerTurn(userText, isOpening) {
    const call = state.activeCall;
    if (!call || call.requesting) return;
    call.requesting = true;

    const statusEl = rootEl && rootEl.querySelector('#ftStageStatus');
    if (statusEl && isOpening) statusEl.textContent = '正在呼叫…';

    const sendBtn = rootEl && rootEl.querySelector('#ftSendBtn');
    if (sendBtn) sendBtn.disabled = true;

    const payload = {
      charId: call.charId,
      isOpening: !!isOpening,
      userText: userText || '',
      camOff: !!call.camOff,
      history: call.transcript.slice(-16)
    };

    Promise.resolve(window.PhoneChatAI.requestFaceTimeReply(payload))
      .then((res) => {
        if (!state.activeCall || state.activeCall.id !== call.id) return;
        if (!call.connected) {
          call.connected = true;
          call.connectedAt = Date.now();
          call.timer = setInterval(() => {
            if (!state.activeCall || state.activeCall.id !== call.id) return;
            call.duration = Math.floor((Date.now() - call.connectedAt) / 1000);
            const st = rootEl && rootEl.querySelector('#ftStageStatus');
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
        if (scene) appendSubtitle('scene', scene, true);
        if (speech) {
          appendSubtitle('ai', speech, false);
          playTtsIfEnabled(speech, call.charId);
        }
      })
      .catch((err) => {
        if (!state.activeCall || state.activeCall.id !== call.id) return;
        const msg = (window.PhoneChatAI && typeof window.PhoneChatAI.formatApiError === 'function')
          ? window.PhoneChatAI.formatApiError(err)
          : (err && err.message) || '视讯连接失败';
        showToast(msg);
        if (isOpening && !call.connected) {
          endActiveCall(true);
        }
      })
      .finally(() => {
        if (state.activeCall && state.activeCall.id === call.id) {
          call.requesting = false;
        }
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

    const stage = rootEl.querySelector('#ftStage');
    const photo = rootEl.querySelector('#ftStagePhoto');
    const nameEl = rootEl.querySelector('#ftStageName');
    const statusEl = rootEl.querySelector('#ftStageStatus');
    const subsEl = rootEl.querySelector('#ftSubtitles');
    const inp = rootEl.querySelector('#ftComposerInput');

    if (nameEl) nameEl.textContent = call.charName;
    if (statusEl) statusEl.textContent = '正在呼叫…';
    if (subsEl) subsEl.innerHTML = '';
    if (inp) inp.value = '';
    if (photo) {
      photo.removeAttribute('src');
      photo.hidden = true;
    }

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
    if (stage) {
      stage.hidden = false;
      requestAnimationFrame(() => stage.classList.add('is-open'));
    }

    requestPeerTurn('', true);
  }

  function captureSnapshot() {
    const call = state.activeCall;
    if (!call || !isValidImgSrc(call.latestVisual)) {
      showToast('当前暂无可截屏画面');
      return;
    }
    if (!window.PhoneDB || typeof window.PhoneDB.put !== 'function') {
      showToast('已记录当前画面');
      return;
    }
    const key = SNAP_PREFIX + Date.now();
    Promise.resolve(window.PhoneDB.put(key, call.latestVisual))
      .then(() => {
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
    const stage = rootEl && rootEl.querySelector('#ftStage');
    if (stage) {
      stage.classList.remove('is-open');
      setTimeout(() => { if (!state.activeCall) stage.hidden = true; }, 240);
    }

    renderMain();
    if (state.detailCharId === rec.charId) openDetailPage(rec.charId);
  }

  function bindViewportForSearch() {
    if (!window.visualViewport || bindViewportForSearch._bound) return;
    bindViewportForSearch._bound = true;
    const update = () => {
      if (!rootEl || !state.searchOpen) return;
      const panel = rootEl.querySelector('.ft-search-panel');
      if (!panel) return;
      const vv = window.visualViewport;
      const kb = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      panel.style.paddingBottom = kb > 0 ? `${kb + 12}px` : '';
    };
    window.visualViewport.addEventListener('resize', update);
    window.visualViewport.addEventListener('scroll', update);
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

        <div class="ft-edit-bar" id="ftEditBar" hidden>
          <span class="ft-edit-count" id="ftEditCount">已选 0 项</span>
          <div class="ft-edit-actions">
            <button type="button" class="ft-edit-btn" id="ftClearAllBtn">清空</button>
            <button type="button" class="ft-edit-btn danger" id="ftDelSelectedBtn" disabled>删除所选</button>
          </div>
        </div>

        <main class="ft-body" id="ftBody"></main>

        <nav class="lg-bottom-bar ft-bottom-bar" aria-label="FaceTime 导航">
          <div class="ft-dock">
            <div class="ft-dock-indicator"></div>
            <button type="button" class="ft-dock-btn is-active" data-tab="recents">
              <span class="ft-dock-icon">${SVG.video}<span class="ft-dock-badge" id="ftDockMissedBadge" hidden>0</span></span>
              <span class="ft-dock-label">视讯</span>
            </button>
            <button type="button" class="ft-dock-btn" data-tab="contacts">
              <span class="ft-dock-icon">${SVG.user}</span>
              <span class="ft-dock-label">联络人</span>
            </button>
          </div>
          <button type="button" class="ft-search-fab" id="ftSearchFab" aria-label="搜索">${SVG.search}</button>
        </nav>

        <div class="ft-search-overlay" id="ftSearchOverlay" hidden>
          <div class="ft-search-backdrop" id="ftSearchBackdrop"></div>
          <div class="ft-search-panel">
            <div class="ft-search-results" id="ftSearchResults"></div>
            <div class="ft-search-bar">
              <div class="ft-search-input-wrap">
                ${SVG.search}
                <input type="text" class="ft-search-input" id="ftSearchInput" placeholder="搜索联络人" autocomplete="off"/>
                <button type="button" class="ft-search-clear" id="ftSearchClear" hidden aria-label="清空">${SVG.x}</button>
              </div>
              <button type="button" class="ft-search-cancel" id="ftSearchCancel">取消</button>
            </div>
          </div>
        </div>

        <section class="ft-detail-page" id="ftDetailPage" hidden>
          <header class="ft-detail-topbar">
            <button type="button" class="ft-detail-back" id="ftDetailBack" aria-label="返回">${SVG.back}</button>
            <div class="ft-detail-title">联络人详情</div>
            <div style="width:34px"></div>
          </header>
          <div class="ft-detail-body" id="ftDetailBody"></div>
        </section>

        <section class="ft-stage" id="ftStage" hidden>
          <div class="ft-stage-bg">
            <img class="ft-stage-photo" id="ftStagePhoto" alt="" hidden/>
            <div class="ft-stage-scrim"></div>
          </div>
          <div class="ft-stage-top">
            <div class="ft-stage-peer">
              <div class="ft-stage-name" id="ftStageName"></div>
              <div class="ft-stage-status" id="ftStageStatus">正在呼叫…</div>
            </div>
            <div class="ft-stage-top-actions">
              <button type="button" class="ft-stage-mini-btn" id="ftSnapBtn" aria-label="截屏">${SVG.camera}</button>
            </div>
          </div>
          <div class="ft-pip" id="ftPip"><span class="ft-pip-label">前置画面</span></div>
          <div class="ft-subtitles" id="ftSubtitles"></div>
          <div class="ft-stage-bottom">
            <form class="ft-composer" id="ftComposer">
              <input type="text" class="ft-composer-input" id="ftComposerInput" placeholder="说点什么…" autocomplete="off"/>
              <button type="submit" class="ft-composer-send" id="ftSendBtn" aria-label="发送">${SVG.send}</button>
            </form>
            <div class="ft-controls">
              <button type="button" class="ft-ctrl-btn" id="ftCtrlCam" aria-label="摄像头">${SVG.video}</button>
              <button type="button" class="ft-ctrl-btn" id="ftCtrlMic" aria-label="静音">${SVG.mic}</button>
              <button type="button" class="ft-ctrl-btn" id="ftCtrlSpeaker" aria-label="扬声器">${SVG.volume}</button>
              <button type="button" class="ft-ctrl-btn is-hangup" id="ftCtrlHangup" aria-label="挂断">${SVG.hangup}</button>
            </div>
          </div>
        </section>

        <div class="ft-modal" id="ftConfirmModal" hidden>
          <div class="ft-modal-card">
            <div class="ft-modal-title" id="ftConfirmTitle"></div>
            <div class="ft-modal-desc" id="ftConfirmDesc"></div>
            <div class="ft-modal-actions">
              <button type="button" class="ft-modal-btn is-cancel" id="ftConfirmCancel">取消</button>
              <button type="button" class="ft-modal-btn is-confirm" id="ftConfirmOk">确定</button>
            </div>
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

      const callBtn = target.closest('[data-action="call-char"]');
      if (callBtn) {
        e.stopPropagation();
        startCall(callBtn.dataset.charId);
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

      const detailRow = target.closest('[data-action="open-detail"]');
      if (detailRow) {
        openDetailPage(detailRow.dataset.charId);
        return;
      }

      const dockBtn = target.closest('.ft-dock-btn');
      if (dockBtn) {
        const nextTab = dockBtn.dataset.tab;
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

      if (target.closest('#ftGoContactsBtn')) {
        state.tab = 'contacts';
        renderMain();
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
        openConfirm('删除所选记录', `确定删除已选择的 ${count} 条视讯记录吗？`, '删除', true, () => {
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
        openConfirm('清空全部记录', '确定清空所有 FaceTime 视讯记录与截屏吗？此操作无法撤销。', '清空', true, () => {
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

      if (target.closest('#ftSearchFab')) { openSearch(); return; }
      if (target.closest('#ftSearchCancel') || target.closest('#ftSearchBackdrop')) { closeSearch(); return; }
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
      if (target.closest('#ftConfirmCancel')) { closeConfirm(); return; }
      if (target.closest('#ftConfirmOk')) {
        const cb = state.confirmCallback;
        closeConfirm();
        if (typeof cb === 'function') cb();
        return;
      }

      if (target.closest('#ftCtrlMic') && state.activeCall) {
        state.activeCall.muted = !state.activeCall.muted;
        updateCallControls();
        return;
      }
      if (target.closest('#ftCtrlCam') && state.activeCall) {
        state.activeCall.camOff = !state.activeCall.camOff;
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

    const composer = rootEl.querySelector('#ftComposer');
    if (composer) {
      composer.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!state.activeCall || state.activeCall.requesting) return;
        const inp = rootEl.querySelector('#ftComposerInput');
        const text = (inp && inp.value || '').trim();
        if (!text) return;
        inp.value = '';
        appendSubtitle('me', text, false);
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
    bindViewportForSearch();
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