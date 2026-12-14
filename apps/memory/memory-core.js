/* 记忆核心引擎：三层记忆 / 回合隔离 / 线上线下互通 / 中文检索加固 / PhoneDB 备份 (?v=3) */
(function () {
  const LIST_KEY = 'phone_memory_list_v1';
  const CFG_KEY = 'phone_memory_cfg_v1';
  const STATE_KEY = 'phone_memory_states_v1';
  const CHAR_CFG_KEY = 'phone_memory_char_cfg_v1';
  const API_CFG_KEY = 'phone_api_config_v2';
  const DB_LIST_BACKUP_KEY = 'phone_memory_list_backup_v1';
  const DB_CHAR_CFG_BACKUP_KEY = 'phone_memory_char_cfg_backup_v1';
  const DEFAULT_SESSION_ID = 's_default';

  const DEFAULT_CFG = {
    autoSummarize: true,
    autoEvery: 15,
    topK: 4,
    syncOnlineOffline: true,
    embedEnabled: false,
    embedUrl: '',
    embedKey: '',
    embedModel: 'text-embedding-3-small'
  };

  const BUILTIN_SUM_PROMPT =
    '请将以下对话提炼为 1 至 2 句清晰自然的记忆记录，保留重要事件、关系变化、约定、喜好与情绪转折，明确写出人物名字，不要使用模糊代词；末尾另起一行附「关键词：词1 词2 词3」。';

  const avatarCache = Object.create(null);

  function readJSON(key, fb) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fb;
    } catch (e) {
      return fb;
    }
  }

  function writeJSON(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
      return true;
    } catch (e) {
      return false;
    }
  }

  function mirrorToDB(key, val) {
    if (!window.PhoneDB || typeof window.PhoneDB.set !== 'function') return;
    try {
      window.PhoneDB.set(key, val);
    } catch (e) {}
  }

  function uid(prefix) {
    return (prefix || 'mem') + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
  }

  function cleanUrl(u) {
    let s = String(u || '').trim().replace(/\s+/g, '');
    if (!s) return '';
    if (!/^https?:\/\//i.test(s)) s = 'https://' + s;
    return s.replace(/\/+$/, '');
  }

  function cleanKey(k) {
    return String(k || '').trim().replace(/[\r\n\s]+/g, '');
  }

  function parseKeywords(raw) {
    if (Array.isArray(raw)) {
      return raw.map(s => String(s || '').trim()).filter(Boolean).slice(0, 8);
    }
    return String(raw || '')
      .split(/[\s,，、;；|/#]+/)
      .map(s => s.trim())
      .filter(s => s.length >= 1)
      .slice(0, 8);
  }

  function extractBigrams(text) {
    const clean = String(text || '')
      .toLowerCase()
      .replace(/[^\u4e00-\u9fffa-z0-9]+/g, '');
    const set = new Set();
    if (clean.length < 2) {
      if (clean) set.add(clean);
      return set;
    }
    for (let i = 0; i < clean.length - 1; i++) {
      set.add(clean.slice(i, i + 2));
    }
    return set;
  }

  function bigramOverlap(a, b) {
    const sa = extractBigrams(a);
    const sb = extractBigrams(b);
    if (!sa.size || !sb.size) return 0;
    let hit = 0;
    sa.forEach(g => {
      if (sb.has(g)) hit++;
    });
    return hit / Math.min(sa.size, sb.size);
  }

  function normalizeItem(it) {
    if (!it || typeof it !== 'object') return null;
    const content = String(it.content || it.text || '').trim();
    if (!content) return null;
    const layer = ['core', 'short', 'long'].includes(it.layer) ? it.layer : (it.pinned ? 'core' : 'long');
    const channel = ['all', 'online', 'offline'].includes(it.channel) ? it.channel : 'all';
    const sessionId = String(it.sessionId || DEFAULT_SESSION_ID);
    const crossSession = typeof it.crossSession === 'boolean' ? it.crossSession : (layer === 'core');
    return {
      id: String(it.id || uid('mem')),
      charId: String(it.charId || ''),
      content,
      layer,
      channel,
      sessionId,
      crossSession,
      pinned: !!it.pinned || layer === 'core',
      isArc: !!it.isArc,
      keywords: parseKeywords(it.keywords),
      hits: Number.isFinite(Number(it.hits)) ? Math.max(0, Number(it.hits)) : 0,
      lastHitAt: Number(it.lastHitAt) || 0,
      hasVector: !!it.hasVector,
      createdAt: Number(it.createdAt) || Date.now()
    };
  }

  function loadAllRaw() {
    const arr = readJSON(LIST_KEY, []);
    if (!Array.isArray(arr)) return [];
    const out = [];
    for (let i = 0; i < arr.length; i++) {
      const n = normalizeItem(arr[i]);
      if (n) out.push(n);
    }
    return out;
  }

  function saveAllRaw(list) {
    const safe = Array.isArray(list) ? list : [];
    writeJSON(LIST_KEY, safe);
    mirrorToDB(DB_LIST_BACKUP_KEY, safe);
  }

  /* PhoneDB 镜像兜底恢复 */
  async function hydrateFromBackup() {
    if (!window.PhoneDB || typeof window.PhoneDB.get !== 'function') return false;
    let restored = false;
    try {
      const curList = loadAllRaw();
      if (!curList.length) {
        const bak = await window.PhoneDB.get(DB_LIST_BACKUP_KEY);
        if (Array.isArray(bak) && bak.length) {
          writeJSON(LIST_KEY, bak);
          restored = true;
        }
      }
      const curMap = readJSON(CHAR_CFG_KEY, null);
      if (!curMap || !Object.keys(curMap).length) {
        const bakMap = await window.PhoneDB.get(DB_CHAR_CFG_BACKUP_KEY);
        if (bakMap && typeof bakMap === 'object' && Object.keys(bakMap).length) {
          writeJSON(CHAR_CFG_KEY, bakMap);
          restored = true;
        }
      }
    } catch (e) {}
    if (restored) {
      try { window.dispatchEvent(new CustomEvent('phone-memory-restored')); } catch (e) {}
    }
    return restored;
  }

  function getConfig() {
    const saved = readJSON(CFG_KEY, {});
    const cfg = Object.assign({}, DEFAULT_CFG, saved || {});
    cfg.autoSummarize = cfg.autoSummarize !== false;
    cfg.autoEvery = [10, 15, 20].includes(Number(cfg.autoEvery)) ? Number(cfg.autoEvery) : 15;
    cfg.topK = [3, 4, 6].includes(Number(cfg.topK)) ? Number(cfg.topK) : 4;
    cfg.syncOnlineOffline = cfg.syncOnlineOffline !== false;
    cfg.embedEnabled = !!cfg.embedEnabled;
    cfg.embedUrl = String(cfg.embedUrl || '');
    cfg.embedKey = String(cfg.embedKey || '');
    cfg.embedModel = String(cfg.embedModel || 'text-embedding-3-small');
    return cfg;
  }

  function saveConfig(patch) {
    const next = Object.assign(getConfig(), patch || {});
    writeJSON(CFG_KEY, next);
    return next;
  }

  /* 角色级配置：回合槽位 + 线上线下互通覆盖 */
  function loadCharCfgMap() {
    const map = readJSON(CHAR_CFG_KEY, {});
    return map && typeof map === 'object' ? map : {};
  }

  function saveCharCfgMap(map) {
    const safe = map || {};
    writeJSON(CHAR_CFG_KEY, safe);
    mirrorToDB(DB_CHAR_CFG_BACKUP_KEY, safe);
  }

  function getCharCfg(charId) {
    const cid = String(charId || '');
    const map = loadCharCfgMap();
    const raw = map[cid] && typeof map[cid] === 'object' ? map[cid] : {};
    let sessions = Array.isArray(raw.sessions)
      ? raw.sessions
          .filter(s => s && s.id)
          .map(s => ({
            id: String(s.id),
            name: String(s.name || '未命名回合').trim() || '未命名回合',
            createdAt: Number(s.createdAt) || Date.now()
          }))
      : [];
    if (!sessions.some(s => s.id === DEFAULT_SESSION_ID)) {
      sessions.unshift({ id: DEFAULT_SESSION_ID, name: '回合 1', createdAt: 0 });
    }
    const activeSessionId = sessions.some(s => s.id === raw.activeSessionId)
      ? raw.activeSessionId
      : sessions[0].id;
    const syncOnlineOffline = typeof raw.syncOnlineOffline === 'boolean' ? raw.syncOnlineOffline : null;
    return { activeSessionId, sessions, syncOnlineOffline };
  }

  function updateCharCfg(charId, updater) {
    const cid = String(charId || '');
    const map = loadCharCfgMap();
    const cur = getCharCfg(cid);
    const next = typeof updater === 'function' ? updater(cur) : Object.assign({}, cur, updater);
    map[cid] = next;
    saveCharCfgMap(map);
    return next;
  }

  function getEffectiveSync(charId) {
    const c = getCharCfg(charId);
    if (typeof c.syncOnlineOffline === 'boolean') return c.syncOnlineOffline;
    return getConfig().syncOnlineOffline;
  }

  function setCharSync(charId, val) {
    const normalized = typeof val === 'boolean' ? val : null;
    return updateCharCfg(charId, cur => Object.assign({}, cur, { syncOnlineOffline: normalized }));
  }

  function createSession(charId, name) {
    let created = null;
    updateCharCfg(charId, cur => {
      const idx = cur.sessions.length + 1;
      const cleanName = String(name || '').trim() || ('回合 ' + idx);
      created = { id: uid('sess'), name: cleanName, createdAt: Date.now() };
      return Object.assign({}, cur, {
        activeSessionId: created.id,
        sessions: cur.sessions.concat([created])
      });
    });
    return created;
  }

  function switchSession(charId, sessionId) {
    return updateCharCfg(charId, cur => {
      const hit = cur.sessions.find(s => s.id === sessionId);
      if (!hit) return cur;
      return Object.assign({}, cur, { activeSessionId: hit.id });
    });
  }

  function renameSession(charId, sessionId, name) {
    const cleanName = String(name || '').trim();
    if (!cleanName) return getCharCfg(charId);
    return updateCharCfg(charId, cur => {
      const sessions = cur.sessions.map(s => (s.id === sessionId ? Object.assign({}, s, { name: cleanName }) : s));
      return Object.assign({}, cur, { sessions });
    });
  }

  function deleteSession(charId, sessionId) {
    if (sessionId === DEFAULT_SESSION_ID) return false;
    const list = loadAllRaw().filter(it => !(it.charId === String(charId) && it.sessionId === sessionId));
    saveAllRaw(list);
    updateCharCfg(charId, cur => {
      const sessions = cur.sessions.filter(s => s.id !== sessionId);
      const activeSessionId = cur.activeSessionId === sessionId ? DEFAULT_SESSION_ID : cur.activeSessionId;
      return Object.assign({}, cur, { sessions, activeSessionId });
    });
    return true;
  }

  /* 角色状态接口（保留供聊天模块读写，不在记忆页展示） */
  function stateKey(charId, sessionId) {
    const cid = String(charId || '');
    const sid = sessionId || getCharCfg(cid).activeSessionId;
    return sid === DEFAULT_SESSION_ID ? cid : (cid + '__' + sid);
  }

  function getCharState(charId, sessionId) {
    const map = readJSON(STATE_KEY, {});
    const k = stateKey(charId, sessionId);
    const s = (map && map[k]) || {};
    return {
      relation: String(s.relation || '').trim(),
      mood: String(s.mood || '').trim(),
      current: String(s.current || '').trim()
    };
  }

  function setCharState(charId, patch, sessionId) {
    const map = readJSON(STATE_KEY, {});
    const k = stateKey(charId, sessionId);
    const cur = getCharState(charId, sessionId);
    map[k] = {
      relation: patch.relation !== undefined ? String(patch.relation || '').trim() : cur.relation,
      mood: patch.mood !== undefined ? String(patch.mood || '').trim() : cur.mood,
      current: patch.current !== undefined ? String(patch.current || '').trim() : cur.current
    };
    writeJSON(STATE_KEY, map);
    return map[k];
  }

  /* 读取与增删改记忆 */
  function getMemories(charId, opts) {
    const o = opts || {};
    const cid = charId ? String(charId) : '';
    const list = loadAllRaw();
    let out = cid ? list.filter(it => it.charId === cid) : list;

    if (cid && !o.includeAllSessions) {
      const sid = o.sessionId || getCharCfg(cid).activeSessionId;
      out = out.filter(it => it.sessionId === sid || (it.layer === 'core' && it.crossSession));
    }

    if (cid && (o.channel === 'online' || o.channel === 'offline')) {
      const sync = typeof o.forceSync === 'boolean' ? o.forceSync : getEffectiveSync(cid);
      if (!sync) {
        out = out.filter(it => it.channel === 'all' || it.channel === o.channel);
      }
    }

    return out.sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return b.createdAt - a.createdAt;
    });
  }

  function getSessionMemoryCount(charId, sessionId) {
    const cid = String(charId || '');
    return loadAllRaw().filter(it => it.charId === cid && it.sessionId === sessionId).length;
  }

  /* PhoneDB 向量读写 */
  async function saveVector(id, vec) {
    if (!window.PhoneDB || typeof window.PhoneDB.set !== 'function') return false;
    try {
      await window.PhoneDB.set('memory_vec_' + id, vec);
      return true;
    } catch (e) {
      return false;
    }
  }

  async function loadVector(id) {
    if (!window.PhoneDB || typeof window.PhoneDB.get !== 'function') return null;
    try {
      const v = await window.PhoneDB.get('memory_vec_' + id);
      return Array.isArray(v) ? v : null;
    } catch (e) {
      return null;
    }
  }

  async function removeVector(id) {
    if (!window.PhoneDB) return;
    try {
      if (typeof window.PhoneDB.delete === 'function') await window.PhoneDB.delete('memory_vec_' + id);
      else if (typeof window.PhoneDB.remove === 'function') await window.PhoneDB.remove('memory_vec_' + id);
    } catch (e) {}
  }

  async function fetchEmbedding(text) {
    const cfg = getConfig();
    if (!cfg.embedEnabled) return null;
    const url = cleanUrl(cfg.embedUrl);
    const key = cleanKey(cfg.embedKey);
    const model = String(cfg.embedModel || 'text-embedding-3-small').trim();
    if (!url || !key || !model) return null;
    try {
      const endpoint = /\/embeddings$/i.test(url) ? url : (url + '/embeddings');
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + key
        },
        body: JSON.stringify({ model, input: String(text || '').slice(0, 1500) })
      });
      if (!res.ok) return null;
      const data = await res.json();
      const vec = data && data.data && data.data[0] && data.data[0].embedding;
      return Array.isArray(vec) ? vec : null;
    } catch (e) {
      return null;
    }
  }

  function cosineSim(a, b) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length || !a.length) return 0;
    let dot = 0, na = 0, nb = 0;
    for (let i = 0; i < a.length; i++) {
      dot += a[i] * b[i];
      na += a[i] * a[i];
      nb += b[i] * b[i];
    }
    const denom = Math.sqrt(na) * Math.sqrt(nb);
    return denom ? dot / denom : 0;
  }

  function syncItemVector(id, content) {
    if (!getConfig().embedEnabled || !content) return;
    fetchEmbedding(content).then(vec => {
      if (!vec) return;
      saveVector(id, vec).then(ok => {
        if (!ok) return;
        const list = loadAllRaw();
        const idx = list.findIndex(it => it.id === id);
        if (idx >= 0 && !list[idx].hasVector) {
          list[idx].hasVector = true;
          saveAllRaw(list);
        }
      });
    });
  }

  function addMemory(payload) {
    const cid = String((payload && payload.charId) || '');
    const activeSid = cid ? getCharCfg(cid).activeSessionId : DEFAULT_SESSION_ID;
    const layer = ['core', 'short', 'long'].includes(payload && payload.layer) ? payload.layer : 'long';
    const item = normalizeItem(Object.assign({
      id: uid('mem'),
      sessionId: (payload && payload.sessionId) || activeSid,
      channel: (payload && payload.channel) || (layer === 'core' ? 'all' : 'online'),
      crossSession: payload && typeof payload.crossSession === 'boolean' ? payload.crossSession : (layer === 'core'),
      createdAt: Date.now()
    }, payload || {}, { layer }));
    if (!item) return null;
    const list = loadAllRaw();
    list.unshift(item);
    saveAllRaw(list);
    syncItemVector(item.id, item.content);
    return item;
  }

  function updateMemory(id, patch) {
    const list = loadAllRaw();
    const idx = list.findIndex(it => it.id === id);
    if (idx < 0) return null;
    const prevContent = list[idx].content;
    const merged = normalizeItem(Object.assign({}, list[idx], patch || {}, { id: list[idx].id }));
    if (!merged) return null;
    list[idx] = merged;
    saveAllRaw(list);
    if (patch && patch.content !== undefined && merged.content !== prevContent) {
      syncItemVector(merged.id, merged.content);
    }
    return merged;
  }

  function deleteMemory(id) {
    const list = loadAllRaw().filter(it => it.id !== id);
    saveAllRaw(list);
    removeVector(id);
    return true;
  }

  /* 复用 API App 的 LLM / 副 API 配置 */
  function readLlmCfg() {
    if (window.PhoneAPI && typeof window.PhoneAPI.getConfig === 'function') {
      const c = window.PhoneAPI.getConfig('llm');
      if (c && typeof c === 'object') return c;
    }
    const all = readJSON(API_CFG_KEY, {});
    return (all && all.llm) || {};
  }

  function resolveSummaryEndpoint() {
    const llm = readLlmCfg();
    const timeout = Math.max(8, Math.min(90, Number(llm.timeout) || 20));
    if (llm.useSub && cleanUrl(llm.subUrl) && cleanKey(llm.subKey) && String(llm.subModel || '').trim()) {
      return {
        ok: true,
        isSub: true,
        provider: llm.subProvider || 'openai',
        url: cleanUrl(llm.subUrl),
        key: cleanKey(llm.subKey),
        model: String(llm.subModel).trim(),
        timeout
      };
    }
    if (cleanUrl(llm.url) && cleanKey(llm.key) && String(llm.model || '').trim()) {
      return {
        ok: true,
        isSub: false,
        provider: llm.provider || 'openai',
        url: cleanUrl(llm.url),
        key: cleanKey(llm.key),
        model: String(llm.model).trim(),
        timeout
      };
    }
    return { ok: false, isSub: false, provider: '', url: '', key: '', model: '', timeout };
  }

  function getActiveModelHint() {
    const ep = resolveSummaryEndpoint();
    if (!ep.ok) return '尚未在 API 应用中配置语言模型，请先前往 API 应用填写';
    return (ep.isSub ? '当前复用 API 副模型：' : '当前复用 API 主模型：') + ep.model;
  }

  function logApi(ok, detail) {
    if (window.PhoneAPI && typeof window.PhoneAPI.addLog === 'function') {
      try {
        window.PhoneAPI.addLog('LLM', ok ? '记忆摘要成功' : '记忆摘要失败', detail || '', ok);
      } catch (e) {}
    }
  }

  async function callSummaryLLM(transcript) {
    const ep = resolveSummaryEndpoint();
    if (!ep.ok) return { ok: false, error: '未配置语言模型' };
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), ep.timeout * 1000);
    try {
      let text = '';
      if (ep.provider === 'anthropic') {
        const endpoint = /\/messages$/i.test(ep.url) ? ep.url : (ep.url + '/messages');
        const res = await fetch(endpoint, {
          method: 'POST',
          signal: ctrl.signal,
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': ep.key,
            'anthropic-version': '2023-06-01'
          },
          body: JSON.stringify({
            model: ep.model,
            max_tokens: 280,
            system: BUILTIN_SUM_PROMPT,
            messages: [{ role: 'user', content: transcript }]
          })
        });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const data = await res.json();
        text = (data && data.content && data.content[0] && data.content[0].text) || '';
      } else {
        const endpoint = /\/chat\/completions$/i.test(ep.url) ? ep.url : (ep.url + '/chat/completions');
        const res = await fetch(endpoint, {
          method: 'POST',
          signal: ctrl.signal,
          headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer ' + ep.key
          },
          body: JSON.stringify({
            model: ep.model,
            temperature: 0.3,
            max_tokens: 280,
            messages: [
              { role: 'system', content: BUILTIN_SUM_PROMPT },
              { role: 'user', content: transcript }
            ]
          })
        });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const data = await res.json();
        text = (data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || '';
      }
      text = String(text || '').trim();
      if (!text) throw new Error('返回为空');
      logApi(true, ep.model);
      return { ok: true, text };
    } catch (err) {
      logApi(false, String(err && err.message ? err.message : err));
      return { ok: false, error: String(err && err.message ? err.message : err) };
    } finally {
      clearTimeout(timer);
    }
  }

  function parseSummaryOutput(raw) {
    const lines = String(raw || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    let keywords = [];
    const bodyLines = [];
    lines.forEach(line => {
      const m = line.match(/^(?:关键词|关键字|keywords?)\s*[：:]\s*(.+)$/i);
      if (m) keywords = keywords.concat(parseKeywords(m[1]));
      else bodyLines.push(line);
    });
    const content = bodyLines.join(' ').replace(/^[-•\d.\s]+/, '').trim();
    return { content, keywords: Array.from(new Set(keywords)).slice(0, 6) };
  }

  /* 检索加固：关键词精确命中 + 中文双字切片（2-gram）+ 伏笔与时效加权 */
  function scoreTextMatch(item, query) {
    const q = String(query || '').trim().toLowerCase();
    if (!q) return 0;
    const text = (item.content || '').toLowerCase();
    let score = 0;

    (item.keywords || []).forEach(kw => {
      const k = kw.toLowerCase();
      if (!k) return;
      if (q.includes(k)) score += 3.5;
      else if (k.length >= 2 && bigramOverlap(k, q) >= 0.5) score += 1.4;
    });

    const tokens = q.split(/[\s,，。！？!?、;；]+/).filter(t => t.length >= 2);
    tokens.forEach(t => {
      if (text.includes(t)) score += 1.8;
    });

    if (q.length >= 2 && q.length <= 16 && text.includes(q)) score += 2.6;

    const overlap = bigramOverlap(q, text);
    if (overlap > 0) score += overlap * 4.2;

    if (item.isArc) score += 0.6;
    const ageDays = Math.max(0, (Date.now() - (item.createdAt || 0)) / 86400000);
    score += Math.max(0, 0.8 - ageDays * 0.02);
    return score;
  }

  async function search(charId, query, opts) {
    const o = opts || {};
    const cfg = getConfig();
    const sid = o.sessionId || getCharCfg(charId).activeSessionId;
    const channel = o.channel || 'all';
    const topK = Number(o.topK) || cfg.topK;

    const scoped = getMemories(charId, { sessionId: sid, channel });
    const core = scoped.filter(it => it.layer === 'core' || it.pinned);
    const coreIds = new Set(core.map(it => it.id));
    const shortAll = scoped.filter(it => !coreIds.has(it.id) && it.layer === 'short');
    const short = shortAll.slice(0, 5);
    const longPool = scoped.filter(it => !coreIds.has(it.id) && it.layer === 'long');

    let qVec = null;
    if (cfg.embedEnabled && String(query || '').trim()) {
      qVec = await fetchEmbedding(query);
    }

    const scored = [];
    for (let i = 0; i < longPool.length; i++) {
      const it = longPool[i];
      let s = scoreTextMatch(it, query);
      if (qVec && it.hasVector) {
        const v = await loadVector(it.id);
        if (v) s += cosineSim(qVec, v) * 6;
      }
      scored.push({ item: it, score: s });
    }
    scored.sort((a, b) => b.score - a.score || b.item.createdAt - a.item.createdAt);
    const long = scored.slice(0, topK).map(x => x.item);

    if (o.recordHits && long.length) {
      const hitSet = new Set(long.map(x => x.id));
      const allRaw = loadAllRaw();
      const now = Date.now();
      let changed = false;
      allRaw.forEach(it => {
        if (hitSet.has(it.id)) {
          it.hits = (it.hits || 0) + 1;
          it.lastHitAt = now;
          changed = true;
        }
      });
      if (changed) saveAllRaw(allRaw);
    }

    const state = getCharState(charId, sid);
    const parts = [];
    if (state.relation || state.mood || state.current) {
      const st = [
        state.relation ? ('关系：' + state.relation) : '',
        state.mood ? ('情绪：' + state.mood) : '',
        state.current ? ('近况：' + state.current) : ''
      ].filter(Boolean).join('；');
      parts.push('【当前状态】' + st);
    }
    if (core.length) parts.push('【核心记忆】\n' + core.map(x => '- ' + x.content).join('\n'));
    if (short.length) parts.push('【近期记忆】\n' + short.map(x => '- ' + x.content).join('\n'));
    if (long.length) parts.push('【相关长期记忆】\n' + long.map(x => '- ' + x.content).join('\n'));

    return {
      core,
      short,
      long,
      state,
      all: core.concat(short, long),
      promptText: parts.join('\n\n')
    };
  }

  /* 自动摘要去重加固 */
  function isDuplicate(charId, sessionId, content) {
    const norm = String(content || '').replace(/\s+/g, '');
    if (!norm) return true;
    const recent = getMemories(charId, { sessionId }).slice(0, 15);
    return recent.some(it => {
      const existing = String(it.content || '').replace(/\s+/g, '');
      if (existing.includes(norm.slice(0, 36)) || norm.includes(existing.slice(0, 36))) return true;
      return bigramOverlap(norm, existing) >= 0.68;
    });
  }

  async function autoCapture(charId, messages, opts) {
    const o = opts || {};
    const cfg = getConfig();
    if (!cfg.autoSummarize && !o.force) return { skipped: true, reason: 'disabled' };
    const list = Array.isArray(messages) ? messages : [];
    if (!o.force && list.length < cfg.autoEvery) return { skipped: true, reason: 'below_threshold' };

    const slice = list.slice(-cfg.autoEvery);
    const transcript = slice
      .map(m => {
        const who = m.sender || (m.role === 'user' ? '用户' : '角色');
        return who + '：' + String(m.content || m.text || '').trim();
      })
      .filter(Boolean)
      .join('\n');
    if (!transcript) return { skipped: true, reason: 'empty' };

    const res = await callSummaryLLM(transcript);
    if (!res.ok) return { skipped: true, reason: res.error };

    const parsed = parseSummaryOutput(res.text);
    if (!parsed.content) return { skipped: true, reason: 'empty_summary' };

    const sid = o.sessionId || getCharCfg(charId).activeSessionId;
    if (isDuplicate(charId, sid, parsed.content)) return { skipped: true, reason: 'duplicate' };

    const saved = addMemory({
      charId,
      sessionId: sid,
      layer: 'short',
      channel: o.channel === 'offline' ? 'offline' : 'online',
      content: parsed.content,
      keywords: parsed.keywords
    });
    return { skipped: false, item: saved };
  }

  /* 整理短期记忆 → 长期记忆 */
  async function distillShortToLong(charId, sessionId) {
    const sid = sessionId || getCharCfg(charId).activeSessionId;
    const shorts = loadAllRaw().filter(
      it => it.charId === String(charId) && it.sessionId === sid && it.layer === 'short'
    );
    if (!shorts.length) return { ok: false, error: '当前回合暂无可整理的短期记忆' };

    const ep = resolveSummaryEndpoint();
    if (ep.ok && shorts.length >= 2) {
      const joined = shorts.map((s, i) => (i + 1) + '. ' + s.content).join('\n');
      const res = await callSummaryLLM('请将以下多条短期记忆合并提炼为 1 条精炼的长期记忆：\n' + joined);
      if (res.ok) {
        const parsed = parseSummaryOutput(res.text);
        if (parsed.content) {
          const channels = new Set(shorts.map(s => s.channel));
          const mergedCh = channels.size === 1 ? shorts[0].channel : 'all';
          const created = addMemory({
            charId,
            sessionId: sid,
            layer: 'long',
            channel: mergedCh,
            content: parsed.content,
            keywords: parsed.keywords
          });
          shorts.forEach(s => deleteMemory(s.id));
          return { ok: true, count: shorts.length, item: created, merged: true };
        }
      }
    }

    shorts.forEach(s => updateMemory(s.id, { layer: 'long' }));
    return { ok: true, count: shorts.length, merged: false };
  }

  /* 角色列表与多源头像解析（兼容 Archive App 与 PhoneDB） */
  function isDirectImageSrc(val) {
    if (typeof val !== 'string') return false;
    const s = val.trim();
    if (!s) return false;
    return /^(data:image\/|https?:\/\/|blob:|\/|\.\/|\.\.\/)/i.test(s) || /\.(png|jpe?g|webp|gif|svg)(\?.*)?$/i.test(s);
  }

  function getSyncAvatar(ch) {
    if (!ch || typeof ch !== 'object') return '';
    const cid = String(ch.id || '');
    if (cid && avatarCache[cid]) return avatarCache[cid];
    const fields = [ch.avatar, ch.avatarUrl, ch.img, ch.image, ch.photo, ch.icon];
    for (let i = 0; i < fields.length; i++) {
      if (isDirectImageSrc(fields[i])) {
        if (cid) avatarCache[cid] = fields[i].trim();
        return fields[i].trim();
      }
    }
    return '';
  }

  async function resolveAvatar(ch) {
    if (!ch || typeof ch !== 'object') return '';
    const sync = getSyncAvatar(ch);
    if (sync) return sync;

    const cid = String(ch.id || '');
    const api = window.PhoneArchive;
    if (api) {
      const fns = ['getAvatar', 'getCharAvatar', 'resolveAvatar'];
      for (let i = 0; i < fns.length; i++) {
        if (typeof api[fns[i]] === 'function') {
          try {
            const val = await api[fns[i]](cid, ch);
            if (isDirectImageSrc(val)) {
              if (cid) avatarCache[cid] = val.trim();
              return val.trim();
            }
          } catch (e) {}
        }
      }
    }

    if (window.PhoneDB && typeof window.PhoneDB.get === 'function') {
      const keys = [];
      [ch.avatarKey, ch.avatarId, ch.avatar, ch.imgKey].forEach(raw => {
        if (typeof raw === 'string' && raw.trim() && !isDirectImageSrc(raw)) {
          const clean = raw.trim();
          keys.push(clean);
          if (clean.indexOf('db:') === 0) keys.push(clean.slice(3));
        }
      });
      if (cid) {
        keys.push(
          'archive_avatar_' + cid,
          'char_avatar_' + cid,
          'phone_archive_avatar_' + cid,
          'avatar_' + cid
        );
      }
      const uniq = Array.from(new Set(keys));
      for (let i = 0; i < uniq.length; i++) {
        try {
          const val = await window.PhoneDB.get(uniq[i]);
          if (isDirectImageSrc(val)) {
            if (cid) avatarCache[cid] = val.trim();
            return val.trim();
          }
          if (typeof Blob !== 'undefined' && val instanceof Blob) {
            const url = URL.createObjectURL(val);
            if (cid) avatarCache[cid] = url;
            return url;
          }
        } catch (e) {}
      }
    }

    return '';
  }

  function getCharacters() {
    if (window.PhoneArchive && typeof window.PhoneArchive.getChars === 'function') {
      const c = window.PhoneArchive.getChars();
      if (Array.isArray(c)) return c;
    }
    const raw = readJSON('phone_archive_chars', []);
    return Array.isArray(raw) ? raw : [];
  }

  hydrateFromBackup();

  const Core = {
    DEFAULT_SESSION_ID,
    getConfig,
    saveConfig,
    getCharCfg,
    getEffectiveSync,
    setCharSync,
    createSession,
    switchSession,
    renameSession,
    deleteSession,
    getCharState,
    setCharState,
    getMemories,
    getSessionMemoryCount,
    loadAllRaw,
    addMemory,
    updateMemory,
    deleteMemory,
    resolveSummaryEndpoint,
    getActiveModelHint,
    search,
    autoCapture,
    distillShortToLong,
    getCharacters,
    getSyncAvatar,
    resolveAvatar,
    parseKeywords,
    hydrateFromBackup
  };

  window._PhoneMemoryCore = Core;
  window.PhoneMemory = {
    getConfig,
    getMemories,
    getCharState,
    setCharState,
    getCharCfg,
    getEffectiveSync,
    addMemory,
    search,
    autoCapture,
    distillShortToLong
  };
})();