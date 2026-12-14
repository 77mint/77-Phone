/* =========================================================
   记忆 App (apps/memory.js ?v=2)
   - 与全站统一：34px 纯白返回键 / 52px 居中双图标底栏 (badge-question-mark / notebook-text)
   - 记忆本：一行两列角色名片墙 (Day / Memories / Vector) + 底部悬空圆「+」预留入口
   - 记忆引擎：关键词高权检索 / 置顶常驻不占名额 / 命中强化与新近加权 / 日期锚点 / 自动去重 / 模拟检索 / JSON 备份
   ========================================================= */
(function () {
  var root = document.getElementById('app-memory');
  if (!root) return;

  var LIST_KEY = 'phone_memory_list_v1';
  var CFG_KEY = 'phone_memory_cfg_v1';
  var NO_AUTO = 'autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"';

  var SVG_SEARCH = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7.5"/><line x1="20" y1="20" x2="16.4" y2="16.4"/></svg>';
  var SVG_CLOSE = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';
  var SVG_PLUS = '<svg viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>';
  var SVG_TAB_SETTINGS = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-badge-question-mark"><path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76"/><path d="M9 9.5a3 2.5 0 0 1 6 0c0 2-2 2-3 3.5"/><path d="M12 17h.01"/></svg>';
  var SVG_TAB_BOOK = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-notebook-text"><path d="M2 6h4"/><path d="M2 10h4"/><path d="M2 14h4"/><path d="M2 18h4"/><rect width="16" height="20" x="4" y="2" rx="2"/><path d="M9.5 8h5"/><path d="M9.5 12H16"/><path d="M9.5 16H14"/></svg>';

  var EMBED_PRESETS = [
    { id: 'sf', label: '硅基流动 (免费)', url: 'https://api.siliconflow.cn/v1', model: 'BAAI/bge-m3' },
    { id: 'gemini', label: 'Gemini (免费)', url: 'https://generativelanguage.googleapis.com/v1beta/openai', model: 'text-embedding-004' },
    { id: 'mistral', label: 'Mistral (免费)', url: 'https://api.mistral.ai/v1', model: 'mistral-embed' },
    { id: 'cohere', label: 'Cohere (免费)', url: 'https://api.cohere.ai/compatibility/v1', model: 'embed-multilingual-v3.0' }
  ];

  var SUM_TEMPLATES = [
    { id: 'emotion', label: '日常情感', prompt: '请将以下对话提炼为 1-2 句长期记忆，重点保留关系进展、称呼变化、喜好雷点、约定与情绪，明确写出人名（不用代词），末尾附「关键词：词1 词2 词3」。' },
    { id: 'plot', label: '剧情时间线', prompt: '请将以下对话提炼为 1-2 句客观剧情记忆，保留时间、地点、核心事件与最新状态变化，明确写出人名，末尾附「关键词：词1 词2 词3」。' },
    { id: 'fact', label: '精简事实', prompt: '请用极简 1 句话总结以下对话中的关键事实或新信息，明确写出人名，不写寒暄，末尾附「关键词：词1 词2」。' }
  ];

  var memories = loadList();
  var cfg = loadCfg();
  var currentTab = 'settings';
  var searchOpen = false;
  var searchKeyword = '';
  var modalPinned = false;
  var fetchedSumModels = [];
  var fetchedEmbedModels = [];
  var simCharId = 'global';
  var simQuery = '';
  var simResults = null;
  var syncingVec = false;
  var toastTimer = null;

  function loadList() {
    try {
      var arr = JSON.parse(localStorage.getItem(LIST_KEY) || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  }

  function saveList() { localStorage.setItem(LIST_KEY, JSON.stringify(memories)); }

  function loadCfg() {
    try {
      var raw = JSON.parse(localStorage.getItem(CFG_KEY) || '{}');
      return {
        autoEnabled: raw.autoEnabled !== false,
        autoSummarize: !!raw.autoSummarize,
        autoEvery: Number(raw.autoEvery) || 15,
        topK: Number(raw.topK) || 4,
        sumUrl: raw.sumUrl || '',
        sumKey: raw.sumKey || '',
        sumModel: raw.sumModel || '',
        sumPrompt: raw.sumPrompt || SUM_TEMPLATES[0].prompt,
        embedEnabled: !!raw.embedEnabled,
        embedUrl: raw.embedUrl || '',
        embedKey: raw.embedKey || '',
        embedModel: raw.embedModel || ''
      };
    } catch (e) {
      return {
        autoEnabled: true, autoSummarize: false, autoEvery: 15, topK: 4,
        sumUrl: '', sumKey: '', sumModel: '', sumPrompt: SUM_TEMPLATES[0].prompt,
        embedEnabled: false, embedUrl: '', embedKey: '', embedModel: ''
      };
    }
  }

  function saveCfg() { localStorage.setItem(CFG_KEY, JSON.stringify(cfg)); }

  function escapeHtml(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function getCharsList() {
    return (window.PhoneArchive && window.PhoneArchive.getChars) ? window.PhoneArchive.getChars() : [];
  }

  function getCharAvatar(charId) {
    if (!charId || charId === 'global') return '';
    return (window.PhoneArchive && window.PhoneArchive.getCharAvatar) ? (window.PhoneArchive.getCharAvatar(charId) || '') : '';
  }

  function getCharName(charId) {
    if (!charId || charId === 'global') return '通用记忆';
    var c = getCharsList().find(function (x) { return x.id === charId; });
    return c ? (c.name || c.nickname || '未命名') : '已删除角色';
  }

  function formatCompactNum(n) {
    var num = Number(n) || 0;
    if (num >= 1000) return (num / 1000).toFixed(num >= 10000 ? 0 : 1).replace(/\.0$/, '') + 'k';
    return String(num);
  }

  function formatDateTag(ts) {
    var d = new Date(ts || Date.now());
    return (d.getMonth() + 1) + '月' + d.getDate() + '日';
  }

  function normalizeBaseUrl(rawUrl) {
    return String(rawUrl || '').trim().replace(/\/+$/, '').replace(/\/(chat\/completions|embeddings|models)$/i, '');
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

  /* ====== API 拉取与请求 ====== */
  function fetchModelsList(rawUrl, apiKey) {
    var base = normalizeBaseUrl(rawUrl);
    var key = String(apiKey || '').trim();
    if (!base) return Promise.reject(new Error('请先填写 Base URL'));
    var headers = {};
    if (key) headers['Authorization'] = 'Bearer ' + key;
    return fetch(base + '/models', { headers: headers }).then(function (res) {
      return res.json().then(function (data) {
        if (!res.ok) throw new Error((data && data.error && data.error.message) || ('拉取失败 ' + res.status));
        var arr = Array.isArray(data && data.data) ? data.data : (Array.isArray(data) ? data : []);
        var ids = arr.map(function (m) { return m.id || m.name || ''; }).filter(Boolean);
        if (!ids.length) throw new Error('未返回可用模型');
        return ids;
      });
    });
  }

  function callSummaryAPI(promptText) {
    var base = normalizeBaseUrl(cfg.sumUrl);
    var key = (cfg.sumKey || '').trim();
    var model = (cfg.sumModel || '').trim();
    if (!base || !key || !model) return Promise.reject(new Error('请先填写完整总结 API 信息'));
    return fetch(base + '/chat/completions', {
      method: 'POST',
      headers: { 'Authorization': 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: model, temperature: 0.3, messages: [{ role: 'user', content: promptText }] })
    }).then(function (res) {
      return res.json().then(function (data) {
        if (!res.ok) throw new Error((data && data.error && data.error.message) || ('请求失败 ' + res.status));
        var content = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
        if (!content) throw new Error('接口未返回内容');
        return content.trim();
      });
    });
  }

  function fetchEmbedding(text) {
    var base = normalizeBaseUrl(cfg.embedUrl);
    var key = (cfg.embedKey || '').trim();
    var model = (cfg.embedModel || '').trim();
    if (!base || !key || !model) return Promise.reject(new Error('请先填写完整向量接口信息'));
    return fetch(base + '/embeddings', {
      method: 'POST',
      headers: { 'Authorization': 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: model, input: String(text || '').slice(0, 2000) })
    }).then(function (res) {
      return res.json().then(function (data) {
        if (!res.ok) throw new Error((data && data.error && data.error.message) || ('请求失败 ' + res.status));
        var vec = data && data.data && data.data[0] && data.data[0].embedding;
        if (!Array.isArray(vec)) throw new Error('返回格式不包含 embedding 向量');
        return vec;
      });
    });
  }

  /* ====== 记忆核心检索与强化引擎 ====== */
  function cosineSim(a, b) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length || !a.length) return 0;
    var dot = 0, na = 0, nb = 0;
    for (var i = 0; i < a.length; i++) { dot += a[i] * b[i]; na += a[i] * a[i]; nb += b[i] * b[i]; }
    var denom = Math.sqrt(na) * Math.sqrt(nb);
    return denom ? dot / denom : 0;
  }

  function makeBigrams(str) {
    var clean = String(str || '').toLowerCase().replace(/[^\u4e00-\u9fffa-z0-9]/g, '');
    var set = {};
    for (var i = 0; i < clean.length; i++) {
      set[clean[i]] = true;
      if (i + 1 < clean.length) set[clean.slice(i, i + 2)] = true;
    }
    return Object.keys(set);
  }

  function textSimilarity(a, b) {
    var sa = makeBigrams(a), sb = makeBigrams(b);
    if (!sa.length || !sb.length) return 0;
    var map = {};
    sb.forEach(function (k) { map[k] = true; });
    var inter = 0;
    sa.forEach(function (k) { if (map[k]) inter++; });
    return inter / Math.max(sa.length, sb.length);
  }

  function splitKeywords(raw) {
    if (Array.isArray(raw)) return raw.map(function (s) { return String(s || '').trim(); }).filter(Boolean);
    return String(raw || '').split(/[\s,，、;；/|]+/).map(function (s) { return s.trim(); }).filter(Boolean);
  }

  function bonusWeight(item) {
    var hits = Math.min(20, Number(item.hits) || 0);
    var hitBonus = hits * 0.015;
    var ageDays = Math.max(0, (Date.now() - (item.createdAt || Date.now())) / 86400000);
    var recencyBonus = Math.max(0, 0.08 - ageDays * 0.002);
    return hitBonus + recencyBonus;
  }

  function localScore(query, item) {
    var qStr = String(query || '').toLowerCase();
    var qTokens = makeBigrams(qStr);
    if (!qTokens.length) return bonusWeight(item);
    var target = String(item.content || '').toLowerCase();
    var hits = 0;
    qTokens.forEach(function (t) {
      if (target.indexOf(t) !== -1) hits += (t.length > 1 ? 2 : 0.6);
    });
    var kws = splitKeywords(item.keywords);
    kws.forEach(function (kw) {
      var low = kw.toLowerCase();
      if (low && qStr.indexOf(low) !== -1) hits += 3.5;
    });
    return (hits / Math.max(4, qTokens.length)) + bonusWeight(item);
  }

  function buildVectorForMemory(item) {
    if (!cfg.embedEnabled || !cfg.embedUrl || !cfg.embedKey || !cfg.embedModel) return Promise.resolve(false);
    var kwText = splitKeywords(item.keywords).join(' ');
    var payload = kwText ? (item.content + ' ' + kwText) : item.content;
    return fetchEmbedding(payload).then(function (vec) {
      item.hasVector = true;
      saveList();
      if (window.PhoneDB) return window.PhoneDB.set('memory_vec_' + item.id, vec).then(function () { return true; });
      return true;
    }).catch(function () { return false; });
  }

  function addMemoryItem(opts) {
    var content = String(opts.content || '').trim();
    if (!content) return Promise.resolve(null);
    var item = {
      id: 'mem_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      charId: opts.charId || 'global',
      content: content,
      keywords: splitKeywords(opts.keywords),
      pinned: !!opts.pinned,
      source: opts.source || 'manual',
      hasVector: false,
      hits: Number(opts.hits) || 0,
      createdAt: opts.createdAt || Date.now()
    };
    memories.unshift(item);
    saveList();
    return buildVectorForMemory(item).then(function () {
      if (currentTab === 'book') renderBookPanel();
      return item;
    });
  }

  function recordHits(items, dryRun) {
    if (dryRun || !items || !items.length) return;
    var now = Date.now();
    items.forEach(function (m) {
      m.hits = (Number(m.hits) || 0) + 1;
      m.lastHitAt = now;
    });
    saveList();
  }

  function searchMemories(queryText, options) {
    var opts = options || {};
    var charId = opts.charId || '';
    var topK = opts.topK || cfg.topK || 4;
    var dryRun = !!opts.dryRun;

    var pool = memories.filter(function (m) {
      if (!m.content) return false;
      if (!charId) return true;
      return m.charId === charId || m.charId === 'global';
    });
    if (!pool.length) return Promise.resolve([]);

    // 核心置顶层独立常驻，不再扣减普通检索 topK 名额
    var pinnedList = pool.filter(function (m) { return m.pinned; });
    var normalList = pool.filter(function (m) { return !m.pinned; });

    function finalize(pickedNormals) {
      var res = pinnedList.concat(pickedNormals);
      recordHits(res, dryRun);
      return res;
    }

    function fallbackLocal() {
      var scored = normalList.map(function (m) {
        return { item: m, score: localScore(queryText, m) };
      }).sort(function (a, b) {
        if (b.score !== a.score) return b.score - a.score;
        return (b.item.createdAt || 0) - (a.item.createdAt || 0);
      });
      return finalize(scored.slice(0, topK).map(function (x) { return x.item; }));
    }

    if (!cfg.embedEnabled || !cfg.embedUrl || !cfg.embedKey || !cfg.embedModel || !window.PhoneDB) {
      return Promise.resolve(fallbackLocal());
    }

    return fetchEmbedding(queryText).then(function (qVec) {
      return Promise.all(normalList.map(function (m) {
        return window.PhoneDB.get('memory_vec_' + m.id).then(function (vec) {
          if (Array.isArray(vec) && vec.length) {
            return { item: m, score: cosineSim(qVec, vec) + bonusWeight(m) };
          }
          return { item: m, score: localScore(queryText, m) * 0.45 };
        });
      })).then(function (scored) {
        scored.sort(function (a, b) { return b.score - a.score; });
        return finalize(scored.slice(0, topK).map(function (x) { return x.item; }));
      });
    }).catch(function () { return fallbackLocal(); });
  }

  function filterMeaningfulLines(msgs, charName) {
    var fillerRe = /^(哈哈+|嗯+|哦+|好[的啊呀]?|行|可以|早安?|晚安|在吗|睡了吗|拜拜|ok|okay)[！!。.~～]*$/i;
    var lines = [];
    msgs.forEach(function (m) {
      var txt = String(m.content || '').replace(/\s+/g, ' ').trim();
      if (!txt || txt.length <= 2 || fillerRe.test(txt)) return;
      var who = m.role === 'user' ? 'User' : charName;
      lines.push(who + '：' + txt);
    });
    return lines;
  }

  function isDuplicateRecent(charId, text) {
    var recent = memories.filter(function (m) { return m.charId === charId; }).slice(0, 8);
    return recent.some(function (m) { return textSimilarity(m.content, text) >= 0.72; });
  }

  function parseSummaryOutput(rawText) {
    var txt = String(rawText || '').trim();
    var kws = [];
    var match = txt.match(/(?:关键词|Keywords?)[:：]\s*([^\n]+)$/i);
    if (match) {
      kws = splitKeywords(match[1]);
      txt = txt.replace(match[0], '').trim();
    }
    var dateTag = '[' + formatDateTag(Date.now()) + '] ';
    if (txt && txt.indexOf('[') !== 0) txt = dateTag + txt;
    return { content: txt, keywords: kws };
  }

  function autoCapture(params) {
    if (!cfg.autoEnabled) return Promise.resolve(null);
    var p = params || {};
    var charId = p.charId || 'global';
    var charName = p.charName || getCharName(charId);
    var msgs = Array.isArray(p.messages) ? p.messages : [];
    if (!msgs.length) return Promise.resolve(null);

    var lines = filterMeaningfulLines(msgs, charName);
    if (!lines.length) return Promise.resolve(null);
    var transcript = lines.join('\n');

    if (cfg.autoSummarize) {
      var basePrompt = (cfg.sumPrompt || SUM_TEMPLATES[0].prompt).trim();
      var fullPrompt = basePrompt + '\n\n对话记录：\n' + transcript;
      var hasCustomSum = !!(cfg.sumUrl && cfg.sumKey && cfg.sumModel);
      var runner = hasCustomSum
        ? callSummaryAPI(fullPrompt)
        : (typeof p.callLLM === 'function' ? Promise.resolve(p.callLLM(fullPrompt)) : Promise.reject(new Error('no_llm')));

      return runner.then(function (summary) {
        var parsed = parseSummaryOutput(summary);
        if (!parsed.content || isDuplicateRecent(charId, parsed.content)) return null;
        return addMemoryItem({ charId: charId, content: parsed.content, keywords: parsed.keywords, source: 'auto' });
      }).catch(function () {
        var fallback = '[' + formatDateTag(Date.now()) + '] ' + transcript.slice(0, 240);
        if (isDuplicateRecent(charId, fallback)) return null;
        return addMemoryItem({ charId: charId, content: fallback, source: 'auto' });
      });
    }

    var plain = '[' + formatDateTag(Date.now()) + '] ' + transcript.slice(0, 240);
    if (isDuplicateRecent(charId, plain)) return Promise.resolve(null);
    return addMemoryItem({ charId: charId, content: plain, source: 'auto' });
  }

  window.PhoneMemory = {
    getConfig: function () { return Object.assign({}, cfg); },
    getMemories: function (charId) {
      return charId ? memories.filter(function (m) { return m.charId === charId || m.charId === 'global'; }) : memories.slice();
    },
    addMemory: addMemoryItem,
    search: searchMemories,
    autoCapture: autoCapture
  };

  /* ====== 键盘适配 ====== */
  function syncKbViewport() {
    var vv = window.visualViewport;
    var vh = vv ? vv.height : window.innerHeight;
    var kbOpen = vv ? ((window.innerHeight - vh) > 80) : false;
    var wrap = document.getElementById('mmWrap');
    if (wrap) wrap.classList.toggle('is-kb-open', kbOpen);
    var modal = document.getElementById('mmModal');
    if (modal && modal.classList.contains('open')) {
      modal.style.height = kbOpen ? (vh + 'px') : '';
      modal.style.bottom = kbOpen ? 'auto' : '';
      modal.classList.toggle('is-kb-open', kbOpen);
    }
  }

  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', syncKbViewport);
    window.visualViewport.addEventListener('scroll', syncKbViewport);
  }

  /* ====== 角色记忆详情页预留入口（后续大工程直接在此接入） ====== */
  function openCharMemoryBook(charId) {
    var name = getCharName(charId);
    showToast('「' + name + '」详情页预留中，可先点右上角 + 新建');
  }

  /* ====== 初始 DOM ====== */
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
            '<div class="mm-dialog-title">新建记忆</div>' +
            '<button class="mm-icon-circle" id="mmCloseModal" type="button" aria-label="关闭">' + SVG_CLOSE + '</button>' +
          '</div>' +
          '<div class="mm-label">归属角色</div>' +
          '<select class="mm-select" id="mmModalCharSel"></select>' +
          '<div class="mm-field">' +
            '<div class="mm-label">记忆内容</div>' +
            '<div class="mm-input-box"><textarea class="mm-textarea" id="mmModalContent" placeholder="记录事件时间、人物与关键内容" ' + NO_AUTO + '></textarea></div>' +
          '</div>' +
          '<div class="mm-field">' +
            '<div class="mm-label">关键词（可选，空格分隔，提升本地检索命中率）</div>' +
            '<div class="mm-input-box"><input type="text" class="mm-input" id="mmModalKeywords" placeholder="例如：甜品 约定 生日" ' + NO_AUTO + ' /></div>' +
          '</div>' +
          '<div class="mm-row" style="margin-top:12px;">' +
            '<span class="mm-label" style="margin:0;">设为置顶记忆（核心常驻，不占检索名额）</span>' +
            '<button class="mm-switch" id="mmModalPinSwitch" type="button"><div class="mm-switch-thumb"></div></button>' +
          '</div>' +
          '<button class="mm-primary-btn" id="mmSaveBtn" type="button">保存</button>' +
        '</div>' +
      '</div>' +

      '<input type="file" id="mmImportFile" accept=".json,application/json" style="display:none" />' +
      '<div class="mm-toast" id="mmToast"></div>' +
    '</div>';

  /* ====== 记忆本：一行两列角色名片墙 ====== */
  function calcCharStats(charId) {
    var list = memories.filter(function (m) { return m.charId === charId; });
    var count = list.length;
    var vecCount = 0;
    var minTs = Infinity;
    list.forEach(function (m) {
      if (m.hasVector) vecCount++;
      var ts = Number(m.createdAt) || 0;
      if (ts > 0 && ts < minTs) minTs = ts;
    });
    var days = (count > 0 && minTs < Infinity) ? Math.max(1, Math.floor((Date.now() - minTs) / 86400000) + 1) : 0;
    return { days: days, count: count, vec: vecCount };
  }

  function renderBookPanel() {
    var box = document.getElementById('mmPanelBook');
    if (!box) return;
    var chars = getCharsList();
    var kw = searchKeyword.trim().toLowerCase();

    var cards = [{ id: 'global', name: '通用记忆', sub: 'Global Memory', avatar: '', isGlobal: true }];
    chars.forEach(function (c) {
      var displayName = c.name || c.nickname || '未命名';
      var subText = c.handle || c.group || 'Memory Book';
      cards.push({ id: c.id, name: displayName, sub: subText, avatar: getCharAvatar(c.id), isGlobal: false });
    });

    if (kw) {
      cards = cards.filter(function (item) {
        if (item.name.toLowerCase().indexOf(kw) !== -1 || item.sub.toLowerCase().indexOf(kw) !== -1) return true;
        return memories.some(function (m) {
          if (m.charId !== item.id) return false;
          var kws = splitKeywords(m.keywords).join(' ').toLowerCase();
          return String(m.content || '').toLowerCase().indexOf(kw) !== -1 || kws.indexOf(kw) !== -1;
        });
      });
    }

    if (!cards.length) {
      box.innerHTML =
        '<div class="mm-empty">' +
          '<div class="mm-empty-title">未找到匹配的角色</div>' +
          '<div class="mm-empty-sub">可尝试更换关键词或清空搜索</div>' +
        '</div>';
      return;
    }

    box.innerHTML = '<div class="mm-char-grid">' + cards.map(function (c) {
      var st = calcCharStats(c.id);
      var avatarHtml = c.avatar
        ? '<img src="' + escapeHtml(c.avatar) + '" alt="" />'
        : (c.isGlobal
          ? '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 3a13 13 0 0 0 0 18 13 13 0 0 0 0-18"/><path d="M3 12h18"/></svg>'
          : escapeHtml(c.name.slice(0, 1)));
      return (
        '<div class="mm-char-card" data-open-char="' + escapeHtml(c.id) + '">' +
          '<div class="mm-char-top">' +
            '<div class="mm-char-avatar">' + avatarHtml + '</div>' +
            '<div class="mm-char-meta">' +
              '<div class="mm-char-name">' + escapeHtml(c.name) + '</div>' +
              '<div class="mm-char-sub">' + escapeHtml(c.sub) + '</div>' +
            '</div>' +
          '</div>' +
          '<div class="mm-char-stats">' +
            '<div class="mm-stat-col"><div class="mm-stat-num">' + formatCompactNum(st.days) + '</div><div class="mm-stat-label">Day</div></div>' +
            '<div class="mm-stat-col"><div class="mm-stat-num">' + formatCompactNum(st.count) + '</div><div class="mm-stat-label">Memories</div></div>' +
            '<div class="mm-stat-col"><div class="mm-stat-num">' + formatCompactNum(st.vec) + '</div><div class="mm-stat-label">Vector</div></div>' +
          '</div>' +
          '<button class="mm-char-enter" data-enter-char="' + escapeHtml(c.id) + '" type="button" aria-label="进入">' + SVG_PLUS + '</button>' +
        '</div>'
      );
    }).join('') + '</div>';

    box.querySelectorAll('.mm-char-card, .mm-char-enter').forEach(bindPress);
  }

  /* ====== 设置页 ====== */
  function renderSettingsPanel() {
    var box = document.getElementById('mmPanelSettings');
    if (!box) return;
    var chars = getCharsList();

    var sumModelsHtml = fetchedSumModels.length
      ? '<div class="mm-models-box">' + fetchedSumModels.map(function (id) {
          return '<button class="mm-model-chip' + (cfg.sumModel === id ? ' active' : '') + '" data-pick-sum-model="' + escapeHtml(id) + '" type="button">' + escapeHtml(id) + '</button>';
        }).join('') + '</div>'
      : '';

    var embedModelsHtml = fetchedEmbedModels.length
      ? '<div class="mm-models-box">' + fetchedEmbedModels.map(function (id) {
          return '<button class="mm-model-chip' + (cfg.embedModel === id ? ' active' : '') + '" data-pick-embed-model="' + escapeHtml(id) + '" type="button">' + escapeHtml(id) + '</button>';
        }).join('') + '</div>'
      : '';

    var simOptions = '<option value="global"' + (simCharId === 'global' ? ' selected' : '') + '>通用记忆</option>' +
      chars.map(function (c) {
        return '<option value="' + escapeHtml(c.id) + '"' + (simCharId === c.id ? ' selected' : '') + '>' + escapeHtml(c.name || c.nickname || '未命名') + '</option>';
      }).join('');

    var simResultHtml = '';
    if (Array.isArray(simResults)) {
      simResultHtml = simResults.length
        ? '<div class="mm-sim-results">' + simResults.map(function (m) {
            var badge = m.pinned ? '置顶常驻' : (m.hasVector ? '向量命中' : '本地命中');
            return '<div class="mm-sim-item"><div class="mm-sim-meta">' + badge + ' · ' + escapeHtml(getCharName(m.charId)) + '</div>' + escapeHtml(m.content) + '</div>';
          }).join('') + '</div>'
        : '<div class="mm-sim-results"><div class="mm-sim-item" style="color:var(--mm-muted);text-align:center;">该角色暂无可命中的记忆</div></div>';
    }

    box.innerHTML =
      '<div class="mm-card">' +
        '<div class="mm-row">' +
          '<div>' +
            '<div class="mm-row-title">自动记忆</div>' +
            '<div class="mm-row-sub">达到设定轮数时自动保存关键对话（自带近期去重，本地零费用）</div>' +
          '</div>' +
          '<button class="mm-switch' + (cfg.autoEnabled ? ' on' : '') + '" id="mmAutoSwitch" type="button"><div class="mm-switch-thumb"></div></button>' +
        '</div>' +

        '<div class="mm-row mm-row-divider">' +
          '<div>' +
            '<div class="mm-row-title">AI 摘要总结</div>' +
            '<div class="mm-row-sub">默认关闭；开启后将自动提炼事件、日期锚点与关键词</div>' +
          '</div>' +
          '<button class="mm-switch' + (cfg.autoSummarize ? ' on' : '') + '" id="mmSummarizeSwitch" type="button"><div class="mm-switch-thumb"></div></button>' +
        '</div>' +

        (cfg.autoSummarize ? (
          '<div class="mm-row-divider">' +
            '<div class="mm-label">总结风格模板</div>' +
            '<div class="mm-seg">' +
              SUM_TEMPLATES.map(function (t) {
                return '<button class="mm-seg-btn' + (cfg.sumPrompt === t.prompt ? ' active' : '') + '" data-sum-tpl="' + t.id + '" type="button">' + escapeHtml(t.label) + '</button>';
              }).join('') +
            '</div>' +
            '<div class="mm-field">' +
              '<div class="mm-label">总结提示词</div>' +
              '<div class="mm-input-box"><textarea class="mm-textarea" id="mmSumPrompt" ' + NO_AUTO + '>' + escapeHtml(cfg.sumPrompt) + '</textarea></div>' +
            '</div>' +
            '<div class="mm-field">' +
              '<div class="mm-label">总结模型 Base URL（留空复用主配置副 API）</div>' +
              '<div class="mm-input-box"><input type="text" class="mm-input" id="mmSumUrl" value="' + escapeHtml(cfg.sumUrl) + '" placeholder="https://api.siliconflow.cn/v1" ' + NO_AUTO + '></div>' +
            '</div>' +
            '<div class="mm-field">' +
              '<div class="mm-label">API Key</div>' +
              '<div class="mm-input-box"><input type="password" class="mm-input" id="mmSumKey" value="' + escapeHtml(cfg.sumKey) + '" placeholder="sk-..." ' + NO_AUTO + '></div>' +
            '</div>' +
            '<div class="mm-field">' +
              '<div class="mm-label">模型名称</div>' +
              '<div class="mm-input-box">' +
                '<input type="text" class="mm-input" id="mmSumModel" value="' + escapeHtml(cfg.sumModel) + '" placeholder="输入或点击右侧拉取" ' + NO_AUTO + '>' +
                '<button class="mm-fetch-btn" id="mmFetchSumBtn" type="button">拉取模型</button>' +
              '</div>' +
              sumModelsHtml +
            '</div>' +
            '<button class="mm-action-btn" id="mmTestSumBtn" type="button" style="width:100%;margin-top:12px;">测试连接</button>' +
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
          '<div class="mm-label">每次检索条数（置顶核心独立常驻，不占此名额）</div>' +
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
            '<div class="mm-row-sub">默认关闭（使用关键词增强本地检索）；开启后可提升语义匹配精度</div>' +
          '</div>' +
          '<button class="mm-switch' + (cfg.embedEnabled ? ' on' : '') + '" id="mmEmbedSwitch" type="button"><div class="mm-switch-thumb"></div></button>' +
        '</div>' +

        (cfg.embedEnabled ? (
          '<div>' +
            '<div class="mm-preset-grid">' +
              EMBED_PRESETS.map(function (p) {
                return '<button class="mm-preset-btn" data-embed-preset="' + p.id + '" type="button">' + escapeHtml(p.label) + '</button>';
              }).join('') +
            '</div>' +
            '<div class="mm-field">' +
              '<div class="mm-label">Base URL</div>' +
              '<div class="mm-input-box"><input type="text" class="mm-input" id="mmEmbedUrl" value="' + escapeHtml(cfg.embedUrl) + '" placeholder="https://api.siliconflow.cn/v1" ' + NO_AUTO + '></div>' +
            '</div>' +
            '<div class="mm-field">' +
              '<div class="mm-label">API Key</div>' +
              '<div class="mm-input-box"><input type="password" class="mm-input" id="mmEmbedKey" value="' + escapeHtml(cfg.embedKey) + '" placeholder="sk-..." ' + NO_AUTO + '></div>' +
            '</div>' +
            '<div class="mm-field">' +
              '<div class="mm-label">向量模型</div>' +
              '<div class="mm-input-box">' +
                '<input type="text" class="mm-input" id="mmEmbedModel" value="' + escapeHtml(cfg.embedModel) + '" placeholder="BAAI/bge-m3" ' + NO_AUTO + '>' +
                '<button class="mm-fetch-btn" id="mmFetchEmbedBtn" type="button">拉取模型</button>' +
              '</div>' +
              embedModelsHtml +
            '</div>' +
            '<div class="mm-btn-row">' +
              '<button class="mm-action-btn" id="mmTestEmbedBtn" type="button">测试连接</button>' +
              '<button class="mm-action-btn is-dark" id="mmSyncVecBtn" type="button">补全向量</button>' +
            '</div>' +
          '</div>'
        ) : '') +
      '</div>' +

      '<div class="mm-card">' +
        '<div class="mm-row-title">模拟捞记忆</div>' +
        '<div class="mm-row-sub">输入一句聊天内容，预览当前会给角色注入哪几条记忆</div>' +
        '<div class="mm-field">' +
          '<select class="mm-select" id="mmSimCharSel">' + simOptions + '</select>' +
        '</div>' +
        '<div class="mm-field">' +
          '<div class="mm-input-box">' +
            '<input type="text" class="mm-input" id="mmSimInput" value="' + escapeHtml(simQuery) + '" placeholder="输入测试话题，如：周末吃甜品" ' + NO_AUTO + ' />' +
            '<button class="mm-fetch-btn" id="mmSimRunBtn" type="button">测试</button>' +
          '</div>' +
        '</div>' +
        simResultHtml +
      '</div>' +

      '<div class="mm-card">' +
        '<div class="mm-row-title">记忆备份与管理</div>' +
        '<div class="mm-row-sub">共 ' + memories.length + ' 条本地记忆，支持导出备份或去重合并导入</div>' +
        '<div class="mm-btn-row">' +
          '<button class="mm-action-btn" id="mmExportBtn" type="button">导出备份</button>' +
          '<button class="mm-action-btn" id="mmImportBtn" type="button">导入备份</button>' +
        '</div>' +
        '<button class="mm-action-btn is-danger" id="mmClearAllBtn" type="button" style="width:100%;margin-top:10px;">清空全部本地记忆</button>' +
      '</div>';

    var bindInp = function (id, fn) { var el = document.getElementById(id); if (el) el.addEventListener('input', function () { fn(el.value); }); };
    bindInp('mmSumPrompt', function (v) { cfg.sumPrompt = v; saveCfg(); });
    bindInp('mmSumUrl', function (v) { cfg.sumUrl = v; saveCfg(); });
    bindInp('mmSumKey', function (v) { cfg.sumKey = v; saveCfg(); });
    bindInp('mmSumModel', function (v) { cfg.sumModel = v; saveCfg(); });
    bindInp('mmEmbedUrl', function (v) { cfg.embedUrl = v; saveCfg(); });
    bindInp('mmEmbedKey', function (v) { cfg.embedKey = v; saveCfg(); });
    bindInp('mmEmbedModel', function (v) { cfg.embedModel = v; saveCfg(); });
    bindInp('mmSimInput', function (v) { simQuery = v; });

    var simSel = document.getElementById('mmSimCharSel');
    if (simSel) simSel.addEventListener('change', function () { simCharId = simSel.value; simResults = null; renderSettingsPanel(); });

    box.querySelectorAll('button').forEach(bindPress);
  }

  /* ====== 搜索与弹窗 ====== */
  function setSearchOpen(open) {
    searchOpen = !!open;
    var wrap = document.getElementById('mmSearchWrap');
    var btn = document.getElementById('mmSearchBtn');
    var inp = document.getElementById('mmSearchInput');
    var clr = document.getElementById('mmSearchClear');
    if (wrap) wrap.classList.toggle('is-open', searchOpen);
    if (btn) btn.classList.toggle('is-active', searchOpen);
    if (searchOpen) {
      if (inp) setTimeout(function () { inp.focus(); }, 60);
    } else {
      searchKeyword = '';
      if (inp) { inp.value = ''; inp.blur(); }
      if (clr) clr.classList.remove('is-show');
      renderBookPanel();
    }
  }

  function openNewModal(defaultCharId) {
    modalPinned = false;
    var sel = document.getElementById('mmModalCharSel');
    var chars = getCharsList();
    sel.innerHTML = '<option value="global">通用记忆</option>' + chars.map(function (c) {
      return '<option value="' + escapeHtml(c.id) + '">' + escapeHtml(c.name || c.nickname || '未命名') + '</option>';
    }).join('');
    sel.value = defaultCharId || 'global';
    document.getElementById('mmModalContent').value = '';
    document.getElementById('mmModalKeywords').value = '';
    document.getElementById('mmModalPinSwitch').classList.remove('on');
    document.getElementById('mmModal').classList.add('open');
  }

  function closeNewModal() {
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
    root.querySelectorAll('.mm-tab').forEach(function (el) {
      el.classList.toggle('active', el.getAttribute('data-mm-tab') === tab);
    });
    if (isBook) renderBookPanel();
    else renderSettingsPanel();
  }

  /* ====== 事件绑定 ====== */
  [
    document.getElementById('mmBackBtn'),
    document.getElementById('mmSearchBtn'),
    document.getElementById('mmSearchCancel'),
    document.getElementById('mmAddBtn'),
    document.getElementById('mmCloseModal'),
    document.getElementById('mmSaveBtn')
  ].forEach(bindPress);

  root.querySelectorAll('.mm-tab').forEach(function (el) {
    bindPress(el);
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

  document.getElementById('mmAddBtn').addEventListener('click', function () { openNewModal('global'); });
  document.getElementById('mmCloseModal').addEventListener('click', closeNewModal);
  document.getElementById('mmModal').addEventListener('click', function (e) { if (e.target === this) closeNewModal(); });
  document.getElementById('mmModalPinSwitch').addEventListener('click', function () {
    modalPinned = !modalPinned;
    this.classList.toggle('on', modalPinned);
  });

  document.getElementById('mmSaveBtn').addEventListener('click', function () {
    var text = document.getElementById('mmModalContent').value.trim();
    if (!text) { showToast('请填写记忆内容'); return; }
    var charId = document.getElementById('mmModalCharSel').value || 'global';
    var kws = document.getElementById('mmModalKeywords').value || '';
    closeNewModal();
    addMemoryItem({ charId: charId, content: text, keywords: kws, pinned: modalPinned, source: 'manual' }).then(function () {
      showToast('已保存记忆');
    });
  });

  document.getElementById('mmPanelBook').addEventListener('click', function (e) {
    var enterBtn = e.target.closest('[data-enter-char]');
    if (enterBtn) {
      e.stopPropagation();
      openCharMemoryBook(enterBtn.getAttribute('data-enter-char'));
      return;
    }
    var card = e.target.closest('[data-open-char]');
    if (card) openCharMemoryBook(card.getAttribute('data-open-char'));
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
        var existIds = {}, existKeys = {};
        memories.forEach(function (m) {
          existIds[m.id] = true;
          existKeys[(m.charId || 'global') + '|' + String(m.content || '').trim()] = true;
        });
        var added = 0;
        arr.forEach(function (item) {
          var content = String(item && item.content || '').trim();
          if (!content) return;
          var cid = item.charId || 'global';
          var key = cid + '|' + content;
          if ((item.id && existIds[item.id]) || existKeys[key]) return;
          memories.push({
            id: item.id || ('mem_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6)),
            charId: cid,
            content: content,
            keywords: splitKeywords(item.keywords),
            pinned: !!item.pinned,
            source: item.source || 'import',
            hasVector: false,
            hits: Number(item.hits) || 0,
            createdAt: Number(item.createdAt) || Date.now()
          });
          existKeys[key] = true;
          added++;
        });
        saveList();
        renderSettingsPanel();
        showToast(added ? ('已导入 ' + added + ' 条记忆') : '记忆均已存在，无新增');
      } catch (err) { showToast('导入失败，请确认是有效 JSON 备份'); }
    };
    reader.readAsText(file);
    this.value = '';
  });

  document.getElementById('mmPanelSettings').addEventListener('click', function (e) {
    if (e.target.closest('#mmAutoSwitch')) { cfg.autoEnabled = !cfg.autoEnabled; saveCfg(); renderSettingsPanel(); return; }
    if (e.target.closest('#mmSummarizeSwitch')) { cfg.autoSummarize = !cfg.autoSummarize; saveCfg(); renderSettingsPanel(); return; }
    var tplBtn = e.target.closest('[data-sum-tpl]');
    if (tplBtn) {
      var tpl = SUM_TEMPLATES.find(function (t) { return t.id === tplBtn.getAttribute('data-sum-tpl'); });
      if (tpl) { cfg.sumPrompt = tpl.prompt; saveCfg(); renderSettingsPanel(); }
      return;
    }
    if (e.target.closest('#mmFetchSumBtn')) {
      showToast('正在拉取模型...');
      fetchModelsList(cfg.sumUrl, cfg.sumKey).then(function (list) {
        fetchedSumModels = list; renderSettingsPanel(); showToast('已拉取 ' + list.length + ' 个模型');
      }).catch(function (err) { showToast((err && err.message) || '拉取失败'); });
      return;
    }
    var sumChip = e.target.closest('[data-pick-sum-model]');
    if (sumChip) { cfg.sumModel = sumChip.getAttribute('data-pick-sum-model'); saveCfg(); renderSettingsPanel(); return; }
    if (e.target.closest('#mmTestSumBtn')) {
      showToast('正在测试总结 API...');
      callSummaryAPI('只回复：ok').then(function () { showToast('连接成功'); }).catch(function (err) { showToast((err && err.message) || '连接失败'); });
      return;
    }
    if (e.target.closest('#mmEmbedSwitch')) { cfg.embedEnabled = !cfg.embedEnabled; saveCfg(); renderSettingsPanel(); return; }
    var presetBtn = e.target.closest('[data-embed-preset]');
    if (presetBtn) {
      var found = EMBED_PRESETS.find(function (p) { return p.id === presetBtn.getAttribute('data-embed-preset'); });
      if (found) {
        cfg.embedUrl = found.url; cfg.embedModel = found.model; fetchedEmbedModels = [];
        saveCfg(); renderSettingsPanel(); showToast('已填入 ' + found.label + '，填写 Key 即可');
      }
      return;
    }
    if (e.target.closest('#mmFetchEmbedBtn')) {
      showToast('正在拉取模型...');
      fetchModelsList(cfg.embedUrl, cfg.embedKey).then(function (list) {
        list.sort(function (a, b) { return (/embed|bge/i.test(a) ? 0 : 1) - (/embed|bge/i.test(b) ? 0 : 1); });
        fetchedEmbedModels = list; renderSettingsPanel(); showToast('已拉取 ' + list.length + ' 个模型');
      }).catch(function (err) { showToast((err && err.message) || '拉取失败'); });
      return;
    }
    var embedChip = e.target.closest('[data-pick-embed-model]');
    if (embedChip) { cfg.embedModel = embedChip.getAttribute('data-pick-embed-model'); saveCfg(); renderSettingsPanel(); return; }
    var everyBtn = e.target.closest('[data-set-every]');
    if (everyBtn) { cfg.autoEvery = parseInt(everyBtn.getAttribute('data-set-every'), 10) || 15; saveCfg(); renderSettingsPanel(); return; }
    var topkBtn = e.target.closest('[data-set-topk]');
    if (topkBtn) { cfg.topK = parseInt(topkBtn.getAttribute('data-set-topk'), 10) || 4; saveCfg(); renderSettingsPanel(); return; }
    if (e.target.closest('#mmTestEmbedBtn')) {
      showToast('正在测试向量连接...');
      fetchEmbedding('测试记忆连通性').then(function (vec) { showToast('连接成功（维度 ' + vec.length + '）'); }).catch(function (err) { showToast((err && err.message) || '连接失败'); });
      return;
    }
    if (e.target.closest('#mmSyncVecBtn')) {
      if (syncingVec) return;
      var pending = memories.filter(function (m) { return !m.hasVector && m.content; });
      if (!pending.length) { showToast('所有记忆均已建立向量'); return; }
      syncingVec = true;
      showToast('正在补全 ' + pending.length + ' 条向量...');
      Promise.all(pending.map(buildVectorForMemory)).then(function () {
        syncingVec = false;
        if (currentTab === 'book') renderBookPanel();
        showToast('向量补全完成');
      });
      return;
    }
    if (e.target.closest('#mmSimRunBtn')) {
      if (!simQuery.trim()) { showToast('请先输入一句测试话题'); return; }
      searchMemories(simQuery.trim(), { charId: simCharId, dryRun: true }).then(function (res) {
        simResults = res;
        renderSettingsPanel();
      });
      return;
    }
    if (e.target.closest('#mmExportBtn')) {
      var blob = new Blob([JSON.stringify({ exportedAt: Date.now(), memories: memories }, null, 2)], { type: 'application/json' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'phone_memories_' + formatDateTag(Date.now()) + '.json';
      document.body.appendChild(a); a.click(); a.remove();
      URL.revokeObjectURL(a.href);
      showToast('已导出记忆备份');
      return;
    }
    if (e.target.closest('#mmImportBtn')) { document.getElementById('mmImportFile').click(); return; }
    if (e.target.closest('#mmClearAllBtn')) {
      if (!memories.length) { showToast('暂无记忆可清空'); return; }
      if (!confirm('确定要清空全部本地记忆吗？此操作不可撤销。')) return;
      var old = memories.slice();
      memories = [];
      saveList();
      if (window.PhoneDB) old.forEach(function (m) { window.PhoneDB.del('memory_vec_' + m.id); });
      simResults = null;
      renderSettingsPanel();
      showToast('已清空全部本地记忆');
    }
  });

  renderSettingsPanel();

  new MutationObserver(function () {
    if (root.classList.contains('open')) {
      memories = loadList();
      if (currentTab === 'book') renderBookPanel();
      else renderSettingsPanel();
    }
  }).observe(root, { attributes: true, attributeFilter: ['class'] });
})();
