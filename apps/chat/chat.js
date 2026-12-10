/* =========================================================
   Chat 主页 & 聊天窗口 (apps/chat.js)
   - 100% 同步「档案」：所有联系人与群聊成员均严格来自 PhoneArchive
   - 修复：置顶卡片与会话行补齐 data-thread-id，进退房派发标准事件避免跨 Char 串台
   - 暴露 PhoneChat.refreshHome 供详情页置顶/备注即时同步
   ========================================================= */

(function () {
    const STORAGE_CONTACTS_KEY = 'chat_contacts_v1';
    const STORAGE_THREADS_KEY = 'chat_threads_v1';
    const STORAGE_THREAD_SETTINGS_KEY = 'chat_thread_settings_v1';
    const STORAGE_MSGS_PREFIX = 'chat_msgs_v1_';
    const STORAGE_CHAR_REMARKS = 'chat_char_user_remarks_v1';
    const STORAGE_CHAR_THREADS_PREFIX = 'chat_char_threads_v1_';
    const STORAGE_CHAR_CONTACTS_PREFIX = 'chat_char_contacts_v1_';
    const BUILTIN_ID = 'assistant-shuixiaojiu';
    const SWIPE_WIDTH = 216;

    const SVG_VOICE_CIRCLE = '<svg width="28" height="28" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="14" cy="14" r="11.5"/><path d="M9.6 14l2.1-1.7v3.4L9.6 14z" fill="currentColor" stroke="none"/><path d="M14.1 11.4a3.6 3.6 0 0 1 0 5.2"/><path d="M16.7 9.4a6.4 6.4 0 0 1 0 9.2"/></svg>';
    const SVG_KEYBOARD_CIRCLE = '<svg width="28" height="28" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="14" cy="14" r="11.5"/><rect x="8.5" y="10" width="2" height="2" rx="0.4" fill="currentColor" stroke="none"/><rect x="11.5" y="10" width="2" height="2" rx="0.4" fill="currentColor" stroke="none"/><rect x="14.5" y="10" width="2" height="2" rx="0.4" fill="currentColor" stroke="none"/><rect x="17.5" y="10" width="2" height="2" rx="0.4" fill="currentColor" stroke="none"/><rect x="8.5" y="13" width="2" height="2" rx="0.4" fill="currentColor" stroke="none"/><rect x="11.5" y="13" width="2" height="2" rx="0.4" fill="currentColor" stroke="none"/><rect x="14.5" y="13" width="2" height="2" rx="0.4" fill="currentColor" stroke="none"/><rect x="17.5" y="13" width="2" height="2" rx="0.4" fill="currentColor" stroke="none"/><rect x="10.5" y="16.2" width="7" height="1.8" rx="0.6" fill="currentColor" stroke="none"/></svg>';
    const SVG_EMOJI_CIRCLE = '<svg width="28" height="28" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="14" cy="14" r="11.5"/><circle cx="10.8" cy="11.8" r="1.1" fill="currentColor" stroke="none"/><circle cx="17.2" cy="11.8" r="1.1" fill="currentColor" stroke="none"/><path d="M10.2 15.6c.9 1.7 2.2 2.5 3.8 2.5s2.9-.8 3.8-2.5"/></svg>';
    const SVG_VOICE_WAVE_ME = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><circle cx="18" cy="12" r="1.5" fill="currentColor" stroke="none"/><path class="ct-vw-arc1" d="M14.2 8.8a4.6 4.6 0 0 0 0 6.4"/><path class="ct-vw-arc2" d="M10.8 6a8.6 8.6 0 0 0 0 12"/></svg>';
    const SVG_VOICE_WAVE_OTHER = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><circle cx="6" cy="12" r="1.5" fill="currentColor" stroke="none"/><path class="ct-vw-arc1" d="M9.8 8.8a4.6 4.6 0 0 1 0 6.4"/><path class="ct-vw-arc2" d="M13.2 6a8.6 8.6 0 0 1 0 12"/></svg>';

    let activeTab = 'messages';
    let searchOpen = false;
    let searchKeyword = '';
    let contactKeyword = '';
    let modalSearchKeyword = '';
    let groupSelectedIds = [];
    let currentThreadId = null;
    let currentRoomBaseTitle = '';
    let visibleMsgLimit = 50;
    let isVoiceMode = false;
    let pendingQuote = null;
    let currentPlayingAudio = null;
    let playAnimTimer = null;
    let userAvatarCache = {};
    let expandedCotIds = new Set();
    let typingThreads = new Set();
    let openSwipeRow = null;
    let openGuardUntil = 0;

    let holdState = {
        active: false, mode: 'voice', zone: 'send', startTime: 0,
        finalTranscript: '', transcript: '', recognition: null, onRecEnd: null,
        recorder: null, stream: null, chunks: []
    };

    function loadJSON(key, fallback) {
        try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; } catch (e) { return fallback; }
    }
    function saveJSON(key, val) {
        try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
    }

    function isAppVisible() {
        const root = document.getElementById('app-chat');
        if (!root) return false;
        const st = getComputedStyle(root);
        return st.display !== 'none' && st.visibility !== 'hidden' && st.pointerEvents !== 'none' && parseFloat(st.opacity) > 0.1;
    }

    function getArchiveChars() {
        try { if (window.PhoneArchive && typeof window.PhoneArchive.getChars === 'function') return window.PhoneArchive.getChars() || []; } catch (e) {}
        return [];
    }
    function getCharDisplayName(c) { return !c ? '未命名' : (c.name || c.nickname || '未命名'); }
    function getCharAvatar(c) {
        if (!c) return '';
        try { if (window.PhoneArchive && typeof window.PhoneArchive.getCharAvatar === 'function') return window.PhoneArchive.getCharAvatar(c.id) || ''; } catch (e) {}
        return c.avatar || '';
    }

    function getThreadSettingsMap() {
        const m = loadJSON(STORAGE_THREAD_SETTINGS_KEY, {});
        return (m && typeof m === 'object') ? m : {};
    }
    function isThreadPinned(tid) {
        const m = getThreadSettingsMap();
        return !!(m[tid] && m[tid].pinned);
    }
    function isThreadHidden(tid) {
        const m = getThreadSettingsMap();
        return !!(m[tid] && m[tid].hidden);
    }
    function getThreadPinnedAt(tid) {
        const m = getThreadSettingsMap();
        return (m[tid] && m[tid].pinnedAt) ? Number(m[tid].pinnedAt) : 0;
    }
    function unhideThread(tid) {
        const m = getThreadSettingsMap();
        if (m[tid] && m[tid].hidden) {
            m[tid].hidden = false;
            saveJSON(STORAGE_THREAD_SETTINGS_KEY, m);
        }
    }
    function toggleThreadPin(tid) {
        const m = getThreadSettingsMap();
        if (!m[tid]) m[tid] = {};
        m[tid].pinned = !m[tid].pinned;
        m[tid].pinnedAt = m[tid].pinned ? Date.now() : 0;
        if (m[tid].pinned) m[tid].hidden = false;
        saveJSON(STORAGE_THREAD_SETTINGS_KEY, m);
        showToast(m[tid].pinned ? '已置顶聊天' : '已取消置顶');
        renderMessagesTab();
    }
    function toggleThreadUnread(tid) {
        const list = getThreads();
        const idx = list.findIndex(t => t.id === tid);
        if (idx === -1) return;
        const cur = Math.max(0, Number(list[idx].unread) || 0);
        list[idx].unread = cur > 0 ? 0 : 1;
        saveJSON(STORAGE_THREADS_KEY, list);
        showToast(list[idx].unread > 0 ? '已标为未读' : '已标为已读');
        renderMessagesTab();
    }
    function hideThread(tid) {
        const m = getThreadSettingsMap();
        if (!m[tid]) m[tid] = {};
        m[tid].hidden = true;
        m[tid].pinned = false;
        m[tid].pinnedAt = 0;
        saveJSON(STORAGE_THREAD_SETTINGS_KEY, m);
        showToast('已不显示该聊天（保留记录）');
        renderMessagesTab();
    }
    function deleteThreadConfirmed(tid) {
        try { localStorage.removeItem(STORAGE_MSGS_PREFIX + tid); } catch (e) {}
        const m = getThreadSettingsMap();
        if (tid === 'dm-' + BUILTIN_ID) {
            saveThreadMessages(tid, []);
            if (!m[tid]) m[tid] = {};
            m[tid].hidden = true;
            m[tid].pinned = false;
            m[tid].pinnedAt = 0;
            saveJSON(STORAGE_THREAD_SETTINGS_KEY, m);
            const list = getThreads().map(t => t.id === tid ? Object.assign({}, t, { lastMsg: '', lastTime: '', unread: 0 }) : t);
            saveJSON(STORAGE_THREADS_KEY, list);
        } else {
            const list = getThreads().filter(t => t.id !== tid);
            saveJSON(STORAGE_THREADS_KEY, list);
            if (m[tid]) { delete m[tid]; saveJSON(STORAGE_THREAD_SETTINGS_KEY, m); }
        }
        showToast('已删除聊天');
        renderMessagesTab();
    }

    function isCotEnabled() {
        try {
            if (currentThreadId && window.PhoneChatDetails && typeof window.PhoneChatDetails.getSettings === 'function') {
                const ds = window.PhoneChatDetails.getSettings(currentThreadId);
                if (ds && typeof ds.cotShow === 'boolean') return ds.cotShow;
            }
            if (window.PhoneChatMe && typeof window.PhoneChatMe.getPrefs === 'function') {
                const p = window.PhoneChatMe.getPrefs() || {};
                for (const k of ['showCot', 'showCoT', 'cot', 'showThinking', 'thinking']) {
                    if (typeof p[k] === 'boolean') return p[k];
                }
            }
        } catch (e) {}
        return true;
    }
    function getMsgCotText(m) { return !m ? '' : String(m.cot || m.thinking || m.thought || m.reasoning || '').trim(); }

    function getActivePov() {
        try {
            if (window.PhoneChatMe && typeof window.PhoneChatMe.getActiveAccount === 'function') {
                const acc = window.PhoneChatMe.getActiveAccount();
                if (acc && acc.type === 'char' && acc.charId) {
                    const ch = getArchiveChars().find(c => c.id === acc.charId) || null;
                    return { isChar: true, charId: acc.charId, charObj: ch, account: acc };
                }
                return { isChar: false, charId: '', charObj: null, account: acc };
            }
        } catch (e) {}
        return { isChar: false, charId: '', charObj: null, account: null };
    }

    function getUserSelfAccount() {
        try {
            if (window.PhoneChatMe && typeof window.PhoneChatMe.getAccounts === 'function') {
                const list = window.PhoneChatMe.getAccounts() || [];
                const active = window.PhoneChatMe.getActiveAccount();
                if (active && active.type !== 'char') return active;
                return list.find(a => a.type !== 'char') || { id: 'acc_default', name: '我' };
            }
        } catch (e) {}
        return { id: 'acc_default', name: '我' };
    }

    function getCharRemarkForUser(charId) {
        const map = loadJSON(STORAGE_CHAR_REMARKS, {});
        if (map && map[charId]) return map[charId];
        const userAcc = getUserSelfAccount();
        return (userAcc && userAcc.name) || '我';
    }

    function resolveUserAvatarAsync(cb) {
        const acc = getUserSelfAccount();
        if (!acc) { cb(''); return; }
        const cacheKey = (acc.id || 'acc_default') + '|' + (acc.avatarDbKey || '') + '|' + (acc.maskId || '');
        if (userAvatarCache[cacheKey]) { cb(userAvatarCache[cacheKey]); return; }
        const finish = (url) => { if (url) userAvatarCache[cacheKey] = url; cb(url || ''); };
        const tryFallback = () => {
            if (acc.avatar) return finish(acc.avatar);
            const dbKeys = [];
            if (acc.avatarDbKey) dbKeys.push(acc.avatarDbKey);
            if (acc.id) dbKeys.push('chat_me_avatar_' + acc.id);
            if (acc.id === 'acc_default') dbKeys.push('chat_me_avatar');
            const nextKey = (i) => {
                if (i >= dbKeys.length || !window.PhoneDB || typeof window.PhoneDB.get !== 'function') {
                    if (acc.maskId && window.PhoneMask && typeof window.PhoneMask.getMaskAvatar === 'function') {
                        Promise.resolve(window.PhoneMask.getMaskAvatar(acc.maskId)).then(u => finish(u || '')).catch(() => finish(''));
                    } else finish('');
                    return;
                }
                Promise.resolve(window.PhoneDB.get(dbKeys[i])).then(u => u ? finish(u) : nextKey(i + 1)).catch(() => nextKey(i + 1));
            };
            nextKey(0);
        };
        const pov = getActivePov();
        if (!pov.isChar && window.PhoneChatMe && typeof window.PhoneChatMe.getActiveAvatarDataUrl === 'function') {
            Promise.resolve(window.PhoneChatMe.getActiveAvatarDataUrl()).then(u => u ? finish(u) : tryFallback()).catch(tryFallback);
            return;
        }
        tryFallback();
    }

    function hydrateUserAvatars(container) {
        if (!container) return;
        const els = container.querySelectorAll('[data-user-avatar-box]');
        if (!els.length) return;
        resolveUserAvatarAsync(url => {
            if (!url) return;
            els.forEach(el => { el.innerHTML = `<img src="${escapeHtml(url)}" alt="" />`; });
        });
    }

    function getContactIds() {
        const validSet = new Set(getArchiveChars().map(c => c.id));
        const saved = loadJSON(STORAGE_CONTACTS_KEY, []).filter(id => validSet.has(id));
        if (validSet.has(BUILTIN_ID) && !saved.includes(BUILTIN_ID)) {
            saved.unshift(BUILTIN_ID);
            saveJSON(STORAGE_CONTACTS_KEY, saved);
        }
        return saved;
    }

    function getThreads() {
        const archiveChars = getArchiveChars();
        const validSet = new Set(archiveChars.map(c => c.id));
        let list = loadJSON(STORAGE_THREADS_KEY, []).filter(t => t.type === 'dm' ? validSet.has(t.charId) : true);
        if (validSet.has(BUILTIN_ID) && !list.some(t => t.id === 'dm-' + BUILTIN_ID)) {
            const bot = archiveChars.find(c => c.id === BUILTIN_ID);
            list.unshift({
                id: 'dm-' + BUILTIN_ID, type: 'dm', charId: BUILTIN_ID,
                name: getCharDisplayName(bot),
                lastMsg: '你好呀，我是水小九，前端、美化、酒馆和小手机的事都可以问我。',
                lastTime: '在线'
            });
            saveJSON(STORAGE_THREADS_KEY, list);
        }
        return list;
    }

    function getTotalUnreadCount() {
        const pov = getActivePov();
        if (pov.isChar) return 0;
        return getThreads().reduce((sum, t) => {
            if (isThreadHidden(t.id)) return sum;
            return sum + Math.max(0, Number(t.unread) || 0);
        }, 0);
    }

    function syncTopTitle() {
        const titleEl = document.getElementById('ctTitle');
        if (!titleEl) return;
        if (activeTab === 'messages') {
            const unread = getTotalUnreadCount();
            titleEl.textContent = unread > 0 ? `Chats(${unread})` : 'Chats';
        } else if (activeTab === 'contacts') {
            titleEl.textContent = 'Contacts';
        } else if (activeTab === 'moments') {
            titleEl.textContent = 'Discover';
        } else {
            titleEl.textContent = 'Me';
        }
        const chatsTab = document.querySelector('#app-chat .ct-tab-btn[data-tab="messages"]');
        if (chatsTab) {
            const unread = getTotalUnreadCount();
            let badge = chatsTab.querySelector('.ct-tab-badge');
            if (unread > 0) {
                if (!badge) { badge = document.createElement('span'); badge.className = 'ct-tab-badge'; chatsTab.appendChild(badge); }
                badge.textContent = unread > 99 ? '99+' : String(unread);
            } else if (badge) {
                badge.remove();
            }
        }
    }

    function resetToChatsTab() {
        const root = document.getElementById('app-chat');
        if (!root) return;
        activeTab = 'messages';
        searchOpen = false;
        searchKeyword = '';
        const appEl = root.querySelector('.ct-app');
        if (appEl) appEl.classList.remove('is-contacts-tab', 'is-moments-tab', 'is-me-tab');
        root.querySelectorAll('.ct-tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === 'messages'));
        renderActiveTab();
    }

    function watchAppOpen(root) {
        if (!root || root.dataset.openWatchBound === '1') return;
        root.dataset.openWatchBound = '1';
        let wasVisible = isAppVisible();
        const ob = new MutationObserver(() => {
            const nowVisible = isAppVisible();
            if (nowVisible && !wasVisible) {
                openGuardUntil = Date.now() + 380;
                resetToChatsTab();
            } else if (!nowVisible && wasVisible) {
                setTimeout(resetToChatsTab, 220);
            }
            wasVisible = nowVisible;
        });
        ob.observe(root, { attributes: true, attributeFilter: ['class', 'style'] });
    }

    function getCharPovThreads(povCharId) {
        const userName = getCharRemarkForUser(povCharId), dmId = 'dm-' + povCharId;
        const baseDm = getThreads().find(t => t.id === dmId);
        const msgs = getThreadMessages(dmId), last = msgs.length ? msgs[msgs.length - 1] : null;
        const lastText = last ? (last.type === 'voice' ? `[语音 ${last.duration || 1}"]` : (last.text || '')) : ((baseDm && baseDm.lastMsg) || '点击开始聊天');
        const mainUserThread = { id: dmId, type: 'dm-user', charId: povCharId, name: userName, lastMsg: lastText, lastTime: (last && last.time) || (baseDm && baseDm.lastTime) || '' };
        const extra = loadJSON(STORAGE_CHAR_THREADS_PREFIX + povCharId, []);
        return [mainUserThread].concat(Array.isArray(extra) ? extra : []);
    }

    function getThreadMessages(threadId) {
        const msgs = loadJSON(STORAGE_MSGS_PREFIX + threadId, null);
        if (Array.isArray(msgs)) return msgs;
        if (threadId === 'dm-' + BUILTIN_ID) {
            const init = [{ id: 'm-welcome', sender: 'char', charId: BUILTIN_ID, text: '你好呀，我是水小九，前端、美化、酒馆和小手机的事都可以问我。', time: '在线' }];
            saveJSON(STORAGE_MSGS_PREFIX + threadId, init);
            return init;
        }
        return [];
    }
    function saveThreadMessages(threadId, msgs) { saveJSON(STORAGE_MSGS_PREFIX + threadId, msgs); }

    function escapeHtml(str) {
        return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }
    function showToast(msg) {
        const el = document.getElementById('ctToast');
        if (!el) return;
        el.textContent = msg; el.classList.add('show');
        clearTimeout(showToast._timer);
        showToast._timer = setTimeout(() => el.classList.remove('show'), 1800);
    }

    function renderAvatarHtml(charObj, isGroup, cls) {
        const boxCls = cls || 'ct-avatar';
        if (isGroup) {
            return `<div class="${boxCls}"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg></div>`;
        }
        const name = getCharDisplayName(charObj);
        const fallbackChar = (charObj && charObj.id === BUILTIN_ID) ? '九' : name.slice(0, 1);
        const av = getCharAvatar(charObj);
        if (av) return `<div class="${boxCls}"><img src="${escapeHtml(av)}" onerror="this.parentNode.textContent='${escapeHtml(fallbackChar)}'" alt="" /></div>`;
        return `<div class="${boxCls}">${escapeHtml(fallbackChar)}</div>`;
    }
    function renderUserAvatarHtml(displayName, cls) {
        return `<div class="${cls || 'ct-avatar'}" data-user-avatar-box="1">${escapeHtml((displayName || '我').slice(0, 1))}</div>`;
    }

    function resolveRoomRemarkTitle() {
        const pov = getActivePov();
        if (!pov.isChar && currentThreadId && window.PhoneChatDetails && typeof window.PhoneChatDetails.getSettings === 'function') {
            try { const ds = window.PhoneChatDetails.getSettings(currentThreadId); if (ds && ds.remark) return ds.remark; } catch (e) {}
        }
        return currentRoomBaseTitle || '聊天';
    }
    function syncRoomTitle() {
        const titleEl = document.getElementById('ctRoomTitle');
        if (!titleEl) return;
        const pov = getActivePov(), isTyping = !pov.isChar && !!currentThreadId && typingThreads.has(currentThreadId);
        const existingBell = titleEl.querySelector('#ctRoomMuteBell');
        titleEl.classList.toggle('is-typing', isTyping);
        if (isTyping) titleEl.textContent = '对方正在输入中…';
        else { titleEl.textContent = resolveRoomRemarkTitle(); if (existingBell) titleEl.appendChild(existingBell); }
    }
    function setThreadTyping(threadId, isTyping) {
        const tid = threadId || currentThreadId;
        if (!tid) return;
        if (isTyping) typingThreads.add(tid); else typingThreads.delete(tid);
        if (tid === currentThreadId) syncRoomTitle();
    }
    function isThreadTyping(threadId) { const tid = threadId || currentThreadId; return !!tid && typingThreads.has(tid); }

    function scrollRoomToBottom(withImageDelay) {
        const box = document.getElementById('ctRoomMessages');
        if (!box) return;
        const snap = () => { if (box.scrollHeight > 0) box.scrollTop = box.scrollHeight; };
        snap(); requestAnimationFrame(snap);
        if (withImageDelay) { setTimeout(snap, 60); setTimeout(snap, 220); }
    }
    function syncRoomViewport() {
        const room = document.getElementById('ctRoomView'), app = document.querySelector('#app-chat .ct-app'), vv = window.visualViewport;
        if (!room || !app || !vv || !room.classList.contains('open')) return;
        window.scrollTo(0, 0);
        const appRect = app.getBoundingClientRect();
        if (!appRect.height || !app.offsetHeight) return;
        const scale = appRect.height / app.offsetHeight;
        if (window.innerHeight - vv.height > 80) {
            room.style.top = '0px'; room.style.bottom = 'auto';
            room.style.height = Math.max(220, (vv.height - Math.max(0, appRect.top)) / scale) + 'px';
            room.classList.add('is-kb-open'); scrollRoomToBottom(false);
        } else resetRoomViewport();
    }
    function resetRoomViewport() {
        const room = document.getElementById('ctRoomView');
        if (!room) return;
        room.style.top = '0px'; room.style.bottom = '0px'; room.style.height = '';
        room.classList.remove('is-kb-open');
    }
    function syncTopButtonsVisibility() {
        const pov = getActivePov();
        const searchBtn = document.getElementById('ctSearchToggleBtn');
        const plusBtn = document.getElementById('ctPlusBtn');
        if (searchBtn) searchBtn.classList.toggle('is-hidden', activeTab !== 'messages');
        if (plusBtn) plusBtn.classList.toggle('is-hidden', activeTab !== 'messages' || pov.isChar);
        syncTopTitle();
    }

    function bindTactilePress(root) {
        if (!root || root.dataset.tactileBound === '1') return;
        root.dataset.tactileBound = '1';
        const sel = '.ct-title-btn, .ct-glass-circle, .ct-row, .ct-swipe-act, .ct-pin-hero, .ct-pin-item, .ct-tab-btn, .ct-room-icon-btn, .ct-pill-btn, .ct-primary-btn, .ct-modal-close, .ct-cot-pill, .ct-msg-bubble.ct-gift-bubble';
        let pressedEl = null, sx = 0, sy = 0;
        root.addEventListener('touchstart', (e) => {
            const target = e.target.closest(sel);
            if (!target) return;
            pressedEl = target;
            if (e.touches[0]) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }
            target.classList.add('is-pressed');
        }, { passive: true });
        root.addEventListener('touchmove', (e) => {
            if (!pressedEl || !e.touches[0]) return;
            if (Math.hypot(e.touches[0].clientX - sx, e.touches[0].clientY - sy) > 10) { pressedEl.classList.remove('is-pressed'); pressedEl = null; }
        }, { passive: true });
        const clear = () => { if (pressedEl) { pressedEl.classList.remove('is-pressed'); pressedEl = null; } };
        root.addEventListener('touchend', clear, { passive: true });
        root.addEventListener('touchcancel', clear, { passive: true });
    }

    function mount() {
        const root = document.getElementById('app-chat');
        if (!root || root.dataset.mounted === '1') return;
        root.dataset.mounted = '1';
        root.innerHTML = `
            <div class="ct-app">
                <div class="ct-topbar">
                    <div class="ct-topbar-left">
                        <button type="button" class="ct-title-btn" id="ctTitle" data-close-app aria-label="返回桌面">Chats</button>
                    </div>
                    <div class="ct-topbar-right">
                        <button type="button" class="ct-glass-circle" id="ctSearchToggleBtn" aria-label="搜索聊天">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><line x1="20" y1="20" x2="16.1" y2="16.1"/></svg>
                        </button>
                        <div class="ct-glass-circle" id="ctPlusBtn" aria-label="更多操作">
                            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                            <select class="ct-native-select-cover" id="ctPlusNativeSelect" aria-label="更多操作">
                                <option value="" selected disabled>选择操作</option>
                                <option value="add">添加联系人</option>
                                <option value="group">发起群聊</option>
                            </select>
                        </div>
                    </div>
                </div>
                <div class="ct-scroll" id="ctMainScroll"></div>
                <div class="ct-bottom-bar">
                    <button class="ct-tab-btn active" data-tab="messages">Chats</button>
                    <button class="ct-tab-btn" data-tab="contacts">Contacts</button>
                    <button class="ct-tab-btn" data-tab="moments">Discover</button>
                    <button class="ct-tab-btn" data-tab="me">Me</button>
                </div>
                <div class="ct-room" id="ctRoomView">
                    <div class="ct-room-head">
                        <button class="ct-glass-circle" id="ctRoomBackBtn" aria-label="返回"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg></button>
                        <div class="ct-room-title" id="ctRoomTitle"></div>
                        <button class="ct-glass-circle" id="ctRoomMoreBtn" aria-label="聊天设置"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></svg></button>
                    </div>
                    <div class="ct-room-messages" id="ctRoomMessages"></div>
                    <div class="ct-room-footer" id="ctRoomFooter">
                        <div class="ct-room-input-bar">
                            <button class="ct-room-icon-btn" id="ctRoomPlusBtn" aria-label="更多"><svg width="28" height="28" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="14" cy="14" r="11.5"/><line x1="14" y1="9" x2="14" y2="19"/><line x1="9" y1="14" x2="19" y2="14"/></svg></button>
                            <input class="ct-room-input" id="ctRoomInput" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="可按住 转文字" />
                            <button class="ct-hold-talk-btn" id="ctHoldTalkBtn">按住 说话</button>
                            <button class="ct-room-icon-btn" id="ctRoomVoiceBtn" aria-label="切换语音">${SVG_VOICE_CIRCLE}</button>
                            <button class="ct-room-icon-btn" id="ctRoomEmojiBtn" aria-label="表情">${SVG_EMOJI_CIRCLE}</button>
                            <button class="ct-room-icon-btn" id="ctRoomSendBtn" aria-label="发送"><svg width="28" height="28" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="14" cy="14" r="11.5"/><line x1="14" y1="19" x2="14" y2="9.5"/><polyline points="9.8 13.5 14 9.3 18.2 13.5"/></svg></button>
                        </div>
                        <div class="ct-quote-bar" id="ctQuoteBar"><div class="ct-quote-bar-text" id="ctQuoteBarText"></div><button class="ct-quote-bar-close" id="ctQuoteBarClose" aria-label="取消引用">×</button></div>
                    </div>
                    <div class="ct-voice-overlay" id="ctVoiceOverlay">
                        <div class="ct-vo-center"><div class="ct-vo-bubble" id="ctVoBubble"></div><div class="ct-vo-hint" id="ctVoHint"></div></div>
                        <div class="ct-vo-bottom"><div class="ct-vo-actions"><div class="ct-vo-pill left" id="ctVoCancelBtn">取消</div><div class="ct-vo-pill right" id="ctVoAltBtn"></div></div><div class="ct-vo-dome"></div></div>
                    </div>
                </div>
                <div class="ct-modal-mask" id="ctAddContactModal"><div class="ct-modal"><div class="ct-modal-head"><div class="ct-modal-title">添加联系人</div><button class="ct-modal-close" data-close-modal="ctAddContactModal">×</button></div><input class="ct-modal-input" id="ctAddSearchInput" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="搜索档案里的角色名字..." /><div class="ct-modal-list" id="ctAddContactList"></div></div></div>
                <div class="ct-modal-mask" id="ctGroupModal"><div class="ct-modal"><div class="ct-modal-head"><div class="ct-modal-title">发起群聊</div><button class="ct-modal-close" data-close-modal="ctGroupModal">×</button></div><input class="ct-modal-input" id="ctGroupNameInput" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="群聊名称（选填）" /><input class="ct-modal-input" id="ctGroupSearchInput" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="搜索要拉进群的角色..." /><div class="ct-modal-list" id="ctGroupPickList"></div><button class="ct-primary-btn" id="ctCreateGroupBtn">发起群聊</button></div></div>
                <div class="ct-modal-mask" id="ctProfileModal"><div class="ct-modal"><div class="ct-modal-head"><div class="ct-modal-title">详细资料</div><button class="ct-modal-close" data-close-modal="ctProfileModal">×</button></div><div id="ctProfileContent"></div></div></div>
                <div class="ct-modal-mask" id="ctThreadActionModal"><div class="ct-modal"><div class="ct-modal-head"><div class="ct-modal-title" id="ctThreadActionTitle">聊天操作</div><button class="ct-modal-close" data-close-modal="ctThreadActionModal">×</button></div><div id="ctThreadActionBody"></div></div></div>
                <div class="ct-toast" id="ctToast"></div>
            </div>`;
        bindTactilePress(root); bindEvents(); watchAppOpen(root); renderActiveTab();
    }

    function setVoiceMode(enabled) {
        isVoiceMode = !!enabled;
        const footer = document.getElementById('ctRoomFooter'), btn = document.getElementById('ctRoomVoiceBtn'), inp = document.getElementById('ctRoomInput');
        if (footer) footer.classList.toggle('is-voice-mode', isVoiceMode);
        if (btn) btn.innerHTML = isVoiceMode ? SVG_KEYBOARD_CIRCLE : SVG_VOICE_CIRCLE;
        if (isVoiceMode && inp) inp.blur();
    }

    function renderQuoteBar() {
        const bar = document.getElementById('ctQuoteBar'), txt = document.getElementById('ctQuoteBarText');
        if (!bar || !txt) return;
        if (!pendingQuote) { bar.classList.remove('show'); txt.textContent = ''; return; }
        txt.textContent = `${pendingQuote.senderName}：${pendingQuote.text}`;
        bar.classList.add('show');
    }

    function updateOverlayUI() {
        const bubble = document.getElementById('ctVoBubble'), hint = document.getElementById('ctVoHint'), cancelBtn = document.getElementById('ctVoCancelBtn'), altBtn = document.getElementById('ctVoAltBtn');
        if (!bubble || !hint || !cancelBtn || !altBtn) return;
        const isCancel = holdState.zone === 'cancel', isAlt = holdState.zone === 'alt';
        cancelBtn.classList.toggle('active', isCancel); altBtn.classList.toggle('active', isAlt); bubble.classList.toggle('is-cancel', isCancel);
        if (holdState.mode === 'voice' && !isAlt) {
            bubble.classList.add('is-voice');
            bubble.innerHTML = '<div class="ct-vo-waves"><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span></div>';
            hint.textContent = isCancel ? '松手 取消发送' : '松手 发语音';
        } else {
            bubble.classList.remove('is-voice'); bubble.textContent = holdState.transcript || '正在聆听...';
            hint.textContent = isCancel ? '松手 取消' : ((isAlt && holdState.mode === 'dictate') ? '松手 编辑文字' : '松手 发送');
        }
    }

    function stopAllMedia() {
        if (holdState.recognition) { try { holdState.recognition.abort(); } catch (e) { try { holdState.recognition.stop(); } catch (e2) {} } holdState.recognition = null; }
        if (holdState.stream) { holdState.stream.getTracks().forEach(t => { try { t.stop(); } catch (e) {} }); holdState.stream = null; }
    }

    function startSpeechRecognition() {
        const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRec || holdState.recognition) return;
        const launch = () => {
            if (!holdState.active) return;
            try {
                const rec = new SpeechRec();
                rec.lang = 'zh-CN'; rec.interimResults = true; rec.continuous = false; rec.maxAlternatives = 1;
                rec.onresult = (event) => {
                    let interim = '', sessionFinal = '';
                    for (let i = 0; i < event.results.length; i++) {
                        if (event.results[i].isFinal) sessionFinal += event.results[i][0].transcript;
                        else interim += event.results[i][0].transcript;
                    }
                    if (sessionFinal) holdState.finalTranscript = (holdState.finalTranscript + sessionFinal).trim();
                    holdState.transcript = (holdState.finalTranscript + interim).trim();
                    if (holdState.active) updateOverlayUI();
                };
                rec.onerror = () => {};
                rec.onend = () => {
                    if (holdState.active) setTimeout(launch, 60);
                    else if (holdState.onRecEnd) { const cb = holdState.onRecEnd; holdState.onRecEnd = null; cb(); }
                };
                holdState.recognition = rec; rec.start();
            } catch (e) {}
        };
        launch();
    }

    async function startAudioRecorder() {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            if (!holdState.active) { stream.getTracks().forEach(t => t.stop()); return; }
            holdState.stream = stream; holdState.chunks = [];
            if (window.MediaRecorder) {
                const recorder = new MediaRecorder(stream);
                recorder.ondataavailable = (e) => { if (e.data && e.data.size > 0) holdState.chunks.push(e.data); };
                recorder.start(100); holdState.recorder = recorder;
            }
        } catch (e) {}
    }

    function startHoldOverlay(mode) {
        if (holdState.active) return;
        holdState.active = true; holdState.mode = mode; holdState.zone = 'send'; holdState.startTime = Date.now();
        holdState.finalTranscript = ''; holdState.transcript = ''; holdState.recognition = null; holdState.onRecEnd = null;
        holdState.recorder = null; holdState.stream = null; holdState.chunks = [];
        document.getElementById('ctVoAltBtn').textContent = mode === 'voice' ? '滑到这里 转文字' : '编辑';
        updateOverlayUI(); document.getElementById('ctVoiceOverlay').classList.add('open');
        if (mode === 'dictate') startSpeechRecognition(); else startAudioRecorder();
    }

    function moveHoldOverlay(clientX, clientY) {
        if (!holdState.active) return;
        const cancelEl = document.getElementById('ctVoCancelBtn'), altEl = document.getElementById('ctVoAltBtn');
        if (!cancelEl || !altEl) return;
        const cRect = cancelEl.getBoundingClientRect(), aRect = altEl.getBoundingClientRect();
        let nextZone = 'send';
        if (clientY >= cRect.top - 24 && clientX <= cRect.right + 12) nextZone = 'cancel';
        else if (clientY >= aRect.top - 24 && clientX >= aRect.left - 12) nextZone = 'alt';
        if (nextZone !== holdState.zone) {
            holdState.zone = nextZone;
            if (holdState.mode === 'voice' && nextZone === 'alt' && !holdState.recognition) {
                if (holdState.recorder && holdState.recorder.state !== 'inactive') { try { holdState.recorder.stop(); } catch (e) {} }
                if (holdState.stream) { holdState.stream.getTracks().forEach(t => { try { t.stop(); } catch (e) {} }); holdState.stream = null; }
                startSpeechRecognition();
            }
            updateOverlayUI();
        }
    }

    function finishHoldOverlay() {
        if (!holdState.active) return;
        holdState.active = false;
        const mode = holdState.mode, zone = holdState.zone, durationSec = Math.max(1, Math.round((Date.now() - holdState.startTime) / 1000));
        const overlay = document.getElementById('ctVoiceOverlay'); if (overlay) overlay.classList.remove('open');
        const holdBtn = document.getElementById('ctHoldTalkBtn'); if (holdBtn) holdBtn.classList.remove('pressing');
        const needTranscript = (mode === 'dictate' && zone !== 'cancel') || (mode === 'voice' && zone === 'alt');

        const waitRecEnd = () => new Promise((resolve) => {
            if (!holdState.recognition) return resolve();
            if (!needTranscript) { try { holdState.recognition.abort(); } catch (e) {} holdState.recognition = null; return resolve(); }
            let done = false;
            const finish = () => { if (done) return; done = true; if (holdState.recognition) { try { holdState.recognition.abort(); } catch (e) {} holdState.recognition = null; } resolve(); };
            holdState.onRecEnd = finish;
            try { holdState.recognition.stop(); } catch (e) { finish(); }
            setTimeout(finish, 240);
        });

        const finalizeAudio = () => new Promise((resolve) => {
            if (!holdState.recorder || holdState.recorder.state === 'inactive') {
                if (holdState.stream) { holdState.stream.getTracks().forEach(t => { try { t.stop(); } catch (e) {} }); holdState.stream = null; }
                return resolve('');
            }
            let finished = false;
            const cleanup = () => { if (holdState.stream) { holdState.stream.getTracks().forEach(t => { try { t.stop(); } catch (e) {} }); holdState.stream = null; } };
            holdState.recorder.onstop = () => {
                if (finished) return; finished = true; cleanup();
                if (zone !== 'send' || !holdState.chunks.length) return resolve('');
                const rd = new FileReader();
                rd.onloadend = () => resolve(typeof rd.result === 'string' ? rd.result : '');
                rd.readAsDataURL(new Blob(holdState.chunks, { type: holdState.recorder.mimeType || 'audio/mp4' }));
            };
            try { holdState.recorder.stop(); } catch (e) { cleanup(); resolve(''); }
            setTimeout(() => { cleanup(); if (!finished) { finished = true; resolve(''); } }, 320);
        });

        Promise.all([waitRecEnd(), finalizeAudio()]).then(([, audioData]) => {
            stopAllMedia();
            if (zone === 'cancel') return;
            const transcript = holdState.transcript.trim();
            if (mode === 'dictate') {
                if (!transcript) return;
                if (zone === 'alt') { const inp = document.getElementById('ctRoomInput'); if (inp) { inp.value = (inp.value ? inp.value + ' ' : '') + transcript; inp.focus(); } }
                else sendTextMessage(transcript);
                return;
            }
            if (zone === 'alt') { if (transcript) sendTextMessage(transcript); }
            else sendVoiceMessage(durationSec, audioData, transcript);
        });
    }

    function bindEvents() {
        const root = document.getElementById('app-chat');
        const bottomBar = root.querySelector('.ct-bottom-bar');
        if (bottomBar) {
            bottomBar.addEventListener('click', (e) => {
                if (!isAppVisible() || Date.now() < openGuardUntil) {
                    e.preventDefault();
                    e.stopImmediatePropagation();
                }
            }, true);
        }
        root.querySelectorAll('.ct-tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                if (!isAppVisible() || Date.now() < openGuardUntil) {
                    e.preventDefault();
                    e.stopImmediatePropagation();
                    return;
                }
                activeTab = btn.dataset.tab;
                if (activeTab !== 'messages') { searchOpen = false; searchKeyword = ''; }
                root.querySelectorAll('.ct-tab-btn').forEach(b => b.classList.toggle('active', b === btn));
                syncTopButtonsVisibility(); renderActiveTab();
            });
        });

        const searchToggleBtn = document.getElementById('ctSearchToggleBtn');
        if (searchToggleBtn) {
            searchToggleBtn.addEventListener('click', () => {
                searchOpen = !searchOpen;
                if (!searchOpen) searchKeyword = '';
                renderMessagesTab();
                if (searchOpen) {
                    const inp = document.getElementById('ctThreadSearch');
                    if (inp) setTimeout(() => inp.focus(), 40);
                }
            });
        }

        const plusSel = document.getElementById('ctPlusNativeSelect');
        if (plusSel) {
            plusSel.addEventListener('change', () => {
                const v = plusSel.value;
                plusSel.value = '';
                if (v === 'add') {
                    modalSearchKeyword = ''; document.getElementById('ctAddSearchInput').value = '';
                    renderAddContactModal(); document.getElementById('ctAddContactModal').classList.add('open');
                } else if (v === 'group') {
                    modalSearchKeyword = ''; groupSelectedIds = [];
                    document.getElementById('ctGroupNameInput').value = ''; document.getElementById('ctGroupSearchInput').value = '';
                    renderGroupPickModal(); document.getElementById('ctGroupModal').classList.add('open');
                }
            });
        }

        root.querySelectorAll('[data-close-modal]').forEach(btn => {
            btn.addEventListener('click', () => { document.getElementById(btn.dataset.closeModal).classList.remove('open'); });
        });
        document.getElementById('ctAddSearchInput').addEventListener('input', (e) => { modalSearchKeyword = e.target.value.trim().toLowerCase(); renderAddContactModal(); });
        document.getElementById('ctGroupSearchInput').addEventListener('input', (e) => { modalSearchKeyword = e.target.value.trim().toLowerCase(); renderGroupPickModal(); });
        document.getElementById('ctCreateGroupBtn').addEventListener('click', createGroupChat);
        document.getElementById('ctRoomBackBtn').addEventListener('click', () => {
            const inp = document.getElementById('ctRoomInput'); if (inp) inp.blur();
            stopPlayingVoiceUI(); resetRoomViewport(); pendingQuote = null; expandedCotIds.clear(); renderQuoteBar();
            document.getElementById('ctRoomView').classList.remove('open');
            currentThreadId = null; currentRoomBaseTitle = '';
            window.dispatchEvent(new CustomEvent('phone:chat-room-closed'));
            renderMessagesTab();
        });

        const roomMsgs = document.getElementById('ctRoomMessages');
        roomMsgs.addEventListener('scroll', () => {
            if (!currentThreadId || roomMsgs.scrollTop > 24) return;
            const total = getThreadMessages(currentThreadId).length;
            if (visibleMsgLimit >= total) return;
            const prevH = roomMsgs.scrollHeight;
            visibleMsgLimit += 30;
            renderRoomMessages(true);
            roomMsgs.scrollTop = Math.max(0, roomMsgs.scrollHeight - prevH);
        }, { passive: true });

        const roomInput = document.getElementById('ctRoomInput');
        document.getElementById('ctRoomMoreBtn').addEventListener('click', () => showToast('聊天详情待接入'));
        document.getElementById('ctRoomSendBtn').addEventListener('click', handleSendButtonClick);
        document.getElementById('ctRoomPlusBtn').addEventListener('click', () => showToast('更多功能待接入'));
        document.getElementById('ctRoomEmojiBtn').addEventListener('click', () => showToast('表情面板待接入'));
        document.getElementById('ctRoomVoiceBtn').addEventListener('click', () => setVoiceMode(!isVoiceMode));
        document.getElementById('ctQuoteBarClose').addEventListener('click', () => { pendingQuote = null; renderQuoteBar(); });
        roomInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); sendRoomMessageOnly(); } });
        roomInput.addEventListener('focus', () => { setTimeout(syncRoomViewport, 60); setTimeout(syncRoomViewport, 300); });
        roomInput.addEventListener('blur', () => { setTimeout(syncRoomViewport, 80); });

        let dictateTimer = null, dictateTriggered = false, inputTouchMoved = false, ix = 0, iy = 0;
        roomInput.addEventListener('touchstart', (e) => {
            if (roomInput.value.trim().length > 0) return;
            if (e.cancelable) e.preventDefault();
            dictateTriggered = false; inputTouchMoved = false;
            if (e.touches[0]) { ix = e.touches[0].clientX; iy = e.touches[0].clientY; }
            clearTimeout(dictateTimer);
            dictateTimer = setTimeout(() => { dictateTriggered = true; roomInput.blur(); startHoldOverlay('dictate'); }, 240);
        }, { passive: false });
        roomInput.addEventListener('touchmove', (e) => {
            if (holdState.active || !e.touches[0]) return;
            if (Math.hypot(e.touches[0].clientX - ix, e.touches[0].clientY - iy) > 12) { inputTouchMoved = true; clearTimeout(dictateTimer); }
        }, { passive: true });
        roomInput.addEventListener('touchend', (e) => {
            if (roomInput.value.trim().length > 0 && !dictateTriggered) return;
            clearTimeout(dictateTimer);
            if (dictateTriggered && holdState.active) { if (e.cancelable) e.preventDefault(); finishHoldOverlay(); dictateTriggered = false; return; }
            if (!dictateTriggered && !inputTouchMoved) roomInput.focus();
            dictateTriggered = false;
        });
        roomInput.addEventListener('touchcancel', () => { clearTimeout(dictateTimer); dictateTriggered = false; if (holdState.active) finishHoldOverlay(); });

        const holdBtn = document.getElementById('ctHoldTalkBtn');
        holdBtn.addEventListener('touchstart', (e) => { e.preventDefault(); holdBtn.classList.add('pressing'); startHoldOverlay('voice'); });
        holdBtn.addEventListener('mousedown', (e) => { e.preventDefault(); holdBtn.classList.add('pressing'); startHoldOverlay('voice'); });
        window.addEventListener('touchmove', (e) => { if (holdState.active && e.touches[0]) moveHoldOverlay(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
        window.addEventListener('touchend', () => { clearTimeout(dictateTimer); if (holdState.active) finishHoldOverlay(); });
        window.addEventListener('touchcancel', () => { clearTimeout(dictateTimer); if (holdState.active) finishHoldOverlay(); });
        window.addEventListener('mousemove', (e) => { if (holdState.active) moveHoldOverlay(e.clientX, e.clientY); });
        window.addEventListener('mouseup', () => { if (holdState.active) finishHoldOverlay(); });
        if (window.visualViewport) { window.visualViewport.addEventListener('resize', syncRoomViewport); window.visualViewport.addEventListener('scroll', syncRoomViewport); }
        window.addEventListener('phone-archive-updated', () => renderActiveTab());
        window.addEventListener('phone-mask-updated', () => { userAvatarCache = {}; if (currentThreadId) renderRoomMessages(); });
        window.addEventListener('phone:chat-typing', (e) => { const d = (e && e.detail) || {}; setThreadTyping(d.threadId || currentThreadId, !!d.typing); });
        window.addEventListener('phone:chat-account-changed', () => {
            userAvatarCache = {}; expandedCotIds.clear();
            const room = document.getElementById('ctRoomView');
            if (room && room.classList.contains('open')) {
                room.classList.remove('open'); currentThreadId = null; currentRoomBaseTitle = '';
                window.dispatchEvent(new CustomEvent('phone:chat-room-closed'));
            }
            syncTopButtonsVisibility(); if (activeTab !== 'me') renderActiveTab();
        });
    }

    function openThreadActionModal(threadId, displayName) {
        const modal = document.getElementById('ctThreadActionModal'), title = document.getElementById('ctThreadActionTitle'), body = document.getElementById('ctThreadActionBody');
        if (!modal || !title || !body) return;
        const pinned = isThreadPinned(threadId);
        const curThread = getThreads().find(t => t.id === threadId);
        const isUnread = !!(curThread && Number(curThread.unread) > 0);
        title.textContent = displayName || '聊天操作';
        body.innerHTML = `<button type="button" class="ct-primary-btn" id="ctActPinBtn">${pinned ? '取消置顶' : '置顶聊天'}</button><button type="button" class="ct-primary-btn ct-btn-soft" id="ctActUnreadBtn">${isUnread ? '标为已读' : '标为未读'}</button><button type="button" class="ct-primary-btn ct-btn-soft" id="ctActHideBtn">不显示该聊天</button><button type="button" class="ct-primary-btn ct-btn-soft" id="ctActDelBtn">删除聊天</button>`;
        body.querySelector('#ctActPinBtn').addEventListener('click', () => { modal.classList.remove('open'); toggleThreadPin(threadId); });
        body.querySelector('#ctActUnreadBtn').addEventListener('click', () => { modal.classList.remove('open'); toggleThreadUnread(threadId); });
        body.querySelector('#ctActHideBtn').addEventListener('click', () => { modal.classList.remove('open'); hideThread(threadId); });
        body.querySelector('#ctActDelBtn').addEventListener('click', () => { modal.classList.remove('open'); openDeleteConfirmModal(threadId, displayName); });
        modal.classList.add('open');
    }

    function openDeleteConfirmModal(threadId, displayName) {
        const modal = document.getElementById('ctThreadActionModal'), title = document.getElementById('ctThreadActionTitle'), body = document.getElementById('ctThreadActionBody');
        if (!modal || !title || !body) return;
        title.textContent = '删除聊天';
        body.innerHTML = `<div class="ct-modal-desc">确定删除与「${escapeHtml(displayName || '对方')}」的聊天并清空记录吗？</div><button type="button" class="ct-primary-btn" id="ctActConfirmDelBtn">确认删除</button><button type="button" class="ct-primary-btn ct-btn-soft" id="ctActCancelDelBtn">取消</button>`;
        body.querySelector('#ctActConfirmDelBtn').addEventListener('click', () => { modal.classList.remove('open'); deleteThreadConfirmed(threadId); });
        body.querySelector('#ctActCancelDelBtn').addEventListener('click', () => modal.classList.remove('open'));
        modal.classList.add('open');
    }

    function closeSwipeRow(row) {
        const target = row || openSwipeRow;
        if (!target) return;
        const content = target.querySelector('.ct-swipe-content');
        if (content) {
            content.style.transition = 'transform 0.22s cubic-bezier(0.32, 0.72, 0, 1)';
            content.style.transform = 'translate3d(0, 0, 0)';
        }
        target.classList.remove('is-swiped');
        if (openSwipeRow === target) openSwipeRow = null;
    }

    function bindPinnedCardInteractions(el, tid, name) {
        if (!el) return;
        let timer = null, longFired = false, sx = 0, sy = 0;
        el.addEventListener('touchstart', (e) => {
            longFired = false;
            if (e.touches && e.touches[0]) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }
            clearTimeout(timer);
            timer = setTimeout(() => { longFired = true; openThreadActionModal(tid, name); }, 460);
        }, { passive: true });
        el.addEventListener('touchmove', (e) => { if (e.touches && e.touches[0] && Math.hypot(e.touches[0].clientX - sx, e.touches[0].clientY - sy) > 10) clearTimeout(timer); }, { passive: true });
        el.addEventListener('touchend', () => clearTimeout(timer), { passive: true });
        el.addEventListener('touchcancel', () => clearTimeout(timer), { passive: true });
        el.addEventListener('contextmenu', (e) => { e.preventDefault(); openThreadActionModal(tid, name); });
        el.addEventListener('click', () => { if (longFired) { longFired = false; return; } openChatRoom(tid); });
    }

    function bindSwipeRowInteractions(row, tid, name) {
        const content = row.querySelector('.ct-swipe-content');
        if (!content) return;
        let sx = 0, sy = 0, startX = 0, currentX = 0, lock = '', moved = false;

        content.addEventListener('touchstart', (e) => {
            if (!e.touches[0]) return;
            if (openSwipeRow && openSwipeRow !== row) closeSwipeRow(openSwipeRow);
            sx = e.touches[0].clientX; sy = e.touches[0].clientY;
            startX = row.classList.contains('is-swiped') ? -SWIPE_WIDTH : 0;
            currentX = startX; lock = ''; moved = false;
        }, { passive: true });

        content.addEventListener('touchmove', (e) => {
            if (!e.touches[0]) return;
            const dx = e.touches[0].clientX - sx, dy = e.touches[0].clientY - sy;
            if (!lock) {
                if (Math.abs(dy) > 8 && Math.abs(dy) >= Math.abs(dx)) { lock = 'y'; return; }
                if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 1.15) {
                    lock = 'x';
                    content.style.transition = 'none';
                } else return;
            }
            if (lock !== 'x') return;
            if (e.cancelable) e.preventDefault();
            moved = true;
            currentX = Math.max(-SWIPE_WIDTH, Math.min(0, startX + dx));
            content.style.transform = `translate3d(${currentX}px, 0, 0)`;
        }, { passive: false });

        const finishSwipe = () => {
            if (lock !== 'x') return;
            content.style.transition = 'transform 0.22s cubic-bezier(0.32, 0.72, 0, 1)';
            if (currentX < -64) {
                content.style.transform = `translate3d(${-SWIPE_WIDTH}px, 0, 0)`;
                row.classList.add('is-swiped');
                openSwipeRow = row;
            } else {
                content.style.transform = 'translate3d(0, 0, 0)';
                row.classList.remove('is-swiped');
                if (openSwipeRow === row) openSwipeRow = null;
            }
            lock = '';
        };
        content.addEventListener('touchend', finishSwipe, { passive: true });
        content.addEventListener('touchcancel', finishSwipe, { passive: true });

        content.addEventListener('click', () => {
            if (moved) { moved = false; return; }
            if (openSwipeRow) { closeSwipeRow(openSwipeRow); return; }
            openChatRoom(tid);
        });

        row.querySelectorAll('.ct-swipe-act').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                closeSwipeRow(row);
                const act = btn.dataset.act;
                if (act === 'pin') toggleThreadPin(tid);
                else if (act === 'unread') toggleThreadUnread(tid);
                else if (act === 'hide') hideThread(tid);
                else if (act === 'delete') openDeleteConfirmModal(tid, name);
            });
        });
    }

    function renderActiveTab() {
        syncTopButtonsVisibility();
        const scroll = document.getElementById('ctMainScroll');
        if (scroll) scroll.classList.toggle('is-gray', activeTab === 'moments' || activeTab === 'me');
        if (activeTab === 'messages') renderMessagesTab();
        else if (activeTab === 'contacts') renderContactsTab();
        else if (activeTab === 'moments') renderMomentsTab();
        else renderMeTab();
    }

    function renderMessagesListBody(container) {
        if (!container) return;
        openSwipeRow = null;
        const pov = getActivePov(), chars = getArchiveChars(), settingsMap = getThreadSettingsMap();
        let threads = pov.isChar ? getCharPovThreads(pov.charId) : getThreads().filter(t => !isThreadHidden(t.id));
        const getMeta = (t) => {
            const isGroup = t.type === 'group', isUserTarget = t.type === 'dm-user';
            const charObj = (!isGroup && !isUserTarget) ? chars.find(c => c.id === t.charId) : null;
            const remark = !pov.isChar && settingsMap[t.id] && settingsMap[t.id].remark ? settingsMap[t.id].remark : '';
            const baseName = isUserTarget ? (t.name || '我') : (charObj ? getCharDisplayName(charObj) : (t.name || '未命名聊天'));
            const displayName = remark || baseName;
            return { isGroup, isUserTarget, charObj, displayName };
        };

        threads = threads.filter(t => !searchKeyword || getMeta(t).displayName.toLowerCase().includes(searchKeyword));
        const pinnedList = [], normalList = [];
        threads.forEach(t => { if (isThreadPinned(t.id)) pinnedList.push(t); else normalList.push(t); });
        pinnedList.sort((a, b) => getThreadPinnedAt(a.id) - getThreadPinnedAt(b.id));

        let pinnedHtml = '';
        if (pinnedList.length === 1) {
            const t = pinnedList[0], m = getMeta(t);
            const av = m.isUserTarget ? renderUserAvatarHtml(m.displayName, 'ct-pin-hero-ava') : renderAvatarHtml(m.charObj, m.isGroup, 'ct-pin-hero-ava');
            pinnedHtml = `<div class="ct-pin-hero" data-pinned-id="${escapeHtml(t.id)}" data-thread-id="${escapeHtml(t.id)}" data-thread-name="${escapeHtml(m.displayName)}"><div class="ct-pin-bubble">${escapeHtml(t.lastMsg || '点击开始聊天')}</div>${av}<div class="ct-pin-hero-name">${escapeHtml(m.displayName)}</div></div>`;
        } else if (pinnedList.length >= 2) {
            pinnedHtml = '<div class="ct-pin-strip">' + pinnedList.map(t => {
                const m = getMeta(t);
                const av = m.isUserTarget ? renderUserAvatarHtml(m.displayName, 'ct-pin-item-ava') : renderAvatarHtml(m.charObj, m.isGroup, 'ct-pin-item-ava');
                return `<div class="ct-pin-item" data-pinned-id="${escapeHtml(t.id)}" data-thread-id="${escapeHtml(t.id)}" data-thread-name="${escapeHtml(m.displayName)}"><div class="ct-pin-mini-bubble">${escapeHtml(t.lastMsg || '...')}</div>${av}<div class="ct-pin-item-name">${escapeHtml(m.displayName)}</div></div>`;
            }).join('') + '</div>';
        }

        let listHtml = '';
        if (threads.length === 0) {
            listHtml = pov.isChar ? '<div class="ct-empty">暂无聊天记录</div>' : '<div class="ct-empty">还没有匹配的聊天<br>点右上角 <b>+</b> 添加联系人或发起群聊</div>';
        } else if (normalList.length > 0) {
            listHtml = '<div class="ct-flat-list">' + normalList.map(t => {
                const m = getMeta(t);
                const av = m.isUserTarget ? renderUserAvatarHtml(m.displayName) : renderAvatarHtml(m.charObj, m.isGroup);
                const unread = Math.max(0, Number(t.unread) || 0);
                const unreadHtml = unread > 0 ? `<span class="ct-row-unread">${unread > 99 ? '99+' : unread}</span>` : '';
                const unreadLabel = unread > 0 ? '已读' : '未读';
                return `<div class="ct-swipe-row" data-thread-id="${escapeHtml(t.id)}" data-thread-name="${escapeHtml(m.displayName)}"><div class="ct-swipe-actions"><button type="button" class="ct-swipe-act is-pin" data-act="pin">置顶</button><button type="button" class="ct-swipe-act is-unread" data-act="unread">${unreadLabel}</button><button type="button" class="ct-swipe-act is-hide" data-act="hide">不显示</button><button type="button" class="ct-swipe-act is-del" data-act="delete">删除</button></div><div class="ct-row ct-thread-row ct-swipe-content" data-thread-id="${escapeHtml(t.id)}">${av}<div class="ct-row-main"><div class="ct-row-top"><div class="ct-row-name">${escapeHtml(m.displayName)}</div><div class="ct-row-time">${escapeHtml(t.lastTime || '')}</div></div><div class="ct-row-bottom"><div class="ct-row-sub">${escapeHtml(t.lastMsg || '点击开始聊天')}</div>${unreadHtml}</div></div></div></div>`;
            }).join('') + '</div>';
        }

        container.innerHTML = `${pinnedHtml}${listHtml}`;
        hydrateUserAvatars(container);
        container.querySelectorAll('[data-pinned-id]').forEach(el => bindPinnedCardInteractions(el, el.dataset.pinnedId, el.dataset.threadName));
        container.querySelectorAll('.ct-swipe-row').forEach(row => bindSwipeRowInteractions(row, row.dataset.threadId, row.dataset.threadName));
        syncTopTitle();
    }

    function renderMessagesTab() {
        const scroll = document.getElementById('ctMainScroll');
        if (!scroll) return;
        const searchBarHtml = searchOpen
            ? `<div class="ct-search-bar is-inline-open"><div class="ct-search-wrap"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg><input class="ct-search-input" id="ctThreadSearch" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="搜索聊天" value="${escapeHtml(searchKeyword)}" /></div><button type="button" class="ct-search-cancel" id="ctSearchCancelBtn">取消</button></div>`
            : '';
        scroll.innerHTML = `${searchBarHtml}<div id="ctMsgListBody"></div>`;
        const body = document.getElementById('ctMsgListBody');
        renderMessagesListBody(body);

        if (searchOpen) {
            const input = document.getElementById('ctThreadSearch');
            const cancelBtn = document.getElementById('ctSearchCancelBtn');
            if (input) {
                input.addEventListener('input', (e) => {
                    searchKeyword = e.target.value.trim().toLowerCase();
                    renderMessagesListBody(document.getElementById('ctMsgListBody'));
                });
            }
            if (cancelBtn) {
                cancelBtn.addEventListener('click', () => {
                    searchOpen = false; searchKeyword = '';
                    renderMessagesTab();
                });
            }
        }
    }

    function openChatRoom(threadId) {
        unhideThread(threadId);
        const pov = getActivePov();
        if (!pov.isChar) {
            const list = getThreads();
            const idx = list.findIndex(item => item.id === threadId);
            if (idx !== -1 && list[idx].unread) {
                list[idx].unread = 0;
                saveJSON(STORAGE_THREADS_KEY, list);
                syncTopTitle();
            }
        }
        const threads = pov.isChar ? getCharPovThreads(pov.charId) : getThreads();
        const t = threads.find(item => item.id === threadId);
        if (!t) return;
        currentThreadId = threadId; visibleMsgLimit = 50; pendingQuote = null; expandedCotIds.clear(); userAvatarCache = {}; renderQuoteBar();
        const charObj = t.type === 'dm' ? getArchiveChars().find(c => c.id === t.charId) : null;
        currentRoomBaseTitle = t.type === 'dm-user' ? (t.name || '我') : (charObj ? getCharDisplayName(charObj) : (t.name || '聊天'));
        syncRoomTitle();
        const moreBtn = document.getElementById('ctRoomMoreBtn');
        if (moreBtn) moreBtn.style.visibility = pov.isChar ? 'hidden' : '';
        resetRoomViewport(); document.getElementById('ctRoomView').classList.add('open');
        renderRoomMessages(); syncRoomViewport(); scrollRoomToBottom(true);
        window.dispatchEvent(new CustomEvent('phone:chat-room-opened', { detail: { threadId } }));
    }

    function stopPlayingVoiceUI() {
        clearTimeout(playAnimTimer);
        if (currentPlayingAudio) { currentPlayingAudio.pause(); currentPlayingAudio = null; }
        document.querySelectorAll('.ct-msg-bubble.is-playing').forEach(el => el.classList.remove('is-playing'));
    }

    function renderRoomMessages(keepScroll) {
        if (!currentThreadId) return;
        const box = document.getElementById('ctRoomMessages'), pov = getActivePov(), showCot = !pov.isChar && isCotEnabled();
        const threads = pov.isChar ? getCharPovThreads(pov.charId) : getThreads(), t = threads.find(item => item.id === currentThreadId);
        const chars = getArchiveChars(), defaultChar = pov.isChar ? pov.charObj : ((t && t.type === 'dm') ? chars.find(c => c.id === t.charId) : null);
        const allMsgs = getThreadMessages(currentThreadId);
        if (allMsgs.length === 0) { box.innerHTML = '<div class="ct-empty">发一句话开始聊天吧</div>'; return; }

        const startIdx = Math.max(0, allMsgs.length - visibleMsgLimit);
        const msgs = allMsgs.slice(startIdx);
        const moreBtnHtml = startIdx > 0 ? `<button type="button" class="ct-load-more" id="ctLoadMoreBtn">查看更早消息（还有 ${startIdx} 条）</button>` : '';
        const selfAcc = getUserSelfAccount(), selfName = (selfAcc && selfAcc.name) || '我', userRemark = pov.isChar ? getCharRemarkForUser(pov.charId) : selfName;
        let lastShownTime = '';

        box.innerHTML = moreBtnHtml + msgs.map((m) => {
            const isCharSender = m.sender === 'char' || (m.sender !== 'me' && !!m.charId);
            const isMe = pov.isChar ? (isCharSender && (!m.charId || m.charId === pov.charId)) : (m.sender === 'me');
            let senderName = '', avHtml = '';
            if (pov.isChar) {
                senderName = isMe ? getCharDisplayName(pov.charObj) : userRemark;
                avHtml = isMe ? renderAvatarHtml(pov.charObj, false, 'ct-msg-avatar') : renderUserAvatarHtml(userRemark, 'ct-msg-avatar');
            } else {
                const cObj = isMe ? null : (chars.find(c => c.id === m.charId) || defaultChar);
                senderName = isMe ? selfName : getCharDisplayName(cObj);
                avHtml = isMe ? renderUserAvatarHtml(selfName, 'ct-msg-avatar') : renderAvatarHtml(cObj, false, 'ct-msg-avatar');
            }
            let timeHtml = '';
            if (m.time && m.time !== '在线' && m.time !== lastShownTime) { lastShownTime = m.time; timeHtml = `<div class="ct-msg-time">${escapeHtml(m.time)}</div>`; }
            let cotHtml = '';
            const cotText = getMsgCotText(m);
            if (showCot && !isMe && cotText) {
                const isOpen = expandedCotIds.has(m.id), durVal = m.cotDuration || m.thinkingTime;
                const pillLabel = m.cotTitle ? m.cotTitle : (durVal ? `已思考 ${durVal}s` : '思考过程');
                cotHtml = `<div class="ct-cot-wrap${isOpen ? ' open' : ''}" data-cot-id="${escapeHtml(m.id)}"><button type="button" class="ct-cot-pill" aria-expanded="${isOpen ? 'true' : 'false'}"><span class="ct-cot-label">${escapeHtml(pillLabel)}</span><svg class="ct-cot-chevron" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg></button><div class="ct-cot-body"><div class="ct-cot-inner"><div class="ct-cot-card">${escapeHtml(cotText)}</div></div></div></div>`;
            }
            const isVoice = m.type === 'voice', dur = Math.max(1, Number(m.duration || 1)), voiceWidth = Math.min(200, 72 + dur * 7);
            const bubbleStyle = isVoice ? ` style="width:${voiceWidth}px;"` : '';
            const bubbleInner = isVoice
                ? (isMe ? `<div class="ct-voice-bubble" data-play-msg="${escapeHtml(m.id)}"><span class="ct-voice-sec">${escapeHtml(String(dur))}"</span>${SVG_VOICE_WAVE_ME}</div>`
                    : `<div class="ct-voice-bubble" data-play-msg="${escapeHtml(m.id)}">${SVG_VOICE_WAVE_OTHER}<span class="ct-voice-sec">${escapeHtml(String(dur))}"</span></div>`)
                : escapeHtml(m.text);
            const quoteHtml = m.quote ? `<div class="ct-msg-quote">${escapeHtml(m.quote.senderName)}：${escapeHtml(m.quote.text)}</div>` : '';
            let subcardHtml = '';
            if (isVoice && m.transcript) {
                subcardHtml = `<div class="ct-msg-subcard"><div>${escapeHtml(m.transcript)}</div>${m.translation ? `<div class="ct-msg-subdivider"></div><div>${escapeHtml(m.translation)}</div><div class="ct-msg-trans-foot"><span class="ct-msg-trans-check">✓</span><span>由 API 提供翻译支持</span></div>` : ''}</div>`;
            } else if (!isVoice && m.translation) {
                subcardHtml = `<div class="ct-msg-subcard"><div>${escapeHtml(m.translation)}</div><div class="ct-msg-trans-foot"><span class="ct-msg-trans-check">✓</span><span>由 API 提供翻译支持</span></div></div>`;
            }
            return `${timeHtml}<div class="ct-msg-group ${isMe ? 'me' : ''}" data-msg-id="${escapeHtml(m.id)}" data-sender-name="${escapeHtml(senderName)}">${cotHtml}<div class="ct-msg-row ${isMe ? 'me' : ''}">${avHtml}<div class="ct-msg-bubble ${isVoice ? 'is-voice-msg' : ''}"${bubbleStyle}>${bubbleInner}</div></div>${quoteHtml}${subcardHtml}</div>`;
        }).join('');

        hydrateUserAvatars(box);
        const loadMoreBtn = box.querySelector('#ctLoadMoreBtn');
        if (loadMoreBtn) {
            loadMoreBtn.addEventListener('click', () => {
                const prevH = box.scrollHeight;
                visibleMsgLimit += 30;
                renderRoomMessages(true);
                box.scrollTop = Math.max(0, box.scrollHeight - prevH);
            });
        }
        box.querySelectorAll('.ct-cot-pill').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const wrap = btn.closest('.ct-cot-wrap'); if (!wrap) return;
                const cid = wrap.dataset.cotId, nextOpen = !wrap.classList.contains('open');
                wrap.classList.toggle('open', nextOpen); btn.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
                if (cid) { if (nextOpen) expandedCotIds.add(cid); else expandedCotIds.delete(cid); }
            });
        });

        box.querySelectorAll('.ct-msg-group').forEach(group => {
            const isMe = group.classList.contains('me');
            let sx = 0, sy = 0, swiping = false, triggered = false;
            group.addEventListener('touchstart', (e) => { if (!e.touches[0]) return; sx = e.touches[0].clientX; sy = e.touches[0].clientY; swiping = false; triggered = false; group.style.transition = 'none'; }, { passive: true });
            group.addEventListener('touchmove', (e) => {
                if (!e.touches[0]) return;
                const dx = e.touches[0].clientX - sx, dy = e.touches[0].clientY - sy;
                if (!swiping) { if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.2) swiping = true; else return; }
                if (isMe ? (dx >= 0) : (dx <= 0)) return;
                group.style.transform = `translateX(${isMe ? Math.max(-52, dx * 0.55) : Math.min(52, dx * 0.55)}px)`;
                if (Math.abs(dx) >= 42) triggered = true;
            }, { passive: true });
            const endSwipe = () => {
                group.style.transition = 'transform 0.18s ease'; group.style.transform = 'translateX(0)';
                if (triggered) {
                    const target = allMsgs.find(item => item.id === group.dataset.msgId);
                    if (target) { pendingQuote = { senderName: group.dataset.senderName || '我', text: target.type === 'voice' ? `[语音 ${target.duration || 1}"]` : (target.text || '') }; renderQuoteBar(); }
                }
                swiping = false; triggered = false;
            };
            group.addEventListener('touchend', endSwipe); group.addEventListener('touchcancel', endSwipe);
        });

        box.querySelectorAll('[data-play-msg]').forEach(el => {
            el.addEventListener('click', () => {
                const target = allMsgs.find(item => item.id === el.dataset.playMsg), bubbleEl = el.closest('.ct-msg-bubble');
                if (!target || !bubbleEl) return;
                const wasPlaying = bubbleEl.classList.contains('is-playing');
                stopPlayingVoiceUI(); if (wasPlaying) return;
                bubbleEl.classList.add('is-playing');
                const durMs = Math.max(1000, Number(target.duration || 1) * 1000);
                if (target.audio) {
                    currentPlayingAudio = new Audio(target.audio);
                    currentPlayingAudio.onended = stopPlayingVoiceUI;
                    currentPlayingAudio.play().catch(() => { playAnimTimer = setTimeout(stopPlayingVoiceUI, durMs); });
                } else playAnimTimer = setTimeout(stopPlayingVoiceUI, durMs);
            });
        });
        if (!keepScroll) scrollRoomToBottom(true);
    }

    function sendTextMessage(text) {
        if (!currentThreadId || !text) return;
        unhideThread(currentThreadId);
        const pov = getActivePov(), nowTime = new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
        const msgs = getThreadMessages(currentThreadId), msgObj = { id: 'm-' + Date.now(), sender: pov.isChar ? 'char' : 'me', charId: pov.isChar ? pov.charId : undefined, text: text, time: nowTime };
        if (pendingQuote) { msgObj.quote = Object.assign({}, pendingQuote); pendingQuote = null; renderQuoteBar(); }
        msgs.push(msgObj); saveThreadMessages(currentThreadId, msgs);
        const threads = getThreads(), idx = threads.findIndex(t => t.id === currentThreadId);
        if (idx !== -1) { threads[idx].lastMsg = text; threads[idx].lastTime = nowTime; saveJSON(STORAGE_THREADS_KEY, threads); }
        renderRoomMessages();
    }

    function sendVoiceMessage(duration, audioData, transcript) {
        if (!currentThreadId) return;
        unhideThread(currentThreadId);
        const pov = getActivePov(), nowTime = new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
        const msgs = getThreadMessages(currentThreadId), msgObj = { id: 'm-' + Date.now(), sender: pov.isChar ? 'char' : 'me', charId: pov.isChar ? pov.charId : undefined, type: 'voice', duration: duration, audio: audioData || '', transcript: transcript || '', text: transcript || `[语音 ${duration}"]`, time: nowTime };
        if (pendingQuote) { msgObj.quote = Object.assign({}, pendingQuote); pendingQuote = null; renderQuoteBar(); }
        msgs.push(msgObj); saveThreadMessages(currentThreadId, msgs);
        const threads = getThreads(), idx = threads.findIndex(t => t.id === currentThreadId);
        if (idx !== -1) { threads[idx].lastMsg = `[语音 ${duration}"]`; threads[idx].lastTime = nowTime; saveJSON(STORAGE_THREADS_KEY, threads); }
        renderRoomMessages();
    }

    function sendRoomMessageOnly() {
        const inp = document.getElementById('ctRoomInput'); if (!inp) return;
        const text = inp.value.trim(); if (!text) return;
        inp.value = ''; sendTextMessage(text);
    }
    function handleSendButtonClick() {
        const inp = document.getElementById('ctRoomInput'), text = inp ? inp.value.trim() : '';
        if (text) { inp.value = ''; sendTextMessage(text); return; }
        if (!currentThreadId || getActivePov().isChar) return;
        window.dispatchEvent(new CustomEvent('phone:chat-request-reply', { detail: { threadId: currentThreadId } }));
    }

    function renderContactsTab() {
        const scroll = document.getElementById('ctMainScroll'), pov = getActivePov();
        if (pov.isChar) {
            const userRemark = getCharRemarkForUser(pov.charId), extraList = loadJSON(STORAGE_CHAR_CONTACTS_PREFIX + pov.charId, []);
            const rows = [];
            if (!contactKeyword || userRemark.toLowerCase().includes(contactKeyword)) {
                rows.push(`<div class="ct-row" data-pov-user-dm="dm-${escapeHtml(pov.charId)}">${renderUserAvatarHtml(userRemark)}<div class="ct-row-main"><div class="ct-row-name">${escapeHtml(userRemark)}</div></div></div>`);
            }
            (Array.isArray(extraList) ? extraList : []).forEach(nc => {
                const nm = nc && nc.name ? nc.name : '好友';
                if (!contactKeyword || nm.toLowerCase().includes(contactKeyword)) {
                    rows.push(`<div class="ct-row"><div class="ct-avatar">${escapeHtml(nm.slice(0, 1))}</div><div class="ct-row-main"><div class="ct-row-name">${escapeHtml(nm)}</div></div></div>`);
                }
            });
            scroll.innerHTML = `<div class="ct-search-bar"><div class="ct-search-wrap"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg><input class="ct-search-input" id="ctContactSearch" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="搜索联系人" value="${escapeHtml(contactKeyword)}" /></div></div>${rows.length ? '<div class="ct-flat-list">' + rows.join('') + '</div>' : '<div class="ct-empty">暂无匹配的联系人</div>'}`;
            hydrateUserAvatars(scroll);
            const input = document.getElementById('ctContactSearch');
            input.addEventListener('input', (e) => { contactKeyword = e.target.value.trim().toLowerCase(); renderContactsTab(); const a = document.getElementById('ctContactSearch'); if (a) { a.focus(); a.setSelectionRange(a.value.length, a.value.length); } });
            scroll.querySelectorAll('[data-pov-user-dm]').forEach(row => row.addEventListener('click', () => openChatRoom(row.dataset.povUserDm)));
            return;
        }
        const chars = getArchiveChars(), addedIds = getContactIds();
        const list = chars.filter(c => addedIds.includes(c.id)).filter(c => !contactKeyword || getCharDisplayName(c).toLowerCase().includes(contactKeyword));
        const bodyHtml = list.length === 0 ? '<div class="ct-empty">暂无匹配的联系人</div>' : '<div class="ct-flat-list">' + list.map(c => `<div class="ct-row" data-contact-id="${escapeHtml(c.id)}">${renderAvatarHtml(c, false)}<div class="ct-row-main"><div class="ct-row-name">${escapeHtml(getCharDisplayName(c))}</div></div></div>`).join('') + '</div>';
        scroll.innerHTML = `<div class="ct-search-bar"><div class="ct-search-wrap"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg><input class="ct-search-input" id="ctContactSearch" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="搜索联系人" value="${escapeHtml(contactKeyword)}" /></div></div>${bodyHtml}`;
        const input = document.getElementById('ctContactSearch');
        input.addEventListener('input', (e) => { contactKeyword = e.target.value.trim().toLowerCase(); renderContactsTab(); const a = document.getElementById('ctContactSearch'); if (a) { a.focus(); a.setSelectionRange(a.value.length, a.value.length); } });
        scroll.querySelectorAll('.ct-row[data-contact-id]').forEach(row => row.addEventListener('click', () => { const c = chars.find(item => item.id === row.dataset.contactId); if (c) openProfileModal(c); }));
    }

    function openProfileModal(c) {
        document.getElementById('ctProfileContent').innerHTML = `<div class="ct-profile-head">${renderAvatarHtml(c, false)}<div class="ct-row-main"><div class="ct-row-name">${escapeHtml(getCharDisplayName(c))}</div><div class="ct-row-sub">${escapeHtml(c.handle || c.group || 'Default')}</div></div></div><div class="ct-profile-body">${escapeHtml(c.persona || c.bio || '暂无补充人设')}</div><button class="ct-primary-btn" id="ctProfileMsgBtn">发消息</button>`;
        document.getElementById('ctProfileMsgBtn').addEventListener('click', () => {
            const threads = getThreads(), tid = 'dm-' + c.id;
            unhideThread(tid);
            if (!threads.some(t => t.id === tid)) { threads.unshift({ id: tid, type: 'dm', charId: c.id, name: getCharDisplayName(c), lastMsg: '', lastTime: '' }); saveJSON(STORAGE_THREADS_KEY, threads); }
            document.getElementById('ctProfileModal').classList.remove('open'); openChatRoom(tid);
        });
        document.getElementById('ctProfileModal').classList.add('open');
    }

    function renderMomentsTab() {
        document.getElementById('ctMainScroll').innerHTML = '<div class="ct-card"><div class="ct-empty">朋友圈主页已就绪<br>后续可以在这里看 Char 的动态、点赞和评论</div></div>';
    }
    function renderMeTab() {
        document.getElementById('ctMainScroll').innerHTML = '<div class="ct-me-card"><div class="ct-me-avatar"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg></div><div><div class="ct-me-name">我</div><div class="ct-me-bio">个人资料与聊天设置将在这里管理</div></div></div><div class="ct-card"><div class="ct-row"><div class="ct-row-main"><div class="ct-row-name">收藏</div></div></div><div class="ct-row"><div class="ct-row-main"><div class="ct-row-name">表情包</div></div></div><div class="ct-row"><div class="ct-row-main"><div class="ct-row-name">聊天设置</div></div></div></div>';
    }

    function renderAddContactModal() {
        const listEl = document.getElementById('ctAddContactList'), chars = getArchiveChars(), addedIds = getContactIds();
        const filtered = chars.filter(c => !modalSearchKeyword || getCharDisplayName(c).toLowerCase().includes(modalSearchKeyword));
        if (chars.length === 0) { listEl.innerHTML = '<div class="ct-empty">档案里还没有角色，请先去「档案」App 创建 Char</div>'; return; }
        if (filtered.length === 0) { listEl.innerHTML = '<div class="ct-empty">没有搜到匹配的角色</div>'; return; }
        listEl.innerHTML = filtered.map(c => {
            const isAdded = addedIds.includes(c.id);
            return `<div class="ct-pick-row"><div class="ct-pick-left">${renderAvatarHtml(c, false)}<div class="ct-row-main"><div class="ct-row-name">${escapeHtml(getCharDisplayName(c))}</div><div class="ct-row-sub">${escapeHtml(c.group || 'Default')}</div></div></div><button class="ct-pill-btn ${isAdded ? 'done' : ''}" data-add-char="${escapeHtml(c.id)}">${isAdded ? '已添加' : '添加'}</button></div>`;
        }).join('');
        listEl.querySelectorAll('[data-add-char]').forEach(btn => {
            btn.addEventListener('click', () => {
                const cid = btn.dataset.addChar, c = chars.find(item => item.id === cid); if (!c) return;
                const ids = getContactIds(); if (!ids.includes(cid)) { ids.push(cid); saveJSON(STORAGE_CONTACTS_KEY, ids); }
                const tid = 'dm-' + cid;
                unhideThread(tid);
                const threads = getThreads();
                if (!threads.some(t => t.type === 'dm' && t.charId === cid)) {
                    threads.unshift({ id: tid, type: 'dm', charId: cid, name: getCharDisplayName(c), lastMsg: '已添加为联系人', lastTime: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }) });
                    saveJSON(STORAGE_THREADS_KEY, threads);
                }
                renderAddContactModal(); renderActiveTab(); showToast('已添加 ' + getCharDisplayName(c));
            });
        });
    }

    function renderGroupPickModal() {
        const listEl = document.getElementById('ctGroupPickList'), chars = getArchiveChars();
        const filtered = chars.filter(c => !modalSearchKeyword || getCharDisplayName(c).toLowerCase().includes(modalSearchKeyword));
        if (chars.length === 0) { listEl.innerHTML = '<div class="ct-empty">档案里还没有角色，请先去「档案」App 创建 Char</div>'; return; }
        if (filtered.length === 0) { listEl.innerHTML = '<div class="ct-empty">没有搜到匹配的角色</div>'; return; }
        listEl.innerHTML = filtered.map(c => {
            const checked = groupSelectedIds.includes(c.id);
            return `<div class="ct-pick-row" data-pick-char="${escapeHtml(c.id)}" style="cursor:pointer;"><div class="ct-pick-left">${renderAvatarHtml(c, false)}<div class="ct-row-main"><div class="ct-row-name">${escapeHtml(getCharDisplayName(c))}</div><div class="ct-row-sub">${escapeHtml(c.group || 'Default')}</div></div></div><div class="ct-check-circle ${checked ? 'checked' : ''}">${checked ? '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>' : ''}</div></div>`;
        }).join('');
        listEl.querySelectorAll('[data-pick-char]').forEach(row => {
            row.addEventListener('click', () => {
                const cid = row.dataset.pickChar;
                if (groupSelectedIds.includes(cid)) groupSelectedIds = groupSelectedIds.filter(id => id !== cid);
                else groupSelectedIds.push(cid);
                renderGroupPickModal();
            });
        });
    }

    function createGroupChat() {
        if (groupSelectedIds.length < 2) return showToast('请至少选择 2 位成员发起群聊');
        const selectedChars = getArchiveChars().filter(c => groupSelectedIds.includes(c.id));
        const customName = document.getElementById('ctGroupNameInput').value.trim();
        const groupName = customName || selectedChars.map(c => getCharDisplayName(c)).slice(0, 3).join('、') + (selectedChars.length > 3 ? '等' : '');
        const threads = getThreads();
        threads.unshift({ id: 'grp-' + Date.now(), type: 'group', memberIds: groupSelectedIds.slice(), name: groupName, lastMsg: `群聊已创建（${selectedChars.length}人）`, lastTime: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }) });
        saveJSON(STORAGE_THREADS_KEY, threads);
        document.getElementById('ctGroupModal').classList.remove('open'); groupSelectedIds = []; renderActiveTab(); showToast('已发起群聊');
    }

    window.PhoneChat = {
        getThreads: getThreads, getContactIds: getContactIds,
        getCurrentThreadId: () => currentThreadId,
        setTyping: setThreadTyping, isTyping: isThreadTyping,
        refreshMessages: renderRoomMessages, refreshHome: renderMessagesTab, syncTitle: syncTopTitle
    };

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
    else mount();
})();
