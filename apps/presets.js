/* =========================================================
   预设 App (apps/presets.js ?v=3)
   - 与全站统一：34px 纯白返回键 / 52px 居中双图标底栏 (map / globe) + 滑动指示器
   - 优化：浅灰分层文件夹（三态自适应）+ 极简小对勾圆点启用标识 + 视图切换与搜索按钮互换
   ========================================================= */
(function () {
  const STORAGE_KEY = 'phone_presets_list_v1';
  const ACTIVE_ONLINE_KEY = 'phone_presets_active_online_v1';
  const ACTIVE_OFFLINE_KEY = 'phone_presets_active_offline_v1';
  const VIEW_MODE_KEY = 'phone_presets_view_mode_v1';
  const NO_AUTO = 'autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"';

  const SLOT_TYPES = [
    { id: 'text', label: '普通提示词' },
    { id: 'random_head', label: '随机头部' },
    { id: 'char', label: '角色设定插槽' },
    { id: 'lore_before', label: '世界书(前)插槽' },
    { id: 'lore_after', label: '世界书(后)插槽' },
    { id: 'history', label: '聊天记录插槽' }
  ];

  const SVG_VIEW_LIST = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="4.5" cy="6.5" r="1.1" fill="currentColor" stroke="none"/><circle cx="4.5" cy="12" r="1.1" fill="currentColor" stroke="none"/><circle cx="4.5" cy="17.5" r="1.1" fill="currentColor" stroke="none"/><line x1="9" y1="6.5" x2="20" y2="6.5"/><line x1="9" y1="12" x2="20" y2="12"/><line x1="9" y1="17.5" x2="20" y2="17.5"/></svg>';
  const SVG_VIEW_GRID = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.6"/></svg>';
  const SVG_SEARCH = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7.5"/><line x1="20" y1="20" x2="16.4" y2="16.4"/></svg>';
  const SVG_CLOSE = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';
  const SVG_CHECK = '<svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg>';
  const SVG_TAB_ONLINE = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-map"><path d="M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z"/><path d="M15 5.764v15"/><path d="M9 3.236v15"/></svg>';
  const SVG_TAB_OFFLINE = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-globe"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg>';

  let presets = [];
  let activeOnlineId = '';
  let activeOfflineId = '';
  let currentTab = 'online';
  let viewMode = localStorage.getItem(VIEW_MODE_KEY) === 'list' ? 'list' : 'grid';
  let searchOpen = false;
  let searchKeyword = '';
  let editingId = null;
  let expandedEntryId = null;
  let ctxTargetId = null;
  let stitchSourceId = '';
  let stitchSelectedIds = {};
  let toastTimer = null;

  function loadData() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      presets = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(presets)) presets = [];
      presets.forEach(p => { if (!p.scene) p.scene = 'online'; });
    } catch (e) { presets = []; }
    activeOnlineId = localStorage.getItem(ACTIVE_ONLINE_KEY) || '';
    activeOfflineId = localStorage.getItem(ACTIVE_OFFLINE_KEY) || '';
  }

  function saveData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(presets));
    if (activeOnlineId) localStorage.setItem(ACTIVE_ONLINE_KEY, activeOnlineId);
    else localStorage.removeItem(ACTIVE_ONLINE_KEY);
    if (activeOfflineId) localStorage.setItem(ACTIVE_OFFLINE_KEY, activeOfflineId);
    else localStorage.removeItem(ACTIVE_OFFLINE_KEY);
  }

  function getActiveIdForScene(scene) { return scene === 'offline' ? activeOfflineId : activeOnlineId; }
  function setActiveIdForScene(scene, id) { if (scene === 'offline') activeOfflineId = id; else activeOnlineId = id; }

  function estimateTokens(text) {
    if (!text) return 0;
    const str = String(text);
    const cjkMatches = str.match(/[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/g);
    const cjkCount = cjkMatches ? cjkMatches.length : 0;
    return Math.max(1, Math.round(cjkCount * 1.5 + (str.length - cjkCount) * 0.28));
  }

  function isEditableTextSlot(slot) { return slot === 'text' || slot === 'random_head'; }

  function calcPresetTokens(preset) {
    if (!preset || !Array.isArray(preset.entries)) return 0;
    let sum = 0;
    const randToks = [];
    preset.entries.forEach(entry => {
      if (!entry.enabled) return;
      if (entry.slot === 'text') sum += estimateTokens(entry.content);
      else if (entry.slot === 'random_head') randToks.push(estimateTokens(entry.content));
    });
    if (randToks.length) sum += Math.round(randToks.reduce((a, b) => a + b, 0) / randToks.length);
    return sum;
  }

  function uid(prefix) { return (prefix || 'pr') + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6); }
  function escapeHtml(str) { return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function getEditingPreset() { return presets.find(p => p.id === editingId) || null; }
  function roleBadgeText(role) { return role === 'user' ? 'USR' : (role === 'assistant' ? 'AST' : 'SYS'); }
  function slotLabelText(slot) { const f = SLOT_TYPES.find(s => s.id === slot); return f ? f.label : '普通提示词'; }

  function showToast(msg) {
    const el = document.getElementById('prToast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-show'), 1800);
  }

  function createDefaultEntries() {
    return [
      { id: uid('ent'), name: '世界书（前）', role: 'system', slot: 'lore_before', content: '', enabled: true, locked: false },
      { id: uid('ent'), name: '角色设定', role: 'system', slot: 'char', content: '', enabled: true, locked: false },
      { id: uid('ent'), name: '聊天记录', role: 'system', slot: 'history', content: '', enabled: true, locked: false },
      { id: uid('ent'), name: '世界书（后）', role: 'system', slot: 'lore_after', content: '', enabled: true, locked: false }
    ];
  }

  function bindPress(el) {
    if (!el || el.dataset.pressBound) return;
    el.dataset.pressBound = '1';
    let sx = 0, sy = 0;
    el.addEventListener('touchstart', (e) => {
      if (e.touches && e.touches[0]) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }
      el.classList.add('is-pressed');
    }, { passive: true });
    el.addEventListener('touchmove', (e) => {
      if (!e.touches || !e.touches[0]) return;
      if (Math.hypot(e.touches[0].clientX - sx, e.touches[0].clientY - sy) > 10) el.classList.remove('is-pressed');
    }, { passive: true });
    const clear = () => el.classList.remove('is-pressed');
    el.addEventListener('touchend', clear, { passive: true });
    el.addEventListener('touchcancel', clear, { passive: true });
    el.addEventListener('mousedown', () => el.classList.add('is-pressed'));
    el.addEventListener('mouseup', clear);
    el.addEventListener('mouseleave', clear);
  }

  /* ---------------- iOS visualViewport 键盘适配 ---------------- */
  function scrollFieldInDetail(inp) {
    if (!inp) return;
    const sc = inp.closest('#prDetailScroll');
    if (!sc) return;
    const vv = window.visualViewport;
    const sr = sc.getBoundingClientRect();
    const ir = inp.getBoundingClientRect();
    const viewBottom = vv ? (vv.offsetTop + vv.height) : window.innerHeight;
    const safeBottom = Math.min(sr.bottom, viewBottom - 72);
    const safeTop = sr.top + 16;
    if (ir.bottom > safeBottom) sc.scrollTop += (ir.bottom - safeBottom + 16);
    else if (ir.top < safeTop) sc.scrollTop -= (safeTop - ir.top);
  }

  function syncKbViewport() {
    const vv = window.visualViewport;
    const vh = vv ? vv.height : window.innerHeight;
    const kbOpen = vv ? ((window.innerHeight - vh) > 80) : false;

    const wrap = document.querySelector('#app-presets .pr-wrap');
    if (wrap) wrap.classList.toggle('is-kb-open', kbOpen);

    const modal = document.getElementById('prNewModal');
    if (modal && modal.classList.contains('is-open')) {
      modal.style.height = kbOpen ? (vh + 'px') : '';
      modal.style.bottom = kbOpen ? 'auto' : '';
      modal.classList.toggle('is-kb-open', kbOpen);
    }

    const detail = document.getElementById('prDetailView');
    if (detail && detail.classList.contains('is-open')) {
      detail.style.height = kbOpen ? (vh + 'px') : '';
      detail.style.bottom = kbOpen ? 'auto' : '';
      detail.classList.toggle('is-kb-open', kbOpen);
      if (kbOpen) {
        window.scrollTo(0, 0);
        const ae = document.activeElement;
        if (ae && detail.contains(ae) && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA')) scrollFieldInDetail(ae);
      }
    }
  }

  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', syncKbViewport);
    window.visualViewport.addEventListener('scroll', syncKbViewport);
  }

  function keepInputsVisible(container) {
    if (!container) return;
    container.querySelectorAll('input, textarea').forEach(inp => {
      if (inp.dataset.kbBound) return;
      inp.dataset.kbBound = '1';
      inp.addEventListener('focus', () => {
        setTimeout(() => { syncKbViewport(); scrollFieldInDetail(inp); }, 120);
        setTimeout(() => { syncKbViewport(); scrollFieldInDetail(inp); }, 340);
      });
      inp.addEventListener('blur', () => setTimeout(syncKbViewport, 120));
    });
  }

  function renderFolderSvg(uidStr) {
    return `
      <svg class="pr-folder-svg" viewBox="0 0 100 82" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="fg_${uidStr}" x1="50" y1="23" x2="50" y2="76" gradientUnits="userSpaceOnUse">
            <stop offset="0%" style="stop-color:var(--pr-fld-top)"/>
            <stop offset="100%" style="stop-color:var(--pr-fld-bot)"/>
          </linearGradient>
        </defs>
        <path d="M6 12C6 7.58172 9.58172 4 14 4H32.2C34.75 4 37.16 5.15 38.75 7.12L42.2 11.4C43.1 12.5 44.44 13.14 45.85 13.14H86C90.4183 13.14 94 16.7217 94 21.14V68C94 72.4183 90.4183 76 86 76H14C9.58172 76 6 72.4183 6 68V12Z" fill="var(--pr-fld-back)"/>
        <rect x="9.5" y="17.5" width="81" height="16" rx="4.5" fill="var(--pr-fld-paper)"/>
        <rect x="6" y="23.5" width="88" height="52.5" rx="8.5" fill="url(#fg_${uidStr})"/>
        <path d="M14.5 24H85.5C90.1944 24 94 27.8056 94 32.5V33.4C94 28.7056 90.1944 24.9 85.5 24.9H14.5C9.80558 24.9 6 28.7056 6 33.4V32.5C6 27.8056 9.80558 24 14.5 24Z" fill="var(--pr-fld-hi)"/>
      </svg>`;
  }

  function updateViewToggleBtn() {
    const btn = document.getElementById('prViewToggleBtn');
    if (!btn) return;
    btn.innerHTML = viewMode === 'list' ? SVG_VIEW_GRID : SVG_VIEW_LIST;
    btn.setAttribute('aria-label', viewMode === 'list' ? '切换图标视图' : '切换列表视图');
  }

  function setSearchOpen(open) {
    searchOpen = !!open;
    const wrap = document.getElementById('prSearchWrap');
    const toggleBtn = document.getElementById('prSearchToggleBtn');
    const input = document.getElementById('prSearchInput');
    const clearBtn = document.getElementById('prSearchClear');
    if (wrap) wrap.classList.toggle('is-open', searchOpen);
    if (toggleBtn) toggleBtn.classList.toggle('is-active', searchOpen);
    if (searchOpen) {
      if (input) setTimeout(() => input.focus(), 60);
    } else {
      searchKeyword = '';
      if (input) { input.value = ''; input.blur(); }
      if (clearBtn) clearBtn.classList.remove('is-show');
      renderList();
    }
  }

  function renderDOM() {
    const root = document.getElementById('app-presets');
    if (!root) return;

    root.innerHTML = `
      <div class="pr-wrap">
        <div class="pr-topbar">
          <div class="pr-topbar-left">
            <div class="mu-back-sm" id="prBackBtn" data-close-app aria-label="返回">
              <svg viewBox="0 0 24 24"><polyline points="15 18 9 12 15 6"></polyline></svg>
            </div>
            <div class="pr-title" id="prPageTitle">预设</div>
          </div>
          <div class="pr-topbar-actions">
            <button class="pr-icon-btn" id="prViewToggleBtn" type="button" aria-label="切换列表视图"></button>
            <button class="pr-icon-btn" id="prSearchToggleBtn" type="button" aria-label="搜索">${SVG_SEARCH}</button>
            <button class="pr-icon-btn" id="prImportBtn" type="button" aria-label="导入">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
            </button>
            <button class="pr-pill-btn" id="prNewBtn" type="button">+ 新建</button>
          </div>
        </div>

        <div class="pr-search-wrap" id="prSearchWrap">
          <div class="pr-search-box">
            <span class="pr-search-icon">${SVG_SEARCH}</span>
            <input class="pr-search-input" id="prSearchInput" type="text" placeholder="搜索预设名或条目内容" ${NO_AUTO} />
            <button class="pr-search-clear" id="prSearchClear" type="button" aria-label="清空">${SVG_CLOSE}</button>
          </div>
          <button class="pr-search-cancel" id="prSearchCancel" type="button">取消</button>
        </div>

        <div class="pr-scroll" id="prListScroll"></div>

        <div class="lg-bottom-bar pr-bottom-bar" id="prBottomBar">
          <div class="pr-tab-indicator"></div>
          <button class="pr-tab-btn is-active" data-tab="online" type="button">${SVG_TAB_ONLINE}<span>线上</span></button>
          <button class="pr-tab-btn" data-tab="offline" type="button">${SVG_TAB_OFFLINE}<span>线下</span></button>
        </div>

        <div class="pr-detail" id="prDetailView">
          <div class="pr-topbar">
            <div class="pr-topbar-left">
              <input class="pr-detail-name-input" id="prDetailName" type="text" placeholder="预设名称" ${NO_AUTO} />
            </div>
            <div class="pr-topbar-actions">
              <button class="pr-icon-btn" id="prExportBtn" type="button" aria-label="导出">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg>
              </button>
              <button class="pr-icon-btn" id="prCloseDetailBtn" type="button" aria-label="关闭">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
          </div>
          <div class="pr-scroll" id="prDetailScroll"></div>
        </div>

        <div class="pr-modal-mask" id="prNewModal">
          <div class="pr-modal">
            <div class="pr-modal-head">
              <div class="pr-modal-title" id="prNewModalTitle">新建线上预设</div>
              <button class="pr-icon-btn" id="prCloseModalBtn" type="button" aria-label="关闭">${SVG_CLOSE}</button>
            </div>
            <input class="pr-input" id="prNewNameInput" type="text" placeholder="输入预设名称" ${NO_AUTO} />
            <button class="pr-modal-submit" id="prCreateConfirmBtn" type="button">创建</button>
          </div>
        </div>

        <div class="pr-modal-mask" id="prStitchModal">
          <div class="pr-modal">
            <div class="pr-modal-head">
              <div class="pr-modal-title">从其他预设缝合条目</div>
              <button class="pr-icon-btn" id="prCloseStitchBtn" type="button" aria-label="关闭">${SVG_CLOSE}</button>
            </div>
            <select class="pr-select" id="prStitchSourceSel"></select>
            <div class="pr-stitch-list" id="prStitchList"></div>
            <div class="pr-stitch-foot">
              <button class="pr-stitch-all-btn" id="prStitchAllBtn" type="button">全选</button>
              <button class="pr-modal-submit" id="prStitchConfirmBtn" type="button">缝合已选 (0)</button>
            </div>
          </div>
        </div>

        <div class="pr-ctx-mask" id="prCtxMask"></div>
        <div class="pr-ctx-sheet" id="prCtxSheet">
          <div class="pr-ctx-card">
            <div class="pr-ctx-header">
              <div class="pr-ctx-title" id="prCtxTitle">预设</div>
              <div class="pr-ctx-sub" id="prCtxSub"></div>
            </div>
            <button class="pr-ctx-btn" id="prCtxUseBtn" type="button">设为当前启用</button>
            <button class="pr-ctx-btn" id="prCtxEditBtn" type="button">打开编辑</button>
            <button class="pr-ctx-btn" id="prCtxDupBtn" type="button">复制预设</button>
            <button class="pr-ctx-btn" id="prCtxCrossBtn" type="button">复制到线下</button>
            <button class="pr-ctx-btn" id="prCtxExportBtn" type="button">导出 JSON</button>
            <button class="pr-ctx-btn is-danger" id="prCtxDelBtn" type="button">删除预设</button>
          </div>
          <button class="pr-ctx-cancel" id="prCtxCancelBtn" type="button">取消</button>
        </div>

        <div class="pr-toast" id="prToast"></div>
        <input type="file" id="prImportFile" accept=".json,application/json" style="display:none" />
      </div>
    `;

    updateViewToggleBtn();
    bindBaseEvents(root);
    renderList();
  }

  function clonePreset(src, targetScene, suffix) {
    return {
      id: uid('pr'),
      scene: targetScene,
      name: (src.name || '未命名预设') + (suffix || ''),
      entries: (src.entries || []).map(e => Object.assign({}, e, { id: uid('ent') }))
    };
  }

  /* ---------------- 缝合条目弹窗 ---------------- */
  function renderStitchEntries() {
    const listEl = document.getElementById('prStitchList');
    const allBtn = document.getElementById('prStitchAllBtn');
    const confirmBtn = document.getElementById('prStitchConfirmBtn');
    const src = presets.find(p => p.id === stitchSourceId);
    const entries = src && Array.isArray(src.entries) ? src.entries : [];

    if (!entries.length) {
      listEl.innerHTML = '<div style="text-align:center;padding:24px 12px;font-size:13px;color:var(--pr-muted);">该预设暂无提示词条目</div>';
    } else {
      listEl.innerHTML = entries.map(e => {
        const checked = !!stitchSelectedIds[e.id];
        const tag = e.slot === 'random_head' ? '随机头' : (e.slot === 'text' ? roleBadgeText(e.role) : slotLabelText(e.slot));
        const tokStr = isEditableTextSlot(e.slot) ? (estimateTokens(e.content) + ' tok') : '动态插槽';
        return `
          <div class="pr-stitch-item ${checked ? 'is-checked' : ''}" data-stitch-id="${escapeHtml(e.id)}">
            <div class="pr-stitch-check">${SVG_CHECK}</div>
            <div class="pr-stitch-info">
              <div class="pr-stitch-name">${escapeHtml(e.name || '未命名条目')}</div>
              <div class="pr-stitch-meta">${escapeHtml(tag)} · ${tokStr}</div>
            </div>
          </div>`;
      }).join('');
      listEl.querySelectorAll('.pr-stitch-item').forEach(el => {
        bindPress(el);
        el.addEventListener('click', () => {
          const eid = el.getAttribute('data-stitch-id');
          if (stitchSelectedIds[eid]) delete stitchSelectedIds[eid];
          else stitchSelectedIds[eid] = true;
          renderStitchEntries();
        });
      });
    }

    const count = entries.filter(e => stitchSelectedIds[e.id]).length;
    if (allBtn) allBtn.textContent = (entries.length && count >= entries.length) ? '取消全选' : '全选';
    if (confirmBtn) confirmBtn.textContent = `缝合已选 (${count})`;
  }

  function openStitchModal() {
    const others = presets.filter(p => p.id !== editingId);
    if (!others.length) { showToast('暂无其他预设可供缝合'); return; }
    const sel = document.getElementById('prStitchSourceSel');
    sel.innerHTML = others.map(p => {
      const tag = (p.scene || 'online') === 'offline' ? '[线下] ' : '[线上] ';
      return `<option value="${escapeHtml(p.id)}">${escapeHtml(tag + (p.name || '未命名预设'))} (${(p.entries || []).length}项)</option>`;
    }).join('');
    stitchSourceId = others[0].id;
    stitchSelectedIds = {};
    sel.value = stitchSourceId;
    renderStitchEntries();
    document.getElementById('prStitchModal').classList.add('is-open');
  }

  function closeStitchModal() {
    document.getElementById('prStitchModal').classList.remove('is-open');
    stitchSelectedIds = {};
  }

  function bindBaseEvents(root) {
    const backBtn = root.querySelector('#prBackBtn');
    const searchToggleBtn = root.querySelector('#prSearchToggleBtn');
    const searchInput = root.querySelector('#prSearchInput');
    const searchClear = root.querySelector('#prSearchClear');
    const searchCancel = root.querySelector('#prSearchCancel');
    const viewToggleBtn = root.querySelector('#prViewToggleBtn');
    const newBtn = root.querySelector('#prNewBtn');
    const newModal = root.querySelector('#prNewModal');
    const newModalTitle = root.querySelector('#prNewModalTitle');
    const newInput = root.querySelector('#prNewNameInput');
    const closeModalBtn = root.querySelector('#prCloseModalBtn');
    const createConfirmBtn = root.querySelector('#prCreateConfirmBtn');
    const importBtn = root.querySelector('#prImportBtn');
    const importFile = root.querySelector('#prImportFile');
    const exportBtn = root.querySelector('#prExportBtn');
    const closeDetailBtn = root.querySelector('#prCloseDetailBtn');
    const bottomBar = root.querySelector('#prBottomBar');
    const stitchModal = root.querySelector('#prStitchModal');
    const stitchSel = root.querySelector('#prStitchSourceSel');
    const stitchClose = root.querySelector('#prCloseStitchBtn');
    const stitchAll = root.querySelector('#prStitchAllBtn');
    const stitchConfirm = root.querySelector('#prStitchConfirmBtn');

    [backBtn, searchToggleBtn, searchCancel, viewToggleBtn, newBtn, importBtn, closeModalBtn, createConfirmBtn, exportBtn, closeDetailBtn, stitchClose, stitchAll, stitchConfirm].forEach(bindPress);
    keepInputsVisible(newModal);
    keepInputsVisible(root.querySelector('#prSearchWrap'));

    searchToggleBtn.addEventListener('click', () => setSearchOpen(!searchOpen));
    searchCancel.addEventListener('click', () => setSearchOpen(false));
    searchClear.addEventListener('click', () => {
      searchKeyword = '';
      searchInput.value = '';
      searchClear.classList.remove('is-show');
      renderList();
      searchInput.focus();
    });
    searchInput.addEventListener('input', () => {
      searchKeyword = searchInput.value || '';
      searchClear.classList.toggle('is-show', !!searchKeyword);
      renderList();
    });

    viewToggleBtn.addEventListener('click', () => {
      viewMode = viewMode === 'list' ? 'grid' : 'list';
      localStorage.setItem(VIEW_MODE_KEY, viewMode);
      updateViewToggleBtn();
      renderList();
    });

    root.querySelectorAll('.pr-tab-btn').forEach(btn => {
      bindPress(btn);
      btn.addEventListener('click', () => {
        const tab = btn.getAttribute('data-tab');
        if (tab === currentTab) return;
        currentTab = tab;
        root.querySelectorAll('.pr-tab-btn').forEach(b => b.classList.toggle('is-active', b === btn));
        if (bottomBar) bottomBar.classList.toggle('is-offline', currentTab === 'offline');
        renderList();
      });
    });

    const closeNewModal = () => {
      newModal.classList.remove('is-open', 'is-kb-open');
      newModal.style.height = '';
      newModal.style.bottom = '';
    };

    newBtn.addEventListener('click', () => {
      newModalTitle.textContent = currentTab === 'offline' ? '新建线下预设' : '新建线上预设';
      newInput.value = '';
      newModal.classList.add('is-open');
      setTimeout(() => { newInput.focus(); syncKbViewport(); }, 80);
    });

    closeModalBtn.addEventListener('click', closeNewModal);
    newModal.addEventListener('click', (e) => { if (e.target === newModal) closeNewModal(); });

    createConfirmBtn.addEventListener('click', () => {
      const name = newInput.value.trim() || '未命名预设';
      const item = { id: uid('pr'), scene: currentTab, name, entries: createDefaultEntries() };
      presets.unshift(item);
      if (!getActiveIdForScene(currentTab)) setActiveIdForScene(currentTab, item.id);
      saveData();
      closeNewModal();
      renderList();
      openDetail(item.id);
    });

    stitchClose.addEventListener('click', closeStitchModal);
    stitchModal.addEventListener('click', (e) => { if (e.target === stitchModal) closeStitchModal(); });
    stitchSel.addEventListener('change', () => {
      stitchSourceId = stitchSel.value;
      stitchSelectedIds = {};
      renderStitchEntries();
    });
    stitchAll.addEventListener('click', () => {
      const src = presets.find(p => p.id === stitchSourceId);
      const entries = src && Array.isArray(src.entries) ? src.entries : [];
      const count = entries.filter(e => stitchSelectedIds[e.id]).length;
      const selectAll = count < entries.length;
      stitchSelectedIds = {};
      if (selectAll) entries.forEach(e => { stitchSelectedIds[e.id] = true; });
      renderStitchEntries();
    });
    stitchConfirm.addEventListener('click', () => {
      const target = getEditingPreset();
      const src = presets.find(p => p.id === stitchSourceId);
      if (!target || !src) return;
      const picked = (src.entries || []).filter(e => stitchSelectedIds[e.id]);
      if (!picked.length) { showToast('请先勾选要缝合的条目'); return; }
      picked.forEach(e => {
        target.entries.push(Object.assign({}, e, { id: uid('ent'), locked: false }));
      });
      saveData();
      closeStitchModal();
      renderDetailBody();
      showToast(`已缝合 ${picked.length} 条提示词`);
    });

    importBtn.addEventListener('click', () => importFile.click());
    importFile.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const imported = parseSTPreset(JSON.parse(reader.result), file.name.replace(/\.json$/i, ''), currentTab);
          presets.unshift(imported);
          if (!getActiveIdForScene(currentTab)) setActiveIdForScene(currentTab, imported.id);
          saveData();
          renderList();
          openDetail(imported.id);
        } catch (err) { alert('预设文件解析失败，请确认是有效的 JSON 文件'); }
      };
      reader.readAsText(file);
      importFile.value = '';
    });

    closeDetailBtn.addEventListener('click', closeDetail);
    exportBtn.addEventListener('click', () => exportPresetById(editingId));

    const nameInput = root.querySelector('#prDetailName');
    nameInput.addEventListener('input', () => {
      const p = getEditingPreset();
      if (!p) return;
      p.name = nameInput.value;
      saveData();
      renderList();
    });

    const ctxMask = root.querySelector('#prCtxMask');
    const ctxCancel = root.querySelector('#prCtxCancelBtn');
    const ctxUse = root.querySelector('#prCtxUseBtn');
    const ctxEdit = root.querySelector('#prCtxEditBtn');
    const ctxDup = root.querySelector('#prCtxDupBtn');
    const ctxCross = root.querySelector('#prCtxCrossBtn');
    const ctxExport = root.querySelector('#prCtxExportBtn');
    const ctxDel = root.querySelector('#prCtxDelBtn');

    [ctxCancel, ctxUse, ctxEdit, ctxDup, ctxCross, ctxExport, ctxDel].forEach(bindPress);
    ctxMask.addEventListener('click', closeFolderMenu);
    ctxCancel.addEventListener('click', closeFolderMenu);

    ctxUse.addEventListener('click', () => {
      if (!ctxTargetId) return;
      const target = presets.find(p => p.id === ctxTargetId);
      if (!target) return;
      setActiveIdForScene(target.scene || 'online', target.id);
      saveData();
      closeFolderMenu();
      renderList();
      showToast('已设为当前启用');
    });

    ctxEdit.addEventListener('click', () => { const id = ctxTargetId; closeFolderMenu(); if (id) openDetail(id); });

    ctxDup.addEventListener('click', () => {
      const target = presets.find(p => p.id === ctxTargetId);
      closeFolderMenu();
      if (!target) return;
      presets.unshift(clonePreset(target, target.scene || 'online', ' 副本'));
      saveData();
      renderList();
      showToast('已复制预设');
    });

    ctxCross.addEventListener('click', () => {
      const target = presets.find(p => p.id === ctxTargetId);
      closeFolderMenu();
      if (!target) return;
      const destScene = (target.scene || 'online') === 'offline' ? 'online' : 'offline';
      const copied = clonePreset(target, destScene, '');
      presets.unshift(copied);
      if (!getActiveIdForScene(destScene)) setActiveIdForScene(destScene, copied.id);
      saveData();
      renderList();
      showToast(destScene === 'offline' ? '已复制到线下预设' : '已复制到线上预设');
    });

    ctxExport.addEventListener('click', () => { const id = ctxTargetId; closeFolderMenu(); if (id) exportPresetById(id); });

    ctxDel.addEventListener('click', () => {
      const id = ctxTargetId;
      closeFolderMenu();
      if (!id) return;
      const target = presets.find(p => p.id === id);
      if (!target || !confirm(`确定删除「${target.name || '未命名预设'}」吗？`)) return;
      const scene = target.scene || 'online';
      presets = presets.filter(item => item.id !== id);
      if (getActiveIdForScene(scene) === id) {
        const fallback = presets.find(item => (item.scene || 'online') === scene);
        setActiveIdForScene(scene, fallback ? fallback.id : '');
      }
      saveData();
      renderList();
      showToast('已删除预设');
    });
  }

  function openFolderMenu(id) {
    const p = presets.find(item => item.id === id);
    if (!p) return;
    ctxTargetId = id;
    const titleEl = document.getElementById('prCtxTitle');
    const subEl = document.getElementById('prCtxSub');
    const useBtn = document.getElementById('prCtxUseBtn');
    const crossBtn = document.getElementById('prCtxCrossBtn');
    const mask = document.getElementById('prCtxMask');
    const sheet = document.getElementById('prCtxSheet');

    const scene = p.scene || 'online';
    const isActive = p.id === getActiveIdForScene(scene);
    const enabledCount = (p.entries || []).filter(e => e.enabled).length;
    const totalCount = (p.entries || []).length;

    if (titleEl) titleEl.textContent = p.name || '未命名预设';
    if (subEl) subEl.textContent = `${calcPresetTokens(p).toLocaleString()} tok · 启用 ${enabledCount}/${totalCount} 项`;
    if (useBtn) useBtn.style.display = isActive ? 'none' : 'block';
    if (crossBtn) crossBtn.textContent = scene === 'offline' ? '复制到线上' : '复制到线下';

    if (mask) mask.classList.add('is-mounted');
    if (sheet) sheet.classList.add('is-mounted');
    requestAnimationFrame(() => {
      if (mask) mask.classList.add('is-open');
      if (sheet) sheet.classList.add('is-open');
    });
  }

  function closeFolderMenu() {
    const mask = document.getElementById('prCtxMask');
    const sheet = document.getElementById('prCtxSheet');
    if (mask) mask.classList.remove('is-open');
    if (sheet) sheet.classList.remove('is-open');
    ctxTargetId = null;
    setTimeout(() => {
      if (mask && !mask.classList.contains('is-open')) mask.classList.remove('is-mounted');
      if (sheet && !sheet.classList.contains('is-open')) sheet.classList.remove('is-mounted');
    }, 300);
  }

  function bindFolderItemInteractions(el) {
    let holdTimer = null, longPressed = false, moved = false, sx = 0, sy = 0;
    const cancelHold = () => { if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; } el.classList.remove('is-pressed', 'is-holding'); };

    el.addEventListener('touchstart', (e) => {
      longPressed = false; moved = false;
      if (e.touches && e.touches[0]) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }
      el.classList.add('is-pressed');
      holdTimer = setTimeout(() => {
        longPressed = true;
        el.classList.remove('is-pressed');
        el.classList.add('is-holding');
        if (navigator.vibrate) { try { navigator.vibrate(14); } catch (err) {} }
        openFolderMenu(el.getAttribute('data-id'));
      }, 380);
    }, { passive: true });

    el.addEventListener('touchmove', (e) => {
      if (!e.touches || !e.touches[0]) return;
      if (Math.hypot(e.touches[0].clientX - sx, e.touches[0].clientY - sy) > 10) { moved = true; cancelHold(); }
    }, { passive: true });

    el.addEventListener('touchend', cancelHold, { passive: true });
    el.addEventListener('touchcancel', cancelHold, { passive: true });
    el.addEventListener('contextmenu', (e) => { e.preventDefault(); openFolderMenu(el.getAttribute('data-id')); });
    el.addEventListener('click', (e) => {
      if (longPressed || moved) { longPressed = false; moved = false; e.preventDefault(); return; }
      openDetail(el.getAttribute('data-id'));
    });
  }

  function matchPresetSearch(p, kw) {
    if (!kw) return true;
    if (String(p.name || '').toLowerCase().includes(kw)) return true;
    return (p.entries || []).some(e =>
      String(e.name || '').toLowerCase().includes(kw) || String(e.content || '').toLowerCase().includes(kw)
    );
  }

  function renderList() {
    const container = document.getElementById('prListScroll');
    if (!container) return;

    const sceneList = presets.filter(p => (p.scene || 'online') === currentTab);
    const kw = searchKeyword.trim().toLowerCase();
    const list = kw ? sceneList.filter(p => matchPresetSearch(p, kw)) : sceneList;
    const activeForScene = getActiveIdForScene(currentTab);
    const sceneLabel = currentTab === 'offline' ? '线下' : '线上';

    if (!sceneList.length) {
      container.innerHTML = `
        <div class="pr-empty">
          <div class="pr-empty-icon">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/></svg>
          </div>
          <div class="pr-empty-title">暂无${sceneLabel}预设</div>
          <div class="pr-empty-desc">点击右上角「+ 新建」手动编排，或点导入图标载入酒馆 JSON 预设</div>
        </div>`;
      return;
    }

    if (!list.length) {
      container.innerHTML = `<div class="pr-empty"><div class="pr-empty-title">未找到匹配的预设</div><div class="pr-empty-desc">可尝试更换关键词或清空搜索</div></div>`;
      return;
    }

    if (viewMode === 'list') {
      container.innerHTML = `<div class="pr-file-list">${list.map((p, idx) => {
        const isActive = p.id === activeForScene;
        const totalCount = (p.entries || []).length;
        const subText = `${calcPresetTokens(p).toLocaleString()} tok · ${totalCount} 项`;
        return `
          <div class="pr-list-row" data-id="${escapeHtml(p.id)}">
            <span class="pr-list-chevron"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg></span>
            <div class="pr-list-folder-wrap">${renderFolderSvg('ls_' + p.id.replace(/[^a-zA-Z0-9]/g, '') + '_' + idx)}</div>
            <div class="pr-list-info">
              <div class="pr-list-name">${escapeHtml(p.name || '未命名预设')}</div>
              <div class="pr-list-sub">${escapeHtml(subText)}</div>
            </div>
            ${isActive ? `<span class="pr-list-check" aria-label="当前启用">${SVG_CHECK}</span>` : ''}
          </div>`;
      }).join('')}</div>`;
      container.querySelectorAll('.pr-list-row').forEach(bindFolderItemInteractions);
      return;
    }

    container.innerHTML = `<div class="pr-file-grid">${list.map((p, idx) => {
      const isActive = p.id === activeForScene;
      const totalCount = (p.entries || []).length;
      return `
        <div class="pr-folder-item" data-id="${escapeHtml(p.id)}">
          <div class="pr-folder-icon-wrap">
            ${renderFolderSvg(p.id.replace(/[^a-zA-Z0-9]/g, '') + '_' + idx)}
            ${isActive ? `<span class="pr-active-check" aria-label="当前启用">${SVG_CHECK}</span>` : ''}
          </div>
          <div class="pr-folder-name">${escapeHtml(p.name || '未命名预设')}</div>
          <div class="pr-folder-sub ${isActive ? 'is-active-text' : ''}">${totalCount} 项</div>
        </div>`;
    }).join('')}</div>`;
    container.querySelectorAll('.pr-folder-item').forEach(bindFolderItemInteractions);
  }

  function openDetail(id) {
    editingId = id;
    expandedEntryId = null;
    const p = getEditingPreset();
    if (!p) return;
    const detail = document.getElementById('prDetailView');
    const nameInput = document.getElementById('prDetailName');
    nameInput.value = p.name || '';
    renderDetailBody();
    detail.classList.add('is-mounted');
    requestAnimationFrame(() => detail.classList.add('is-open'));
  }

  function closeDetail() {
    const detail = document.getElementById('prDetailView');
    if (detail) {
      detail.classList.remove('is-open', 'is-kb-open');
      detail.style.height = '';
      detail.style.bottom = '';
      setTimeout(() => { if (!detail.classList.contains('is-open')) detail.classList.remove('is-mounted'); }, 310);
    }
    editingId = null;
    renderList();
  }

  function renderDetailBody() {
    const scroll = document.getElementById('prDetailScroll');
    const p = getEditingPreset();
    if (!scroll || !p) return;

    const scene = p.scene || 'online';
    const totalTok = calcPresetTokens(p);
    const isActive = p.id === getActiveIdForScene(scene);

    scroll.innerHTML = `
      <div class="pr-card">
        <div class="pr-row-between">
          <div>
            <div class="pr-row-title">设为当前${scene === 'offline' ? '线下' : '线上'}预设</div>
            <div class="pr-row-sub">长按下方条目可拖动调整顺序</div>
          </div>
          <button class="pr-switch ${isActive ? 'is-on' : ''}" id="prActiveToggle" type="button" aria-label="设为当前"></button>
        </div>

        <div class="pr-token-summary">
          <span class="pr-token-label">整套预设 Token</span>
          <span class="pr-token-big" id="prTotalTokenNum">${totalTok.toLocaleString()} <span class="pr-token-unit">tok</span></span>
        </div>
      </div>

      <div class="pr-detail-actions-row">
        <button class="pr-add-entry-btn" id="prAddEntryBtn" type="button">+ 添加条目</button>
        <button class="pr-stitch-btn" id="prStitchBtn" type="button">缝合条目</button>
      </div>

      <div id="prEntriesWrap">
        ${(p.entries || []).map(entry => renderEntryCard(entry)).join('')}
      </div>

      <div style="text-align:center; padding:12px 0 6px;">
        <button class="pr-del-btn" id="prDeletePresetBtn" type="button">删除整套预设</button>
      </div>
    `;

    bindDetailEvents(scroll, p);
    keepInputsVisible(scroll);
  }

  function renderEntryCard(entry) {
    const isExpanded = expandedEntryId === entry.id;
    const isEditable = isEditableTextSlot(entry.slot);
    const isRand = entry.slot === 'random_head';
    const tok = isEditable ? estimateTokens(entry.content) : 0;
    const dotClass = !entry.enabled ? '' : (isRand ? 'is-rand' : (entry.slot === 'text' ? 'is-on' : 'is-marker'));
    const tagTxt = isRand ? '随机头' : (entry.slot === 'text' ? roleBadgeText(entry.role) : '插槽');
    const isLocked = !!entry.locked;

    return `
      <div class="pr-entry-card" data-entry-id="${escapeHtml(entry.id)}">
        <div class="pr-entry-head">
          <div class="pr-entry-head-left">
            <span class="pr-dot ${dotClass}"></span>
            <span class="pr-entry-title">${escapeHtml(entry.name || '未命名条目')}</span>
            <span class="pr-role-tag">${tagTxt}</span>
            <span class="pr-entry-tok" data-entry-tok="${escapeHtml(entry.id)}">${isEditable ? tok + ' tok' : '动态'}</span>
          </div>
          <div class="pr-entry-head-right">
            ${isLocked ? `<span class="pr-lock-badge" title="已锁定"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg></span>` : ''}
            <button class="pr-switch ${entry.enabled ? 'is-on' : ''}" data-toggle-entry="${escapeHtml(entry.id)}" type="button" aria-label="启用条目"></button>
          </div>
        </div>
        ${isExpanded ? `
          <div class="pr-entry-body">
            <div class="pr-field">
              <div class="pr-section-label">条目名称</div>
              <input class="pr-input" data-entry-field="name" type="text" value="${escapeHtml(entry.name)}" placeholder="例如：核心指令 / 随机头部 1" ${isLocked ? 'disabled' : ''} ${NO_AUTO} />
            </div>
            <div class="pr-field">
              <div class="pr-section-label">条目类型</div>
              <div class="pr-seg is-5">
                ${SLOT_TYPES.map(s => `<button class="pr-seg-btn ${entry.slot === s.id ? 'is-active' : ''}" data-slot="${s.id}" type="button" ${isLocked ? 'disabled' : ''}>${s.label}</button>`).join('')}
              </div>
            </div>
            ${isEditable ? `
              ${isRand ? `<div class="pr-field"><div class="pr-slot-tip">设为「随机头部」的条目会在每轮发消息时，从所有已启用的随机头部中随机抽 1 条放到最前面。也支持直接写 {{random::选项1::选项2}}。</div></div>` : `
              <div class="pr-field">
                <div class="pr-section-label">发送角色</div>
                <div class="pr-seg">
                  <button class="pr-seg-btn ${entry.role === 'system' ? 'is-active' : ''}" data-role="system" type="button" ${isLocked ? 'disabled' : ''}>System</button>
                  <button class="pr-seg-btn ${entry.role === 'user' ? 'is-active' : ''}" data-role="user" type="button" ${isLocked ? 'disabled' : ''}>User</button>
                  <button class="pr-seg-btn ${entry.role === 'assistant' ? 'is-active' : ''}" data-role="assistant" type="button" ${isLocked ? 'disabled' : ''}>Assistant</button>
                </div>
              </div>`}
              <div class="pr-field">
                <div class="pr-section-label">提示词内容</div>
                <textarea class="pr-textarea" data-entry-field="content" placeholder="填写该条目的提示词（支持 {{char}} / {{user}} / {{random::A::B}}）..." ${isLocked ? 'disabled' : ''} ${NO_AUTO}>${escapeHtml(entry.content)}</textarea>
              </div>
            ` : `
              <div class="pr-field"><div class="pr-slot-tip">该条目为「${slotLabelText(entry.slot)}」，对话时会自动在当前顺序位置插入对应数据。</div></div>
            `}
            <div class="pr-entry-footer">
              <div class="pr-entry-footer-left">
                <button class="pr-lock-btn ${isLocked ? 'is-locked' : ''}" data-lock-entry="${escapeHtml(entry.id)}" type="button">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    ${isLocked ? '<rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>' : '<rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/>'}
                  </svg>
                  ${isLocked ? '已锁定' : '锁定'}
                </button>
                <button class="pr-dup-btn" data-dup-entry="${escapeHtml(entry.id)}" type="button">复制</button>
              </div>
              <button class="pr-del-btn" data-del-entry="${escapeHtml(entry.id)}" type="button">删除</button>
            </div>
          </div>
        ` : ''}
      </div>`;
  }

  function updateTokenDashboard(p) {
    const numEl = document.getElementById('prTotalTokenNum');
    if (numEl) numEl.innerHTML = `${calcPresetTokens(p).toLocaleString()} <span class="pr-token-unit">tok</span>`;
  }

  function bindLongPressDrag(wrap, p) {
    let holdTimer = null, draggingCard = null, startX = 0, startY = 0, suppressClick = false;
    const clearTimer = () => { if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; } };
    const syncOrder = () => {
      const ids = Array.from(wrap.querySelectorAll('.pr-entry-card')).map(el => el.getAttribute('data-entry-id'));
      const map = {};
      p.entries.forEach(e => { map[e.id] = e; });
      p.entries = ids.map(id => map[id]).filter(Boolean);
      saveData();
    };

    wrap.addEventListener('touchstart', (e) => {
      const head = e.target.closest('.pr-entry-head');
      if (!head || e.target.closest('button')) return;
      const card = head.closest('.pr-entry-card');
      if (!card || e.touches.length !== 1) return;
      startX = e.touches[0].clientX; startY = e.touches[0].clientY; suppressClick = false;
      clearTimer();
      holdTimer = setTimeout(() => {
        draggingCard = card; suppressClick = true; card.classList.add('is-dragging');
        if (navigator.vibrate) { try { navigator.vibrate(15); } catch (err) {} }
      }, 240);
    }, { passive: true });

    wrap.addEventListener('touchmove', (e) => {
      if (!draggingCard) {
        if (holdTimer && e.touches.length === 1 && Math.hypot(e.touches[0].clientX - startX, e.touches[0].clientY - startY) > 10) clearTimer();
        return;
      }
      e.preventDefault();
      const y = e.touches[0].clientY;
      for (const other of wrap.querySelectorAll('.pr-entry-card')) {
        if (other === draggingCard) continue;
        const rect = other.getBoundingClientRect();
        const mid = rect.top + rect.height / 2;
        if (y < mid && (draggingCard.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_PRECEDING)) { wrap.insertBefore(draggingCard, other); break; }
        if (y > mid && (draggingCard.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING)) { wrap.insertBefore(draggingCard, other.nextSibling); break; }
      }
    }, { passive: false });

    const endDrag = () => { clearTimer(); if (draggingCard) { draggingCard.classList.remove('is-dragging'); draggingCard = null; syncOrder(); } };
    wrap.addEventListener('touchend', endDrag);
    wrap.addEventListener('touchcancel', endDrag);
    wrap.addEventListener('click', (e) => { if (suppressClick) { e.stopPropagation(); e.preventDefault(); suppressClick = false; } }, true);
  }

  function bindDetailEvents(scroll, p) {
    const scene = p.scene || 'online';
    const activeToggle = scroll.querySelector('#prActiveToggle');
    activeToggle.addEventListener('click', () => {
      const next = getActiveIdForScene(scene) === p.id ? '' : p.id;
      setActiveIdForScene(scene, next);
      saveData();
      activeToggle.classList.toggle('is-on', next === p.id);
      renderList();
    });

    const addEntryBtn = scroll.querySelector('#prAddEntryBtn');
    const stitchBtn = scroll.querySelector('#prStitchBtn');
    [addEntryBtn, stitchBtn].forEach(bindPress);

    addEntryBtn.addEventListener('click', () => {
      const entry = { id: uid('ent'), name: '新提示词', role: 'system', slot: 'text', content: '', enabled: true, locked: false };
      p.entries.push(entry);
      expandedEntryId = entry.id;
      saveData();
      renderDetailBody();
    });

    stitchBtn.addEventListener('click', openStitchModal);

    scroll.querySelector('#prDeletePresetBtn').addEventListener('click', () => {
      if (!confirm('确定删除这套预设吗？')) return;
      presets = presets.filter(item => item.id !== p.id);
      if (getActiveIdForScene(scene) === p.id) {
        const fallback = presets.find(item => (item.scene || 'online') === scene);
        setActiveIdForScene(scene, fallback ? fallback.id : '');
      }
      saveData();
      closeDetail();
      showToast('已删除预设');
    });

    const entriesWrap = scroll.querySelector('#prEntriesWrap');
    if (entriesWrap) bindLongPressDrag(entriesWrap, p);

    scroll.querySelectorAll('.pr-entry-card').forEach(card => {
      const entryId = card.getAttribute('data-entry-id');
      const entry = p.entries.find(e => e.id === entryId);
      if (!entry) return;

      card.querySelector('.pr-entry-head').addEventListener('click', (e) => {
        if (e.target.closest('button')) return;
        expandedEntryId = expandedEntryId === entryId ? null : entryId;
        renderDetailBody();
      });

      const toggleBtn = card.querySelector(`[data-toggle-entry="${entryId}"]`);
      if (toggleBtn) toggleBtn.addEventListener('click', (e) => { e.stopPropagation(); entry.enabled = !entry.enabled; saveData(); renderDetailBody(); });

      const lockBtn = card.querySelector(`[data-lock-entry="${entryId}"]`);
      if (lockBtn) { bindPress(lockBtn); lockBtn.addEventListener('click', () => { entry.locked = !entry.locked; saveData(); renderDetailBody(); }); }

      const dupBtn = card.querySelector(`[data-dup-entry="${entryId}"]`);
      if (dupBtn) {
        bindPress(dupBtn);
        dupBtn.addEventListener('click', () => {
          const idx = p.entries.findIndex(e => e.id === entryId);
          if (idx === -1) return;
          const copy = Object.assign({}, entry, { id: uid('ent'), name: (entry.name || '提示词') + ' 副本', locked: false });
          p.entries.splice(idx + 1, 0, copy);
          expandedEntryId = copy.id;
          saveData();
          renderDetailBody();
          showToast('已复制条目');
        });
      }

      const nameInp = card.querySelector('[data-entry-field="name"]');
      if (nameInp) nameInp.addEventListener('input', () => {
        entry.name = nameInp.value;
        const t = card.querySelector('.pr-entry-title');
        if (t) t.textContent = entry.name || '未命名条目';
        saveData();
      });

      const contentInp = card.querySelector('[data-entry-field="content"]');
      if (contentInp) contentInp.addEventListener('input', () => {
        entry.content = contentInp.value;
        const tokBadge = card.querySelector(`[data-entry-tok="${entryId}"]`);
        if (tokBadge) tokBadge.textContent = `${estimateTokens(entry.content)} tok`;
        saveData();
        updateTokenDashboard(p);
      });

      card.querySelectorAll('[data-role]').forEach(btn => btn.addEventListener('click', () => { if (entry.locked) return; entry.role = btn.getAttribute('data-role'); saveData(); renderDetailBody(); }));
      card.querySelectorAll('[data-slot]').forEach(btn => btn.addEventListener('click', () => { if (entry.locked) return; entry.slot = btn.getAttribute('data-slot'); saveData(); renderDetailBody(); }));

      const delBtn = card.querySelector(`[data-del-entry="${entryId}"]`);
      if (delBtn) {
        bindPress(delBtn);
        delBtn.addEventListener('click', () => {
          if (entry.locked && !confirm('该条目已锁定，确定要删除吗？')) return;
          p.entries = p.entries.filter(e => e.id !== entryId);
          if (expandedEntryId === entryId) expandedEntryId = null;
          saveData();
          renderDetailBody();
        });
      }
    });
  }

  function parseSTPreset(json, fallbackName, scene) {
    const rawPrompts = Array.isArray(json.prompts) ? json.prompts : [];
    const promptMap = {};
    rawPrompts.forEach(item => { if (item && item.identifier) promptMap[item.identifier] = item; });
    const markerMap = { charDescription: 'char', charPersonality: 'char', worldInfoBefore: 'lore_before', worldInfoAfter: 'lore_after', chatHistory: 'history' };

    let ordered = [];
    if (Array.isArray(json.prompt_order)) {
      const orderGroup = json.prompt_order.find(g => Array.isArray(g.order) && g.order.length) || json.prompt_order[0];
      if (orderGroup && Array.isArray(orderGroup.order)) {
        orderGroup.order.forEach(o => {
          const item = promptMap[o.identifier];
          if (!item) return;
          ordered.push({
            id: uid('ent'),
            name: item.name || o.identifier,
            role: ['system', 'user', 'assistant'].includes(item.role) ? item.role : 'system',
            slot: item.slot === 'random_head' ? 'random_head' : (markerMap[o.identifier] || 'text'),
            content: item.content || '',
            enabled: o.enabled !== false,
            locked: !!item.locked
          });
        });
      }
    }
    if (!ordered.length && rawPrompts.length) {
      ordered = rawPrompts.map(item => ({
        id: uid('ent'),
        name: item.name || item.identifier || '提示词',
        role: ['system', 'user', 'assistant'].includes(item.role) ? item.role : 'system',
        slot: item.slot === 'random_head' ? 'random_head' : (markerMap[item.identifier] || 'text'),
        content: item.content || '',
        enabled: item.enabled !== false,
        locked: !!item.locked
      }));
    }
    return { id: uid('pr'), scene: scene || (json.scene === 'offline' ? 'offline' : 'online'), name: json.name || fallbackName || '导入的预设', entries: ordered };
  }

  function exportPresetById(id) {
    const p = presets.find(item => item.id === id);
    if (!p) return;
    const slotToST = { char: 'charDescription', lore_before: 'worldInfoBefore', lore_after: 'worldInfoAfter', history: 'chatHistory' };
    const prompts = [], order = [];
    (p.entries || []).forEach(entry => {
      const identifier = slotToST[entry.slot] || entry.id;
      prompts.push({
        identifier,
        name: entry.name || '提示词',
        role: entry.role || 'system',
        slot: entry.slot,
        content: isEditableTextSlot(entry.slot) ? (entry.content || '') : '',
        system_prompt: true,
        marker: !isEditableTextSlot(entry.slot),
        locked: !!entry.locked
      });
      order.push({ identifier, enabled: !!entry.enabled });
    });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify({ name: p.name, scene: p.scene || 'online', prompts, prompt_order: [{ character_id: 100001, order }] }, null, 2)], { type: 'application/json' }));
    a.download = `${(p.name || 'preset').replace(/[\\/:*?"<>|]/g, '_')}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(a.href);
  }

  window.PhonePresets = {
    getPresets: (scene) => scene ? presets.filter(p => (p.scene || 'online') === scene) : presets.slice(),
    getActivePreset: (scene) => {
      const targetScene = scene === 'offline' ? 'offline' : 'online';
      const id = getActiveIdForScene(targetScene);
      const list = presets.filter(p => (p.scene || 'online') === targetScene);
      return list.find(p => p.id === id) || list[0] || null;
    },
    estimateTokens,
    calcPresetTokens
  };

  function boot() {
    const root = document.getElementById('app-presets');
    if (!root) return;
    loadData();
    renderDOM();
    new MutationObserver(() => {
      if (root.classList.contains('open')) { loadData(); renderList(); }
    }).observe(root, { attributes: true, attributeFilter: ['class'] });
  }

  if (document.getElementById('app-presets')) boot();
  else document.addEventListener('DOMContentLoaded', boot);
})();