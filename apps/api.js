/* API 配置应用 (?v=8) */
(function () {
  const CFG_KEY = 'phone_api_config_v2';
  const BUNDLE_KEY = 'phone_api_bundle_presets';
  const LEGACY_BUNDLE_KEY = 'phone_api_llm_presets';
  const MOD_PRESET_KEY = 'phone_api_mod_presets_v1';
  const ACTIVE_KEY = 'phone_api_active_presets_v1';
  const LOG_KEY = 'phone_api_logs';
  const MAX_LOGS = 30;
  const DEFAULT_TIMEOUT_SEC = 15;

  const DEFAULT_CFG = {
    llm: {
      provider: 'openai', url: 'https://api.openai.com/v1', key: '', model: '',
      temperature: 0.8, maxTokens: '', timeout: DEFAULT_TIMEOUT_SEC, topP: 1.0,
      stream: true, useSub: false,
      subProvider: 'openai', subUrl: '', subKey: '', subModel: '', retry: false, modelsCache: []
    },
    voice: {
      provider: 'minimax', url: 'https://api.minimax.chat/v1', key: '', groupId: '',
      voiceId: '', model: 'speech-02-hd', speed: '1.0', useSub: false,
      subProvider: 'openai', subUrl: '', subKey: '', subVoiceId: '', subModel: '', retry: false
    },
    image: {
      provider: 'openai', url: 'https://api.openai.com/v1', key: '', model: '',
      size: '1024x1024', useSub: false,
      subProvider: 'openai', subUrl: '', subKey: '', subModel: '', retry: false, modelsCache: []
    },
    translate: { mode: 'free', targetLang: 'zh-CN', url: '', key: '', model: '' }
  };

  const PROVIDERS = {
    llm: [
      { id: 'openai', label: 'OpenAI', url: 'https://api.openai.com/v1' },
      { id: 'google', label: 'Google', url: 'https://generativelanguage.googleapis.com/v1beta/openai' },
      { id: 'anthropic', label: 'Anthropic', url: 'https://api.anthropic.com/v1' },
      { id: 'custom', label: '自定义兼容', url: '' }
    ],
    voice: [
      { id: 'minimax', label: 'MiniMax', url: 'https://api.minimax.chat/v1' },
      { id: 'elevenlabs', label: 'ElevenLabs', url: 'https://api.elevenlabs.io/v1' },
      { id: 'fish', label: 'Fish Audio', url: 'https://api.fish.audio/v1' },
      { id: 'openai', label: 'OpenAI TTS', url: 'https://api.openai.com/v1' },
      { id: 'custom', label: '自定义兼容', url: '' }
    ],
    image: [
      { id: 'openai', label: 'OpenAI', url: 'https://api.openai.com/v1' },
      { id: 'google', label: 'Google', url: 'https://generativelanguage.googleapis.com/v1beta' },
      { id: 'flux', label: 'Flux', url: 'https://api.bfl.ml/v1' },
      { id: 'fal', label: 'Fal', url: 'https://fal.run' },
      { id: 'custom', label: '自定义兼容', url: '' }
    ],
    translate: [
      { id: 'free', label: '免费内置' },
      { id: 'llm', label: '复用语言模型' },
      { id: 'custom', label: '自定义接口' }
    ]
  };

  const LANGS = [
    ['zh-CN', '简体中文'], ['zh-TW', '繁体中文'], ['en', 'English'], ['ja', '日本語'],
    ['ko', '한국어'], ['fr', 'Français'], ['de', 'Deutsch'], ['es', 'Español'],
    ['ru', 'Русский'], ['it', 'Italiano'], ['pt', 'Português'], ['ar', 'العربية'],
    ['th', 'ไทย'], ['vi', 'Tiếng Việt']
  ];

  const LOG_FILTERS = [
    ['all', '全部'], ['err', '仅错误'], ['LLM', '对话'],
    ['VOICE', '语音'], ['IMAGE', '生图'], ['TRANSLATE', '翻译']
  ];

  const SVG = {
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
    chev: '<svg class="api-chevron" viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>',
    advChev: '<svg class="api-adv-chev" viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>',
    select: '<svg class="api-select-arrow" viewBox="0 0 24 24"><path d="M7 10l5-5 5 5M7 14l5 5 5-5"/></svg>',
    eye: '<svg viewBox="0 0 24 24"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>',
    eyeOff: '<svg viewBox="0 0 24 24"><path d="M17.94 17.94A10.9 10.9 0 0 1 12 19c-6.4 0-10-7-10-7a18.5 18.5 0 0 1 5.06-5.94"/><path d="M9.9 4.24A10.9 10.9 0 0 1 12 5c6.4 0 10 7 10 7a18.5 18.5 0 0 1-2.16 3.19"/><path d="M1 1l22 22"/></svg>',
    close: '<svg viewBox="0 0 24 24"><path d="M18 6L6 18M6 6l12 12"/></svg>',
    copy: '<svg viewBox="0 0 24 24"><rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
    tabCfg: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z"/><circle cx="16.5" cy="7.5" r=".5" fill="currentColor"/></svg>',
    tabLog: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 2v4"/><path d="M12 2v4"/><path d="M16 2v4"/><rect width="16" height="18" x="4" y="4" rx="2"/><path d="M8 10h6"/><path d="M8 14h8"/><path d="M8 18h5"/></svg>'
  };

  function readJSON(key, fb) {
    try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fb; } catch (e) { return fb; }
  }
  function writeJSON(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
  }
  function clone(o) { return JSON.parse(JSON.stringify(o == null ? {} : o)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function clampTimeout(v) {
    const n = parseInt(v, 10);
    if (!Number.isFinite(n)) return DEFAULT_TIMEOUT_SEC;
    return Math.max(5, Math.min(120, n));
  }
  function clampTopP(v) {
    const n = Number(v);
    if (!Number.isFinite(n)) return 1.0;
    return Math.max(0.1, Math.min(1.0, Math.round(n * 20) / 20));
  }
  function cleanMaxTokens(v) {
    const s = String(v == null ? '' : v).trim();
    if (!s) return '';
    const n = parseInt(s, 10);
    return Number.isFinite(n) && n > 0 ? String(Math.min(128000, n)) : '';
  }

  function loadCfg() {
    const saved = readJSON(CFG_KEY, {});
    const out = {};
    Object.keys(DEFAULT_CFG).forEach(k => { out[k] = Object.assign({}, DEFAULT_CFG[k], saved[k] || {}); });
    out.llm.timeout = clampTimeout(out.llm.timeout);
    out.llm.topP = clampTopP(out.llm.topP);
    out.llm.maxTokens = cleanMaxTokens(out.llm.maxTokens);
    return out;
  }
  function extractPresetData(mod, p) {
    if (!p || typeof p !== 'object') return clone(DEFAULT_CFG[mod]);
    const src = (p.data && typeof p.data === 'object') ? p.data
      : (p.config && typeof p.config === 'object') ? p.config
      : (p.cfg && typeof p.cfg === 'object') ? p.cfg : p;
    const out = clone(DEFAULT_CFG[mod]);
    Object.keys(out).forEach(k => { if (src[k] !== undefined) out[k] = clone(src[k]); });
    return out;
  }
  function loadModPresets() {
    const saved = readJSON(MOD_PRESET_KEY, {});
    const res = {};
    ['llm', 'voice', 'image', 'translate'].forEach(mod => {
      const arr = Array.isArray(saved[mod]) ? saved[mod] : [];
      res[mod] = arr.map((p, idx) => ({
        id: p.id || ('mp_' + mod + '_' + idx),
        name: p.name || ('方案 ' + (idx + 1)),
        data: extractPresetData(mod, p),
        updatedAt: p.updatedAt || Date.now()
      }));
    });
    return res;
  }
  function loadBundles() {
    const cur = readJSON(BUNDLE_KEY, null);
    if (Array.isArray(cur)) return cur;
    const legacy = readJSON(LEGACY_BUNDLE_KEY, []);
    return Array.isArray(legacy) ? legacy : [];
  }
  function loadActive() {
    const a = readJSON(ACTIVE_KEY, {});
    return { mod: (a && a.mod) || {}, bundle: (a && a.bundle) || '' };
  }
  function loadLogs() {
    const arr = readJSON(LOG_KEY, []);
    return Array.isArray(arr) ? arr.slice(0, MAX_LOGS) : [];
  }

  const savedActive = loadActive();
  let state = {
    cfg: loadCfg(), modPresets: loadModPresets(), bundles: loadBundles(), logs: loadLogs(),
    tab: 'config', openCard: '', advOpen: false, logFilter: 'all',
    series: { llm: '全部', image: '全部' },
    activeModPreset: savedActive.mod, activeBundle: savedActive.bundle
  };
  let rootEl = null;

  function saveCfg() { writeJSON(CFG_KEY, state.cfg); }
  function saveModPresets() { writeJSON(MOD_PRESET_KEY, state.modPresets); }
  function saveBundles() { writeJSON(BUNDLE_KEY, state.bundles); }
  function saveActive() { writeJSON(ACTIVE_KEY, { mod: state.activeModPreset, bundle: state.activeBundle }); }
  function saveLogs() { writeJSON(LOG_KEY, state.logs.slice(0, MAX_LOGS)); }
  function getTimeoutSec() { return clampTimeout(state.cfg.llm && state.cfg.llm.timeout); }

  function cleanUrl(u) {
    let s = String(u || '').trim().replace(/\s+/g, '');
    if (!s) return '';
    if (!/^https?:\/\//i.test(s)) s = 'https://' + s;
    return s.replace(/\/+$/, '');
  }
  function cleanKey(k) { return String(k || '').trim().replace(/[\r\n\s]+/g, ''); }
  function maskUrl(u) { return String(u || '').replace(/([?&](?:key|api_key|token)=)[^&]+/gi, '$1***'); }
  function providerLabel(mod, id) {
    const hit = (PROVIDERS[mod] || []).find(p => p.id === id);
    return hit ? hit.label : (id || '未配置');
  }
  function isBuiltinUrl(mod, url) {
    const u = cleanUrl(url);
    return (PROVIDERS[mod] || []).some(p => p.url && cleanUrl(p.url) === u);
  }
  function nowTime() {
    const d = new Date();
    return [d.getHours(), d.getMinutes(), d.getSeconds()].map(n => String(n).padStart(2, '0')).join(':');
  }

  function diagnoseError(errText, status) {
    const raw = String(errText || '未知错误').trim();
    const low = raw.toLowerCase();
    if (status === 401 || /401|unauthorized|invalid.*key|incorrect api key/i.test(low)) {
      return { raw, reason: 'API Key 无效、已过期或格式有误。', advice: '重新核对并粘贴正确的密钥，确认前后未夹杂多余空格。' };
    }
    if (status === 403 || /403|forbidden|permission/i.test(low)) {
      return { raw, reason: '当前密钥没有该接口或所选模型的访问权限。', advice: '检查账号权限、地区限制，或更换为已开通的模型名称。' };
    }
    if (status === 404 || /404|not found/i.test(low)) {
      return { raw, reason: '接口路径不存在或所选模型名称无法匹配。', advice: '检查接口地址是否缺少或多余 /v1 后缀，并核对模型名称。' };
    }
    if (status === 429 || /429|rate limit|quota|insufficient/i.test(low)) {
      return { raw, reason: '请求频率超限或当前账号余额不足。', advice: '稍后重试，或前往服务商后台检查额度与并发限制。' };
    }
    if (/abort|timeout/i.test(low)) {
      return { raw, reason: `请求超过 ${getTimeoutSec()} 秒未收到响应，连接已超时。`, advice: '检查网络线路是否稳定，或在高级参数中适当调大超时时间。' };
    }
    if (/load failed|failed to fetch|networkerror|cors/i.test(low)) {
      return { raw, reason: '浏览器无法访问该地址，或中转站未开启跨域（CORS）许可。', advice: '确认地址以 https:// 开头且可正常访问；若浏览器能打开仍报错，需联系服务方开启跨域支持。' };
    }
    return { raw, reason: '接口返回异常状态，请结合原始报错排查。', advice: '核对接口类型、地址、密钥与模型名称后重新测试。' };
  }

  function addLog(entry) {
    const e = entry || {};
    const ok = !!e.ok;
    const diag = ok ? { raw: e.raw || e.msg || '连接正常', reason: e.reason || '', advice: e.advice || '' }
      : (e.reason ? { raw: e.raw || e.msg || '', reason: e.reason, advice: e.advice || '' } : diagnoseError(e.raw || e.msg, e.status));
    state.logs.unshift({
      id: 'log_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      module: String(e.module || 'API').toUpperCase(),
      ok,
      source: e.source || '接口调用',
      endpoint: e.endpoint ? maskUrl(e.endpoint) : '',
      raw: diag.raw,
      reason: diag.reason,
      advice: diag.advice,
      time: nowTime()
    });
    if (state.logs.length > MAX_LOGS) state.logs = state.logs.slice(0, MAX_LOGS);
    saveLogs();
    renderLogs();
  }

  async function fetchWithTimeout(url, options) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), getTimeoutSec() * 1000);
    try {
      return await fetch(url, Object.assign({}, options || {}, { signal: ctrl.signal }));
    } finally {
      clearTimeout(timer);
    }
  }

  function buildModelsUrl(url, provider, key) {
    const base = cleanUrl(url);
    if (!base) return '';
    if (provider === 'google' && !/\/openai$/i.test(base)) return base + '/models?key=' + encodeURIComponent(key || '');
    return base + '/models';
  }

  function buildHeaders(provider, key) {
    const h = { 'Content-Type': 'application/json' };
    if (!key) return h;
    if (provider === 'anthropic') {
      h['x-api-key'] = key;
      h['anthropic-version'] = '2023-06-01';
    } else if (provider === 'elevenlabs') {
      h['xi-api-key'] = key;
    } else {
      h['Authorization'] = 'Bearer ' + key;
    }
    return h;
  }

  function detectSeries(id) {
    const s = String(id || '').toLowerCase();
    if (/claude/.test(s)) return 'Claude';
    if (/gpt|o1|o3|o4|chatgpt/.test(s)) return 'GPT';
    if (/gemini|imagen|veo/.test(s)) return 'Gemini';
    if (/deepseek/.test(s)) return 'DeepSeek';
    if (/qwen|qwq/.test(s)) return 'Qwen';
    if (/flux|dall|midjourney|sdxl|stable/.test(s)) return '图像';
    return '其他';
  }

  function modSummary(mod) {
    const c = state.cfg[mod];
    if (mod === 'translate') {
      const lang = (LANGS.find(l => l[0] === c.targetLang) || LANGS[0])[1];
      return { text: providerLabel('translate', c.mode) + ' · ' + lang, ok: true };
    }
    const configured = mod === 'voice' ? !!(c.key || c.voiceId) : !!c.key;
    if (!configured) return { text: '未配置', ok: false };
    const parts = [providerLabel(mod, c.provider)];
    if (c.model) parts.push(c.model);
    else if (c.voiceId) parts.push(c.voiceId);
    return { text: parts.join(' · '), ok: true };
  }

  function presetMeta(mod, data) {
    if (!data) return '';
    if (mod === 'translate') return providerLabel('translate', data.mode) + ' · ' + ((LANGS.find(l => l[0] === data.targetLang) || LANGS[0])[1]);
    return [providerLabel(mod, data.provider), data.model || data.voiceId || '未选模型'].filter(Boolean).join(' · ');
  }

  function renderModPresetsHTML(mod) {
    const list = state.modPresets[mod] || [];
    const activeId = state.activeModPreset[mod] || '';
    const rows = list.map(p => {
      const isAct = p.id === activeId;
      return `<div class="api-preset-row${isAct ? ' active' : ''}" data-act="mp-use" data-mod="${mod}" data-id="${esc(p.id)}">
        <div class="api-preset-info">
          <div class="api-preset-name">${esc(p.name)}</div>
          <div class="api-preset-meta">${esc(presetMeta(mod, p.data))}</div>
        </div>
        <div class="api-preset-btns">
          <span class="api-preset-btn${isAct ? ' is-active' : ''}">${isAct ? '已启用' : '启用'}</span>
          <button type="button" class="api-icon-btn" data-act="mp-del" data-mod="${mod}" data-id="${esc(p.id)}" aria-label="删除方案">${SVG.close}</button>
        </div>
      </div>`;
    }).join('');
    return `<div class="api-section">
      <div class="api-section-head"><span class="api-field-label">已存方案（${list.length}）</span></div>
      ${rows ? `<div class="api-preset-list">${rows}</div>` : ''}
      <div class="api-preset-save-row">
        <div class="api-input-box" style="flex:1">
          <input class="api-input" data-mp-name="${mod}" placeholder="输入方案名称" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" />
        </div>
        <button type="button" class="api-preset-save-btn" data-act="mp-save" data-mod="${mod}">保存方案</button>
      </div>
      <div class="api-mp-msg" data-mp-msg="${mod}"></div>
    </div>`;
  }

  function renderPulledHTML(mod, c) {
    const list = Array.isArray(c.modelsCache) ? c.modelsCache : [];
    const show = list.length > 0;
    let chipsHTML = '';
    let filtered = list;
    if (list.length > 25) {
      const groups = ['全部'];
      ['Claude', 'GPT', 'Gemini', 'DeepSeek', 'Qwen', '图像', '其他'].forEach(g => {
        if (list.some(id => detectSeries(id) === g)) groups.push(g);
      });
      const curSeries = groups.includes(state.series[mod]) ? state.series[mod] : '全部';
      state.series[mod] = curSeries;
      if (curSeries !== '全部') filtered = list.filter(id => detectSeries(id) === curSeries);
      chipsHTML = `<div class="api-seg">${groups.map(g =>
        `<button type="button" class="api-seg-btn${g === curSeries ? ' active' : ''}" data-act="series" data-mod="${mod}" data-val="${esc(g)}">${esc(g)}</button>`
      ).join('')}</div>`;
    }
    const opts = filtered.map(id => `<option value="${esc(id)}"${id === c.model ? ' selected' : ''}>${esc(id)}</option>`).join('');
    return `<div class="api-pulled-box${show ? ' show' : ''}" data-pulled="${mod}">
      <span class="api-pulled-label">快速选用已拉取模型（${filtered.length}）</span>
      ${chipsHTML}
      <div class="api-select-wrap">
        <select class="api-select" data-act="pick-model" data-mod="${mod}">${opts}</select>
        ${SVG.select}
      </div>
    </div>`;
  }

  function renderSubApiHTML(mod, c) {
    const provs = PROVIDERS[mod].map(p =>
      `<button type="button" class="api-seg-btn${c.subProvider === p.id ? ' active' : ''}" data-act="seg" data-mod="${mod}" data-field="subProvider" data-val="${p.id}">${esc(p.label)}</button>`
    ).join('');
    return `<div class="api-sub-section${c.useSub ? ' open' : ''}" data-sub-box="${mod}">
      <div class="api-sub-badge">备用接口</div>
      <div class="api-field"><span class="api-field-label">接口类型</span><div class="api-seg">${provs}</div></div>
      <div class="api-field"><span class="api-field-label">接口地址</span>
        <div class="api-input-box"><input class="api-input" data-mod="${mod}" data-field="subUrl" value="${esc(c.subUrl)}" placeholder="https://example.com/v1" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" /></div>
      </div>
      <div class="api-field"><span class="api-field-label">API Key</span>
        <div class="api-input-box">
          <input class="api-input" type="password" data-mod="${mod}" data-field="subKey" value="${esc(c.subKey)}" placeholder="输入备用密钥" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" />
          <button type="button" class="api-icon-btn" data-act="toggle-eye" aria-label="显示或隐藏密钥">${SVG.eye}</button>
        </div>
      </div>
      ${mod === 'voice' ? `<div class="api-field"><span class="api-field-label">音色 ID</span>
        <div class="api-input-box"><input class="api-input" data-mod="${mod}" data-field="subVoiceId" value="${esc(c.subVoiceId)}" placeholder="输入备用音色 ID" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" /></div>
      </div>` : ''}
      <div class="api-field"><span class="api-field-label">模型名称</span>
        <div class="api-input-box"><input class="api-input" data-mod="${mod}" data-field="subModel" value="${esc(c.subModel)}" placeholder="输入备用模型名称" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" /></div>
      </div>
    </div>`;
  }

  function renderSwitchRow(mod, field, title, sub, on) {
    return `<div class="api-switch-row">
      <div><div class="api-switch-text">${esc(title)}</div><div class="api-switch-sub">${esc(sub)}</div></div>
      <button type="button" class="api-switch${on ? ' on' : ''}" data-act="switch" data-mod="${mod}" data-field="${field}" aria-pressed="${on ? 'true' : 'false'}"><span class="api-switch-thumb"></span></button>
    </div>`;
  }

  function renderLLMBody() {
    const c = state.cfg.llm;
    const pct = Math.max(0, Math.min(100, (Number(c.temperature || 0.8) / 2) * 100));
    const topPVal = clampTopP(c.topP);
    const topPPct = Math.max(0, Math.min(100, ((topPVal - 0.1) / 0.9) * 100));
    const advSum = `${c.maxTokens ? '上限 ' + c.maxTokens : '长度默认'} · 超时 ${clampTimeout(c.timeout)}s · Top P ${topPVal.toFixed(2)}`;
    const provs = PROVIDERS.llm.map(p =>
      `<button type="button" class="api-seg-btn${c.provider === p.id ? ' active' : ''}" data-act="seg" data-mod="llm" data-field="provider" data-val="${p.id}">${esc(p.label)}</button>`
    ).join('');
    return `${renderModPresetsHTML('llm')}
    <div class="api-section">
      <div class="api-field"><span class="api-field-label">接口类型</span><div class="api-seg">${provs}</div></div>
      <div class="api-field"><span class="api-field-label">接口地址</span>
        <div class="api-input-box"><input class="api-input" data-mod="llm" data-field="url" value="${esc(c.url)}" placeholder="https://example.com/v1" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" /></div>
      </div>
      <div class="api-field"><span class="api-field-label">API Key</span>
        <div class="api-input-box">
          <input class="api-input" type="password" data-mod="llm" data-field="key" value="${esc(c.key)}" placeholder="输入 API Key" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" />
          <button type="button" class="api-icon-btn" data-act="toggle-eye" aria-label="显示或隐藏密钥">${SVG.eye}</button>
        </div>
      </div>
      <div class="api-field"><span class="api-field-label">模型名称</span>
        <div class="api-input-box">
          <input class="api-input" data-mod="llm" data-field="model" value="${esc(c.model)}" placeholder="手动输入或点击拉取" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" />
          <button type="button" class="api-mini-action" data-act="pull" data-mod="llm">拉取</button>
        </div>
        ${renderPulledHTML('llm', c)}
      </div>
    </div>
    <div class="api-section">
      <div class="api-field">
        <div class="api-range-head"><span class="api-field-label">温度（Temperature）</span><span class="api-range-val" data-temp-val>${Number(c.temperature).toFixed(1)}</span></div>
        <input class="api-range" type="range" min="0" max="2" step="0.1" value="${c.temperature}" style="--pct:${pct}%" data-act="temp" />
        <span class="api-field-hint">越低越稳定，越高越发散（推荐 0.7–1.0）</span>
      </div>
      <div class="api-switch-list">
        ${renderSwitchRow('llm', 'stream', '流式输出', '开启后回复内容实时逐字显示', c.stream)}
        ${renderSwitchRow('llm', 'useSub', '副 API', '开启后展开备用接口配置', c.useSub)}
        ${renderSwitchRow('llm', 'retry', '失败自动重试', '主接口异常时自动重试 1 次（优先切副 API）', c.retry)}
      </div>
      ${renderSubApiHTML('llm', c)}
      <button type="button" class="api-adv-toggle${state.advOpen ? ' open' : ''}" data-act="toggle-adv">
        <div class="api-adv-left">
          <span class="api-adv-title">高级参数</span>
          <span class="api-adv-summary">${esc(advSum)}</span>
        </div>
        ${SVG.advChev}
      </button>
      <div class="api-adv-box${state.advOpen ? ' open' : ''}">
        <div class="api-grid-2">
          <div class="api-field">
            <span class="api-field-label">最大回复长度</span>
            <div class="api-input-box"><input class="api-input" type="number" inputmode="numeric" min="0" max="128000" data-mod="llm" data-field="maxTokens" value="${esc(c.maxTokens)}" placeholder="默认不限" autocomplete="off" /></div>
          </div>
          <div class="api-field">
            <span class="api-field-label">请求超时（秒）</span>
            <div class="api-input-box"><input class="api-input" type="number" inputmode="numeric" min="5" max="120" data-mod="llm" data-field="timeout" value="${esc(clampTimeout(c.timeout))}" placeholder="15" autocomplete="off" /></div>
          </div>
        </div>
        <div class="api-field">
          <div class="api-range-head"><span class="api-field-label">核采样（Top P）</span><span class="api-range-val" data-topp-val>${topPVal.toFixed(2)}</span></div>
          <input class="api-range" type="range" min="0.1" max="1" step="0.05" value="${topPVal}" style="--pct:${topPPct}%" data-act="top-p" />
          <span class="api-field-hint">常规对话保持 1.00 即可；调低可收敛用词范围</span>
        </div>
      </div>
      <div class="api-test-msg" data-msg="llm"></div>
      <div class="api-actions">
        <button type="button" class="api-btn-secondary" data-act="test" data-mod="llm">测试连接</button>
        <button type="button" class="api-btn-secondary" data-act="quota" data-mod="llm">查询额度</button>
        <button type="button" class="api-btn-primary" data-act="save" data-mod="llm">保存配置</button>
      </div>
    </div>`;
  }

  function renderVoiceBody() {
    const c = state.cfg.voice;
    const provs = PROVIDERS.voice.map(p =>
      `<button type="button" class="api-seg-btn${c.provider === p.id ? ' active' : ''}" data-act="seg" data-mod="voice" data-field="provider" data-val="${p.id}">${esc(p.label)}</button>`
    ).join('');
    const speeds = ['0.85', '1.0', '1.15'].map(s =>
      `<button type="button" class="api-seg-btn${String(c.speed) === s ? ' active' : ''}" data-act="seg" data-mod="voice" data-field="speed" data-val="${s}">${s}x</button>`
    ).join('');
    return `${renderModPresetsHTML('voice')}
    <div class="api-section">
      <div class="api-field"><span class="api-field-label">接口类型</span><div class="api-seg">${provs}</div></div>
      <div class="api-field"><span class="api-field-label">接口地址</span>
        <div class="api-input-box"><input class="api-input" data-mod="voice" data-field="url" value="${esc(c.url)}" placeholder="https://api.minimax.chat/v1" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" /></div>
      </div>
      <div class="api-field"><span class="api-field-label">API Key</span>
        <div class="api-input-box">
          <input class="api-input" type="password" data-mod="voice" data-field="key" value="${esc(c.key)}" placeholder="输入 API Key" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" />
          <button type="button" class="api-icon-btn" data-act="toggle-eye" aria-label="显示或隐藏密钥">${SVG.eye}</button>
        </div>
      </div>
      ${c.provider === 'minimax' ? `<div class="api-field"><span class="api-field-label">Group ID（选填）</span>
        <div class="api-input-box"><input class="api-input" data-mod="voice" data-field="groupId" value="${esc(c.groupId)}" placeholder="MiniMax 分组 ID" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" /></div>
      </div>` : ''}
      <div class="api-field"><span class="api-field-label">音色 ID</span>
        <div class="api-input-box"><input class="api-input" data-mod="voice" data-field="voiceId" value="${esc(c.voiceId)}" placeholder="输入音色 ID" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" /></div>
      </div>
      <div class="api-field"><span class="api-field-label">语音模型</span>
        <div class="api-input-box"><input class="api-input" data-mod="voice" data-field="model" value="${esc(c.model)}" placeholder="例如 speech-02-hd" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" /></div>
      </div>
      <div class="api-field"><span class="api-field-label">语速</span><div class="api-seg">${speeds}</div></div>
    </div>
    <div class="api-section">
      <div class="api-switch-list">
        ${renderSwitchRow('voice', 'useSub', '副 API', '开启后展开备用接口配置', c.useSub)}
        ${renderSwitchRow('voice', 'retry', '失败自动重试', '主接口异常时自动重试 1 次（优先切副 API）', c.retry)}
      </div>
      ${renderSubApiHTML('voice', c)}
      <div class="api-test-msg" data-msg="voice"></div>
      <div class="api-actions">
        <button type="button" class="api-btn-secondary" data-act="test" data-mod="voice">测试连接</button>
        <button type="button" class="api-btn-primary" data-act="save" data-mod="voice">保存配置</button>
      </div>
    </div>`;
  }

  function renderImageBody() {
    const c = state.cfg.image;
    const provs = PROVIDERS.image.map(p =>
      `<button type="button" class="api-seg-btn${c.provider === p.id ? ' active' : ''}" data-act="seg" data-mod="image" data-field="provider" data-val="${p.id}">${esc(p.label)}</button>`
    ).join('');
    const sizes = ['1024x1024', '1024x1536', '1536x1024'].map(s =>
      `<button type="button" class="api-seg-btn${c.size === s ? ' active' : ''}" data-act="seg" data-mod="image" data-field="size" data-val="${s}">${s}</button>`
    ).join('');
    return `${renderModPresetsHTML('image')}
    <div class="api-section">
      <div class="api-field"><span class="api-field-label">接口类型</span><div class="api-seg">${provs}</div></div>
      <div class="api-field"><span class="api-field-label">接口地址</span>
        <div class="api-input-box"><input class="api-input" data-mod="image" data-field="url" value="${esc(c.url)}" placeholder="https://example.com/v1" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" /></div>
      </div>
      <div class="api-field"><span class="api-field-label">API Key</span>
        <div class="api-input-box">
          <input class="api-input" type="password" data-mod="image" data-field="key" value="${esc(c.key)}" placeholder="输入 API Key" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" />
          <button type="button" class="api-icon-btn" data-act="toggle-eye" aria-label="显示或隐藏密钥">${SVG.eye}</button>
        </div>
      </div>
      <div class="api-field"><span class="api-field-label">模型名称</span>
        <div class="api-input-box">
          <input class="api-input" data-mod="image" data-field="model" value="${esc(c.model)}" placeholder="手动输入或点击拉取" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" />
          <button type="button" class="api-mini-action" data-act="pull" data-mod="image">拉取</button>
        </div>
        ${renderPulledHTML('image', c)}
      </div>
      <div class="api-field"><span class="api-field-label">默认尺寸</span><div class="api-seg">${sizes}</div></div>
    </div>
    <div class="api-section">
      <div class="api-switch-list">
        ${renderSwitchRow('image', 'useSub', '副 API', '开启后展开备用接口配置', c.useSub)}
        ${renderSwitchRow('image', 'retry', '失败自动重试', '主接口异常时自动重试 1 次（优先切副 API）', c.retry)}
      </div>
      ${renderSubApiHTML('image', c)}
      <div class="api-test-msg" data-msg="image"></div>
      <div class="api-actions">
        <button type="button" class="api-btn-secondary" data-act="test" data-mod="image">测试连接</button>
        <button type="button" class="api-btn-primary" data-act="save" data-mod="image">保存配置</button>
      </div>
    </div>`;
  }

  function renderTranslateBody() {
    const c = state.cfg.translate;
    const modes = PROVIDERS.translate.map(p =>
      `<button type="button" class="api-seg-btn${c.mode === p.id ? ' active' : ''}" data-act="seg" data-mod="translate" data-field="mode" data-val="${p.id}">${esc(p.label)}</button>`
    ).join('');
    const langOpts = LANGS.map(([code, name]) =>
      `<option value="${code}"${c.targetLang === code ? ' selected' : ''}>${esc(name)}</option>`
    ).join('');
    return `${renderModPresetsHTML('translate')}
    <div class="api-section">
      <div class="api-field"><span class="api-field-label">翻译方式</span><div class="api-seg">${modes}</div></div>
      <div class="api-field"><span class="api-field-label">目标语言</span>
        <div class="api-select-wrap"><select class="api-select" data-mod="translate" data-field="targetLang">${langOpts}</select>${SVG.select}</div>
      </div>
      ${c.mode === 'custom' ? `
      <div class="api-field"><span class="api-field-label">接口地址</span>
        <div class="api-input-box"><input class="api-input" data-mod="translate" data-field="url" value="${esc(c.url)}" placeholder="https://example.com/v1" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" /></div>
      </div>
      <div class="api-field"><span class="api-field-label">API Key</span>
        <div class="api-input-box">
          <input class="api-input" type="password" data-mod="translate" data-field="key" value="${esc(c.key)}" placeholder="输入 API Key" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" />
          <button type="button" class="api-icon-btn" data-act="toggle-eye" aria-label="显示或隐藏密钥">${SVG.eye}</button>
        </div>
      </div>
      <div class="api-field"><span class="api-field-label">模型名称</span>
        <div class="api-input-box"><input class="api-input" data-mod="translate" data-field="model" value="${esc(c.model)}" placeholder="输入翻译模型名称" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" /></div>
      </div>` : ''}
      <div class="api-test-msg" data-msg="translate"></div>
      <div class="api-actions">
        <button type="button" class="api-btn-secondary" data-act="test-tr">翻译测试</button>
        <button type="button" class="api-btn-primary" data-act="save" data-mod="translate">保存配置</button>
      </div>
    </div>`;
  }

  function renderBundlesBody() {
    const rows = state.bundles.map(b => {
      const isAct = b.id === state.activeBundle;
      const tags = [b.llm && b.llm.model ? 'LLM' : '', b.voice && b.voice.key ? '语音' : '', b.image && b.image.key ? '生图' : ''].filter(Boolean).join(' · ') || '已打包配置';
      return `<div class="api-preset-row${isAct ? ' active' : ''}" data-act="b-use" data-id="${esc(b.id)}">
        <div class="api-preset-info">
          <div class="api-preset-name">${esc(b.name)}</div>
          <div class="api-preset-meta">${esc(tags)}</div>
        </div>
        <div class="api-preset-btns">
          <span class="api-preset-btn${isAct ? ' is-active' : ''}">${isAct ? '已启用' : '启用'}</span>
          <button type="button" class="api-icon-btn" data-act="b-del" data-id="${esc(b.id)}" aria-label="删除配置组">${SVG.close}</button>
        </div>
      </div>`;
    }).join('');
    return `<div class="api-section">
      ${rows ? `<div class="api-preset-list">${rows}</div>` : '<div class="api-field-hint">可将当前语言、语音、生图配置打包为一组，点击即切换。</div>'}
      <div class="api-preset-save-row">
        <div class="api-input-box" style="flex:1">
          <input class="api-input" data-bundle-name placeholder="输入配置组名称" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" />
        </div>
        <button type="button" class="api-preset-save-btn" data-act="b-save">保存配置组</button>
      </div>
      <div class="api-mp-msg" data-mp-msg="bundles"></div>
    </div>
    <div class="api-section">
      <div class="api-section-head"><span class="api-field-label">配置导入与导出</span></div>
      <div class="api-field-hint">脱敏复制会自动清空所有密钥，适合分享或留档；导入脱敏配置时保留本地已有密钥。</div>
      <div class="api-transfer-row">
        <button type="button" class="api-btn-secondary" data-act="export-masked">脱敏复制</button>
        <button type="button" class="api-btn-secondary" data-act="open-import">导入配置</button>
      </div>
      <div class="api-mp-msg" data-mp-msg="transfer"></div>
    </div>`;
  }

  function renderConfigList() {
    if (!rootEl) return;
    const listEl = rootEl.querySelector('#apiConfigList');
    if (!listEl) return;
    const defs = [
      { id: 'llm', title: '语言模型', tag: 'LLM', sub: modSummary('llm'), body: renderLLMBody },
      { id: 'voice', title: '语音模型', tag: 'VOICE', sub: modSummary('voice'), body: renderVoiceBody },
      { id: 'image', title: '生图模型', tag: 'IMAGE', sub: modSummary('image'), body: renderImageBody },
      { id: 'translate', title: '翻译模型', tag: 'TRANSLATE', sub: modSummary('translate'), body: renderTranslateBody },
      { id: 'bundles', title: '已保存配置组', tag: 'PRESETS', sub: { text: state.bundles.length ? `已保存 ${state.bundles.length} 组配置` : '暂无配置组', ok: state.bundles.length > 0 }, body: renderBundlesBody }
    ];
    listEl.innerHTML = defs.map(d => {
      const open = state.openCard === d.id;
      return `<div class="api-card${open ? ' open' : ''}" data-card="${d.id}">
        <div class="api-card-head" data-act="toggle-card" data-card="${d.id}">
          <div class="api-card-main">
            <div class="api-card-title-row"><span class="api-card-title">${d.title}</span><span class="api-card-tag">${d.tag}</span></div>
            <div class="api-card-sub${d.sub.ok ? ' configured' : ''}">${esc(d.sub.text)}</div>
          </div>
          ${SVG.chev}
        </div>
        <div class="api-card-body">${open ? d.body() : ''}</div>
      </div>`;
    }).join('');
  }

  function renderLogs() {
    if (!rootEl) return;
    const filterEl = rootEl.querySelector('#apiLogFilters');
    const el = rootEl.querySelector('#apiLogList');
    if (filterEl) {
      filterEl.innerHTML = LOG_FILTERS.map(([id, label]) =>
        `<button type="button" class="api-seg-btn${state.logFilter === id ? ' active' : ''}" data-act="log-filter" data-val="${id}">${label}</button>`
      ).join('');
    }
    if (!el) return;
    if (!state.logs.length) {
      el.innerHTML = '<div class="api-log-empty">暂无调用日志</div>';
      return;
    }
    const list = state.logs.filter(l => {
      if (state.logFilter === 'all') return true;
      if (state.logFilter === 'err') return !l.ok;
      return String(l.module || '').toUpperCase() === state.logFilter;
    });
    if (!list.length) {
      el.innerHTML = '<div class="api-log-empty">当前筛选下暂无日志</div>';
      return;
    }
    el.innerHTML = list.map(l => `<div class="api-log-card">
      <div class="api-log-top">
        <span class="api-log-status${l.ok ? '' : ' err'}">${esc(l.module)} · ${l.ok ? '成功' : '失败'}</span>
        <div class="api-log-meta">
          <span class="api-log-time">${esc(l.time)}</span>
          <button type="button" class="api-copy-btn" data-act="copy-log" data-id="${esc(l.id)}">${SVG.copy}<span>复制</span></button>
        </div>
      </div>
      <div class="api-log-src">来源：${esc(l.source)}${l.endpoint ? ` · ${esc(l.endpoint)}` : ''}</div>
      <div class="api-log-raw">${l.ok ? '返回信息：' : '原始错误：'}${esc(l.raw)}</div>
      ${l.reason ? `<div class="api-log-line"><strong>原因说明：</strong>${esc(l.reason)}</div>` : ''}
      ${l.advice ? `<div class="api-log-line"><strong>处理建议：</strong>${esc(l.advice)}</div>` : ''}
    </div>`).join('');
  }

  function showMsg(mod, text, isErr) {
    if (!rootEl) return;
    const el = rootEl.querySelector(`[data-msg="${mod}"]`);
    if (!el) return;
    el.textContent = text;
    el.className = 'api-test-msg show' + (isErr ? ' err' : '');
  }

  function showPresetMsg(mod, text, isErr) {
    if (!rootEl) return;
    const el = rootEl.querySelector(`[data-mp-msg="${mod}"]`);
    if (!el) return;
    el.textContent = text;
    el.className = 'api-mp-msg show' + (isErr ? ' err' : '');
  }

  function syncCardInputs(mod) {
    if (!rootEl || !state.cfg[mod]) return;
    rootEl.querySelectorAll(`[data-mod="${mod}"][data-field]`).forEach(el => {
      const f = el.dataset.field;
      if (el.tagName === 'INPUT' || el.tagName === 'SELECT') {
        let v = el.value;
        if (f === 'url' || f === 'subUrl') v = cleanUrl(v);
        if (f === 'key' || f === 'subKey') v = cleanKey(v);
        if (f === 'timeout') v = clampTimeout(v);
        if (f === 'maxTokens') v = cleanMaxTokens(v);
        state.cfg[mod][f] = v;
      }
    });
  }

  function exportMaskedConfig() {
    ['llm', 'voice', 'image', 'translate'].forEach(syncCardInputs);
    const data = clone(state.cfg);
    Object.keys(data).forEach(k => {
      if (data[k] && typeof data[k] === 'object') {
        if ('key' in data[k]) data[k].key = '';
        if ('subKey' in data[k]) data[k].subKey = '';
        if ('modelsCache' in data[k]) data[k].modelsCache = [];
      }
    });
    const text = JSON.stringify({ app: 'XiaoShouJiAPI', version: 2, masked: true, config: data }, null, 2);
    copyText(text, null, () => showPresetMsg('transfer', '已复制脱敏配置（已隐藏全部密钥）'));
  }

  function openImportModal() {
    if (!rootEl) return;
    const mask = rootEl.querySelector('#apiImportMask');
    const ta = rootEl.querySelector('#apiImportInput');
    if (ta) ta.value = '';
    showPresetMsg('import', '', false);
    const msg = rootEl.querySelector('[data-mp-msg="import"]');
    if (msg) msg.className = 'api-mp-msg';
    if (mask) mask.classList.add('open');
  }

  function closeImportModal() {
    if (!rootEl) return;
    const mask = rootEl.querySelector('#apiImportMask');
    if (mask) mask.classList.remove('open');
  }

  function applyImportedConfig() {
    if (!rootEl) return;
    const ta = rootEl.querySelector('#apiImportInput');
    const raw = String(ta ? ta.value : '').trim();
    if (!raw) return showPresetMsg('import', '请先粘贴 JSON 配置内容', true);
    let parsed = null;
    try { parsed = JSON.parse(raw); } catch (e) {
      return showPresetMsg('import', 'JSON 格式无效，请检查内容是否完整', true);
    }
    const src = (parsed && parsed.config && typeof parsed.config === 'object') ? parsed.config : parsed;
    if (!src || typeof src !== 'object') return showPresetMsg('import', '未识别到有效的配置结构', true);
    const mods = ['llm', 'voice', 'image', 'translate'].filter(m => src[m] && typeof src[m] === 'object');
    if (!mods.length) return showPresetMsg('import', '未找到可用的模块配置（llm / voice / image / translate）', true);

    let keptKey = false;
    mods.forEach(m => {
      const incoming = src[m];
      const cur = state.cfg[m];
      Object.keys(DEFAULT_CFG[m]).forEach(f => {
        if (incoming[f] === undefined) return;
        if ((f === 'key' || f === 'subKey') && !cleanKey(incoming[f])) {
          if (cur[f]) keptKey = true;
          return;
        }
        if (f === 'url' || f === 'subUrl') cur[f] = cleanUrl(incoming[f]);
        else if (f === 'key' || f === 'subKey') cur[f] = cleanKey(incoming[f]);
        else if (f === 'timeout') cur[f] = clampTimeout(incoming[f]);
        else if (f === 'topP') cur[f] = clampTopP(incoming[f]);
        else if (f === 'maxTokens') cur[f] = cleanMaxTokens(incoming[f]);
        else cur[f] = clone(incoming[f]);
      });
    });
    saveCfg();
    closeImportModal();
    renderConfigList();
    showPresetMsg('transfer', keptKey ? `已导入 ${mods.length} 项模块配置（本地密钥已保留）` : `已导入 ${mods.length} 项模块配置`);
  }

  async function pullModels(mod) {
    syncCardInputs(mod);
    const c = state.cfg[mod];
    const url = buildModelsUrl(c.url, c.provider, c.key);
    if (!url) return showMsg(mod, '请先填写接口地址', true);
    showMsg(mod, '正在拉取模型列表…');
    try {
      const res = await fetchWithTimeout(url, { method: 'GET', headers: buildHeaders(c.provider, c.key) });
      const text = await res.text();
      if (!res.ok) throw Object.assign(new Error(text.slice(0, 200) || `HTTP ${res.status}`), { status: res.status });
      const json = JSON.parse(text);
      const rawArr = Array.isArray(json.data) ? json.data : (Array.isArray(json.models) ? json.models : []);
      const ids = rawArr.map(x => (typeof x === 'string' ? x : (x.id || x.name || ''))).map(s => s.replace(/^models\//, '')).filter(Boolean);
      if (!ids.length) throw new Error('接口未返回可用模型列表');
      c.modelsCache = ids;
      if (!c.model) c.model = ids[0];
      saveCfg();
      renderConfigList();
      showMsg(mod, `已拉取 ${ids.length} 个模型`);
      addLog({ module: mod, ok: true, source: '拉取模型列表', endpoint: url, raw: `共获取 ${ids.length} 个模型` });
    } catch (err) {
      const d = diagnoseError(err.message, err.status);
      showMsg(mod, `拉取失败：${d.reason}`, true);
      addLog({ module: mod, ok: false, source: '拉取模型列表', endpoint: url, raw: d.raw, reason: d.reason, advice: d.advice });
    }
  }

  async function testConnection(mod) {
    syncCardInputs(mod);
    const c = state.cfg[mod];
    const url = buildModelsUrl(c.url, c.provider, c.key);
    if (!url) return showMsg(mod, '请先填写接口地址', true);
    showMsg(mod, '正在测试连接…');
    try {
      const res = await fetchWithTimeout(url, { method: 'GET', headers: buildHeaders(c.provider, c.key) });
      const text = await res.text();
      if (!res.ok) throw Object.assign(new Error(text.slice(0, 200) || `HTTP ${res.status}`), { status: res.status });
      showMsg(mod, '连接正常（仅校验接口，不产生模型调用费用）');
      addLog({ module: mod, ok: true, source: '测试连接', endpoint: url, raw: `HTTP ${res.status} 连接正常` });
    } catch (err) {
      const d = diagnoseError(err.message, err.status);
      showMsg(mod, `连接失败：${d.reason}`, true);
      addLog({ module: mod, ok: false, source: '测试连接', endpoint: url, raw: d.raw, reason: d.reason, advice: d.advice });
    }
  }

  async function queryQuota() {
    syncCardInputs('llm');
    const c = state.cfg.llm;
    const base = cleanUrl(c.url).replace(/\/v1$/i, '');
    if (!base || !c.key) return showMsg('llm', '请先填写接口地址与 API Key', true);
    const url = base + '/v1/dashboard/billing/subscription';
    showMsg('llm', '正在查询额度…');
    try {
      const res = await fetchWithTimeout(url, { method: 'GET', headers: buildHeaders(c.provider, c.key) });
      const text = await res.text();
      if (!res.ok) throw Object.assign(new Error(text.slice(0, 180) || `HTTP ${res.status}`), { status: res.status });
      const j = JSON.parse(text);
      const limit = j.hard_limit_usd != null ? `$${Number(j.hard_limit_usd).toFixed(2)}` : '接口已返回额度信息';
      showMsg('llm', `总额度：${limit}`);
      addLog({ module: 'LLM', ok: true, source: '查询额度', endpoint: url, raw: `总额度 ${limit}` });
    } catch (err) {
      const d = diagnoseError(err.message, err.status);
      showMsg('llm', '该中转站不支持标准额度接口，请前往后台查看', true);
      addLog({ module: 'LLM', ok: false, source: '查询额度', endpoint: url, raw: d.raw, reason: d.reason, advice: d.advice });
    }
  }

  async function translateText(text, targetLang) {
    const c = state.cfg.translate;
    const to = targetLang || c.targetLang || 'zh-CN';
    const src = String(text || '').trim();
    if (!src) return '';
    if (c.mode === 'free') {
      try {
        const u = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${encodeURIComponent(to)}&dt=t&q=${encodeURIComponent(src)}`;
        const res = await fetchWithTimeout(u);
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data && data[0])) return data[0].map(x => x[0]).join('');
        }
      } catch (e) {}
      const mm = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(src)}&langpair=auto|${encodeURIComponent(to)}`;
      const r2 = await fetchWithTimeout(mm);
      if (!r2.ok) throw new Error(`HTTP ${r2.status}`);
      const d2 = await r2.json();
      return (d2.responseData && d2.responseData.translatedText) || src;
    }
    const use = c.mode === 'llm' ? state.cfg.llm : c;
    const base = cleanUrl(use.url);
    if (!base || !use.key) throw new Error('未配置翻译接口地址或密钥');
    const url = base + '/chat/completions';
    const res = await fetchWithTimeout(url, {
      method: 'POST',
      headers: buildHeaders(use.provider || 'openai', use.key),
      body: JSON.stringify({
        model: use.model || 'gpt-4o-mini',
        messages: [{ role: 'system', content: `Translate the following text into ${to}. Output only the translation.` }, { role: 'user', content: src }]
      })
    });
    const raw = await res.text();
    if (!res.ok) throw Object.assign(new Error(raw.slice(0, 200) || `HTTP ${res.status}`), { status: res.status });
    const j = JSON.parse(raw);
    return (j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content || '').trim();
  }

  function copyText(str, btn, onDone) {
    const done = () => {
      const span = btn && btn.querySelector('span');
      if (span) { span.textContent = '已复制'; setTimeout(() => { span.textContent = '复制'; }, 1200); }
      if (typeof onDone === 'function') onDone();
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(str).then(done).catch(() => fallbackCopy(str, done));
    } else {
      fallbackCopy(str, done);
    }
  }

  function fallbackCopy(str, done) {
    const ta = document.createElement('textarea');
    ta.value = str;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (e) {}
    ta.remove();
    done();
  }

  function switchTab(tab) {
    state.tab = tab;
    if (!rootEl) return;
    const shell = rootEl.querySelector('.api-shell');
    const title = rootEl.querySelector('#apiHeaderTitle');
    const dock = rootEl.querySelector('#apiDock');
    shell.classList.toggle('is-subtab', tab === 'logs');
    dock.classList.toggle('tab-logs', tab === 'logs');
    title.textContent = tab === 'logs' ? 'API 调用日志' : 'API 配置';
    rootEl.querySelectorAll('.api-panel').forEach(p => p.classList.toggle('active', p.dataset.panel === tab));
    rootEl.querySelectorAll('.api-tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
    if (tab === 'logs') renderLogs();
  }

  function bindTouchPress(container) {
    const sel = '.api-back,.api-btn-primary,.api-btn-secondary,.api-seg-btn,.api-mini-action,.api-preset-row,.api-preset-save-btn,.api-icon-btn,.api-clear-top,.api-copy-btn,.api-tab-btn,.api-card-head,.api-adv-toggle,.api-modal-close';
    let active = null, sx = 0, sy = 0, downAt = 0;
    const clear = () => {
      if (!active) return;
      const el = active;
      active = null;
      const wait = Math.max(0, 90 - (Date.now() - downAt));
      setTimeout(() => el.classList.remove('is-pressed'), wait);
    };
    container.addEventListener('touchstart', e => {
      const t = e.target.closest(sel);
      if (!t || !e.touches[0]) return;
      active = t; sx = e.touches[0].clientX; sy = e.touches[0].clientY; downAt = Date.now();
      t.classList.add('is-pressed');
    }, { passive: true });
    container.addEventListener('touchmove', e => {
      if (!active || !e.touches[0]) return;
      if (Math.hypot(e.touches[0].clientX - sx, e.touches[0].clientY - sy) > 10) {
        active.classList.remove('is-pressed');
        active = null;
      }
    }, { passive: true });
    container.addEventListener('touchend', clear, { passive: true });
    container.addEventListener('touchcancel', clear, { passive: true });
  }

  function bindViewport() {
    if (!window.visualViewport || !rootEl) return;
    const shell = rootEl.querySelector('.api-shell');
    const sync = () => {
      const kb = (window.innerHeight - window.visualViewport.height) > 140;
      shell.classList.toggle('api-kb-open', kb);
    };
    window.visualViewport.addEventListener('resize', sync);
  }

  function handleClick(e) {
    if (e.target && e.target.id === 'apiImportMask') return closeImportModal();
    const btn = e.target.closest('[data-act], [data-tab]');
    if (!btn) return;
    if (btn.dataset.tab) return switchTab(btn.dataset.tab);
    const act = btn.dataset.act;
    const mod = btn.dataset.mod;

    if (act === 'back') {
      if (typeof window.closeApp === 'function') window.closeApp();
      else if (rootEl) rootEl.classList.remove('active', 'open');
      return;
    }
    if (act === 'clear-logs') {
      state.logs = [];
      saveLogs();
      renderLogs();
      return;
    }
    if (act === 'log-filter') {
      state.logFilter = btn.dataset.val || 'all';
      renderLogs();
      return;
    }
    if (act === 'toggle-card') {
      const id = btn.dataset.card;
      state.openCard = state.openCard === id ? '' : id;
      renderConfigList();
      return;
    }
    if (act === 'toggle-adv') {
      syncCardInputs('llm');
      state.advOpen = !state.advOpen;
      renderConfigList();
      return;
    }
    if (act === 'toggle-eye') {
      const inp = btn.parentElement.querySelector('input');
      if (!inp) return;
      const isPwd = inp.type === 'password';
      inp.type = isPwd ? 'text' : 'password';
      btn.innerHTML = isPwd ? SVG.eyeOff : SVG.eye;
      return;
    }
    if (act === 'seg') {
      syncCardInputs(mod);
      const field = btn.dataset.field;
      const val = btn.dataset.val;
      state.cfg[mod][field] = val;
      if (field === 'provider') {
        const hit = (PROVIDERS[mod] || []).find(p => p.id === val);
        if (hit && hit.url) state.cfg[mod].url = hit.url;
        else if (val === 'custom' && isBuiltinUrl(mod, state.cfg[mod].url)) state.cfg[mod].url = '';
      }
      if (field === 'subProvider') {
        const hit = (PROVIDERS[mod] || []).find(p => p.id === val);
        if (hit && hit.url) state.cfg[mod].subUrl = hit.url;
        else if (val === 'custom' && isBuiltinUrl(mod, state.cfg[mod].subUrl)) state.cfg[mod].subUrl = '';
      }
      saveCfg();
      renderConfigList();
      return;
    }
    if (act === 'switch') {
      syncCardInputs(mod);
      const f = btn.dataset.field;
      state.cfg[mod][f] = !state.cfg[mod][f];
      saveCfg();
      renderConfigList();
      return;
    }
    if (act === 'series') {
      state.series[mod] = btn.dataset.val;
      renderConfigList();
      return;
    }
    if (act === 'pull') return pullModels(mod);
    if (act === 'test') return testConnection(mod);
    if (act === 'quota') return queryQuota();
    if (act === 'export-masked') return exportMaskedConfig();
    if (act === 'open-import') return openImportModal();
    if (act === 'close-import') return closeImportModal();
    if (act === 'do-import') return applyImportedConfig();
    if (act === 'test-tr') {
      syncCardInputs('translate');
      showMsg('translate', '正在执行翻译测试…');
      translateText('Hello, world!', state.cfg.translate.targetLang).then(res => {
        showMsg('translate', `翻译结果：${res}`);
        addLog({ module: 'TRANSLATE', ok: true, source: '翻译测试', raw: res });
      }).catch(err => {
        const d = diagnoseError(err.message, err.status);
        showMsg('translate', `翻译失败：${d.reason}`, true);
        addLog({ module: 'TRANSLATE', ok: false, source: '翻译测试', raw: d.raw, reason: d.reason, advice: d.advice });
      });
      return;
    }
    if (act === 'save') {
      syncCardInputs(mod);
      saveCfg();
      let syncedName = '';
      const actId = state.activeModPreset[mod];
      if (actId) {
        const hit = state.modPresets[mod].find(p => p.id === actId);
        if (hit) {
          hit.data = clone(state.cfg[mod]);
          hit.updatedAt = Date.now();
          syncedName = hit.name;
          saveModPresets();
        }
      }
      renderConfigList();
      showMsg(mod, syncedName ? `配置已保存并同步至「${syncedName}」` : '配置已保存');
      return;
    }
    if (act === 'mp-save') {
      syncCardInputs(mod);
      const inp = rootEl.querySelector(`[data-mp-name="${mod}"]`);
      const name = (inp && inp.value.trim()) || `${providerLabel(mod, state.cfg[mod].provider || state.cfg[mod].mode)} ${state.modPresets[mod].length + 1}`;
      const exist = state.modPresets[mod].find(p => p.name === name);
      if (exist) {
        exist.data = clone(state.cfg[mod]);
        exist.updatedAt = Date.now();
        state.activeModPreset[mod] = exist.id;
      } else {
        const item = { id: 'mp_' + Date.now(), name, data: clone(state.cfg[mod]), updatedAt: Date.now() };
        state.modPresets[mod].unshift(item);
        state.activeModPreset[mod] = item.id;
      }
      saveCfg();
      saveModPresets();
      saveActive();
      renderConfigList();
      showPresetMsg(mod, exist ? `已更新方案「${name}」` : `已保存方案「${name}」`);
      return;
    }
    if (act === 'mp-use') {
      const hit = state.modPresets[mod].find(p => p.id === btn.dataset.id);
      if (!hit) return;
      state.cfg[mod] = Object.assign({}, DEFAULT_CFG[mod], extractPresetData(mod, hit));
      state.activeModPreset[mod] = hit.id;
      saveCfg();
      saveActive();
      renderConfigList();
      showPresetMsg(mod, `已启用方案「${hit.name}」`);
      return;
    }
    if (act === 'mp-del') {
      state.modPresets[mod] = state.modPresets[mod].filter(p => p.id !== btn.dataset.id);
      if (state.activeModPreset[mod] === btn.dataset.id) {
        state.activeModPreset[mod] = '';
        saveActive();
      }
      saveModPresets();
      renderConfigList();
      return;
    }
    if (act === 'b-save') {
      ['llm', 'voice', 'image'].forEach(syncCardInputs);
      const inp = rootEl.querySelector('[data-bundle-name]');
      const name = (inp && inp.value.trim()) || `配置组 ${state.bundles.length + 1}`;
      const exist = state.bundles.find(b => b.name === name);
      if (exist) {
        exist.llm = clone(state.cfg.llm); exist.voice = clone(state.cfg.voice); exist.image = clone(state.cfg.image);
        exist.updatedAt = Date.now();
        state.activeBundle = exist.id;
      } else {
        const item = { id: 'bd_' + Date.now(), name, llm: clone(state.cfg.llm), voice: clone(state.cfg.voice), image: clone(state.cfg.image), updatedAt: Date.now() };
        state.bundles.unshift(item);
        state.activeBundle = item.id;
      }
      saveBundles();
      saveActive();
      renderConfigList();
      showPresetMsg('bundles', exist ? `已更新配置组「${name}」` : `已保存配置组「${name}」`);
      return;
    }
    if (act === 'b-use') {
      const hit = state.bundles.find(b => b.id === btn.dataset.id);
      if (!hit) return;
      if (hit.llm) state.cfg.llm = Object.assign({}, DEFAULT_CFG.llm, clone(hit.llm));
      if (hit.voice) state.cfg.voice = Object.assign({}, DEFAULT_CFG.voice, clone(hit.voice));
      if (hit.image) state.cfg.image = Object.assign({}, DEFAULT_CFG.image, clone(hit.image));
      state.activeBundle = hit.id;
      saveCfg();
      saveActive();
      renderConfigList();
      showPresetMsg('bundles', `已启用配置组「${hit.name}」`);
      return;
    }
    if (act === 'b-del') {
      state.bundles = state.bundles.filter(b => b.id !== btn.dataset.id);
      if (state.activeBundle === btn.dataset.id) {
        state.activeBundle = '';
        saveActive();
      }
      saveBundles();
      renderConfigList();
      return;
    }
    if (act === 'copy-log') {
      const hit = state.logs.find(l => l.id === btn.dataset.id);
      if (!hit) return;
      const txt = [`${hit.module} · ${hit.ok ? '成功' : '失败'} (${hit.time})`, `来源：${hit.source}${hit.endpoint ? ' · ' + hit.endpoint : ''}`, `${hit.ok ? '返回信息' : '原始错误'}：${hit.raw}`, hit.reason ? `原因说明：${hit.reason}` : '', hit.advice ? `处理建议：${hit.advice}` : ''].filter(Boolean).join('\n');
      copyText(txt, btn);
    }
  }

  function handleInput(e) {
    const t = e.target;
    if (t.dataset.act === 'temp') {
      const v = Number(t.value);
      state.cfg.llm.temperature = v;
      t.style.setProperty('--pct', `${(v / 2) * 100}%`);
      const valEl = rootEl.querySelector('[data-temp-val]');
      if (valEl) valEl.textContent = v.toFixed(1);
      saveCfg();
      return;
    }
    if (t.dataset.act === 'top-p') {
      const v = clampTopP(t.value);
      state.cfg.llm.topP = v;
      t.style.setProperty('--pct', `${((v - 0.1) / 0.9) * 100}%`);
      const valEl = rootEl.querySelector('[data-topp-val]');
      if (valEl) valEl.textContent = v.toFixed(2);
      saveCfg();
      return;
    }
    if (t.dataset.act === 'pick-model') {
      const mod = t.dataset.mod;
      state.cfg[mod].model = t.value;
      const inp = rootEl.querySelector(`input[data-mod="${mod}"][data-field="model"]`);
      if (inp) inp.value = t.value;
      saveCfg();
      return;
    }
    if (t.dataset.mod && t.dataset.field && t.tagName === 'SELECT') {
      state.cfg[t.dataset.mod][t.dataset.field] = t.value;
      saveCfg();
      renderConfigList();
    }
  }

  function mount() {
    rootEl = document.getElementById('app-api');
    if (!rootEl) return;
    rootEl.innerHTML = `<div class="api-shell">
      <div class="api-header">
        <div class="api-header-left">
          <button type="button" class="app-back api-back" data-act="back" aria-label="返回">${SVG.back}</button>
          <div class="api-header-title" id="apiHeaderTitle">API 配置</div>
        </div>
        <button type="button" class="api-clear-top" data-act="clear-logs">清空</button>
      </div>
      <div class="api-body">
        <div class="api-panel active" data-panel="config"><div class="api-list" id="apiConfigList"></div></div>
        <div class="api-panel" data-panel="logs">
          <div class="api-log-filters" id="apiLogFilters"></div>
          <div class="api-log-list" id="apiLogList"></div>
        </div>
      </div>
      <div class="api-dock lg-bottom-bar" id="apiDock">
        <div class="api-tab-indicator"></div>
        <button type="button" class="api-tab-btn active" data-tab="config">${SVG.tabCfg}<span>配置</span></button>
        <button type="button" class="api-tab-btn" data-tab="logs">${SVG.tabLog}<span>日志</span></button>
      </div>
      <div class="api-modal-mask" id="apiImportMask">
        <div class="api-modal-card">
          <div class="api-modal-head">
            <span class="api-modal-title">导入配置</span>
            <button type="button" class="api-modal-close" data-act="close-import" aria-label="关闭">${SVG.close}</button>
          </div>
          <div class="api-field-hint">支持完整或脱敏 JSON；若导入内容未含密钥，将自动保留本地已有密钥。</div>
          <textarea class="api-textarea" id="apiImportInput" placeholder="粘贴 API 配置 JSON" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"></textarea>
          <div class="api-mp-msg" data-mp-msg="import"></div>
          <div class="api-modal-actions">
            <button type="button" class="api-btn-secondary" data-act="close-import">取消</button>
            <button type="button" class="api-btn-primary" data-act="do-import">确认导入</button>
          </div>
        </div>
      </div>
    </div>`;
    renderConfigList();
    renderLogs();
    rootEl.addEventListener('click', handleClick);
    rootEl.addEventListener('input', handleInput);
    rootEl.addEventListener('change', handleInput);
    bindTouchPress(rootEl);
    bindViewport();
  }

  window.PhoneAPI = {
    getConfig(moduleKey) {
      state.cfg = loadCfg();
      return moduleKey ? clone(state.cfg[moduleKey] || {}) : clone(state.cfg);
    },
    addLog,
    translate: translateText
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();