/* =========================================================
   记忆 App 主入口 (apps/memory/memory.js ?v=3)
   - 依赖：memory-core.js / memory-planet-3d.js / memory-detail.js
   - 精简设置页（直接复用 API App 模型）+ 头像居中名片墙 (Day / Mem / Vector)
   ========================================================= */
(function () {
  var root = document.getElementById('app-memory');
  var Core = window._PhoneMemoryCore;
  if (!root || !Core) return;

  var NO_AUTO = 'autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"';
  var SVG_SEARCH = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7.5"/><line x1="20" y1="20" x2="16.4" y2="16.4"/></svg>';
  var SVG_CLOSE = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';
  var SVG_PLUS = '<svg viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>';
  var SVG_TAB_SETTINGS = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-badge-question-mark"><path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76"/><path d="M9 9.5a3 2.5 0 0 1 6 0c0 2-2 2-3 3.5"/><path d="M12 17h.01"/></svg>';
  var SVG_TAB_BOOK = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-notebook-text"><path d="M2 6h4"/><path d="M2 10h4"/><path d="M2 14h4"/><path d="M2 18h4"/><rect width="16" height="20" x="4" y="2" rx="2"/><path d="M9.5 8h5"/><path d="M9.5 12H16"/><path d="M9.5 16H14"/></svg>';

  var currentTab = 'settings';
  var searchOpen = false;
  var searchKeyword = '';
  var editingMemId = '';
  var modalLayer = 'long';
  var modalArc = false;
  var fetchedEmbedModels = [];
  var simCharId = 'global';
  var simQuery = '';
  var simResults = null;
  var syncingVec = false;
  var toastTimer = null;

  function esc(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function formatCompactNum(n) {
    var num = Number(n) || 0;
    if (num >= 1000) return (num / 1000).toFixed(num >= 10000 ? 0 : 1).replace(/\.0$/, '') + 'k';
    return String(num);
  }

  function bindPress(el) {
    if (!el || el.dataset.pressBound) return;
    el.dataset.pressBound = '1';
    var sx = 0, sy = 0;
    el.addEventListener('touchstart', function (e) {
      if (e.touches && e.touches[0]) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }
      el.classList.add('is-pressed');
    }, { passive: true });
    el.addEventListener('touchmove', function (e) {
      if (!e.touches || !e.touches[0]) return;
      if (Math.hypot(e.touches[0].clientX - sx, e.touches[0].clientY - sy) > 10) el.classList.remove('is-pressed');
    }, { passive: true });
    var clear = function () { el.classList.remove('is-pressed'); };
    el.addEventListener('touchend', clear, { passive: true });
    el.addEventListener('touchcancel', clear, { passive: true });
    el.addEventListener('mousedown', function () { el.classList.add('is-pressed'); });
    el.addEventListener('mouseup', clear);
    el.addEventListener('mouseleave', clear);
  }

  function showToast(msg) {
    var el = document.getElementById('mmToast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2000);
  }

  function syncKbViewport() {
    var vv = window.visualViewport;
    var vh = vv ? vv.height : window.innerHeight;
    var kbOpen = vv ? ((window.innerHeight - vh) > 80) : false;
    var wrap = document.getElementById('mmWrap');
    if (wrap) wrap.classList.toggle('is-kb-open', kbOpen);
    root.querySelectorAll('.mm-modal.open').forEach(function (m) {
      m.style.height = kbOpen ? (vh + 'px') : '';
      m.style.bottom = kbOpen ? 'auto' : '';
      m.classList.toggle('is-kb-open', kbOpen);
    });
  }

  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', syncKbViewport);
    window.visualViewport.addEventListener('scroll', syncKbViewport);
  }

  root.innerHTML =
    '<div class="mm-wrap" id="mmWrap">' +
      '<div class="mm-header">' +
        '<div class="mm-header-left">' +
          '<div class="mu-back-sm" id="mmBackBtn" data-close-app aria-label="返回">' +
            '<svg viewBox="0 0 24 24"><polyline points="15 18 9 12 15 6"></polyline></svg>' +
          '</div>' +
          '<div class="mm-title" id="mmTitle">记忆设置</div>' +
        '</div>' +
        '<div class="mm-header-actions">' +
          '<button class="mm-icon-btn" id="mmSearchBtn" type="button" aria-label="搜索" style="display:none;">' + SVG_SEARCH + '</button>' +
          '<button class="mm-pill-btn" id="mmAddBtn" type="button" style="display:none;">+ 新建</button>' +
        '</div>' +
      '</div>' +

      '<div class="mm-search-wrap" id="mmSearchWrap">' +
        '<div class="mm-search-box">' +
          '<span class="mm-search-icon">' + SVG_SEARCH + '</span>' +
          '<input class="mm-search-input" id="mmSearchInput" type="text" placeholder="搜索角色名称或记忆内容" ' + NO_AUTO + ' />' +
          '<button class="mm-search-clear" id="mmSearchClear" type="button" aria-label="清空">' + SVG_CLOSE + '</button>' +
        '</div>' +
        '<button class="mm-search-cancel" id="mmSearchCancel" type="button">取消</button>' +
      '</div>' +

      '<div class="mm-body">' +
        '<div class="mm-panel active" id="mmPanelSettings"></div>' +
        '<div class="mm-panel" id="mmPanelBook"></div>' +
      '</div>' +

      '<div class="lg-bottom-bar mm-bottom-bar" id="mmBottomBar">' +
        '<div class="mm-tab-indicator"></div>' +
        '<button class="mm-tab active" data-mm-tab="settings" type="button">' + SVG_TAB_SETTINGS + '<span>设置</span></button>' +
        '<button class="mm-tab" data-mm-tab="book" type="button">' + SVG_TAB_BOOK + '<span>记忆本</span></button>' +
      '</div>' +

      '<div class="mm-modal" id="mmModal">' +
        '<div class="mm-dialog">' +
          '<div class="mm-dialog-head">' +
            '<div class="mm-dialog-title" id="mmModalTitle">新建记忆</div>' +
            '<button class="mm-icon-circle" id="mmCloseModal" type="button" aria-label="关闭">' + SVG_CLOSE + '</button>' +
          '</div>' +
          '<div class="mm-label">归属角色</div>' +
          '<select class="mm-select" id="mmModalCharSel"></select>' +
          '<div class="mm-field">' +
            '<div class="mm-label">记忆层级</div>' +
            '<div class="mm-seg" id="mmModalLayerSeg">' +
              '<button class="mm-seg-btn" data-m-layer="core" type="button">核心</button>' +
              '<button class="mm-seg-btn" data-m-layer="short" type="button">短期</button>' +
              '<button class="mm-seg-btn active" data-m-layer="long" type="button">长期</button>' +
            '</div>' +
          '</div>' +
          '<div class="mm-field">' +
            '<div class="mm-label">记忆内容</div>' +
            '<div class="mm-input-box"><textarea class="mm-textarea" id="mmModalContent" placeholder="记录事件时间、人物与关键内容" ' + NO_AUTO + '></textarea></div>' +
          '</div>' +
          '<div class="mm-field">' +
            '<div class="mm-label">关键词（可选，空格分隔）</div>' +
            '<div class="mm-input-box"><input type="text" class="mm-input" id="mmModalKeywords" placeholder="例如：甜品 约定 生日" ' + NO_AUTO + ' /></div>' +
          '</div>' +
          '<div class="mm-row" style="margin-top:12px;">' +
            '<span class="mm-label" style="margin:0;">标记为未完约定 / 伏笔</span>' +
            '<button class="mm-switch" id="mmModalArcSwitch" type="button"><div class="mm-switch-thumb"></div></button>' +
          '</div>' +
          '<button class="mm-primary-btn" id="mmSaveBtn" type="button">保存</button>' +
        '</div>' +
      '</div>' +

      '<input type="file" id="mmImportFile" accept=".json,application/json" style="display:none" />' +
      '<div class="mm-toast" id="mmToast"></div>' +
    '</div>';

  /* ====== 记忆本：头像居中 + 名字居中 + Day / Mem / Vector ====== */
  function calcCharStats(charId) {
    var list = Core.getMemories().filter(function (m) { return m.charId === charId; });
    var vec = 0, minTs = Infinity;
    list.forEach(function (m) {
      if (m.hasVector) vec++;
      var ts = Number(m.createdAt) || 0;
      if (ts > 0 && ts < minTs) minTs = ts;
    });
    var days = (list.length > 0 && minTs < Infinity) ? Math.max(1, Math.floor((Date.now() - minTs) / 86400000) + 1) : 0;
    return { days: days, count: list.length, vec: vec };
  }

  function renderBookPanel() {
    var box = document.getElementById('mmPanelBook');
    if (!box) return;
    var chars = Core.getCharsList();
    var kw = searchKeyword.trim().toLowerCase();

    var cards = [{ id: 'global', name: '通用记忆', avatar: '', isGlobal: true }];
    chars.forEach(function (c) {
      cards.push({ id: c.id, name: c.name || c.nickname || '未命名', avatar: Core.getCharAvatar(c.id), isGlobal: false });
    });

    if (kw) {
      cards = cards.filter(function (item) {
        if (item.name.toLowerCase().indexOf(kw) !== -1) return true;
        return Core.getMemories().some(function (m) {
          if (m.charId !== item.id) return false;
          return String(m.content || '').toLowerCase().indexOf(kw) !== -1 ||
            Core.splitKeywords(m.keywords).join(' ').toLowerCase().indexOf(kw) !== -1;
        });
      });
    }

    if (!cards.length) {
      box.innerHTML = '<div class="mm-empty"><div class="mm-empty-title">未找到匹配的角色</div><div class="mm-empty-sub">可尝试更换关键词或清空搜索</div></div>';
      return;
    }

    box.innerHTML = '<div class="mm-char-grid">' + cards.map(function (c) {
      var st = calcCharStats(c.id);
      var avatarHtml = c.avatar
        ? '<img src="' + esc(c.avatar) + '" alt="" />'
        : (c.isGlobal
          ? '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 3a13 13 0 0 0 0 18 13 13 0 0 0 0-18"/><path d="M3 12h18"/></svg>'
          : esc(c.name.slice(0, 1)));
      return (
        '<div class="mm-char-card" data-open-char="' + esc(c.id) + '">' +
          '<div class="mm-char-avatar">' + avatarHtml + '</div>' +
          '<div class="mm-char-name">' + esc(c.name) + '</div>' +
          '<div class="mm-char-stats">' +
            '<div class="mm-stat-col"><div class="mm-stat-num">' + formatCompactNum(st.days) + '</div><div class="mm-stat-label">Day</div></div>' +
            '<div class="mm-stat-col"><div class="mm-stat-num">' + formatCompactNum(st.count) + '</div><div class="mm-stat-label">Mem</div></div>' +
            '<div class="mm-stat-col"><div class="mm-stat-num">' + formatCompactNum(st.vec) + '</div><div class="mm-stat-label">Vector</div></div>' +
          '</div>' +
          '<button class="mm-char-enter" data-enter-char="' + esc(c.id) + '" type="button" aria-label="进入">' + SVG_PLUS + '</button>' +
        '</div>'
      );
    }).join('') + '</div>';

    box.querySelectorAll('.mm-char-card, .mm-char-enter').forEach(bindPress);
  }

  /* ====== 设置页（自动复用 API App 配置） ====== */
  function renderSettingsPanel() {
    var box = document.getElementById('mmPanelSettings');
    if (!box) return;
    var cfg = Core.getCfg();
    var chars = Core.getCharsList();
    var ep = Core.resolveSummaryEndpoint();
    var epHint = ep
      ? ('当前自动复用 API 配置中的' + (ep.isSub ? '副 API' : '主语言模型') + '：' + ep.model)
      : '尚未检测到已配置的语言模型，请先在 API App 中配置';

    var embedModelsHtml = fetchedEmbedModels.length
      ? '<div class="mm-models-box">' + fetchedEmbedModels.map(function (id) {
          return '<button class="mm-model-chip' + (cfg.embedModel === id ? ' active' : '') + '" data-pick-embed-model="' + esc(id) + '" type="button">' + esc(id) + '</button>';
        }).join('') + '</div>'
      : '';

    var simOptions = '<option value="global"' + (simCharId === 'global' ? ' selected' : '') + '>通用记忆</option>' +
      chars.map(function (c) {
        return '<option value="' + esc(c.id) + '"' + (simCharId === c.id ? ' selected' : '') + '>' + esc(c.name || c.nickname || '未命名') + '</option>';
      }).join('');

    var simResultHtml = '';
    if (Array.isArray(simResults)) {
      simResultHtml = simResults.length
        ? '<div class="mm-sim-results">' + simResults.map(function (m) {
            var badge = m.layer === 'core' ? '核心常驻' : (m.layer === 'short' ? '短期常驻' : (m.hasVector ? '长期 · 向量' : '长期 · 本地'));
            return '<div class="mm-sim-item"><div class="mm-sim-meta">' + badge + ' · ' + esc(Core.getCharName(m.charId)) + '</div>' + esc(m.content) + '</div>';
          }).join('') + '</div>'
        : '<div class="mm-sim-results"><div class="mm-sim-item" style="color:var(--mm-muted);text-align:center;">该角色暂无可命中的记忆</div></div>';
    }

    box.innerHTML =
      '<div class="mm-card">' +
        '<div class="mm-row">' +
          '<div>' +
            '<div class="mm-row-title">自动记忆</div>' +
            '<div class="mm-row-sub">达到设定轮数自动记入短期记忆（自带去重，本地零费用）</div>' +
          '</div>' +
          '<button class="mm-switch' + (cfg.autoEnabled ? ' on' : '') + '" id="mmAutoSwitch" type="button"><div class="mm-switch-thumb"></div></button>' +
        '</div>' +

        '<div class="mm-row mm-row-divider">' +
          '<div>' +
            '<div class="mm-row-title">AI 摘要总结</div>' +
            '<div class="mm-row-sub">开启后自动调用 API App 的副 API / 主模型提炼重点与关键词</div>' +
          '</div>' +
          '<button class="mm-switch' + (cfg.autoSummarize ? ' on' : '') + '" id="mmSummarizeSwitch" type="button"><div class="mm-switch-thumb"></div></button>' +
        '</div>' +

        (cfg.autoSummarize ? (
          '<div class="mm-row-divider">' +
            '<div class="mm-row-sub" style="margin-top:0;margin-bottom:10px;">' + esc(epHint) + '</div>' +
            '<div class="mm-label">总结风格模板</div>' +
            '<div class="mm-seg">' +
              Core.SUM_TEMPLATES.map(function (t) {
                return '<button class="mm-seg-btn' + (cfg.sumPrompt === t.prompt ? ' active' : '') + '" data-sum-tpl="' + t.id + '" type="button">' + esc(t.label) + '</button>';
              }).join('') +
            '</div>' +
            '<div class="mm-field">' +
              '<div class="mm-label">总结提示词</div>' +
              '<div class="mm-input-box"><textarea class="mm-textarea" id="mmSumPrompt" ' + NO_AUTO + '>' + esc(cfg.sumPrompt) + '</textarea></div>' +
            '</div>' +
          '</div>'
        ) : '') +

        '<div class="mm-field">' +
          '<div class="mm-label">记录周期</div>' +
          '<div class="mm-seg">' +
            [10, 15, 20].map(function (n) {
              return '<button class="mm-seg-btn' + (cfg.autoEvery === n ? ' active' : '') + '" data-set-every="' + n + '" type="button">每 ' + n + ' 句</button>';
            }).join('') +
          '</div>' +
        '</div>' +

        '<div class="mm-field">' +
          '<div class="mm-label">长期检索条数（核心与近期短期独立常驻，不占此名额）</div>' +
          '<div class="mm-seg">' +
            [3, 4, 6].map(function (k) {
              return '<button class="mm-seg-btn' + (cfg.topK === k ? ' active' : '') + '" data-set-topk="' + k + '" type="button">' + k + ' 条</button>';
            }).join('') +
          '</div>' +
        '</div>' +
      '</div>' +

      '<div class="mm-card">' +
        '<div class="mm-row">' +
          '<div>' +
            '<div class="mm-row-title">向量检索 (Embedding)</div>' +
            '<div class="mm-row-sub">可选叠加项；开启后按语义相似度翻找长期记忆</div>' +
          '</div>' +
          '<button class="mm-switch' + (cfg.embedEnabled ? ' on' : '') + '" id="mmEmbedSwitch" type="button"><div class="mm-switch-thumb"></div></button>' +
        '</div>' +

        (cfg.embedEnabled ? (
          '<div>' +
            '<div class="mm-preset-grid">' +
              Core.EMBED_PRESETS.map(function (p) {
                return '<button class="mm-preset-btn" data-embed-preset="' + p.id + '" type="button">' + esc(p.label) + '</button>';
              }).join('') +
            '</div>' +
            '<div class="mm-field"><div class="mm-label">Base URL</div><div class="mm-input-box"><input type="text" class="mm-input" id="mmEmbedUrl" value="' + esc(cfg.embedUrl) + '" placeholder="https://api.siliconflow.cn/v1" ' + NO_AUTO + '></div></div>' +
            '<div class="mm-field"><div class="mm-label">API Key</div><div class="mm-input-box"><input type="password" class="mm-input" id="mmEmbedKey" value="' + esc(cfg.embedKey) + '" placeholder="sk-..." ' + NO_AUTO + '></div></div>' +
            '<div class="mm-field"><div class="mm-label">向量模型</div><div class="mm-input-box"><input type="text" class="mm-input" id="mmEmbedModel" value="' + esc(cfg.embedModel) + '" placeholder="BAAI/bge-m3" ' + NO_AUTO + '><button class="mm-fetch-btn" id="mmFetchEmbedBtn" type="button">拉取模型</button></div>' + embedModelsHtml + '</div>' +
            '<div class="mm-btn-row"><button class="mm-action-btn" id="mmTestEmbedBtn" type="button">测试连接</button><button class="mm-action-btn is-dark" id="mmSyncVecBtn" type="button">补全向量</button></div>' +
          '</div>'
        ) : '') +
      '</div>' +

      '<div class="mm-card">' +
        '<div class="mm-row-title">模拟捞记忆</div>' +
        '<div class="mm-row-sub">输入一句聊天内容，预览当前会给角色注入哪些记忆</div>' +
        '<div class="mm-field"><select class="mm-select" id="mmSimCharSel">' + simOptions + '</select></div>' +
        '<div class="mm-field"><div class="mm-input-box"><input type="text" class="mm-input" id="mmSimInput" value="' + esc(simQuery) + '" placeholder="输入测试话题，如：周末吃甜品" ' + NO_AUTO + ' /><button class="mm-fetch-btn" id="mmSimRunBtn" type="button">测试</button></div></div>' +
        simResultHtml +
      '</div>' +

      '<div class="mm-card">' +
        '<div class="mm-row-title">记忆备份与管理</div>' +
        '<div class="mm-row-sub">共 ' + Core.getMemories().length + ' 条本地记忆，支持导出或去重合并导入</div>' +
        '<div class="mm-btn-row"><button class="mm-action-btn" id="mmExportBtn" type="button">导出备份</button><button class="mm-action-btn" id="mmImportBtn" type="button">导入备份</button></div>' +
        '<button class="mm-action-btn is-danger" id="mmClearAllBtn" type="button" style="width:100%;margin-top:10px;">清空全部本地记忆</button>' +
      '</div>';

    var bindInp = function (id, fn) { var el = document.getElementById(id); if (el) el.addEventListener('input', function () { fn(el.value); }); };
    bindInp('mmSumPrompt', function (v) { cfg.sumPrompt = v; Core.saveCfg(); });
    bindInp('mmEmbedUrl', function (v) { cfg.embedUrl = v; Core.saveCfg(); });
    bindInp('mmEmbedKey', function (v) { cfg.embedKey = v; Core.saveCfg(); });
    bindInp('mmEmbedModel', function (v) { cfg.embedModel = v; Core.saveCfg(); });
    bindInp('mmSimInput', function (v) { simQuery = v; });

    var simSel = document.getElementById('mmSimCharSel');
    if (simSel) simSel.addEventListener('change', function () { simCharId = simSel.value; simResults = null; renderSettingsPanel(); });
    box.querySelectorAll('button').forEach(bindPress);
  }

  /* ====== 搜索与新建/编辑弹窗 ====== */
  function setSearchOpen(open) {
    searchOpen = !!open;
    var wrap = document.getElementById('mmSearchWrap');
    var btn = document.getElementById('mmSearchBtn');
    var inp = document.getElementById('mmSearchInput');
    var clr = document.getElementById('mmSearchClear');
    if (wrap) wrap.classList.toggle('is-open', searchOpen);
    if (btn) btn.classList.toggle('is-active', searchOpen);
    if (searchOpen) { if (inp) setTimeout(function () { inp.focus(); }, 60); }
    else {
      searchKeyword = '';
      if (inp) { inp.value = ''; inp.blur(); }
      if (clr) clr.classList.remove('is-show');
      renderBookPanel();
    }
  }

  function syncModalLayerUI() {
    root.querySelectorAll('#mmModalLayerSeg [data-m-layer]').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-m-layer') === modalLayer);
    });
  }

  function openMemoryModal(memObj, defaultCharId, defaultLayer) {
    editingMemId = memObj ? memObj.id : '';
    modalLayer = memObj ? (memObj.layer || 'long') : (defaultLayer || 'long');
    modalArc = memObj ? !!memObj.isArc : false;

    var sel = document.getElementById('mmModalCharSel');
    sel.innerHTML = '<option value="global">通用记忆</option>' + Core.getCharsList().map(function (c) {
      return '<option value="' + esc(c.id) + '">' + esc(c.name || c.nickname || '未命名') + '</option>';
    }).join('');
    sel.value = memObj ? (memObj.charId || 'global') : (defaultCharId || 'global');

    document.getElementById('mmModalTitle').textContent = memObj ? '编辑记忆' : '新建记忆';
    document.getElementById('mmModalContent').value = memObj ? (memObj.content || '') : '';
    document.getElementById('mmModalKeywords').value = memObj ? Core.splitKeywords(memObj.keywords).join(' ') : '';
    document.getElementById('mmModalArcSwitch').classList.toggle('on', modalArc);
    syncModalLayerUI();
    document.getElementById('mmModal').classList.add('open');
  }

  function closeMemoryModal() {
    var modal = document.getElementById('mmModal');
    modal.classList.remove('open', 'is-kb-open');
    modal.style.height = '';
    modal.style.bottom = '';
  }

  function switchTab(tab) {
    currentTab = tab;
    var isBook = tab === 'book';
    if (!isBook && searchOpen) setSearchOpen(false);
    document.getElementById('mmBottomBar').classList.toggle('is-book', isBook);
    document.getElementById('mmTitle').textContent = isBook ? '记忆本' : '记忆设置';
    document.getElementById('mmSearchBtn').style.display = isBook ? 'inline-flex' : 'none';
    document.getElementById('mmAddBtn').style.display = isBook ? 'inline-flex' : 'none';
    document.getElementById('mmPanelSettings').classList.toggle('active', !isBook);
    document.getElementById('mmPanelBook').classList.toggle('active', isBook);
    root.querySelectorAll('.mm-tab').forEach(function (el) { el.classList.toggle('active', el.getAttribute('data-mm-tab') === tab); });
    if (isBook) renderBookPanel();
    else renderSettingsPanel();
  }

  // 挂载 3D 小行星详情页
  if (window._PhoneMemoryDetail) {
    window._PhoneMemoryDetail.mount(document.getElementById('mmWrap'), {
      bindPress: bindPress,
      showToast: showToast,
      openMemoryModal: openMemoryModal
    });
  }

  Core.onChange(function () {
    if (currentTab === 'book') renderBookPanel();
    if (window._PhoneMemoryDetail) window._PhoneMemoryDetail.refresh();
  });

  ['mmBackBtn', 'mmSearchBtn', 'mmSearchCancel', 'mmAddBtn', 'mmCloseModal', 'mmSaveBtn'].forEach(function (id) {
    bindPress(document.getElementById(id));
  });
  root.querySelectorAll('.mm-tab, #mmModalLayerSeg button').forEach(bindPress);

  root.querySelectorAll('.mm-tab').forEach(function (el) {
    el.addEventListener('click', function () { switchTab(el.getAttribute('data-mm-tab')); });
  });
  document.getElementById('mmSearchBtn').addEventListener('click', function () { setSearchOpen(!searchOpen); });
  document.getElementById('mmSearchCancel').addEventListener('click', function () { setSearchOpen(false); });
  document.getElementById('mmSearchClear').addEventListener('click', function () {
    searchKeyword = '';
    var inp = document.getElementById('mmSearchInput');
    inp.value = '';
    document.getElementById('mmSearchClear').classList.remove('is-show');
    renderBookPanel();
    inp.focus();
  });
  document.getElementById('mmSearchInput').addEventListener('input', function () {
    searchKeyword = this.value || '';
    document.getElementById('mmSearchClear').classList.toggle('is-show', !!searchKeyword);
    renderBookPanel();
  });

  document.getElementById('mmAddBtn').addEventListener('click', function () { openMemoryModal(null, 'global', 'long'); });
  document.getElementById('mmCloseModal').addEventListener('click', closeMemoryModal);
  document.getElementById('mmModal').addEventListener('click', function (e) { if (e.target === this) closeMemoryModal(); });
  document.getElementById('mmModalLayerSeg').addEventListener('click', function (e) {
    var b = e.target.closest('[data-m-layer]');
    if (b) { modalLayer = b.getAttribute('data-m-layer'); syncModalLayerUI(); }
  });
  document.getElementById('mmModalArcSwitch').addEventListener('click', function () {
    modalArc = !modalArc;
    this.classList.toggle('on', modalArc);
  });

  document.getElementById('mmSaveBtn').addEventListener('click', function () {
    var text = document.getElementById('mmModalContent').value.trim();
    if (!text) { showToast('请填写记忆内容'); return; }
    var charId = document.getElementById('mmModalCharSel').value || 'global';
    var kws = document.getElementById('mmModalKeywords').value || '';
    closeMemoryModal();
    if (editingMemId) {
      Core.updateMemory(editingMemId, { charId: charId, layer: modalLayer, content: text, keywords: kws, isArc: modalArc }).then(function () {
        showToast('已更新记忆');
      });
    } else {
      Core.addMemory({ charId: charId, layer: modalLayer, content: text, keywords: kws, isArc: modalArc, source: 'manual' }).then(function () {
        showToast('已保存记忆');
      });
    }
  });

  document.getElementById('mmPanelBook').addEventListener('click', function (e) {
    var enterBtn = e.target.closest('[data-enter-char]');
    var card = e.target.closest('[data-open-char]');
    var cid = enterBtn ? enterBtn.getAttribute('data-enter-char') : (card ? card.getAttribute('data-open-char') : '');
    if (cid && window._PhoneMemoryDetail) window._PhoneMemoryDetail.open(cid);
  });

  document.getElementById('mmImportFile').addEventListener('change', function (e) {
    var file = e.target.files && e.target.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var parsed = JSON.parse(reader.result);
        var arr = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.memories) ? parsed.memories : []);
        if (!arr.length) { showToast('备份文件中无有效记忆'); return; }
        var added = Core.importMemories(arr);
        renderSettingsPanel();
        showToast(added ? ('已导入 ' + added + ' 条记忆') : '记忆均已存在，无新增');
      } catch (err) { showToast('导入失败，请确认是有效 JSON 备份'); }
    };
    reader.readAsText(file);
    this.value = '';
  });

  document.getElementById('mmPanelSettings').addEventListener('click', function (e) {
    var cfg = Core.getCfg();
    if (e.target.closest('#mmAutoSwitch')) { cfg.autoEnabled = !cfg.autoEnabled; Core.saveCfg(); renderSettingsPanel(); return; }
    if (e.target.closest('#mmSummarizeSwitch')) { cfg.autoSummarize = !cfg.autoSummarize; Core.saveCfg(); renderSettingsPanel(); return; }
    var tplBtn = e.target.closest('[data-sum-tpl]');
    if (tplBtn) {
      var tpl = Core.SUM_TEMPLATES.find(function (t) { return t.id === tplBtn.getAttribute('data-sum-tpl'); });
      if (tpl) { cfg.sumPrompt = tpl.prompt; Core.saveCfg(); renderSettingsPanel(); }
      return;
    }
    if (e.target.closest('#mmEmbedSwitch')) { cfg.embedEnabled = !cfg.embedEnabled; Core.saveCfg(); renderSettingsPanel(); return; }
    var presetBtn = e.target.closest('[data-embed-preset]');
    if (presetBtn) {
      var found = Core.EMBED_PRESETS.find(function (p) { return p.id === presetBtn.getAttribute('data-embed-preset'); });
      if (found) {
        cfg.embedUrl = found.url; cfg.embedModel = found.model; fetchedEmbedModels = [];
        Core.saveCfg(); renderSettingsPanel(); showToast('已填入 ' + found.label + '，填写 Key 即可');
      }
      return;
    }
    if (e.target.closest('#mmFetchEmbedBtn')) {
      showToast('正在拉取模型...');
      Core.fetchModelsList(cfg.embedUrl, cfg.embedKey).then(function (list) {
        list.sort(function (a, b) { return (/embed|bge/i.test(a) ? 0 : 1) - (/embed|bge/i.test(b) ? 0 : 1); });
        fetchedEmbedModels = list; renderSettingsPanel(); showToast('已拉取 ' + list.length + ' 个模型');
      }).catch(function (err) { showToast((err && err.message) || '拉取失败'); });
      return;
    }
    var embedChip = e.target.closest('[data-pick-embed-model]');
    if (embedChip) { cfg.embedModel = embedChip.getAttribute('data-pick-embed-model'); Core.saveCfg(); renderSettingsPanel(); return; }
    var everyBtn = e.target.closest('[data-set-every]');
    if (everyBtn) { cfg.autoEvery = parseInt(everyBtn.getAttribute('data-set-every'), 10) || 15; Core.saveCfg(); renderSettingsPanel(); return; }
    var topkBtn = e.target.closest('[data-set-topk]');
    if (topkBtn) { cfg.topK = parseInt(topkBtn.getAttribute('data-set-topk'), 10) || 4; Core.saveCfg(); renderSettingsPanel(); return; }
    if (e.target.closest('#mmTestEmbedBtn')) {
      showToast('正在测试向量连接...');
      Core.fetchEmbedding('测试记忆连通性').then(function (vec) { showToast('连接成功（维度 ' + vec.length + '）'); }).catch(function (err) { showToast((err && err.message) || '连接失败'); });
      return;
    }
    if (e.target.closest('#mmSyncVecBtn')) {
      if (syncingVec) return;
      var pending = Core.getMemories().filter(function (m) { return !m.hasVector && m.content; });
      if (!pending.length) { showToast('所有记忆均已建立向量'); return; }
      syncingVec = true;
      showToast('正在补全 ' + pending.length + ' 条向量...');
      Promise.all(pending.map(Core.buildVectorForMemory)).then(function () { syncingVec = false; showToast('向量补全完成'); });
      return;
    }
    if (e.target.closest('#mmSimRunBtn')) {
      if (!simQuery.trim()) { showToast('请先输入一句测试话题'); return; }
      Core.search(simQuery.trim(), { charId: simCharId, dryRun: true }).then(function (res) { simResults = res; renderSettingsPanel(); });
      return;
    }
    if (e.target.closest('#mmExportBtn')) {
      var blob = new Blob([JSON.stringify({ exportedAt: Date.now(), memories: Core.getMemories() }, null, 2)], { type: 'application/json' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'phone_memories_' + Core.formatDateTag(Date.now()) + '.json';
      document.body.appendChild(a); a.click(); a.remove();
      URL.revokeObjectURL(a.href);
      showToast('已导出记忆备份');
      return;
    }
    if (e.target.closest('#mmImportBtn')) { document.getElementById('mmImportFile').click(); return; }
    if (e.target.closest('#mmClearAllBtn')) {
      if (!Core.getMemories().length) { showToast('暂无记忆可清空'); return; }
      if (!confirm('确定要清空全部本地记忆吗？此操作不可撤销。')) return;
      Core.clearAll();
      simResults = null;
      renderSettingsPanel();
      showToast('已清空全部本地记忆');
    }
  });

  renderSettingsPanel();

  new MutationObserver(function () {
    if (root.classList.contains('open')) {
      Core.reload();
      if (currentTab === 'book') renderBookPanel();
      else renderSettingsPanel();
    } else if (window._PhoneMemoryDetail) {
      window._PhoneMemoryDetail.close();
    }
  }).observe(root, { attributes: true, attributeFilter: ['class'] });
})();