(function () {
  var root = document.getElementById('app-api');
  if (!root) return;

  var STORAGE_KEY = 'phone_api_config_v2';
  var PRESETS_KEY = 'phone_api_bundle_presets';
  var OLD_LLM_PRESETS_KEY = 'phone_api_llm_presets';
  var MOD_PRESETS_KEY = 'phone_api_mod_presets_v1';
  var LOGS_KEY = 'phone_api_logs';
  var MAX_LOGS = 30;

  var MODULES = [
    { key: 'llm', title: '语言模型', tag: 'LLM' },
    { key: 'voice', title: '语音模型', tag: 'VOICE' },
    { key: 'image', title: '生图模型', tag: 'IMAGE' },
    { key: 'translate', title: '翻译模型', tag: 'TRANSLATE' }
  ];

  var PROVIDERS = {
    llm: [
      { id: 'openai', label: 'OpenAI', placeholder: 'https://api.openai.com/v1 或反代地址' },
      { id: 'google', label: 'Google', placeholder: 'https://generativelanguage.googleapis.com 或反代' },
      { id: 'anthropic', label: 'Anthropic', placeholder: 'https://api.anthropic.com 或反代地址' },
      { id: 'custom', label: '自定义兼容', placeholder: '填写完整兼容接口地址（如 https://.../v1）' }
    ],
    voice: [
      { id: 'minimax', label: 'MiniMax', placeholder: 'https://api.minimaxi.com（或海外/反代地址）' },
      { id: 'elevenlabs', label: 'ElevenLabs', placeholder: 'https://api.elevenlabs.io' },
      { id: 'fishaudio', label: 'Fish Audio', placeholder: 'https://api.fish.audio' },
      { id: 'openai_tts', label: 'OpenAI TTS', placeholder: 'https://api.openai.com/v1' },
      { id: 'custom', label: '自定义兼容', placeholder: '填写兼容语音接口地址' }
    ],
    image: [
      { id: 'openai', label: 'OpenAI', placeholder: 'https://api.openai.com/v1 或反代地址' },
      { id: 'google', label: 'Google', placeholder: 'https://generativelanguage.googleapis.com' },
      { id: 'flux', label: 'Flux / Fal', placeholder: 'https://fal.run 或兼容生图地址' },
      { id: 'custom', label: '自定义兼容', placeholder: '填写兼容生图接口地址' }
    ],
    translate: [
      { id: 'openai', label: 'OpenAI', placeholder: 'https://api.openai.com/v1 或反代地址' },
      { id: 'google', label: 'Google', placeholder: 'https://generativelanguage.googleapis.com' },
      { id: 'anthropic', label: 'Anthropic', placeholder: 'https://api.anthropic.com 或反代地址' },
      { id: 'custom', label: '自定义兼容', placeholder: '填写兼容翻译接口地址' }
    ]
  };

  var TRANSLATE_MODES = [
    { id: 'free', label: '免费内置' },
    { id: 'reuse_llm', label: '复用语言模型' },
    { id: 'custom', label: '自定义接口' }
  ];

  var ALL_LANGUAGES = [
    { code: 'zh-CN', label: '简体中文' },
    { code: 'zh-TW', label: '繁體中文' },
    { code: 'en', label: 'English' },
    { code: 'ja', label: '日本語' },
    { code: 'ko', label: '한국어' },
    { code: 'fr', label: 'Français' },
    { code: 'de', label: 'Deutsch' },
    { code: 'es', label: 'Español' },
    { code: 'ru', label: 'Русский' },
    { code: 'it', label: 'Italiano' },
    { code: 'pt', label: 'Português' },
    { code: 'th', label: 'ไทย' },
    { code: 'vi', label: 'Tiếng Việt' },
    { code: 'ar', label: 'العربية' }
  ];

  var IMAGE_SIZES = ['1024x1024', '1024x1536', '1536x1024'];
  var VOICE_SPEEDS = ['0.85', '1.0', '1.15'];
  var INP_ATTRS = 'autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"';

  var SVG_CHEVRON = '<svg class="api-chevron" viewBox="0 0 24 24"><polyline points="9 18 15 12 9 6"></polyline></svg>';
  var SVG_EYE = '<svg viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>';
  var SVG_DEL = '<svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';
  var SVG_COPY = '<svg viewBox="0 0 24 24"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>';
  var SVG_KEY = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z"/><circle cx="16.5" cy="7.5" r=".5" fill="currentColor"/></svg>';
  var SVG_NOTE = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M8 2v4"/><path d="M12 2v4"/><path d="M16 2v4"/><rect width="16" height="18" x="4" y="4" rx="2"/><path d="M8 10h6"/><path d="M8 14h8"/><path d="M8 18h5"/></svg>';

  var openCards = {};
  var configs = null;
  var activeTab = 'config';
  var pulledModelsCache = {};

  function createEmptySlot(modKey) {
    var list = PROVIDERS[modKey] || PROVIDERS.llm;
    return {
      mode: modKey === 'translate' ? 'free' : '',
      type: list[0].id,
      url: '',
      key: '',
      model: '',
      voiceId: '',
      groupId: '',
      speed: '1.0',
      size: '1024x1024',
      targetLang: 'zh-CN'
    };
  }

  function normalizeModuleData(modKey, item) {
    item = item || {};
    var out = {
      primary: Object.assign(createEmptySlot(modKey), item.primary || {}),
      backupEnabled: !!item.backupEnabled,
      autoRetry: !!item.autoRetry,
      stream: item.stream !== undefined ? !!item.stream : true,
      temperature: typeof item.temperature === 'number' ? item.temperature : 0.8,
      backup: Object.assign(createEmptySlot(modKey), item.backup || {}),
      _activePresetId: item._activePresetId || ''
    };
    if (modKey === 'translate' && !out.primary.mode) out.primary.mode = 'free';
    if (modKey === 'translate' && out.primary.targetLang === '简体中文') out.primary.targetLang = 'zh-CN';
    return out;
  }

  function loadAllConfigs() {
    var out = {};
    var raw = {};
    try { raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') || {}; } catch (e) {}
    MODULES.forEach(function (m) { out[m.key] = normalizeModuleData(m.key, raw[m.key]); });
    out._activeBundleId = raw._activeBundleId || '';
    return out;
  }

  function saveAllConfigs(cfg) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
  }

  function loadModPresets() {
    try {
      var obj = JSON.parse(localStorage.getItem(MOD_PRESETS_KEY) || '{}') || {};
      MODULES.forEach(function (m) { if (!Array.isArray(obj[m.key])) obj[m.key] = []; });
      return obj;
    } catch (e) {
      return { llm: [], voice: [], image: [], translate: [] };
    }
  }

  function saveModPresets(obj) {
    localStorage.setItem(MOD_PRESETS_KEY, JSON.stringify(obj));
  }

  function loadBundlePresets() {
    var arr = [];
    try {
      arr = JSON.parse(localStorage.getItem(PRESETS_KEY) || '[]');
      if (!Array.isArray(arr)) arr = [];
    } catch (e) { arr = []; }
    if (!arr.length) {
      try {
        var oldArr = JSON.parse(localStorage.getItem(OLD_LLM_PRESETS_KEY) || '[]');
        if (Array.isArray(oldArr) && oldArr.length) {
          arr = oldArr.map(function (o) {
            return { id: o.id || ('b_' + Date.now()), name: o.name || '已保存配置', modules: { llm: normalizeModuleData('llm', o) } };
          });
          localStorage.setItem(PRESETS_KEY, JSON.stringify(arr));
        }
      } catch (e) {}
    }
    return arr;
  }

  function saveBundlePresets(list) {
    localStorage.setItem(PRESETS_KEY, JSON.stringify(list));
  }

  function loadLogs() {
    try {
      var arr = JSON.parse(localStorage.getItem(LOGS_KEY) || '[]');
      return Array.isArray(arr) ? arr.slice(0, MAX_LOGS) : [];
    } catch (e) { return []; }
  }

  function analyzeErrorDetail(rawMsg, source) {
    var msg = String(rawMsg || '').toLowerCase();
    var src = String(source || '');
    if (msg.indexOf('401') !== -1 || msg.indexOf('unauthorized') !== -1 || msg.indexOf('invalid api key') !== -1 || msg.indexOf('incorrect api key') !== -1) {
      return {
        plain: '钥匙（API Key）无效、过期，或填写格式有误。',
        howTo: '点开 Key 右侧眼睛检查是否有换行或错位，或去中转站后台重新复制/生成新 Key 粘贴后点保存。'
      };
    }
    if (msg.indexOf('403') !== -1 || msg.indexOf('forbidden') !== -1 || msg.indexOf('quota') !== -1 || msg.indexOf('insufficient') !== -1) {
      return {
        plain: '账号余额不足、当前 Key 没有该模型权限，或请求被服务器风控拦住了。',
        howTo: '登录中转站查一下剩余额度、确认 Key 勾选了对应分组权限，或换个备用方案再试。'
      };
    }
    if (msg.indexOf('404') !== -1 || msg.indexOf('not found') !== -1) {
      if (src.indexOf('额度') !== -1) {
        return {
          plain: '该站点没有开放接口查余额，属于正常现象。',
          howTo: '直接打开你的中转站网页后台查看剩余额度就行，不影响正常使用。'
        };
      }
      if (src.indexOf('拉取') !== -1 || src.indexOf('测试') !== -1) {
        return {
          plain: '找不到这个接口路径，或该中转站屏蔽了 /models 模型列表查询。',
          howTo: '核对地址是否漏写或多写了 /v1；若确定地址没错，可以直接手动填写模型名并「保存配置」，去聊天里直接验证。'
        };
      }
      return {
        plain: '接口路径不对，或填写的模型名称不存在。',
        howTo: '检查地址结尾（例如多填或漏填了 /v1）以及模型名拼写是否与中转站一致。'
      };
    }
    if (msg.indexOf('429') !== -1 || msg.indexOf('rate limit') !== -1) {
      return {
        plain: '请求太频繁，或者当前并发/额度达到上限被限流了。',
        howTo: '等几秒再发送，或者在下方开启「副 API」并打开「失败自动重试」。'
      };
    }
    if (msg.indexOf('500') !== -1 || msg.indexOf('502') !== -1 || msg.indexOf('503') !== -1 || msg.indexOf('504') !== -1) {
      return {
        plain: '中转站或上游官网服务器临时过载/抽风了，不是你填错。',
        howTo: '稍等几十秒重试一次，或者切换另一条路线 / 备用方案。'
      };
    }
    if (msg.indexOf('failed to fetch') !== -1 || msg.indexOf('load failed') !== -1 || msg.indexOf('networkerror') !== -1) {
      return {
        plain: '浏览器连不上这个地址，或者中转站没开跨域（CORS）允许网页直接访问。',
        howTo: '检查网络开关、确认地址以 https:// 开头且没有错字；若网址能打开仍报此错，需联系站长开启跨域支持。'
      };
    }
    if (msg.indexOf('abort') !== -1 || msg.indexOf('timeout') !== -1 || msg.indexOf('超时') !== -1) {
      return {
        plain: '请求超过 15 秒没有收到回复，连接超时了。',
        howTo: '当前节点或反代线路较卡，建议重试一次或换一个响应更快的接口。'
      };
    }
    return {
      plain: '接口返回了未预期的错误，具体看上方原报错内容。',
      howTo: '先检查地址、Key 和模型名是否正确；点右上角「复制」发给水小八帮你一起排查。'
    };
  }

  function appendLog(entry) {
    var logs = loadLogs();
    var now = new Date();
    var raw = entry.rawError || entry.detail || '';
    var diag = entry.ok ? { plain: '', howTo: '' } : analyzeErrorDetail(raw, entry.source);
    logs.unshift({
      time: [now.getHours(), now.getMinutes(), now.getSeconds()].map(function (n) { return String(n).padStart(2, '0'); }).join(':'),
      module: entry.module || 'LLM',
      source: entry.source || '接口调用',
      ok: !!entry.ok,
      raw: raw,
      plain: entry.analysis || diag.plain,
      howTo: entry.howTo || diag.howTo
    });
    if (logs.length > MAX_LOGS) logs = logs.slice(0, MAX_LOGS);
    localStorage.setItem(LOGS_KEY, JSON.stringify(logs));
  }

  function fetchWithTimeout(url, opts, ms) {
    var timeoutMs = ms || 15000;
    if (typeof AbortController === 'undefined') return fetch(url, opts);
    var ctrl = new AbortController();
    var tid = setTimeout(function () { ctrl.abort(); }, timeoutMs);
    var merged = Object.assign({}, opts || {}, { signal: ctrl.signal });
    return fetch(url, merged).then(
      function (res) { clearTimeout(tid); return res; },
      function (err) {
        clearTimeout(tid);
        if (err && err.name === 'AbortError') throw new Error('请求超时（超过 ' + Math.round(timeoutMs / 1000) + ' 秒）');
        throw err;
      }
    );
  }

  function getLangLabel(codeOrLabel) {
    var found = ALL_LANGUAGES.find(function (l) { return l.code === codeOrLabel || l.label === codeOrLabel; });
    return found ? found.label : (codeOrLabel || '简体中文');
  }

  function getLangCode(codeOrLabel) {
    var found = ALL_LANGUAGES.find(function (l) { return l.code === codeOrLabel || l.label === codeOrLabel; });
    return found ? found.code : (codeOrLabel || 'zh-CN');
  }

  function freeTranslate(text, targetLang) {
    var tl = getLangCode(targetLang);
    var gUrl = 'https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=' + encodeURIComponent(tl) + '&dt=t&q=' + encodeURIComponent(text);
    return fetchWithTimeout(gUrl, {}, 12000)
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (data) {
        if (Array.isArray(data) && Array.isArray(data[0])) {
          return data[0].map(function (seg) { return seg[0] || ''; }).join('');
        }
        throw new Error('返回格式异常');
      })
      .catch(function () {
        var mmUrl = 'https://api.mymemory.translated.net/get?q=' + encodeURIComponent(text) + '&langpair=autodetect|' + encodeURIComponent(tl);
        return fetchWithTimeout(mmUrl, {}, 12000)
          .then(function (r) { return r.json(); })
          .then(function (res) {
            if (res && res.responseData && res.responseData.translatedText) return res.responseData.translatedText;
            throw new Error('免费翻译接口暂不可用');
          });
      });
  }

  window.PhoneAPI = {
    getConfig: function (moduleKey) { return loadAllConfigs()[moduleKey] || null; },
    addLog: appendLog,
    translate: function (text, targetLang) {
      var all = loadAllConfigs();
      var tCfg = all.translate && all.translate.primary;
      return freeTranslate(text, targetLang || (tCfg && tCfg.targetLang) || 'zh-CN');
    }
  };

  configs = loadAllConfigs();

  function escapeHtml(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function getProviderObj(modKey, typeId) {
    var list = PROVIDERS[modKey] || PROVIDERS.llm;
    return list.find(function (x) { return x.id === typeId; }) || list[0];
  }

  function cleanSlotInput(slot) {
    if (!slot) return;
    slot.key = String(slot.key || '').replace(/\s+/g, '');
    var u = String(slot.url || '').trim().replace(/\s+/g, '');
    if (u && !/^https?:\/\//i.test(u)) u = 'https://' + u;
    slot.url = u;
    slot.model = String(slot.model || '').trim();
    slot.voiceId = String(slot.voiceId || '').trim();
    slot.groupId = String(slot.groupId || '').trim();
  }

  function getModuleSummary(modKey) {
    if (modKey === 'presets') {
      var presets = loadBundlePresets();
      var activePreset = presets.find(function (p) { return p.id === configs._activeBundleId; });
      return {
        text: presets.length ? ('共 ' + presets.length + ' 组' + (activePreset ? (' · 当前：' + activePreset.name) : '')) : '暂无保存组（点击展开保存整套配置）',
        configured: presets.length > 0
      };
    }
    var c = configs[modKey];
    var prov = getProviderObj(modKey, c.primary.type);
    if (modKey === 'translate') {
      var langName = getLangLabel(c.primary.targetLang);
      if (c.primary.mode === 'free') return { text: '免费内置 · ' + langName, configured: true };
      if (c.primary.mode === 'reuse_llm') return { text: '复用语言模型 · ' + langName, configured: true };
      if (c.primary.url || c.primary.key) return { text: prov.label + ' · ' + langName, configured: true };
      return { text: '自定义接口（未填地址）', configured: true };
    }
    if (c.primary.url || c.primary.key) {
      return {
        text: prov.label + (c.primary.model ? ' · ' + c.primary.model : '') + (c.backupEnabled ? ' · 已开副API' : ''),
        configured: true
      };
    }
    return { text: '未配置', configured: false };
  }

  function buildModPresetsHtml(modKey) {
    var list = loadModPresets()[modKey] || [];
    var activeId = configs[modKey] && configs[modKey]._activePresetId;
    var rowsHtml = !list.length
      ? '<div class="api-switch-sub">填好上面参数后可在此单独保存多个常用方案，互不影响。</div>'
      : '<div class="api-preset-list">' + list.map(function (p) {
          var isAct = activeId === p.id;
          var prov = getProviderObj(modKey, p.data && p.data.primary && p.data.primary.type);
          var meta = prov.label + (p.data && p.data.primary && p.data.primary.model ? ' · ' + p.data.primary.model : '');
          return (
            '<div class="api-preset-row' + (isAct ? ' active' : '') + '">' +
              '<div class="api-preset-info"><div class="api-preset-name">' + escapeHtml(p.name) + '</div><div class="api-preset-meta">' + escapeHtml(meta) + '</div></div>' +
              '<div class="api-preset-btns">' +
                '<div class="api-preset-use is-upd api-pressable" data-upd-mod-preset="' + modKey + '" data-pid="' + escapeHtml(p.id) + '">覆盖</div>' +
                '<div class="api-preset-use api-pressable" data-use-mod-preset="' + modKey + '" data-pid="' + escapeHtml(p.id) + '">' + (isAct ? '已启用' : '启用') + '</div>' +
                '<div class="api-preset-del api-icon-btn" data-del-mod-preset="' + modKey + '" data-pid="' + escapeHtml(p.id) + '">' + SVG_DEL + '</div>' +
              '</div>' +
            '</div>'
          );
        }).join('') + '</div>';

    return (
      '<div class="api-mod-presets">' +
        '<div class="api-mod-presets-head"><span>本模块常用方案（' + list.length + '）</span></div>' +
        '<div class="api-preset-save-row">' +
          '<div class="api-input-box" style="flex:1;padding:8px 11px;">' +
            '<input type="text" class="api-input" id="apiModPresetName_' + modKey + '" ' + INP_ATTRS + ' placeholder="方案名称（留空自动命名）">' +
          '</div>' +
          '<div class="api-mini-action api-pressable" data-add-mod-preset="' + modKey + '" style="padding:9px 13px;border-radius:12px;">另存方案</div>' +
        '</div>' +
        rowsHtml +
      '</div>'
    );
  }

  function buildPresetsBodyHtml() {
    var presets = loadBundlePresets();
    var listHtml = !presets.length
      ? '<div class="api-switch-sub" style="padding:4px 0;">填好上面的语言、语音或生图模型后，在这里起个名字就能打包存成一整组。</div>'
      : '<div class="api-preset-list">' + presets.map(function (p) {
          var isAct = configs._activeBundleId === p.id;
          var mods = p.modules || {};
          var tags = [];
          if (mods.llm) tags.push('LLM' + (mods.llm.primary && mods.llm.primary.model ? '(' + mods.llm.primary.model + ')' : ''));
          if (mods.voice) tags.push('VOICE');
          if (mods.image) tags.push('IMAGE');
          if (mods.translate && mods.translate.primary && mods.translate.primary.mode === 'custom') tags.push('TRANSLATE');
          return (
            '<div class="api-preset-row' + (isAct ? ' active' : '') + '">' +
              '<div class="api-preset-info">' +
                '<div class="api-preset-name">' + escapeHtml(p.name) + '</div>' +
                '<div class="api-preset-meta">' + escapeHtml(tags.length ? tags.join(' · ') : '空配置') + '</div>' +
              '</div>' +
              '<div class="api-preset-btns">' +
                '<div class="api-preset-use is-upd api-pressable" data-upd-preset="' + escapeHtml(p.id) + '">更新</div>' +
                '<div class="api-preset-use api-pressable" data-load-preset="' + escapeHtml(p.id) + '">' + (isAct ? '已启用' : '启用') + '</div>' +
                '<div class="api-preset-del api-icon-btn" data-del-preset="' + escapeHtml(p.id) + '">' + SVG_DEL + '</div>' +
              '</div>' +
            '</div>'
          );
        }).join('') + '</div>';

    return (
      '<div class="api-preset-save-row" style="padding-top:10px;">' +
        '<div class="api-input-box" style="flex:1;">' +
          '<input type="text" class="api-input" id="apiBundleName" ' + INP_ATTRS + ' placeholder="输入配置组名称">' +
        '</div>' +
        '<div class="api-mini-action api-pressable" id="apiSavePresetBtn" style="padding:10px 14px;border-radius:14px;">保存当前</div>' +
      '</div>' +
      listHtml +
      '<div class="api-test-msg" id="api_msg_presets"></div>'
    );
  }

  function renderPulledModelPickerHtml(modKey, prefix, currentModel) {
    var cache = pulledModelsCache[modKey + '_' + prefix];
    if (!cache || !cache.list || !cache.list.length) return '';
    var list = cache.list;
    var filter = cache.filter || '全部';
    var filterBar = '';
    if (list.length > 25) {
      var series = ['全部', 'Claude', 'GPT', 'Gemini', 'DeepSeek', 'Llama', 'Qwen', 'Grok'].filter(function (s) {
        if (s === '全部') return true;
        var re = new RegExp(s, 'i');
        return list.some(function (id) { return re.test(id); });
      });
      if (series.length > 2) {
        filterBar = '<div class="api-model-filter-row">' + series.map(function (s) {
          return '<div class="api-model-chip api-pressable' + (filter === s ? ' active' : '') + '" data-filter-model="' + modKey + '" data-slot="' + prefix + '" data-series="' + s + '">' + s + '</div>';
        }).join('') + '</div>';
      }
    }
    var filtered = filter === '全部' ? list : list.filter(function (id) { return new RegExp(filter, 'i').test(id); });
    var opts = '<option value="">选择已拉取模型（' + filtered.length + ' 个）</option>' +
      filtered.map(function (id) {
        return '<option value="' + escapeHtml(id) + '"' + (currentModel === id ? ' selected' : '') + '>' + escapeHtml(id) + '</option>';
      }).join('');
    return filterBar + '<div class="api-input-box"><select class="api-select" data-pick-model-select="' + modKey + '" data-slot="' + prefix + '">' + opts + '</select></div>';
  }

  function buildSlotFields(modKey, prefix, slot) {
    var provList = PROVIDERS[modKey] || PROVIDERS.llm;
    var prov = getProviderObj(modKey, slot.type);
    var segHtml = provList.map(function (p) {
      return '<div class="api-seg-btn api-pressable' + (slot.type === p.id ? ' active' : '') + '" data-pick-type="' + modKey + '" data-slot="' + prefix + '" data-val="' + p.id + '">' + p.label + '</div>';
    }).join('');

    var html =
      '<div class="api-slot-box">' +
        '<div><div class="api-field-label">1. 类型</div><div class="api-seg">' + segHtml + '</div></div>' +
        '<div><div class="api-field-label">2. 地址</div><div class="api-input-box"><input type="url" class="api-input" id="api_' + modKey + '_' + prefix + '_url" ' + INP_ATTRS + ' value="' + escapeHtml(slot.url) + '" placeholder="' + escapeHtml(prov.placeholder) + '"></div></div>' +
        '<div><div class="api-field-label">3. Key</div><div class="api-input-box"><input type="password" class="api-input" id="api_' + modKey + '_' + prefix + '_key" ' + INP_ATTRS + ' value="' + escapeHtml(slot.key) + '" placeholder="粘贴 API Key"><div class="api-eye-btn api-icon-btn" data-eye="api_' + modKey + '_' + prefix + '_key">' + SVG_EYE + '</div></div></div>';

    if (modKey === 'voice') {
      var voicePlaceholder = slot.type === 'fishaudio' ? '输入 reference_id' : '输入 voice_id（如 English_expressive_narrator）';
      var modelPlaceholder = slot.type === 'minimax' ? 'speech-02-hd / speech-02-turbo' : (slot.type === 'elevenlabs' ? 'eleven_v4 / eleven_multilingual_v2' : (slot.type === 'fishaudio' ? 's2 / s1' : 'tts-1'));
      var speedHtml = VOICE_SPEEDS.map(function (sp) {
        return '<div class="api-seg-btn api-pressable' + (slot.speed === sp ? ' active' : '') + '" data-pick-prop="' + modKey + '" data-slot="' + prefix + '" data-prop="speed" data-val="' + sp + '">' + sp + 'x</div>';
      }).join('');
      html +=
        '<div><div class="api-field-label">4. 音色 ID</div><div class="api-input-box"><input type="text" class="api-input" id="api_' + modKey + '_' + prefix + '_voiceId" ' + INP_ATTRS + ' value="' + escapeHtml(slot.voiceId) + '" placeholder="' + voicePlaceholder + '"></div></div>' +
        '<div><div class="api-field-label">5. 语音模型</div><div class="api-input-box"><input type="text" class="api-input" id="api_' + modKey + '_' + prefix + '_model" ' + INP_ATTRS + ' value="' + escapeHtml(slot.model) + '" placeholder="' + modelPlaceholder + '"></div></div>' +
        '<div><div class="api-field-label">6. 语速</div><div class="api-seg">' + speedHtml + '</div></div>';
      if (slot.type === 'minimax') {
        html += '<div><div class="api-field-label">7. Group ID（MiniMax 选填）</div><div class="api-input-box"><input type="text" class="api-input" id="api_' + modKey + '_' + prefix + '_groupId" ' + INP_ATTRS + ' value="' + escapeHtml(slot.groupId) + '" placeholder="如接口需要则填写 Group ID"></div></div>';
      }
    } else {
      var canPull = modKey === 'llm' || modKey === 'translate' || modKey === 'image';
      var pulledHtml = renderPulledModelPickerHtml(modKey, prefix, slot.model);
      html +=
        '<div>' +
          '<div class="api-field-label">4. 模型</div>' +
          '<div class="api-input-box">' +
            '<input type="text" class="api-input" id="api_' + modKey + '_' + prefix + '_model" ' + INP_ATTRS + ' value="' + escapeHtml(slot.model) + '" placeholder="手动填写或点右侧拉取">' +
            (canPull ? '<div class="api-mini-action api-pressable" data-pull="' + modKey + '" data-slot="' + prefix + '">拉取</div>' : '') +
          '</div>' +
          '<div class="api-model-chips' + (pulledHtml ? ' show' : '') + '" id="api_' + modKey + '_' + prefix + '_chips">' + pulledHtml + '</div>' +
        '</div>';
    }

    if (modKey === 'image') {
      var sizeHtml = IMAGE_SIZES.map(function (sz) {
        return '<div class="api-seg-btn api-pressable' + (slot.size === sz ? ' active' : '') + '" data-pick-prop="' + modKey + '" data-slot="' + prefix + '" data-prop="size" data-val="' + sz + '">' + sz + '</div>';
      }).join('');
      html += '<div><div class="api-field-label">5. 默认尺寸</div><div class="api-seg">' + sizeHtml + '</div></div>';
    }
    return html + '</div>';
  }

  function buildTranslateBody(c) {
    var slot = c.primary;
    var modeHtml = TRANSLATE_MODES.map(function (md) {
      return '<div class="api-seg-btn api-pressable' + (slot.mode === md.id ? ' active' : '') + '" data-pick-prop="translate" data-slot="primary" data-prop="mode" data-val="' + md.id + '">' + md.label + '</div>';
    }).join('');
    var langOptions = ALL_LANGUAGES.map(function (lg) {
      return '<option value="' + lg.code + '"' + (getLangCode(slot.targetLang) === lg.code ? ' selected' : '') + '>' + lg.label + '</option>';
    }).join('');

    var html =
      '<div class="api-slot-box">' +
        '<div><div class="api-field-label">1. 翻译方式</div><div class="api-seg">' + modeHtml + '</div></div>' +
        '<div><div class="api-field-label">2. 目标语言（自动识别源语言）</div><div class="api-input-box"><select class="api-select" id="apiTranslateLangSelect">' + langOptions + '</select></div></div>';

    if (slot.mode === 'free') {
      html +=
        '<div class="api-switch-row"><div><div class="api-switch-text">已内置免费翻译引擎</div><div class="api-switch-sub">无需填写 Key，任意语言均可互译</div></div></div>' +
        '<div><div class="api-field-label">试翻一句</div><div class="api-input-box"><input type="text" class="api-input" id="apiTranslateSampleInput" ' + INP_ATTRS + ' placeholder="输入任意外语或中文试试翻译"></div></div>';
    } else if (slot.mode === 'reuse_llm') {
      var llmCfg = configs.llm && configs.llm.primary;
      var llmTip = (llmCfg && llmCfg.url) ? ('当前将复用：' + getProviderObj('llm', llmCfg.type).label + (llmCfg.model ? ' · ' + llmCfg.model : '')) : '请先在上方「语言模型 LLM」填写地址与 Key';
      html += '<div class="api-switch-row"><div><div class="api-switch-text">自动复用语言模型配置</div><div class="api-switch-sub">' + escapeHtml(llmTip) + '</div></div></div>';
    } else {
      html += buildSlotFields('translate', 'primary', slot);
    }
    html += '</div>';

    if (slot.mode === 'custom') {
      html +=
        '<div class="api-switch-row"><div><div class="api-switch-text">副 API</div><div class="api-switch-sub">开启后展开备用接口</div></div><div class="api-switch' + (c.backupEnabled ? ' on' : '') + '" data-toggle-backup="translate"><div class="api-switch-thumb"></div></div></div>' +
        '<div class="api-sub-section' + (c.backupEnabled ? ' open' : '') + '"><div class="api-sub-badge">副 API 配置</div>' + buildSlotFields('translate', 'backup', c.backup) + '</div>' +
        buildModPresetsHtml('translate');
    }
    return html;
  }

  function buildModuleBodyHtml(modKey) {
    if (modKey === 'presets') return buildPresetsBodyHtml();
    var c = configs[modKey];
    var bodyInner = '';
    if (modKey === 'translate') {
      bodyInner = buildTranslateBody(c);
    } else {
      var llmExtra = '';
      if (modKey === 'llm') {
        var tempVal = Number(c.temperature !== undefined ? c.temperature : 0.8).toFixed(1);
        llmExtra =
          '<div class="api-switch-row" style="flex-direction:column;align-items:stretch;gap:8px;">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;"><div class="api-switch-text">温度（Temperature）</div><div class="api-switch-text" id="apiLlmTempVal">' + tempVal + '</div></div>' +
            '<input type="range" class="api-range" id="apiLlmTempRange" min="0" max="2" step="0.1" value="' + tempVal + '">' +
            '<div class="api-switch-sub" style="margin-top:0;">越低越严谨，越高越有想象力（推荐 0.7 ~ 1.0）</div>' +
          '</div>' +
          '<div class="api-switch-row"><div><div class="api-switch-text">流式输出</div><div class="api-switch-sub">开启后回复实时逐字显示</div></div><div class="api-switch' + (c.stream ? ' on' : '') + '" data-toggle-stream="llm"><div class="api-switch-thumb"></div></div></div>';
      }
      bodyInner =
        buildSlotFields(modKey, 'primary', c.primary) +
        llmExtra +
        '<div class="api-switch-row"><div><div class="api-switch-text">副 API</div><div class="api-switch-sub">开启后展开备用接口</div></div><div class="api-switch' + (c.backupEnabled ? ' on' : '') + '" data-toggle-backup="' + modKey + '"><div class="api-switch-thumb"></div></div></div>' +
        '<div class="api-sub-section' + (c.backupEnabled ? ' open' : '') + '"><div class="api-sub-badge">副 API 配置</div>' + buildSlotFields(modKey, 'backup', c.backup) + '</div>' +
        '<div class="api-switch-row"><div><div class="api-switch-text">失败自动重试</div><div class="api-switch-sub">主接口报错时仅重试 1 次（有副 API 优先切副 API）</div></div><div class="api-switch' + (c.autoRetry ? ' on' : '') + '" data-toggle-retry="' + modKey + '"><div class="api-switch-thumb"></div></div></div>' +
        buildModPresetsHtml(modKey);
    }
    var testLabel = (modKey === 'translate' && c.primary.mode === 'free') ? '测试翻译' : '测试连接';
    var showQuota = modKey === 'llm' || modKey === 'voice' || modKey === 'image';
    return bodyInner +
      '<div class="api-test-msg" id="api_msg_' + modKey + '"></div>' +
      '<div class="api-actions">' +
        '<div class="api-btn-secondary api-pressable" data-test-mod="' + modKey + '">' + testLabel + '</div>' +
        (showQuota ? '<div class="api-btn-secondary api-pressable" data-quota-mod="' + modKey + '">查额度</div>' : '') +
        '<div class="api-btn-primary api-pressable" data-save-mod="' + modKey + '">保存配置</div>' +
      '</div>';
  }

  function syncInputsToState(modKey) {
    var cfg = configs[modKey];
    if (!cfg || !openCards[modKey]) return;
    if (modKey === 'translate') {
      var sel = document.getElementById('apiTranslateLangSelect');
      if (sel) cfg.primary.targetLang = sel.value;
    }
    ['primary', 'backup'].forEach(function (prefix) {
      ['url', 'key', 'model', 'voiceId', 'groupId'].forEach(function (field) {
        var el = document.getElementById('api_' + modKey + '_' + prefix + '_' + field);
        if (el) cfg[prefix][field] = el.value;
      });
      cleanSlotInput(cfg[prefix]);
    });
  }

  function syncAllOpenInputs() {
    MODULES.forEach(function (m) { syncInputsToState(m.key); });
  }

  function updateCardSummary(modKey) {
    var card = root.querySelector('.api-card[data-card="' + modKey + '"]');
    if (!card) return;
    var subEl = card.querySelector('.api-card-sub');
    if (!subEl) return;
    var info = getModuleSummary(modKey);
    subEl.textContent = info.text;
    subEl.className = 'api-card-sub' + (info.configured ? ' configured' : '');
  }

  function refreshCard(modKey, skipSync) {
    var card = root.querySelector('.api-card[data-card="' + modKey + '"]');
    if (!card) return;
    if (!skipSync && modKey !== 'presets') syncInputsToState(modKey);
    updateCardSummary(modKey);
    var bodyEl = card.querySelector('.api-card-body');
    if (bodyEl) bodyEl.innerHTML = openCards[modKey] ? buildModuleBodyHtml(modKey) : '';
  }

  function renderLogsTab() {
    if (activeTab !== 'logs') return;
    var container = document.getElementById('apiLogsPageList');
    if (!container) return;
    var logs = loadLogs();
    if (!logs.length) {
      container.innerHTML = '<div class="api-log-empty-card">暂无调用记录（最近 30 条真实请求与报错分析会显示在这里）</div>';
      return;
    }
    container.innerHTML = logs.map(function (l, idx) {
      var plain = l.plain || l.analysis || '';
      var howTo = l.howTo || '';
      return (
        '<div class="api-log-card">' +
          '<div class="api-log-top">' +
            '<span class="api-log-mod' + (l.ok ? '' : ' err') + '">' + escapeHtml(l.module) + ' · ' + (l.ok ? '成功' : '失败') + '</span>' +
            '<div class="api-log-right"><span class="api-log-time">' + escapeHtml(l.time) + '</span><div class="api-log-copy api-pressable" data-copy-log="' + idx + '">' + SVG_COPY + '<span>复制</span></div></div>' +
          '</div>' +
          (l.source ? '<div class="api-log-source">来源：' + escapeHtml(l.source) + '</div>' : '') +
          '<div class="api-log-raw">' + (l.ok ? escapeHtml(l.raw) : ('<b>原报错：</b>' + escapeHtml(l.raw))) + '</div>' +
          (plain ? '<div class="api-log-row"><span class="api-log-tag">大白话：</span>' + escapeHtml(plain) + '</div>' : '') +
          (howTo ? '<div class="api-log-row"><span class="api-log-tag">怎么办：</span>' + escapeHtml(howTo) + '</div>' : '') +
        '</div>'
      );
    }).join('');
  }

  function renderConfigList() {
    var listEl = document.getElementById('apiAccordionList');
    if (!listEl) return;
    var cards = MODULES.map(function (m) {
      var info = getModuleSummary(m.key);
      var isOpen = !!openCards[m.key];
      return (
        '<div class="api-card' + (isOpen ? ' open' : '') + '" data-card="' + m.key + '">' +
          '<div class="api-card-head api-pressable" data-toggle-card="' + m.key + '">' +
            '<div class="api-card-main">' +
              '<div class="api-card-title-row"><span class="api-card-title">' + m.title + '</span><span class="api-card-tag">' + m.tag + '</span></div>' +
              '<div class="api-card-sub' + (info.configured ? ' configured' : '') + '">' + escapeHtml(info.text) + '</div>' +
            '</div>' + SVG_CHEVRON +
          '</div>' +
          '<div class="api-card-body">' + (isOpen ? buildModuleBodyHtml(m.key) : '') + '</div>' +
        '</div>'
      );
    });
    var pInfo = getModuleSummary('presets');
    var pOpen = !!openCards.presets;
    cards.push(
      '<div class="api-card' + (pOpen ? ' open' : '') + '" data-card="presets">' +
        '<div class="api-card-head api-pressable" data-toggle-card="presets">' +
          '<div class="api-card-main">' +
            '<div class="api-card-title-row"><span class="api-card-title">已保存配置组</span><span class="api-card-tag">PRESETS</span></div>' +
            '<div class="api-card-sub' + (pInfo.configured ? ' configured' : '') + '">' + escapeHtml(pInfo.text) + '</div>' +
          '</div>' + SVG_CHEVRON +
        '</div>' +
        '<div class="api-card-body">' + (pOpen ? buildModuleBodyHtml('presets') : '') + '</div>' +
      '</div>'
    );
    listEl.innerHTML = cards.join('');
  }

  root.innerHTML =
    '<div class="api-shell" id="apiShell">' +
      '<div class="api-header">' +
        '<div class="api-header-left">' +
          '<div class="app-back api-icon-btn" data-close-app><svg viewBox="0 0 24 24"><polyline points="15 18 9 12 15 6"></polyline></svg></div>' +
          '<div class="api-header-title" id="apiHeaderTitle">API配置</div>' +
        '</div>' +
        '<div class="api-clear-top api-pressable" id="apiClearLogsBtn">清空</div>' +
      '</div>' +
      '<div class="api-body">' +
        '<div class="api-panel active" id="apiPanelConfig"><div class="api-list" id="apiAccordionList"></div></div>' +
        '<div class="api-panel" id="apiPanelLogs"><div class="api-logs-page" id="apiLogsPageList"></div></div>' +
      '</div>' +
      '<div class="api-bottom-bar" id="apiBottomBar">' +
        '<div class="api-tab-indicator"></div>' +
        '<div class="api-tab active api-pressable" data-api-tab="config">' + SVG_KEY + '<span>配置</span></div>' +
        '<div class="api-tab api-pressable" data-api-tab="logs">' + SVG_NOTE + '<span>日志</span></div>' +
      '</div>' +
    '</div>';
  renderConfigList();

  /* 键盘与可视区高度同步（弹键盘自动隐藏底栏） */
  var shellEl = document.getElementById('apiShell');
  function syncApiViewport() {
    if (!root.classList.contains('active')) return;
    if (!window.visualViewport) return;
    var vv = window.visualViewport;
    var kbOpen = (window.innerHeight - vv.height) > 120;
    shellEl.classList.toggle('api-kb-open', kbOpen);
    shellEl.style.height = kbOpen ? (vv.height + 'px') : '';
  }
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', syncApiViewport);
  }
  root.addEventListener('focusout', function () {
    setTimeout(function () {
      var ae = document.activeElement;
      if (!ae || !root.contains(ae) || !/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) {
        shellEl.classList.remove('api-kb-open');
        shellEl.style.height = '';
      }
    }, 120);
  });

  function normalizeBaseUrl(raw, type) {
    var u = (raw || '').trim().replace(/\/+$/, '');
    if (!u) return '';
    if ((type === 'openai' || type === 'custom' || type === 'openai_tts') && !/\/v\d+$/i.test(u) && u.indexOf('/v1/') === -1) {
      u += '/v1';
    }
    return u;
  }

  function buildEndpointAndHeaders(slot, includeKeyForGoogle) {
    var base = normalizeBaseUrl(slot.url, slot.type);
    var headers = {};
    var endpoint = '';
    if (slot.type === 'google') {
      endpoint = base.replace(/\/+$/, '') + '/v1beta/models' + (slot.key && includeKeyForGoogle ? '?key=' + encodeURIComponent(slot.key) : '');
    } else if (slot.type === 'anthropic') {
      endpoint = base.replace(/\/+$/, '') + '/v1/models';
      if (slot.key) { headers['x-api-key'] = slot.key; headers['anthropic-version'] = '2023-06-01'; }
    } else if (slot.type === 'elevenlabs') {
      endpoint = base.replace(/\/+$/, '') + '/v1/voices';
      if (slot.key) headers['xi-api-key'] = slot.key;
    } else if (slot.type === 'fishaudio') {
      endpoint = base.replace(/\/+$/, '') + '/model';
      if (slot.key) headers['Authorization'] = 'Bearer ' + slot.key;
    } else {
      endpoint = base + '/models';
      if (slot.key) headers['Authorization'] = 'Bearer ' + slot.key;
    }
    return { base: base, endpoint: endpoint, headers: headers };
  }

  function readHttpError(r) {
    return r.text().then(function (txt) {
      var snippet = (txt || '').replace(/\s+/g, ' ').trim().slice(0, 180);
      return 'HTTP ' + r.status + (snippet ? ' - ' + snippet : '');
    }).catch(function () { return 'HTTP ' + r.status; });
  }

  function pullModels(modKey, prefix) {
    syncInputsToState(modKey);
    var slot = configs[modKey][prefix];
    var msgEl = document.getElementById('api_msg_' + modKey);
    var chipsEl = document.getElementById('api_' + modKey + '_' + prefix + '_chips');
    var req = buildEndpointAndHeaders(slot, true);

    if (!req.base) {
      msgEl.className = 'api-test-msg show err';
      msgEl.textContent = '请先填写地址再拉取模型';
      return;
    }
    msgEl.className = 'api-test-msg show';
    msgEl.textContent = '正在拉取模型列表（0 扣费）...';

    fetchWithTimeout(req.endpoint, { headers: req.headers }, 15000)
      .then(function (r) {
        if (!r.ok) return readHttpError(r).then(function (e) { throw new Error(e); });
        return r.json();
      })
      .then(function (data) {
        var list = [];
        if (Array.isArray(data.data)) list = data.data.map(function (x) { return x.id; }).filter(Boolean);
        else if (Array.isArray(data.models)) list = data.models.map(function (x) { return (x.name || '').replace(/^models\//, ''); }).filter(Boolean);
        if (!list.length) throw new Error('接口未返回可用模型列表');

        pulledModelsCache[modKey + '_' + prefix] = { list: list, filter: '全部' };
        chipsEl.innerHTML = renderPulledModelPickerHtml(modKey, prefix, slot.model);
        chipsEl.classList.add('show');
        msgEl.className = 'api-test-msg show ok';
        msgEl.textContent = '已拉取 ' + list.length + ' 个模型，点下方菜单直接选';
      })
      .catch(function (err) {
        var diag = analyzeErrorDetail(err.message, '拉取模型列表');
        msgEl.className = 'api-test-msg show err';
        msgEl.textContent = '拉取失败：' + diag.plain;
        appendLog({ module: modKey.toUpperCase(), source: '拉取模型列表', ok: false, rawError: err.message });
      });
  }

  function checkQuota(modKey) {
    syncInputsToState(modKey);
    var slot = configs[modKey].primary;
    var mod = MODULES.find(function (m) { return m.key === modKey; });
    var msgEl = document.getElementById('api_msg_' + modKey);
    var rawUrl = (slot.url || '').trim().replace(/\/+$/, '');
    if (!rawUrl || !slot.key) {
      msgEl.className = 'api-test-msg show err';
      msgEl.textContent = '请先填写地址和 Key 再查额度';
      return;
    }
    var rootUrl = rawUrl.replace(/\/v\d+$/i, '');
    msgEl.className = 'api-test-msg show';
    msgEl.textContent = '正在查询剩余额度...';

    var headers = { 'Authorization': 'Bearer ' + slot.key };
    var now = new Date();
    var endD = new Date(now.getTime() + 86400000);
    var startStr = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-01';
    var endStr = endD.getFullYear() + '-' + String(endD.getMonth() + 1).padStart(2, '0') + '-' + String(endD.getDate()).padStart(2, '0');

    fetchWithTimeout(rootUrl + '/v1/dashboard/billing/subscription', { headers: headers }, 12000)
      .then(function (r) {
        if (!r.ok) return readHttpError(r).then(function (e) { throw new Error(e); });
        return r.json();
      })
      .then(function (subData) {
        var total = Number(subData.hard_limit_usd || subData.system_hard_limit_usd || 0);
        return fetchWithTimeout(rootUrl + '/v1/dashboard/billing/usage?start_date=' + startStr + '&end_date=' + endStr, { headers: headers }, 12000)
          .then(function (ur) { return ur.ok ? ur.json() : { total_usage: 0 }; })
          .then(function (uData) {
            var used = Number(uData.total_usage || 0) / 100;
            var txt = total >= 100000
              ? ('总额度：无限 / 按量 · 已用：$' + used.toFixed(2))
              : ('总额 $' + total.toFixed(2) + ' · 已用 $' + used.toFixed(2) + ' · 剩余 $' + Math.max(0, total - used).toFixed(2));
            msgEl.className = 'api-test-msg show ok';
            msgEl.textContent = txt;
            appendLog({ module: mod.tag, source: '查询剩余额度', ok: true, rawError: txt });
          });
      })
      .catch(function (err) {
        msgEl.className = 'api-test-msg show err';
        msgEl.textContent = '该站点未开放接口查余额，请到中转站后台查看';
        appendLog({ module: mod.tag, source: '查询剩余额度', ok: false, rawError: err.message || String(err) });
      });
  }

  function testConnection(modKey) {
    syncInputsToState(modKey);
    var msgEl = document.getElementById('api_msg_' + modKey);
    if (modKey === 'translate' && configs.translate.primary.mode === 'free') {
      var lang = configs.translate.primary.targetLang || 'zh-CN';
      var sampleInput = document.getElementById('apiTranslateSampleInput');
      var sample = (sampleInput && sampleInput.value.trim()) || (lang === 'en' ? '晚上好，小手机！' : 'Good evening, have a nice day!');
      msgEl.className = 'api-test-msg show';
      msgEl.textContent = '正在翻译...';
      var tStart = Date.now();
      freeTranslate(sample, lang)
        .then(function (resText) {
          var txt = '译文：' + resText + '（' + (Date.now() - tStart) + 'ms）';
          msgEl.className = 'api-test-msg show ok';
          msgEl.textContent = txt;
          appendLog({ module: 'TRANSLATE', source: '免费内置翻译测试（0 扣费）', ok: true, rawError: txt });
        })
        .catch(function (err) {
          msgEl.className = 'api-test-msg show err';
          msgEl.textContent = '翻译失败：' + err.message;
          appendLog({ module: 'TRANSLATE', source: '免费内置翻译测试', ok: false, rawError: err.message });
        });
      return;
    }

    var isReuse = modKey === 'translate' && configs.translate.primary.mode === 'reuse_llm';
    var slot = isReuse ? configs.llm.primary : configs[modKey].primary;
    var mod = MODULES.find(function (m) { return m.key === modKey; });
    var prov = getProviderObj(isReuse ? 'llm' : modKey, slot.type);
    var req = buildEndpointAndHeaders(slot, true);

    if (!req.base || !slot.key) {
      msgEl.className = 'api-test-msg show err';
      msgEl.textContent = '请先填写地址和 Key';
      return;
    }
    msgEl.className = 'api-test-msg show';
    msgEl.textContent = '正在测试连接（仅查接口，0 扣费）...';
    var start = Date.now();

    fetchWithTimeout(req.endpoint, { headers: req.headers }, 15000)
      .then(function (r) {
        if (!r.ok) return readHttpError(r).then(function (e) { throw new Error(e); });
        var ms = Date.now() - start;
        msgEl.className = 'api-test-msg show ok';
        msgEl.textContent = '连接成功（' + ms + 'ms，未消耗对话额度）';
        appendLog({ module: mod.tag, source: '测试连接（仅查 /models，0 扣费）', ok: true, rawError: '测试连通成功 · ' + prov.label + ' · ' + ms + 'ms' });
      })
      .catch(function (err) {
        var ms = Date.now() - start;
        var rawErr = err.message || String(err);
        var src = '测试连接（仅查 /models，0 扣费）';
        var diag = analyzeErrorDetail(rawErr, src);
        msgEl.className = 'api-test-msg show err';
        msgEl.textContent = '失败（' + ms + 'ms）：' + diag.plain;
        appendLog({ module: mod.tag, source: src, ok: false, rawError: rawErr });
      });
  }

  /* 90ms 最短按压保持 + 10px 滑动取消 */
  var PRESS_SEL = '.api-pressable, .api-icon-btn';
  var pressedEl = null;
  var pressStart = { x: 0, y: 0, t: 0 };
  var pressReleaseTimer = null;

  function clearPress(immediate) {
    clearTimeout(pressReleaseTimer);
    if (!pressedEl) return;
    var target = pressedEl;
    pressedEl = null;
    if (immediate) { target.classList.remove('is-pressed'); return; }
    var elapsed = Date.now() - pressStart.t;
    var wait = Math.max(0, 90 - elapsed);
    if (wait) pressReleaseTimer = setTimeout(function () { target.classList.remove('is-pressed'); }, wait);
    else target.classList.remove('is-pressed');
  }

  root.addEventListener('touchstart', function (e) {
    var t = e.target.closest(PRESS_SEL);
    if (!t || !e.touches || !e.touches.length) return;
    clearPress(true);
    pressedEl = t;
    pressStart = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() };
    t.classList.add('is-pressed');
  }, { passive: true });
  root.addEventListener('touchmove', function (e) {
    if (!pressedEl || !e.touches || !e.touches.length) return;
    if (Math.abs(e.touches[0].clientX - pressStart.x) > 10 || Math.abs(e.touches[0].clientY - pressStart.y) > 10) {
      clearPress(true);
    }
  }, { passive: true });
  root.addEventListener('touchend', function () { clearPress(false); }, { passive: true });
  root.addEventListener('touchcancel', function () { clearPress(true); }, { passive: true });

  root.addEventListener('input', function (e) {
    if (e.target && e.target.id === 'apiLlmTempRange') {
      var val = parseFloat(e.target.value);
      configs.llm.temperature = isNaN(val) ? 0.8 : val;
      var txtEl = document.getElementById('apiLlmTempVal');
      if (txtEl) txtEl.textContent = configs.llm.temperature.toFixed(1);
    }
  });

  root.addEventListener('change', function (e) {
    var t = e.target;
    if (!t) return;
    if (t.id === 'apiTranslateLangSelect') {
      configs.translate.primary.targetLang = t.value;
      saveAllConfigs(configs);
      updateCardSummary('translate');
      return;
    }
    if (t.id === 'apiLlmTempRange') { saveAllConfigs(configs); return; }
    var mMk = t.getAttribute('data-pick-model-select');
    if (mMk && t.value) {
      var mSl = t.getAttribute('data-slot');
      configs[mMk][mSl].model = t.value;
      var mInp = document.getElementById('api_' + mMk + '_' + mSl + '_model');
      if (mInp) mInp.value = t.value;
      updateCardSummary(mMk);
    }
  });

  root.addEventListener('click', function (e) {
    var tab = e.target.closest('.api-tab');
    if (tab) {
      activeTab = tab.getAttribute('data-api-tab');
      var isLogs = activeTab === 'logs';
      root.querySelectorAll('.api-tab').forEach(function (t) { t.classList.toggle('active', t === tab); });
      document.getElementById('apiBottomBar').classList.toggle('is-logs', isLogs);
      shellEl.classList.toggle('is-subtab', isLogs);
      document.getElementById('apiHeaderTitle').textContent = isLogs ? 'API调用日志' : 'API配置';
      document.getElementById('apiPanelConfig').classList.toggle('active', !isLogs);
      document.getElementById('apiPanelLogs').classList.toggle('active', isLogs);
      if (isLogs) renderLogsTab();
      return;
    }

    var copyBtn = e.target.closest('[data-copy-log]');
    if (copyBtn) {
      var logItem = loadLogs()[parseInt(copyBtn.getAttribute('data-copy-log'), 10)];
      if (logItem) {
        var copyTxt = '[' + logItem.module + ' · ' + (logItem.ok ? '成功' : '失败') + ' · ' + logItem.time + ']\n' +
          (logItem.source ? ('来源：' + logItem.source + '\n') : '') +
          '原报错：' + logItem.raw +
          (logItem.plain ? ('\n大白话：' + logItem.plain) : '') +
          (logItem.howTo ? ('\n怎么办：' + logItem.howTo) : '');
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(copyTxt);
        var span = copyBtn.querySelector('span');
        if (span) { span.textContent = '已复制'; setTimeout(function () { span.textContent = '复制'; }, 1200); }
      }
      return;
    }

    var filterBtn = e.target.closest('[data-filter-model]');
    if (filterBtn) {
      var fm = filterBtn.getAttribute('data-filter-model');
      var fs = filterBtn.getAttribute('data-slot');
      var cache = pulledModelsCache[fm + '_' + fs];
      if (cache) {
        cache.filter = filterBtn.getAttribute('data-series');
        var box = document.getElementById('api_' + fm + '_' + fs + '_chips');
        var mInp = document.getElementById('api_' + fm + '_' + fs + '_model');
        if (box) box.innerHTML = renderPulledModelPickerHtml(fm, fs, mInp ? mInp.value : '');
      }
      return;
    }

    /* 单模块独立方案：另存 / 覆盖 / 启用 / 删除 */
    var addMp = e.target.closest('[data-add-mod-preset]');
    if (addMp) {
      var mk1 = addMp.getAttribute('data-add-mod-preset');
      syncInputsToState(mk1);
      var nameInp = document.getElementById('apiModPresetName_' + mk1);
      var pName = nameInp ? nameInp.value.trim() : '';
      var cur = configs[mk1];
      if (!cur.primary.url && !cur.primary.key) {
        var wEl = document.getElementById('api_msg_' + mk1);
        if (wEl) { wEl.className = 'api-test-msg show err'; wEl.textContent = '请先填写地址或 Key 再保存方案'; }
        return;
      }
      if (!pName) {
        pName = getProviderObj(mk1, cur.primary.type).label + (cur.primary.model ? ' · ' + cur.primary.model : '');
      }
      var allMp = loadModPresets();
      var nid = 'mp_' + Date.now();
      allMp[mk1].unshift({ id: nid, name: pName, data: JSON.parse(JSON.stringify(cur)) });
      saveModPresets(allMp);
      configs[mk1]._activePresetId = nid;
      saveAllConfigs(configs);
      refreshCard(mk1, true);
      var okEl = document.getElementById('api_msg_' + mk1);
      if (okEl) { okEl.className = 'api-test-msg show ok'; okEl.textContent = '已保存方案「' + pName + '」'; }
      return;
    }

    var updMp = e.target.closest('[data-upd-mod-preset]');
    if (updMp) {
      var mk2 = updMp.getAttribute('data-upd-mod-preset');
      var pid2 = updMp.getAttribute('data-pid');
      syncInputsToState(mk2);
      var allMp2 = loadModPresets();
      var target2 = allMp2[mk2].find(function (x) { return x.id === pid2; });
      if (target2) {
        target2.data = JSON.parse(JSON.stringify(configs[mk2]));
        saveModPresets(allMp2);
        configs[mk2]._activePresetId = pid2;
        saveAllConfigs(configs);
        refreshCard(mk2, true);
        var uMsg = document.getElementById('api_msg_' + mk2);
        if (uMsg) { uMsg.className = 'api-test-msg show ok'; uMsg.textContent = '已用当前配置覆盖「' + target2.name + '」'; }
      }
      return;
    }

    var useMp = e.target.closest('[data-use-mod-preset]');
    if (useMp) {
      var mk3 = useMp.getAttribute('data-use-mod-preset');
      var pid3 = useMp.getAttribute('data-pid');
      var hit3 = (loadModPresets()[mk3] || []).find(function (x) { return x.id === pid3; });
      if (hit3 && hit3.data) {
        configs[mk3] = normalizeModuleData(mk3, hit3.data);
        configs[mk3]._activePresetId = hit3.id;
        saveAllConfigs(configs);
        refreshCard(mk3, true);
        var mMsg3 = document.getElementById('api_msg_' + mk3);
        if (mMsg3) { mMsg3.className = 'api-test-msg show ok'; mMsg3.textContent = '已启用方案「' + hit3.name + '」'; }
      }
      return;
    }

    var delMp = e.target.closest('[data-del-mod-preset]');
    if (delMp) {
      e.stopPropagation();
      var mk4 = delMp.getAttribute('data-del-mod-preset');
      var pid4 = delMp.getAttribute('data-pid');
      var allMp4 = loadModPresets();
      allMp4[mk4] = allMp4[mk4].filter(function (x) { return x.id !== pid4; });
      saveModPresets(allMp4);
      if (configs[mk4]._activePresetId === pid4) configs[mk4]._activePresetId = '';
      saveAllConfigs(configs);
      refreshCard(mk4, true);
      return;
    }

    /* 打包配置组：保存 / 更新 / 启用 / 删除 */
    var delPresetBtn = e.target.closest('[data-del-preset]');
    if (delPresetBtn) {
      e.stopPropagation();
      var delId = delPresetBtn.getAttribute('data-del-preset');
      saveBundlePresets(loadBundlePresets().filter(function (p) { return p.id !== delId; }));
      if (configs._activeBundleId === delId) configs._activeBundleId = '';
      saveAllConfigs(configs);
      refreshCard('presets', true);
      return;
    }

    var updPresetBtn = e.target.closest('[data-upd-preset]');
    if (updPresetBtn) {
      syncAllOpenInputs();
      var uid = updPresetBtn.getAttribute('data-upd-preset');
      var bList = loadBundlePresets();
      var hitU = bList.find(function (p) { return p.id === uid; });
      if (hitU) {
        var newMods = {};
        MODULES.forEach(function (m) {
          var p = configs[m.key].primary;
          if ((p.url && p.url.trim()) || (p.key && p.key.trim())) newMods[m.key] = JSON.parse(JSON.stringify(configs[m.key]));
        });
        if (Object.keys(newMods).length) {
          hitU.modules = newMods;
          saveBundlePresets(bList);
          configs._activeBundleId = hitU.id;
          saveAllConfigs(configs);
          refreshCard('presets', true);
          var msgU = document.getElementById('api_msg_presets');
          if (msgU) { msgU.className = 'api-test-msg show ok'; msgU.textContent = '已更新配置组「' + hitU.name + '」'; }
        }
      }
      return;
    }

    var loadPresetBtn = e.target.closest('[data-load-preset]');
    if (loadPresetBtn) {
      var pid = loadPresetBtn.getAttribute('data-load-preset');
      var hit = loadBundlePresets().find(function (p) { return p.id === pid; });
      if (hit && hit.modules) {
        MODULES.forEach(function (m) {
          if (hit.modules[m.key]) configs[m.key] = normalizeModuleData(m.key, hit.modules[m.key]);
          refreshCard(m.key, true);
        });
        configs._activeBundleId = hit.id;
        saveAllConfigs(configs);
        refreshCard('presets', true);
        var msgEl = document.getElementById('api_msg_presets');
        if (msgEl) { msgEl.className = 'api-test-msg show ok'; msgEl.textContent = '已启用配置组「' + hit.name + '」'; }
      }
      return;
    }

    if (e.target.closest('#apiSavePresetBtn')) {
      syncAllOpenInputs();
      var bundleMods = {};
      MODULES.forEach(function (m) {
        var p = configs[m.key].primary;
        if ((p.url && p.url.trim()) || (p.key && p.key.trim())) bundleMods[m.key] = JSON.parse(JSON.stringify(configs[m.key]));
      });
      var nameEl = document.getElementById('apiBundleName');
      var pName = nameEl ? nameEl.value.trim() : '';
      if (!Object.keys(bundleMods).length) {
        var warnEl = document.getElementById('api_msg_presets');
        if (warnEl) { warnEl.className = 'api-test-msg show err'; warnEl.textContent = '请先在上面至少填写一个模型的地址或 Key'; }
        return;
      }
      if (!pName) {
        var firstK = Object.keys(bundleMods)[0];
        pName = getProviderObj(firstK, bundleMods[firstK].primary.type).label + (bundleMods[firstK].primary.model ? ' · ' + bundleMods[firstK].primary.model : '');
      }
      var presets = loadBundlePresets();
      var newId = 'b_' + Date.now();
      presets.unshift({ id: newId, name: pName, modules: bundleMods });
      saveBundlePresets(presets);
      configs._activeBundleId = newId;
      saveAllConfigs(configs);
      refreshCard('presets', true);
      var lMsg = document.getElementById('api_msg_presets');
      if (lMsg) { lMsg.className = 'api-test-msg show ok'; lMsg.textContent = '已保存配置组「' + pName + '」'; }
      return;
    }

    var head = e.target.closest('[data-toggle-card]');
    if (head) {
      var k = head.getAttribute('data-toggle-card');
      var cardEl = head.closest('.api-card');
      if (openCards[k]) {
        if (k !== 'presets') syncInputsToState(k);
        openCards[k] = false;
        if (cardEl) {
          cardEl.classList.remove('open');
          var bEl = cardEl.querySelector('.api-card-body');
          if (bEl) bEl.innerHTML = '';
        }
      } else {
        openCards[k] = true;
        if (cardEl) {
          cardEl.classList.add('open');
          refreshCard(k, true);
        }
      }
      return;
    }

    var typeBtn = e.target.closest('[data-pick-type]');
    if (typeBtn) {
      var mk = typeBtn.getAttribute('data-pick-type');
      configs[mk][typeBtn.getAttribute('data-slot')].type = typeBtn.getAttribute('data-val');
      configs._activeBundleId = '';
      refreshCard(mk);
      return;
    }

    var propBtn = e.target.closest('[data-pick-prop]');
    if (propBtn) {
      var pMk = propBtn.getAttribute('data-pick-prop');
      var pSl = propBtn.getAttribute('data-slot');
      var prop = propBtn.getAttribute('data-prop');
      var pVal = propBtn.getAttribute('data-val');
      syncInputsToState(pMk);
      configs[pMk][pSl][prop] = pVal;
      if (prop === 'mode') refreshCard(pMk, true);
      else if (propBtn.parentElement) {
        propBtn.parentElement.querySelectorAll('.api-seg-btn').forEach(function (b) { b.classList.toggle('active', b === propBtn); });
      }
      return;
    }

    var stSwitch = e.target.closest('[data-toggle-stream]');
    if (stSwitch) {
      configs.llm.stream = !configs.llm.stream;
      saveAllConfigs(configs);
      stSwitch.classList.toggle('on', configs.llm.stream);
      return;
    }

    var bkSwitch = e.target.closest('[data-toggle-backup]');
    if (bkSwitch) {
      var bMk = bkSwitch.getAttribute('data-toggle-backup');
      configs[bMk].backupEnabled = !configs[bMk].backupEnabled;
      bkSwitch.classList.toggle('on', configs[bMk].backupEnabled);
      var subSec = bkSwitch.closest('.api-card-body').querySelector('.api-sub-section');
      if (subSec) subSec.classList.toggle('open', configs[bMk].backupEnabled);
      updateCardSummary(bMk);
      return;
    }

    var rtSwitch = e.target.closest('[data-toggle-retry]');
    if (rtSwitch) {
      var rMk = rtSwitch.getAttribute('data-toggle-retry');
      configs[rMk].autoRetry = !configs[rMk].autoRetry;
      saveAllConfigs(configs);
      rtSwitch.classList.toggle('on', configs[rMk].autoRetry);
      return;
    }

    var eyeBtn = e.target.closest('[data-eye]');
    if (eyeBtn) {
      var inp = document.getElementById(eyeBtn.getAttribute('data-eye'));
      if (inp) inp.type = inp.type === 'password' ? 'text' : 'password';
      return;
    }

    var pullBtn = e.target.closest('[data-pull]');
    if (pullBtn) { pullModels(pullBtn.getAttribute('data-pull'), pullBtn.getAttribute('data-slot')); return; }

    var testBtn = e.target.closest('[data-test-mod]');
    if (testBtn) { testConnection(testBtn.getAttribute('data-test-mod')); return; }

    var quotaBtn = e.target.closest('[data-quota-mod]');
    if (quotaBtn) { checkQuota(quotaBtn.getAttribute('data-quota-mod')); return; }

    var saveBtn = e.target.closest('[data-save-mod]');
    if (saveBtn) {
      var sMk = saveBtn.getAttribute('data-save-mod');
      syncInputsToState(sMk);
      saveAllConfigs(configs);
      refreshCard(sMk, true);
      if (sMk === 'llm' && openCards.translate && configs.translate.primary.mode === 'reuse_llm') {
        refreshCard('translate', true);
      }
      var sMsg = document.getElementById('api_msg_' + sMk);
      if (sMsg) { sMsg.className = 'api-test-msg show ok'; sMsg.textContent = '配置已保存'; }
      return;
    }

    if (e.target.closest('#apiClearLogsBtn')) {
      localStorage.setItem(LOGS_KEY, '[]');
      renderLogsTab();
    }
  });
})();