/* =========================================================
   记忆 App 底层引擎 (apps/memory/memory-core.js ?v=1)
   - 三层结构：核心(core) / 短期(short) / 长期(long) + 角色当下状态卡
   - 自动复用 API App 的副 API / 主语言模型，100% 兼容旧数据与 window.PhoneMemory
   ========================================================= */
(function () {
  var LIST_KEY = 'phone_memory_list_v1';
  var CFG_KEY = 'phone_memory_cfg_v1';
  var STATE_KEY = 'phone_memory_states_v1';

  var EMBED_PRESETS = [
    { id: 'sf', label: '硅基流动 (免费)', url: 'https://api.siliconflow.cn/v1', model: 'BAAI/bge-m3' },
    { id: 'gemini', label: 'Gemini (免费)', url: 'https://generativelanguage.googleapis.com/v1beta/openai', model: 'text-embedding-004' },
    { id: 'mistral', label: 'Mistral (免费)', url: 'https://api.mistral.ai/v1', model: 'mistral-embed' },
    { id: 'cohere', label: 'Cohere (免费)', url: 'https://api.cohere.ai/compatibility/v1', model: 'embed-multilingual-v3.0' }
  ];

  var SUM_TEMPLATES = [
    { id: 'emotion', label: '日常情感', prompt: '请将以下对话提炼为 1-2 句记忆，重点保留关系进展、称呼变化、喜好雷点、约定与情绪，明确写出人名（不用代词）。若全是无意义寒暄则仅回复 NONE；否则末尾附「关键词：词1 词2 词3」。' },
    { id: 'plot', label: '剧情时间线', prompt: '请将以下对话提炼为 1-2 句客观剧情记忆，保留时间、地点、核心事件与最新状态变化，明确写出人名。若无实质事件仅回复 NONE；否则末尾附「关键词：词1 词2 词3」。' },
    { id: 'fact', label: '精简事实', prompt: '请用极简 1 句话总结以下对话中的关键事实或新信息，明确写出人名。若无新信息仅回复 NONE；否则末尾附「关键词：词1 词2」。' }
  ];

  function splitKeywords(raw) {
    if (Array.isArray(raw)) return raw.map(function (s) { return String(s || '').trim(); }).filter(Boolean);
    return String(raw || '').split(/[\s,，、;；/|]+/).map(function (s) { return s.trim(); }).filter(Boolean);
  }

  function normalizeItem(m) {
    if (!m || typeof m !== 'object') return null;
    var layer = m.layer;
    if (layer !== 'core' && layer !== 'short' && layer !== 'long') {
      layer = m.pinned ? 'core' : 'long';
    }
    return {
      id: m.id || ('mem_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6)),
      charId: m.charId || 'global',
      layer: layer,
      pinned: layer === 'core',
      isArc: !!m.isArc,
      content: String(m.content || '').trim(),
      keywords: splitKeywords(m.keywords),
      source: m.source || 'manual',
      hasVector: !!m.hasVector,
      hits: Number(m.hits) || 0,
      lastHitAt: Number(m.lastHitAt) || 0,
      createdAt: Number(m.createdAt) || Date.now()
    };
  }

  function loadList() {
    try {
      var arr = JSON.parse(localStorage.getItem(LIST_KEY) || '[]');
      if (!Array.isArray(arr)) return [];
      return arr.map(normalizeItem).filter(function (x) { return x && x.content; });
    } catch (e) { return []; }
  }

  function loadCfg() {
    try {
      var raw = JSON.parse(localStorage.getItem(CFG_KEY) || '{}');
      return {
        autoEnabled: raw.autoEnabled !== false,
        autoSummarize: !!raw.autoSummarize,
        autoEvery: Number(raw.autoEvery) || 15,
        topK: Number(raw.topK) || 4,
        sumPrompt: raw.sumPrompt || SUM_TEMPLATES[0].prompt,
        embedEnabled: !!raw.embedEnabled,
        embedUrl: raw.embedUrl || '',
        embedKey: raw.embedKey || '',
        embedModel: raw.embedModel || ''
      };
    } catch (e) {
      return {
        autoEnabled: true, autoSummarize: false, autoEvery: 15, topK: 4,
        sumPrompt: SUM_TEMPLATES[0].prompt,
        embedEnabled: false, embedUrl: '', embedKey: '', embedModel: ''
      };
    }
  }

  function loadStates() {
    try {
      var raw = JSON.parse(localStorage.getItem(STATE_KEY) || '{}');
      return (raw && typeof raw === 'object') ? raw : {};
    } catch (e) { return {}; }
  }

  var memories = loadList();
  var cfg = loadCfg();
  var states = loadStates();
  var listeners = [];

  function emitChange() {
    listeners.forEach(function (fn) { try { fn(); } catch (e) {} });
  }
  function saveList() { localStorage.setItem(LIST_KEY, JSON.stringify(memories)); emitChange(); }
  function saveCfg() { localStorage.setItem(CFG_KEY, JSON.stringify(cfg)); emitChange(); }
  function saveStates() { localStorage.setItem(STATE_KEY, JSON.stringify(states)); emitChange(); }

  function reload() {
    memories = loadList();
    cfg = loadCfg();
    states = loadStates();
  }

  function getCharsList() {
    return (window.PhoneArchive && window.PhoneArchive.getChars) ? window.PhoneArchive.getChars() : [];
  }

  function getCharName(charId) {
    if (!charId || charId === 'global') return '通用记忆';
    var c = getCharsList().find(function (x) { return x.id === charId; });
    return c ? (c.name || c.nickname || '未命名') : '已删除角色';
  }

  function getCharAvatar(charId) {
    if (!charId || charId === 'global') return '';
    return (window.PhoneArchive && window.PhoneArchive.getCharAvatar) ? (window.PhoneArchive.getCharAvatar(charId) || '') : '';
  }

  function formatDateTag(ts) {
    var d = new Date(ts || Date.now());
    return (d.getMonth() + 1) + '月' + d.getDate() + '日';
  }

  function normalizeBaseUrl(rawUrl) {
    var s = String(rawUrl || '').trim().replace(/\/+$/, '').replace(/\/(chat\/completions|embeddings|models)$/i, '');
    if (s && !/^https?:\/\//i.test(s)) s = 'https://' + s;
    return s;
  }

  /* ====== 对接 API App 里的副 API / 主语言模型 ====== */
  function resolveSummaryEndpoint() {
    var llm = null;
    if (window.PhoneAPI && typeof window.PhoneAPI.getConfig === 'function') {
      llm = window.PhoneAPI.getConfig('llm');
    } else {
      try {
        var raw = JSON.parse(localStorage.getItem('phone_api_config_v2') || '{}');
        llm = raw && raw.llm;
      } catch (e) {}
    }
    if (!llm) return null;
    if (llm.useSub && llm.subUrl && llm.subKey && llm.subModel) {
      return { provider: llm.subProvider || 'openai', url: normalizeBaseUrl(llm.subUrl), key: String(llm.subKey).trim(), model: String(llm.subModel).trim(), isSub: true };
    }
    if (llm.url && llm.key && llm.model) {
      return { provider: llm.provider || 'openai', url: normalizeBaseUrl(llm.url), key: String(llm.key).trim(), model: String(llm.model).trim(), isSub: false };
    }
    return null;
  }

  function callSummaryLLM(promptText, sourceLabel) {
    var ep = resolveSummaryEndpoint();
    if (!ep) return Promise.reject(new Error('请先在 API 配置中填写语言模型或副 API'));
    var isAnth = ep.provider === 'anthropic';
    var url = isAnth ? (ep.url + '/messages') : (ep.url + '/chat/completions');
    var headers = { 'Content-Type': 'application/json' };
    if (isAnth) {
      headers['x-api-key'] = ep.key;
      headers['anthropic-version'] = '2023-06-01';
    } else {
      headers['Authorization'] = 'Bearer ' + ep.key;
    }
    var body = isAnth
      ? { model: ep.model, max_tokens: 400, messages: [{ role: 'user', content: promptText }] }
      : { model: ep.model, temperature: 0.3, messages: [{ role: 'user', content: promptText }] };

    return fetch(url, { method: 'POST', headers: headers, body: JSON.stringify(body) }).then(function (res) {
      return res.json().then(function (data) {
        if (!res.ok) {
          var errMsg = (data && data.error && data.error.message) || ('请求失败 ' + res.status);
          if (window.PhoneAPI && window.PhoneAPI.addLog) {
            window.PhoneAPI.addLog({ module: 'LLM', ok: false, source: sourceLabel || '记忆总结', endpoint: url, raw: errMsg, status: res.status });
          }
          throw new Error(errMsg);
        }
        var content = isAnth
          ? (data && data.content && data.content[0] && data.content[0].text)
          : (data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content);
        if (!content) throw new Error('模型未返回内容');
        if (window.PhoneAPI && window.PhoneAPI.addLog) {
          window.PhoneAPI.addLog({ module: 'LLM', ok: true, source: sourceLabel || '记忆总结', endpoint: url, raw: ep.model });
        }
        return String(content).trim();
      });
    });
  }

  /* ====== 向量模型与检索 ====== */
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

  function bonusWeight(item) {
    var hits = Math.min(20, Number(item.hits) || 0);
    var ageDays = Math.max(0, (Date.now() - (item.createdAt || Date.now())) / 86400000);
    var recency = Math.max(0, 0.08 - ageDays * 0.002);
    var arcBonus = item.isArc ? 0.12 : 0;
    return hits * 0.015 + recency + arcBonus;
  }

  function localScore(query, item) {
    var qStr = String(query || '').toLowerCase();
    var qTokens = makeBigrams(qStr);
    if (!qTokens.length) return bonusWeight(item);
    var target = String(item.content || '').toLowerCase();
    var hits = 0;
    qTokens.forEach(function (t) { if (target.indexOf(t) !== -1) hits += (t.length > 1 ? 2 : 0.6); });
    splitKeywords(item.keywords).forEach(function (kw) {
      var low = kw.toLowerCase();
      if (low && qStr.indexOf(low) !== -1) hits += 3.5;
    });
    return (hits / Math.max(4, qTokens.length)) + bonusWeight(item);
  }

  function buildVectorForMemory(item) {
    if (!cfg.embedEnabled || !cfg.embedUrl || !cfg.embedKey || !cfg.embedModel) return Promise.resolve(false);
    var kwText = splitKeywords(item.keywords).join(' ');
    return fetchEmbedding(kwText ? (item.content + ' ' + kwText) : item.content).then(function (vec) {
      item.hasVector = true;
      saveList();
      if (window.PhoneDB) return window.PhoneDB.set('memory_vec_' + item.id, vec).then(function () { return true; });
      return true;
    }).catch(function () { return false; });
  }

  /* ====== CRUD 与三层操作 ====== */
  function addMemoryItem(opts) {
    var content = String(opts && opts.content || '').trim();
    if (!content) return Promise.resolve(null);
    var layer = opts.layer || (opts.pinned ? 'core' : (opts.source === 'auto' ? 'short' : 'long'));
    var item = normalizeItem({
      charId: opts.charId || 'global',
      layer: layer,
      pinned: layer === 'core',
      isArc: !!opts.isArc,
      content: content,
      keywords: opts.keywords,
      source: opts.source || 'manual',
      hits: opts.hits || 0,
      createdAt: opts.createdAt || Date.now()
    });
    memories.unshift(item);
    saveList();
    return buildVectorForMemory(item).then(function () { return item; });
  }

  function updateMemoryItem(id, patch) {
    var target = memories.find(function (m) { return m.id === id; });
    if (!target) return Promise.resolve(null);
    var contentChanged = patch.content !== undefined && patch.content !== target.content;
    if (patch.content !== undefined) target.content = String(patch.content).trim();
    if (patch.keywords !== undefined) target.keywords = splitKeywords(patch.keywords);
    if (patch.layer !== undefined) { target.layer = patch.layer; target.pinned = patch.layer === 'core'; }
    if (patch.isArc !== undefined) target.isArc = !!patch.isArc;
    if (patch.charId !== undefined) target.charId = patch.charId;
    if (contentChanged) target.hasVector = false;
    saveList();
    return contentChanged ? buildVectorForMemory(target).then(function () { return target; }) : Promise.resolve(target);
  }

  function deleteMemoryItem(id) {
    memories = memories.filter(function (m) { return m.id !== id; });
    saveList();
    if (window.PhoneDB) window.PhoneDB.del('memory_vec_' + id);
  }

  function getCharState(charId) {
    var s = states[charId || 'global'] || {};
    return { relation: s.relation || '', mood: s.mood || '', current: s.current || '' };
  }

  function setCharState(charId, patch) {
    var key = charId || 'global';
    states[key] = Object.assign(getCharState(key), patch || {});
    saveStates();
  }

  function recordHits(items, dryRun) {
    if (dryRun || !items || !items.length) return;
    var now = Date.now();
    items.forEach(function (m) { m.hits = (Number(m.hits) || 0) + 1; m.lastHitAt = now; });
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

    // 核心层永久常驻 + 最近 2 条短期动态常驻，均不挤占长期检索 topK 名额
    var coreList = pool.filter(function (m) { return m.layer === 'core'; });
    var shortList = pool.filter(function (m) { return m.layer === 'short'; })
      .sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); })
      .slice(0, 2);
    var longList = pool.filter(function (m) { return m.layer === 'long'; });

    function finalize(pickedLong) {
      var res = coreList.concat(shortList).concat(pickedLong);
      recordHits(pickedLong, dryRun);
      return res;
    }

    function fallbackLocal() {
      var scored = longList.map(function (m) { return { item: m, score: localScore(queryText, m) }; })
        .sort(function (a, b) {
          if (b.score !== a.score) return b.score - a.score;
          return (b.item.createdAt || 0) - (a.item.createdAt || 0);
        });
      return finalize(scored.slice(0, topK).map(function (x) { return x.item; }));
    }

    if (!longList.length) return Promise.resolve(finalize([]));
    if (!cfg.embedEnabled || !cfg.embedUrl || !cfg.embedKey || !cfg.embedModel || !window.PhoneDB) {
      return Promise.resolve(fallbackLocal());
    }

    return fetchEmbedding(queryText).then(function (qVec) {
      return Promise.all(longList.map(function (m) {
        return window.PhoneDB.get('memory_vec_' + m.id).then(function (vec) {
          if (Array.isArray(vec) && vec.length) return { item: m, score: cosineSim(qVec, vec) + bonusWeight(m) };
          return { item: m, score: localScore(queryText, m) * 0.45 };
        });
      })).then(function (scored) {
        scored.sort(function (a, b) { return b.score - a.score; });
        return finalize(scored.slice(0, topK).map(function (x) { return x.item; }));
      });
    }).catch(function () { return fallbackLocal(); });
  }

  function parseSummaryOutput(rawText) {
    var txt = String(rawText || '').trim();
    if (!txt || /^NONE\.?$/i.test(txt)) return null;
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

  function isDuplicateRecent(charId, text) {
    return memories.filter(function (m) { return m.charId === charId; }).slice(0, 8)
      .some(function (m) { return textSimilarity(m.content, text) >= 0.72; });
  }

  function filterMeaningfulLines(msgs, charName) {
    var fillerRe = /^(哈哈+|嗯+|哦+|好[的啊呀]?|行|可以|早安?|晚安|在吗|睡了吗|拜拜|ok|okay)[！!。.~～]*$/i;
    var lines = [];
    msgs.forEach(function (m) {
      var txt = String(m.content || '').replace(/\s+/g, ' ').trim();
      if (!txt || txt.length <= 2 || fillerRe.test(txt)) return;
      lines.push((m.role === 'user' ? 'User' : charName) + '：' + txt);
    });
    return lines;
  }

  function autoCapture(params) {
    if (!cfg.autoEnabled) return Promise.resolve(null);
    var p = params || {};
    var charId = p.charId || 'global';
    var charName = p.charName || getCharName(charId);
    var msgs = Array.isArray(p.messages) ? p.messages : [];
    var lines = filterMeaningfulLines(msgs, charName);
    if (!lines.length) return Promise.resolve(null);
    var transcript = lines.join('\n');

    if (cfg.autoSummarize) {
      var fullPrompt = (cfg.sumPrompt || SUM_TEMPLATES[0].prompt).trim() + '\n\n对话记录：\n' + transcript;
      var runner = resolveSummaryEndpoint()
        ? callSummaryLLM(fullPrompt, '自动总结记忆')
        : (typeof p.callLLM === 'function' ? Promise.resolve(p.callLLM(fullPrompt)) : Promise.reject(new Error('no_llm')));

      return runner.then(function (summary) {
        var parsed = parseSummaryOutput(summary);
        if (!parsed || !parsed.content || isDuplicateRecent(charId, parsed.content)) return null;
        return addMemoryItem({ charId: charId, layer: 'short', content: parsed.content, keywords: parsed.keywords, source: 'auto' });
      }).catch(function () {
        var fb = '[' + formatDateTag(Date.now()) + '] ' + transcript.slice(0, 220);
        if (isDuplicateRecent(charId, fb)) return null;
        return addMemoryItem({ charId: charId, layer: 'short', content: fb, source: 'auto' });
      });
    }

    var plain = '[' + formatDateTag(Date.now()) + '] ' + transcript.slice(0, 220);
    if (isDuplicateRecent(charId, plain)) return Promise.resolve(null);
    return addMemoryItem({ charId: charId, layer: 'short', content: plain, source: 'auto' });
  }

  /* ====== 短期一键沉淀到长期 ====== */
  function distillShortToLong(charId) {
    var shorts = memories.filter(function (m) { return m.charId === charId && m.layer === 'short'; });
    if (!shorts.length) return Promise.reject(new Error('当前暂无可沉淀的短期记忆'));
    var combined = shorts.slice().reverse().map(function (m, i) { return (i + 1) + '. ' + m.content; }).join('\n');
    var prompt = '请将以下多条短期动态合并提炼为 1 条精炼的长期记忆，去掉过时琐碎细节，保留关键事件、约定与最新状态变化，明确写出人名，末尾附「关键词：词1 词2 词3」：\n\n' + combined;

    var runner = resolveSummaryEndpoint()
      ? callSummaryLLM(prompt, '短期沉淀至长期')
      : Promise.resolve('[' + formatDateTag(Date.now()) + '] ' + shorts.map(function (m) { return m.content.replace(/^\[[^\]]+\]\s*/, ''); }).join('；').slice(0, 280));

    return runner.then(function (resText) {
      var parsed = parseSummaryOutput(resText) || { content: '[' + formatDateTag(Date.now()) + '] ' + String(resText).trim(), keywords: [] };
      var shortIds = {};
      shorts.forEach(function (s) { shortIds[s.id] = true; });
      memories = memories.filter(function (m) { return !shortIds[m.id]; });
      if (window.PhoneDB) Object.keys(shortIds).forEach(function (id) { window.PhoneDB.del('memory_vec_' + id); });
      return addMemoryItem({ charId: charId, layer: 'long', content: parsed.content, keywords: parsed.keywords, source: 'distill' });
    });
  }

  function importMemories(rawArr) {
    var existIds = {}, existKeys = {};
    memories.forEach(function (m) {
      existIds[m.id] = true;
      existKeys[(m.charId || 'global') + '|' + m.content] = true;
    });
    var added = 0;
    rawArr.forEach(function (raw) {
      var item = normalizeItem(raw);
      if (!item || !item.content) return;
      var key = item.charId + '|' + item.content;
      if (existIds[item.id] || existKeys[key]) return;
      item.hasVector = false;
      memories.push(item);
      existKeys[key] = true;
      added++;
    });
    if (added) saveList();
    return added;
  }

  function clearAll() {
    var old = memories.slice();
    memories = [];
    states = {};
    saveList();
    saveStates();
    if (window.PhoneDB) old.forEach(function (m) { window.PhoneDB.del('memory_vec_' + m.id); });
  }

  window.PhoneMemory = {
    getConfig: function () { return Object.assign({}, cfg); },
    getMemories: function (charId) {
      return charId ? memories.filter(function (m) { return m.charId === charId || m.charId === 'global'; }) : memories.slice();
    },
    getCharState: getCharState,
    setCharState: setCharState,
    addMemory: addMemoryItem,
    search: searchMemories,
    autoCapture: autoCapture,
    distillShortToLong: distillShortToLong
  };

  window._PhoneMemoryCore = {
    EMBED_PRESETS: EMBED_PRESETS,
    SUM_TEMPLATES: SUM_TEMPLATES,
    getMemories: function () { return memories; },
    getCfg: function () { return cfg; },
    saveCfg: saveCfg,
    reload: reload,
    onChange: function (fn) { listeners.push(fn); },
    getCharsList: getCharsList,
    getCharName: getCharName,
    getCharAvatar: getCharAvatar,
    getCharState: getCharState,
    setCharState: setCharState,
    addMemory: addMemoryItem,
    updateMemory: updateMemoryItem,
    deleteMemory: deleteMemoryItem,
    search: searchMemories,
    distillShortToLong: distillShortToLong,
    buildVectorForMemory: buildVectorForMemory,
    fetchModelsList: fetchModelsList,
    fetchEmbedding: fetchEmbedding,
    resolveSummaryEndpoint: resolveSummaryEndpoint,
    importMemories: importMemories,
    clearAll: clearAll,
    splitKeywords: splitKeywords,
    formatDateTag: formatDateTag
  };
})();
