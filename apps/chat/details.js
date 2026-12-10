/* =========================================================
   Chat 聊天详情页 (apps/chat-details.js)
   - 每个 Char 严格按 threadId 独立隔离，绝不串台或互相跟随
   - 修复：直连 PhoneChat.getCurrentThreadId()，解决点置顶/联系人进房错显上一个 Char 标题与设置
   - 修复：同步主页 .ct-row-name 备注、置顶时间戳刷新、资料页圆形头像
   ========================================================= */
(function () {
    const SETTINGS_KEY = 'chat_thread_settings_v1';
    const REAL_CTX_CACHE_KEY = 'phone_real_context_cache_v1';
    const THREADS_KEY = 'chat_threads_v1';
    const MSGS_PREFIX = 'chat_msgs_v1_';
    const PRESETS_LIST_KEY = 'phone_presets_list_v1';
    const PRESETS_ONLINE_KEY = 'phone_presets_active_online_v1';
    const API_CONFIG_KEY = 'phone_api_config_v2';
    const API_BUNDLES_KEY = 'phone_api_bundle_presets';
    const UPLOADED_FONTS_KEY = 'phone_chat_uploaded_fonts_v1';
    const SAVED_THEMES_KEY = 'phone_chat_saved_themes_v1';

    const ALL_LANGUAGES = [
        ['简体中文', '普通话 国语 中文 简中 zh-cn'], ['繁体中文', '正体中文 中文 繁中 港台 zh-tw zh-hk'],
        ['文言文', '古文 古汉语 古代中文'], ['粤语', '广东话 广府话 白话 香港粤语 cantonese yue'],
        ['沪语', '上海话 吴语 shanghainese'], ['吴语（苏州话）', '苏白 苏州话 吴语'],
        ['吴语（杭州话）', '杭州话 吴语'], ['吴语（宁波话）', '宁波话 吴语'],
        ['温州话', '瓯语 温州话 吴语'], ['四川话', '川渝话 成都话 西南官话'],
        ['重庆话', '渝语 川渝话 西南官话'], ['东北话', '东北官话 沈阳话 哈尔滨话'],
        ['北京话', '京片子 儿化音 北京官话'], ['天津话', '卫嘴子 天津方言'],
        ['山东话', '青岛话 济南话 胶辽官话'], ['河南话', '中原官话 郑州话'],
        ['陕西话', '关中话 西安话'], ['山西话', '晋语 太原话'],
        ['武汉话', '湖北话 楚语'], ['南京话', '江淮官话 南京方言'],
        ['长沙话', '湖南话 湘语'], ['南昌话', '江西话 赣语'],
        ['闽南语（台语）', '台语 福建话 泉漳话 厦门话 hokkien minnan'], ['潮汕话', '潮州话 汕头话 闽南语'],
        ['福州话', '闽东语 福建话'], ['莆仙话', '兴化话 莆田话'],
        ['海南话', '琼语 海南闽语'], ['客家话', '客语 梅州话 hakka'],
        ['徽语', '徽州话 安徽方言'], ['云南话', '昆明话 西南官话'],
        ['贵州话', '贵阳话 西南官话'], ['广西白话', '南宁白话 桂柳话'],
        ['甘肃话', '兰州话 西北方言'], ['青海话', '西宁话 西北方言'],
        ['新疆话', '乌鲁木齐话 兰银官话'], ['维吾尔语', '维语 uyghur'],
        ['藏语', '西藏话 tibetan'], ['蒙古语', '蒙语 mongolian'],
        ['壮语', '广西壮语 zhuang'], ['朝鲜语（延边）', '延边话 朝语'],
        ['英语', '英文 美式英语 english en'], ['英语（英式）', '英音 英国英语 british uk en-gb'],
        ['英语（美式）', '美音 美国英语 american us en-us'], ['英语（澳式）', '澳音 澳洲英语 australian'],
        ['日语', '日文 东京话 japanese ja jp'], ['日语（关西腔）', '大阪话 京都话 关西弁 kansai'],
        ['韩语', '韩文 首尔话 韩国语 korean ko kr'], ['韩语（釜山方言）', '庆尚道方言 釜山话 busan'],
        ['法语', '法文 french fr'], ['法语（魁北克）', '加拿大法语 quebec'],
        ['德语', '德文 german de'], ['德语（奥地利/瑞士）', '瑞士德语 奥地利德语'],
        ['西班牙语', '西语 spanish es'], ['西班牙语（拉美）', '墨西哥西语 拉丁美洲'],
        ['俄语', '俄文 russian ru'], ['意大利语', '意语 italian it'],
        ['葡萄牙语', '葡语 portuguese pt'], ['葡萄牙语（巴西）', '巴西葡语 pt-br'],
        ['泰语', '泰国话 thai th'], ['越南语', '越语 vietnamese vi'],
        ['阿拉伯语', '阿语 arabic ar'], ['印尼语', '印度尼西亚语 indonesian id'],
        ['马来语', '马来西亚语 malay ms'], ['菲律宾语', '他加禄语 tagalog filipino'],
        ['缅甸语', 'burmese myanmar'], ['高棉语', '柬埔寨语 khmer'],
        ['老挝语', '寮语 lao'], ['荷兰语', 'dutch nl'],
        ['土耳其语', 'turkish tr'], ['波兰语', 'polish pl'],
        ['瑞典语', 'swedish sv'], ['挪威语', 'norwegian no'],
        ['丹麦语', 'danish da'], ['芬兰语', 'finnish fi'],
        ['冰岛语', 'icelandic is'], ['希腊语', 'greek el'],
        ['捷克语', 'czech cs'], ['斯洛伐克语', 'slovak sk'],
        ['匈牙利语', 'hungarian hu'], ['罗马尼亚语', 'romanian ro'],
        ['保加利亚语', 'bulgarian bg'], ['乌克兰语', 'ukrainian uk'],
        ['白俄罗斯语', 'belarusian be'], ['塞尔维亚语', 'serbian sr'],
        ['克罗地亚语', 'croatian hr'], ['斯洛文尼亚语', 'slovenian sl'],
        ['立陶宛语', 'lithuanian lt'], ['拉脱维亚语', 'latvian lv'],
        ['爱沙尼亚语', 'estonian et'], ['爱尔兰语', 'irish ga'],
        ['苏格兰盖尔语', 'scottish gaelic'], ['威尔士语', 'welsh cy'],
        ['加泰罗尼亚语', 'catalan ca'], ['巴斯克语', 'basque eu'],
        ['加利西亚语', 'galician gl'], ['阿尔巴尼亚语', 'albanian sq'],
        ['马耳他语', 'maltese mt'], ['印地语', '印度语 hindi hi'],
        ['乌尔都语', '巴基斯坦语 urdu ur'], ['孟加拉语', 'bengali bn'],
        ['泰米尔语', 'tamil ta'], ['泰卢固语', 'telugu te'],
        ['旁遮普语', 'punjabi pa'], ['尼泊尔语', 'nepali ne'],
        ['僧伽罗语', '斯里兰卡语 sinhala'], ['波斯语', '伊朗语 persian farsi fa'],
        ['希伯来语', '以色列语 hebrew he'], ['哈萨克语', 'kazakh kk'],
        ['乌兹别克语', 'uzbek uz'], ['格鲁吉亚语', 'georgian ka'],
        ['亚美尼亚语', 'armenian hy'], ['阿塞拜疆语', 'azerbaijani az'],
        ['斯瓦希里语', 'swahili sw'], ['阿姆哈拉语', '埃塞俄比亚语 amharic'],
        ['南非荷兰语', 'afrikaans af'], ['豪萨语', 'hausa'],
        ['约鲁巴语', 'yoruba'], ['拉丁语', '拉丁文 latin la'],
        ['古希腊语', 'ancient greek'], ['梵语', 'sanskrit'],
        ['世界语', 'esperanto eo'], ['毛利语', 'maori'], ['夏威夷语', 'hawaiian']
    ].map(([name, alias]) => ({ name, alias }));

    const VOICE_PROVIDERS = [
        { id: 'minimax', label: 'MiniMax', cnUrl: 'https://api.minimax.chat/v1/t2a_v2', intlUrl: 'https://api.minimax.io/v1/t2a_v2', defaultModel: 'speech-02-hd', fallbackModels: ['speech-02-hd', 'speech-02-turbo', 'speech-2.6-hd', 'speech-2.6-turbo', 'speech-01-hd', 'speech-01-turbo'], needGroupId: true, voicePlaceholder: '音色 ID（如 male-qn-qingse）' },
        { id: 'elevenlabs', label: 'ElevenLabs', defaultUrl: 'https://api.elevenlabs.io/v1/text-to-speech/{voice_id}', modelsUrl: 'https://api.elevenlabs.io/v1/models', defaultModel: 'eleven_multilingual_v2', fallbackModels: ['eleven_multilingual_v2', 'eleven_flash_v2_5', 'eleven_turbo_v2_5', 'eleven_v3'], needGroupId: false, voicePlaceholder: 'Voice ID' },
        { id: 'fish', label: 'Fish Audio', defaultUrl: 'https://api.fish.audio/v1/tts', defaultModel: 's2-pro', fallbackModels: ['s2-pro', 'speech-1.6', 'speech-1.5'], needGroupId: false, voicePlaceholder: 'Reference ID / 音色 ID' },
        { id: 'openai', label: 'OpenAI', defaultUrl: 'https://api.openai.com/v1/audio/speech', modelsUrl: 'https://api.openai.com/v1/models', defaultModel: 'gpt-4o-mini-tts', fallbackModels: ['gpt-4o-mini-tts', 'tts-1', 'tts-1-hd'], needGroupId: false, voicePlaceholder: '音色名（如 coral / nova / alloy）' },
        { id: 'siliconflow', label: '硅基流动', defaultUrl: 'https://api.siliconflow.cn/v1/audio/speech', modelsUrl: 'https://api.siliconflow.cn/v1/models?type=audio&sub_type=text-to-speech', defaultModel: 'FunAudioLLM/CosyVoice2-0.5B', fallbackModels: ['FunAudioLLM/CosyVoice2-0.5B', 'IndexTeam/IndexTTS-2', 'fishaudio/fish-speech-1.5'], needGroupId: false, voicePlaceholder: '音色 URI 或系统音色名' },
        { id: 'custom', label: '第三方', defaultUrl: '', defaultModel: '', fallbackModels: [], needGroupId: false, voicePlaceholder: '音色 ID / 名称' }
    ];

    let currentThreadId = null, lastAppliedRoomTid = null, overlayEl = null, rootPageEl = null, subPages = {}, pageStack = [];
    let toastEl = null, toastTimer = null, activeInputEl = null, blurResetTimer = null;
    const customAvatarCache = new Map(), avatarFrameCache = new Map(), bubbleImgCache = new Map(), loadedFontFamilies = new Set();
    let mainSearchQuery = '', searchKeyword = '', selectedDateStr = '';
    let calYear = new Date().getFullYear(), calMonth = new Date().getMonth();

    const SVG_BACK = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>`;
    const SVG_CHEVRON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>`;
    const SVG_SEARCH = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.35-4.35"/></svg>`;
    const SVG_CLEAR = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>`;
    const SVG_CHECK = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>`;
    const SVG_MORE = `<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>`;
    const SVG_GROUP = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`;
    const SVG_MUTE_BELL = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.4 5.2a1.6 1.6 0 0 1 3.2 0"/><path d="M8.9 6.3A5.6 5.6 0 0 1 17.6 11v2.9c0 1.4.6 2.6 1.6 3.4H4.8c1-.8 1.6-2 1.6-3.4v-2.6"/><path d="M10.2 17.5a1.8 1.8 0 0 0 3.6 0"/><line x1="4.2" y1="4.2" x2="19.8" y2="19.8"/></svg>`;

    function openNativeFilePicker(accept, onFile) {
        const input = document.createElement('input');
        input.type = 'file';
        if (accept) input.accept = accept;
        input.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0;';
        document.body.appendChild(input);
        let done = false;
        const cleanup = () => { if (done) return; done = true; setTimeout(() => { if (input.parentNode) input.parentNode.removeChild(input); }, 300); };
        input.addEventListener('change', () => {
            const file = input.files && input.files[0];
            cleanup();
            if (file && typeof onFile === 'function') onFile(file);
        });
        input.addEventListener('cancel', cleanup);
        input.click();
    }

    async function getActiveMeAvatarUrl() {
        try {
            if (window.PhoneChatMe && typeof window.PhoneChatMe.getActiveAvatarDataUrl === 'function') {
                const url = await Promise.resolve(window.PhoneChatMe.getActiveAvatarDataUrl());
                if (url) return url;
            }
        } catch (e) {}
        const domImg = document.querySelector('#ctRoomMessages .ct-msg-row.me .ct-msg-avatar img');
        return (domImg && domImg.getAttribute('src')) || '';
    }

    function isCtdInput(el) {
        if (!el || (el.tagName !== 'INPUT' && el.tagName !== 'TEXTAREA')) return false;
        if (el.type === 'color' || el.type === 'range' || el.type === 'file') return false;
        return Boolean(el.closest('#ctDetailsOverlay, .ctd-sheet-backdrop, .ctd-modal-backdrop'));
    }
    function syncViewportForKeyboard() {
        const vv = window.visualViewport, h = vv ? vv.height : window.innerHeight;
        const isKb = vv ? (window.innerHeight - vv.height > 90) : false;
        if (activeInputEl && isKb) {
            window.scrollTo(0, 0);
            if (overlayEl && overlayEl.classList.contains('open')) { overlayEl.style.top = '0px'; overlayEl.style.bottom = 'auto'; overlayEl.style.height = h + 'px'; }
            document.querySelectorAll('.ctd-sheet-backdrop.open, .ctd-modal-backdrop.open').forEach(el => { el.style.top = '0px'; el.style.height = h + 'px'; });
            ensureInputVisibleInScroll(activeInputEl);
        } else if (!activeInputEl) resetViewportContainers();
    }
    function resetViewportContainers() {
        if (overlayEl) { overlayEl.style.top = ''; overlayEl.style.bottom = ''; overlayEl.style.height = ''; }
        document.querySelectorAll('.ctd-sheet-backdrop, .ctd-modal-backdrop').forEach(el => { el.style.top = ''; el.style.height = ''; });
        window.scrollTo(0, 0);
    }
    function ensureInputVisibleInScroll(inputEl) {
        if (!inputEl) return;
        const scrollEl = inputEl.closest('.ctd-scroll');
        if (!scrollEl) return;
        requestAnimationFrame(() => {
            const cr = scrollEl.getBoundingClientRect(), ir = inputEl.getBoundingClientRect();
            if (ir.bottom > cr.bottom - 24 || ir.top < cr.top + 24) {
                const top = scrollEl.scrollTop + (ir.top - cr.top) - Math.max(24, (cr.height - ir.height) * 0.35);
                scrollEl.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
            }
        });
    }
    function setupKeyboardViewportFix() {
        document.addEventListener('focusin', (e) => {
            if (!isCtdInput(e.target)) return;
            clearTimeout(blurResetTimer);
            activeInputEl = e.target;
            setTimeout(() => { syncViewportForKeyboard(); ensureInputVisibleInScroll(activeInputEl); }, 80);
            setTimeout(() => { syncViewportForKeyboard(); ensureInputVisibleInScroll(activeInputEl); }, 300);
        });
        document.addEventListener('focusout', (e) => {
            if (!isCtdInput(e.target)) return;
            clearTimeout(blurResetTimer);
            blurResetTimer = setTimeout(() => { if (!isCtdInput(document.activeElement)) { activeInputEl = null; resetViewportContainers(); } }, 140);
        });
        if (window.visualViewport) {
            window.visualViewport.addEventListener('resize', syncViewportForKeyboard);
            window.visualViewport.addEventListener('scroll', () => { if (activeInputEl) { window.scrollTo(0, 0); syncViewportForKeyboard(); } });
        }
    }

    function loadJSON(key, fallback) { try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; } catch (e) { return fallback; } }
    function saveJSON(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {} }
    function escapeHtml(str) { return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
    function bindPressed(el) {
        if (!el || el.dataset.ctdPressedBound) return;
        el.dataset.ctdPressedBound = '1';
        let sx = 0, sy = 0;
        el.addEventListener('touchstart', (e) => { if (e.touches && e.touches[0]) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; } el.classList.add('is-pressed'); }, { passive: true });
        el.addEventListener('touchmove', (e) => { if (e.touches && e.touches[0] && Math.hypot(e.touches[0].clientX - sx, e.touches[0].clientY - sy) > 10) el.classList.remove('is-pressed'); }, { passive: true });
        el.addEventListener('touchend', () => el.classList.remove('is-pressed'), { passive: true });
        el.addEventListener('touchcancel', () => el.classList.remove('is-pressed'), { passive: true });
    }
    function bindAllPressed(root) {
        if (!root) return;
        root.querySelectorAll('.ctd-back-btn, .ctd-top-action-btn, .ctd-icon-more-btn, .ctd-mini-reset, .ctd-profile-card, .ctd-row:not(.ctd-row-static), .ctd-theme-card, .ctd-switch, .ctd-cal-nav-btn, .ctd-cal-day.has-msg, .ctd-date-pill-clear, .ctd-msg-item, .ctd-sheet-btn, .ctd-modal-btn, .ctd-primary-btn, .ctd-provider-pill, .ctd-region-btn, .ctd-fetch-btn').forEach(bindPressed);
    }
    function showToast(msg) {
        if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'ctd-toast'; document.body.appendChild(toastEl); }
        toastEl.textContent = msg; toastEl.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
    }
    function getAllSettings() { return loadJSON(SETTINGS_KEY, {}); }
    function getThreadSettings(threadId) {
        if (!threadId) return {};
        const all = getAllSettings();
        const raw = all[threadId] || {};
        const skin = raw.uiThemeSkin === 'wechat' ? 'wechat' : 'default';
        const defaultShape = skin === 'wechat' ? 'squircle' : 'circle';
        return Object.assign({
            remark: '', hasCustomAvatar: false, pinned: false, pinnedAt: 0, muted: false,
            realTime: false, realWeather: false, realLocation: false, apiBundleId: '',
            cotShow: false, cotCustom: '', presetId: '', loreOverride: false, loreIds: [],
            autoTranslate: false, translateMode: 'bundled', charOutputLang: '跟随预设', charSecondLang: '无', translateLang: '简体中文',
            voiceEnabled: false, voiceAutoPlay: false, voiceEmotionTag: false, voiceProvider: 'minimax',
            voiceMinimaxRegion: 'cn', voiceApiUrl: 'https://api.minimax.chat/v1/t2a_v2', voiceApiKey: '',
            voiceGroupId: '', voiceModel: 'speech-02-hd', voiceVoiceId: '', voiceSpeed: '1.0',
            voiceLoreOverride: false, voiceLoreIds: [],
            uiThemeSkin: 'default',
            uiShowAvatar: true, uiAvatarShape: defaultShape, uiAvatarSize: 40, uiHasAvatarFrame: false,
            uiBubbleScale: 100, uiBubbleFontOther: '', uiBubbleFontMe: '', uiBubbleFontSize: 0,
            uiBubbleBgOther: '', uiBubbleTextOther: '', uiBubbleBgMe: '', uiBubbleTextMe: '',
            uiHasBubbleImg: false, uiActiveThemeId: '',
            stickerAssocSearch: false, stickerPackIds: [], stickerCharRead: false, stickerVision: false, stickerAllowSteal: false,
            memoryContextLimit: 30, memoryAutoSummary: false, memoryAutoEvery: 30, blocked: false, hasBg: false
        }, raw);
    }
    function updateThreadSettings(threadId, patch) {
        if (!threadId) return {};
        const all = getAllSettings();
        const next = Object.assign(getThreadSettings(threadId), patch);
        all[threadId] = next;
        saveJSON(SETTINGS_KEY, all);
        return next;
    }
    function hasCustomThemeOverrides(s) {
        if (!s) return false;
        const baseShape = s.uiThemeSkin === 'wechat' ? 'squircle' : 'circle';
        return (s.uiAvatarShape || baseShape) !== baseShape ||
            (Number(s.uiAvatarSize) || 40) !== 40 ||
            Boolean(s.uiHasAvatarFrame) ||
            (Number(s.uiBubbleScale) || 100) !== 100 ||
            Boolean(s.uiBubbleFontOther) ||
            Boolean(s.uiBubbleFontMe) ||
            Number(s.uiBubbleFontSize) > 0 ||
            Boolean(s.uiBubbleBgOther) ||
            Boolean(s.uiBubbleTextOther) ||
            Boolean(s.uiBubbleBgMe) ||
            Boolean(s.uiBubbleTextMe) ||
            Boolean(s.uiHasBubbleImg);
    }
    function isRoomCurrentlyOpen() {
        const rv = document.getElementById('ctRoomView');
        if (!rv) return false;
        return rv.classList.contains('open') || rv.classList.contains('active') || rv.style.display === 'flex' || rv.style.display === 'block';
    }
    function clearRoomSkinClass() {
        document.body.classList.remove('ct-skin-default', 'ct-skin-wechat');
        const rv = document.getElementById('ctRoomView');
        if (rv) delete rv.dataset.chatSkin;
    }
    function syncRoomSkinClass(threadId) {
        const rv = document.getElementById('ctRoomView');
        if (!rv || !isRoomCurrentlyOpen()) { clearRoomSkinClass(); return; }
        const tid = threadId || resolveActiveThreadId();
        const s = tid ? getThreadSettings(tid) : { uiThemeSkin: 'default' };
        const skin = s.uiThemeSkin === 'wechat' ? 'wechat' : 'default';
        document.body.classList.toggle('ct-skin-default', skin === 'default');
        document.body.classList.toggle('ct-skin-wechat', skin === 'wechat');
        rv.dataset.chatSkin = skin;
    }
    function getProviderMeta(id) { return VOICE_PROVIDERS.find(p => p.id === id) || VOICE_PROVIDERS[0]; }
    function getThreads() {
        try { if (window.PhoneChat && typeof window.PhoneChat.getThreads === 'function') return window.PhoneChat.getThreads() || []; } catch (e) {}
        return loadJSON(THREADS_KEY, []);
    }
    function getThreadById(threadId) { return getThreads().find(t => t.id === threadId) || null; }
    function getArchiveChars() {
        try { if (window.PhoneArchive && typeof window.PhoneArchive.getChars === 'function') return window.PhoneArchive.getChars() || []; } catch (e) {}
        return [];
    }
    function getCharById(charId) { return getArchiveChars().find(c => c.id === charId) || null; }
    function getArchiveCharAvatar(charObj) {
        if (!charObj) return '';
        try { if (window.PhoneArchive && typeof window.PhoneArchive.getCharAvatar === 'function') return window.PhoneArchive.getCharAvatar(charObj.id) || charObj.avatar || ''; } catch (e) {}
        return charObj.avatar || '';
    }
    async function loadDBAsset(key, cacheMap) {
        if (!key) return '';
        if (cacheMap && cacheMap.has(key)) return cacheMap.get(key);
        if (!window.PhoneDB || typeof window.PhoneDB.get !== 'function') return '';
        try { const val = await window.PhoneDB.get(key); if (cacheMap) cacheMap.set(key, val || ''); return val || ''; } catch (e) { return ''; }
    }
    function getDisplayName(thread, settings) {
        if (settings && settings.remark) return settings.remark;
        if (thread && thread.name) return thread.name;
        const c = thread && thread.charId ? getCharById(thread.charId) : null;
        return (c && (c.name || c.nickname)) || '未命名';
    }
    function getThreadMessages(threadId) { const msgs = loadJSON(MSGS_PREFIX + threadId, []); return Array.isArray(msgs) ? msgs : []; }

    function getSavedThemes() { const list = loadJSON(SAVED_THEMES_KEY, []); return Array.isArray(list) ? list : []; }
    function saveThemesList(list) { saveJSON(SAVED_THEMES_KEY, list); }
    function buildThemeSummary(t) {
        const parts = [t.uiThemeSkin === 'wechat' ? '微信底座' : '默认底座'];
        if (t.uiBubbleBgOther || t.uiBubbleBgMe) parts.push('自定义配色');
        if (t.hasFrame) parts.push('头像框');
        if (t.hasBubbleImg) parts.push('气泡图');
        return parts.join(' · ');
    }
    async function saveCurrentAsTheme(name) {
        if (!currentThreadId) return;
        const s = getThreadSettings(currentThreadId);
        const themeId = 'theme_' + Date.now();
        const frameUrl = s.uiHasAvatarFrame ? await loadDBAsset('chat_avatar_frame_' + currentThreadId, avatarFrameCache) : '';
        const bubbleUrl = s.uiHasBubbleImg ? await loadDBAsset('chat_bubble_img_' + currentThreadId, bubbleImgCache) : '';
        if (window.PhoneDB && typeof window.PhoneDB.set === 'function') {
            if (frameUrl) await window.PhoneDB.set('chat_theme_frame_' + themeId, frameUrl);
            if (bubbleUrl) await window.PhoneDB.set('chat_theme_bubble_' + themeId, bubbleUrl);
        }
        const item = {
            id: themeId, name: name || '未命名主题', createdAt: Date.now(),
            uiThemeSkin: s.uiThemeSkin === 'wechat' ? 'wechat' : 'default',
            uiAvatarShape: s.uiAvatarShape || (s.uiThemeSkin === 'wechat' ? 'squircle' : 'circle'), uiAvatarSize: Number(s.uiAvatarSize) || 40,
            uiBubbleScale: Number(s.uiBubbleScale) || 100, uiBubbleFontOther: s.uiBubbleFontOther || '',
            uiBubbleFontMe: s.uiBubbleFontMe || '', uiBubbleFontSize: Number(s.uiBubbleFontSize) || 0,
            uiBubbleBgOther: s.uiBubbleBgOther || '', uiBubbleTextOther: s.uiBubbleTextOther || '',
            uiBubbleBgMe: s.uiBubbleBgMe || '', uiBubbleTextMe: s.uiBubbleTextMe || '',
            hasFrame: Boolean(frameUrl), hasBubbleImg: Boolean(bubbleUrl)
        };
        const list = getSavedThemes(); list.unshift(item); saveThemesList(list);
        updateThreadSettings(currentThreadId, { uiActiveThemeId: themeId });
        renderThemeSubView();
        showToast(`已保存主题「${item.name}」`);
    }
    async function applySavedTheme(theme) {
        if (!currentThreadId || !theme) return;
        const frameKey = 'chat_avatar_frame_' + currentThreadId, bubbleKey = 'chat_bubble_img_' + currentThreadId;
        if (window.PhoneDB && typeof window.PhoneDB.get === 'function') {
            if (theme.hasFrame) {
                const fData = await window.PhoneDB.get('chat_theme_frame_' + theme.id);
                if (fData) { await window.PhoneDB.set(frameKey, fData); avatarFrameCache.set(frameKey, fData); }
            } else { await window.PhoneDB.del(frameKey); avatarFrameCache.delete(frameKey); }
            if (theme.hasBubbleImg) {
                const bData = await window.PhoneDB.get('chat_theme_bubble_' + theme.id);
                if (bData) { await window.PhoneDB.set(bubbleKey, bData); bubbleImgCache.set(bubbleKey, bData); }
            } else { await window.PhoneDB.del(bubbleKey); bubbleImgCache.delete(bubbleKey); }
        }
        const skin = theme.uiThemeSkin === 'wechat' ? 'wechat' : 'default';
        updateThreadSettings(currentThreadId, {
            uiThemeSkin: skin,
            uiAvatarShape: theme.uiAvatarShape || (skin === 'wechat' ? 'squircle' : 'circle'), uiAvatarSize: Number(theme.uiAvatarSize) || 40,
            uiHasAvatarFrame: Boolean(theme.hasFrame), uiBubbleScale: Number(theme.uiBubbleScale) || 100,
            uiBubbleFontOther: theme.uiBubbleFontOther || '', uiBubbleFontMe: theme.uiBubbleFontMe || '',
            uiBubbleFontSize: Number(theme.uiBubbleFontSize) || 0, uiBubbleBgOther: theme.uiBubbleBgOther || '',
            uiBubbleTextOther: theme.uiBubbleTextOther || '', uiBubbleBgMe: theme.uiBubbleBgMe || '',
            uiBubbleTextMe: theme.uiBubbleTextMe || '', uiHasBubbleImg: Boolean(theme.hasBubbleImg), uiActiveThemeId: theme.id
        });
        await applyRoomThemeStyle(currentThreadId);
        renderThemeSubView();
        showToast(`已应用主题「${theme.name}」`);
    }
    async function applyBuiltinSkin(skin) {
        if (!currentThreadId) return;
        const targetSkin = skin === 'wechat' ? 'wechat' : 'default';
        const frameKey = 'chat_avatar_frame_' + currentThreadId, bubbleKey = 'chat_bubble_img_' + currentThreadId;
        if (window.PhoneDB && typeof window.PhoneDB.del === 'function') { await window.PhoneDB.del(frameKey); await window.PhoneDB.del(bubbleKey); }
        avatarFrameCache.delete(frameKey); bubbleImgCache.delete(bubbleKey);
        updateThreadSettings(currentThreadId, {
            uiThemeSkin: targetSkin,
            uiAvatarShape: targetSkin === 'wechat' ? 'squircle' : 'circle', uiAvatarSize: 40, uiHasAvatarFrame: false, uiBubbleScale: 100,
            uiBubbleFontOther: '', uiBubbleFontMe: '', uiBubbleFontSize: 0,
            uiBubbleBgOther: '', uiBubbleTextOther: '', uiBubbleBgMe: '', uiBubbleTextMe: '',
            uiHasBubbleImg: false, uiActiveThemeId: ''
        });
        await applyRoomThemeStyle(currentThreadId);
        renderThemeSubView();
        showToast(targetSkin === 'wechat' ? '已切换为微信主题' : '已切换为默认主题');
    }
    async function exportSavedThemeJson(theme) {
        let frameDataUrl = '', bubbleDataUrl = '';
        if (window.PhoneDB && typeof window.PhoneDB.get === 'function') {
            if (theme.hasFrame) frameDataUrl = (await window.PhoneDB.get('chat_theme_frame_' + theme.id)) || '';
            if (theme.hasBubbleImg) bubbleDataUrl = (await window.PhoneDB.get('chat_theme_bubble_' + theme.id)) || '';
        }
        const payload = Object.assign({ version: 1 }, theme, { frameDataUrl, bubbleDataUrl });
        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob), a = document.createElement('a');
        a.href = url; a.download = `theme_${theme.name || 'chat'}.json`;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showToast('已导出主题配置');
    }

    function getUploadedFonts() { const list = loadJSON(UPLOADED_FONTS_KEY, []); return Array.isArray(list) ? list : []; }
    function getAppearanceFonts() {
        const result = [], seen = new Set(), uploadedSet = new Set(getUploadedFonts().map(f => f.family));
        try {
            if (document.fonts && typeof document.fonts.forEach === 'function') {
                document.fonts.forEach(ff => {
                    const fam = (ff.family || '').replace(/^['"]|['"]$/g, '').trim();
                    if (!fam || fam.startsWith('CtdFont_') || uploadedSet.has(fam) || seen.has(fam)) return;
                    seen.add(fam); result.push({ name: fam, family: fam, source: 'appearance' });
                });
            }
        } catch (e) {}
        return result;
    }
    async function ensureFontFaceLoaded(fontItem) {
        if (!fontItem || !fontItem.family || loadedFontFamilies.has(fontItem.family)) return;
        if (!window.PhoneDB || typeof window.PhoneDB.get !== 'function') return;
        try {
            const dataUrl = await window.PhoneDB.get('chat_uploaded_font_' + fontItem.id);
            if (!dataUrl) return;
            const style = document.createElement('style');
            style.textContent = `@font-face { font-family: "${fontItem.family}"; src: url("${dataUrl}"); font-display: swap; }`;
            document.head.appendChild(style);
            loadedFontFamilies.add(fontItem.family);
        } catch (e) {}
    }
    async function loadAllUploadedFonts() { for (const item of getUploadedFonts()) await ensureFontFaceLoaded(item); }
    function getFontLabel(val) {
        if (!val) return '跟随全局';
        const up = getUploadedFonts().find(f => f.family === val);
        if (up) return up.name;
        const ap = getAppearanceFonts().find(f => f.family === val);
        return ap ? ap.name : val;
    }
    function uploadCustomFontFile(onUploaded) {
        openNativeFilePicker('.ttf,.otf,.woff,.woff2,font/ttf,font/otf,font/woff,font/woff2', (file) => {
            const reader = new FileReader();
            reader.onload = async () => {
                const dataUrl = reader.result;
                if (!dataUrl) return;
                const cleanName = file.name.replace(/\.[^.]+$/, '').slice(0, 24) || '自定义字体';
                const id = 'uf_' + Date.now(), family = 'CtdFont_' + id;
                if (window.PhoneDB && typeof window.PhoneDB.set === 'function') await window.PhoneDB.set('chat_uploaded_font_' + id, dataUrl);
                const list = getUploadedFonts(), item = { id, name: cleanName, family };
                list.unshift(item); saveJSON(UPLOADED_FONTS_KEY, list);
                await ensureFontFaceLoaded(item);
                showToast(`已上传字体「${cleanName}」`);
                if (typeof onUploaded === 'function') onUploaded(item);
            };
            reader.readAsDataURL(file);
        });
    }
    async function deleteUploadedFont(fontItem) {
        if (!fontItem || !fontItem.id) return;
        if (window.PhoneDB && typeof window.PhoneDB.del === 'function') await window.PhoneDB.del('chat_uploaded_font_' + fontItem.id);
        saveJSON(UPLOADED_FONTS_KEY, getUploadedFonts().filter(f => f.id !== fontItem.id));
        const cur = getThreadSettings(currentThreadId), patch = {};
        if (cur.uiBubbleFontOther === fontItem.family) patch.uiBubbleFontOther = '';
        if (cur.uiBubbleFontMe === fontItem.family) patch.uiBubbleFontMe = '';
        if (Object.keys(patch).length) { updateThreadSettings(currentThreadId, patch); await applyRoomThemeStyle(currentThreadId); }
        renderThemeSubView();
        showToast(`已删除字体「${fontItem.name}」`);
    }

    function getAvailableStickerPacks() {
        const candidates = [];
        try {
            for (let i = 0; i < localStorage.length; i++) {
                const k = localStorage.key(i);
                if (!k || (!k.includes('sticker') && !k.includes('emoji') && !k.includes('meme'))) continue;
                const parsed = loadJSON(k, null);
                if (Array.isArray(parsed) && parsed.length && parsed[0] && (parsed[0].name || parsed[0].title)) candidates.push(...parsed);
            }
        } catch (e) {}
        const seen = new Set();
        return candidates.filter(p => p && (p.id || p.name) && !seen.has(p.id || p.name) && seen.add(p.id || p.name));
    }

    async function applyRoomThemeStyle(threadId) {
        const tid = threadId || resolveActiveThreadId();
        let styleEl = document.getElementById('ctdRoomThemeStyle');
        if (!tid) { if (styleEl) styleEl.textContent = ''; clearRoomSkinClass(); return; }
        syncRoomSkinClass(tid);
        await loadAllUploadedFonts();
        const s = getThreadSettings(tid);
        if (!styleEl) { styleEl = document.createElement('style'); styleEl.id = 'ctdRoomThemeStyle'; document.head.appendChild(styleEl); }

        const isWechat = s.uiThemeSkin === 'wechat';
        const avSize = Number(s.uiAvatarSize) || 40;
        const avRadius = (s.uiAvatarShape || (isWechat ? 'squircle' : 'circle')) === 'circle' ? '50%' : '5px';
        const scale = (Number(s.uiBubbleScale) || 100) / 100;
        const padV = Math.round(9 * scale), padH = Math.round(12 * scale), minH = Math.round(40 * scale);
        const tailTop = Math.max(10, Math.round(minH / 2 - 5));
        const maxW = Math.min(84, Math.max(58, Math.round(70 * scale)));
        const fontSizeRule = s.uiBubbleFontSize > 0 ? `font-size: ${s.uiBubbleFontSize}px !important;` : '';
        const fontOtherRule = s.uiBubbleFontOther ? `font-family: "${s.uiBubbleFontOther}", sans-serif !important;` : '';
        const fontMeRule = s.uiBubbleFontMe ? `font-family: "${s.uiBubbleFontMe}", sans-serif !important;` : '';
        const frameUrl = s.uiHasAvatarFrame ? await loadDBAsset('chat_avatar_frame_' + tid, avatarFrameCache) : '';
        const bubbleImgUrl = s.uiHasBubbleImg ? await loadDBAsset('chat_bubble_img_' + tid, bubbleImgCache) : '';

        let css = '';
        if (!s.uiShowAvatar) {
            css += `#app-chat #ctRoomMessages .ct-msg-avatar { display: none !important; }\n`;
            css += `#app-chat #ctRoomMessages .ct-msg-quote, #app-chat #ctRoomMessages .ct-msg-subcard { margin-left: 0 !important; margin-right: 0 !important; }\n`;
            css += `#app-chat #ctRoomMessages .ct-msg-bubble::before, #app-chat #ctRoomMessages .ct-msg-bubble::after { display: none !important; content: none !important; border: none !important; }\n`;
        } else {
            css += `#app-chat #ctRoomMessages .ct-msg-avatar, body.ct-skin-default #ctRoomMessages .ctsd-head-av { border-radius: ${avRadius} !important; }\n`;
            if (avSize !== 40 || frameUrl || s.uiAvatarShape === 'circle') {
                css += `#app-chat #ctRoomMessages .ct-msg-avatar { width: ${avSize}px !important; height: ${avSize}px !important; position: relative !important; overflow: visible !important; }\n`;
                css += `#app-chat #ctRoomMessages .ct-msg-avatar img { border-radius: ${avRadius} !important; }\n`;
                if (frameUrl) css += `#app-chat #ctRoomMessages .ct-msg-avatar::after { content: ""; position: absolute; inset: -14%; background: url("${frameUrl}") center/contain no-repeat; pointer-events: none; z-index: 3; }\n`;
            }
        }

        const bubbleSel = `#app-chat #ctRoomMessages .ct-msg-bubble:not(.ctp-img-bubble):not(.ctp-transfer-bubble):not(.ct-gift-bubble):not(.ctp-gift-bubble):not(.ctl-listen-bubble)`;
        const otherSel = `#app-chat #ctRoomMessages .ct-msg-row:not(.me) .ct-msg-bubble:not(.ctp-img-bubble):not(.ctp-transfer-bubble):not(.ct-gift-bubble):not(.ctp-gift-bubble):not(.ctl-listen-bubble)`;
        const meSel = `#app-chat #ctRoomMessages .ct-msg-row.me .ct-msg-bubble:not(.ctp-img-bubble):not(.ctp-transfer-bubble):not(.ct-gift-bubble):not(.ctp-gift-bubble):not(.ctl-listen-bubble)`;

        if (scale !== 1 || fontSizeRule) {
            css += `${bubbleSel} { padding: ${padV}px ${padH}px !important; min-height: ${minH}px !important; max-width: ${maxW}% !important; ${fontSizeRule} }\n`;
            if (s.uiShowAvatar && scale !== 1) css += `${bubbleSel}::before { top: ${tailTop}px !important; }\n`;
        }
        if (fontOtherRule) css += `${otherSel} { ${fontOtherRule} }\n`;
        if (fontMeRule) css += `${meSel} { ${fontMeRule} }\n`;
        if (s.uiBubbleBgOther) {
            css += `${otherSel} { background-color: ${s.uiBubbleBgOther} !important; }\n`;
            if (s.uiShowAvatar) css += `${otherSel}::before { border-right-color: ${s.uiBubbleBgOther} !important; }\n`;
        }
        if (s.uiBubbleTextOther) css += `${otherSel} { color: ${s.uiBubbleTextOther} !important; }\n`;
        if (s.uiBubbleBgMe) {
            css += `${meSel} { background-color: ${s.uiBubbleBgMe} !important; }\n`;
            if (s.uiShowAvatar) css += `${meSel}::before, ${meSel}::after { border-left-color: ${s.uiBubbleBgMe} !important; }\n`;
        }
        if (s.uiBubbleTextMe) css += `${meSel} { color: ${s.uiBubbleTextMe} !important; }\n`;
        if (bubbleImgUrl) {
            css += `${bubbleSel} { background-image: url("${bubbleImgUrl}") !important; background-size: cover !important; background-position: center !important; }\n`;
            css += `${bubbleSel}::before, ${bubbleSel}::after { display: none !important; content: none !important; border: none !important; }\n`;
        }
        styleEl.textContent = css;
    }

    async function fetchVoiceModelsList(providerId, apiUrl, apiKey) {
        const meta = getProviderMeta(providerId);
        let modelsEndpoint = '';
        if (providerId === 'elevenlabs') {
            if (apiUrl && !apiUrl.includes('api.elevenlabs.io')) { try { modelsEndpoint = `${new URL(apiUrl).origin}/v1/models`; } catch (e) {} }
            else modelsEndpoint = meta.modelsUrl;
        } else if (providerId === 'openai' || providerId === 'siliconflow' || providerId === 'custom') {
            if (apiUrl) {
                try {
                    const u = new URL(apiUrl);
                    modelsEndpoint = (providerId === 'siliconflow' && u.hostname.includes('siliconflow')) ? meta.modelsUrl : `${u.origin}/v1/models`;
                } catch (e) {}
            } else if (meta.modelsUrl) modelsEndpoint = meta.modelsUrl;
        }
        if (modelsEndpoint && apiKey) {
            try {
                const headers = providerId === 'elevenlabs' ? { 'xi-api-key': apiKey } : { 'Authorization': `Bearer ${apiKey}` };
                const res = await fetch(modelsEndpoint, { method: 'GET', headers });
                if (res.ok) {
                    const data = await res.json();
                    let list = [];
                    if (Array.isArray(data)) list = data.map(item => item.model_id || item.id || item.name).filter(Boolean);
                    else if (data && Array.isArray(data.data)) list = data.data.map(item => item.id || item.model_id || item.name).filter(Boolean);
                    else if (data && Array.isArray(data.models)) list = data.models.map(item => item.id || item.model_id || item.name).filter(Boolean);
                    if (list.length) return { models: [...new Set(list)], source: 'remote' };
                }
            } catch (e) {}
        }
        return (meta.fallbackModels && meta.fallbackModels.length) ? { models: meta.fallbackModels.slice(), source: 'preset' } : { models: [], source: 'empty' };
    }

    function toDateStr(d) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
    function extractMsgTimestamp(msg) {
        if (!msg) return null;
        if (typeof msg.ts === 'number' && msg.ts > 1000000000000) return msg.ts;
        if (typeof msg.timestamp === 'number' && msg.timestamp > 1000000000000) return msg.timestamp;
        if (typeof msg.createdAt === 'number' && msg.createdAt > 1000000000000) return msg.createdAt;
        if (typeof msg.id === 'string') { const m = msg.id.match(/(\d{13})/); if (m) return Number(m[1]); }
        return null;
    }
    function getMsgDateStr(msg) {
        if (msg && typeof msg.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(msg.date)) return msg.date;
        const ts = extractMsgTimestamp(msg);
        return ts ? toDateStr(new Date(ts)) : '';
    }
    function formatMsgTimeLabel(msg, withDate) {
        const ts = extractMsgTimestamp(msg);
        if (ts) {
            const d = new Date(ts), hh = String(d.getHours()).padStart(2, '0'), mm = String(d.getMinutes()).padStart(2, '0');
            return withDate ? `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${hh}:${mm}` : `${hh}:${mm}`;
        }
        return msg && msg.time ? msg.time : '';
    }
    function formatMsgPreview(msg) {
        if (!msg) return '';
        if (msg.type === 'image') return '[图片]';
        if (msg.type === 'voice') return msg.transcript ? `[语音] ${msg.transcript}` : '[语音消息]';
        if (msg.type === 'transfer') return `[转账] ¥${Number(msg.amount || 0).toFixed(2)}`;
        if (msg.type === 'gift') return `[礼物] ${msg.title || '送你一份心意'}`;
        if (msg.type === 'listen') return `[一起听] ${msg.songTitle || msg.text || ''}`;
        return msg.text || '';
    }
    function getAvailableApiBundles() {
        const bundles = loadJSON(API_BUNDLES_KEY, []);
        if (Array.isArray(bundles) && bundles.length) return bundles;
        const cfg = loadJSON(API_CONFIG_KEY, null);
        if (cfg && Array.isArray(cfg.bundles)) return cfg.bundles;
        if (cfg && Array.isArray(cfg.presets)) return cfg.presets;
        return [];
    }
    function getApiDisplayLabel(settings) {
        if (!settings || !settings.apiBundleId) return '跟随全局';
        const found = getAvailableApiBundles().find(b => b.id === settings.apiBundleId);
        return found ? (found.name || '已指定') : '跟随全局';
    }
    function getAvailableOnlinePresets() {
        let list = [];
        try { if (window.PhonePresets && typeof window.PhonePresets.getPresets === 'function') list = window.PhonePresets.getPresets() || []; } catch (e) {}
        if (!Array.isArray(list) || !list.length) list = loadJSON(PRESETS_LIST_KEY, []);
        if (!Array.isArray(list)) return [];
        return list.filter(p => p && p.type !== 'folder' && (!p.mode || p.mode === 'online'));
    }
    function getGlobalActivePreset() {
        try { if (window.PhonePresets && typeof window.PhonePresets.getActivePreset === 'function') { const p = window.PhonePresets.getActivePreset('online'); if (p) return p; } } catch (e) {}
        const activeId = localStorage.getItem(PRESETS_ONLINE_KEY) || '';
        return getAvailableOnlinePresets().find(p => p.id === activeId) || null;
    }
    function getPresetDisplayInfo(settings) {
        const list = getAvailableOnlinePresets(), globalPreset = getGlobalActivePreset();
        const globalName = globalPreset ? (globalPreset.name || '未命名预设') : '未选择';
        if (settings && settings.presetId) {
            const custom = list.find(p => p.id === settings.presetId);
            if (custom) return { isCustom: true, preset: custom, label: custom.name || '未命名预设', globalName };
        }
        return { isCustom: false, preset: globalPreset, label: globalPreset ? `跟随全局（${globalName}）` : '跟随全局', globalName };
    }
    function getAvailableLorebooks() {
        const candidates = [];
        try {
            if (window.PhoneLorebook) {
                if (typeof window.PhoneLorebook.getBooks === 'function') candidates.push(...(window.PhoneLorebook.getBooks() || []));
                else if (typeof window.PhoneLorebook.getAll === 'function') candidates.push(...(window.PhoneLorebook.getAll() || []));
                else if (typeof window.PhoneLorebook.getList === 'function') candidates.push(...(window.PhoneLorebook.getList() || []));
            }
        } catch (e) {}
        if (!candidates.length) {
            for (const k of ['phone_lorebooks_v1', 'phone_lorebook_books_v1', 'lorebooks_v1', 'phone_worldbooks_v1']) {
                const arr = loadJSON(k, null);
                if (Array.isArray(arr) && arr.length) { candidates.push(...arr); break; }
            }
        }
        if (!candidates.length) {
            try {
                for (let i = 0; i < localStorage.length; i++) {
                    const k = localStorage.key(i);
                    if (!k || (!k.includes('lore') && !k.includes('worldbook'))) continue;
                    const parsed = loadJSON(k, null);
                    if (Array.isArray(parsed) && parsed.length && parsed[0] && (parsed[0].name || parsed[0].title)) { candidates.push(...parsed); break; }
                }
            } catch (e) {}
        }
        const seen = new Set();
        return candidates.filter(b => b && b.id && !seen.has(b.id) && seen.add(b.id));
    }
    function getCharMemories(thread) {
        if (!thread) return [];
        const charId = thread.charId || '', list = [];
        try { if (window.PhoneMemory && typeof window.PhoneMemory.getMemories === 'function') { const all = window.PhoneMemory.getMemories(charId) || []; if (Array.isArray(all)) list.push(...all); } } catch (e) {}
        if (!list.length) {
            const raw = loadJSON('phone_memories_v1', []);
            if (Array.isArray(raw)) return raw.filter(m => !charId || m.charId === charId || m.targetId === charId);
        }
        return list.filter(m => !charId || !m.charId || m.charId === charId);
    }
    function clearCharMemories(thread) {
        if (!thread) return;
        const charId = thread.charId || '';
        try { if (window.PhoneMemory && typeof window.PhoneMemory.clearMemories === 'function') { window.PhoneMemory.clearMemories(charId); return; } } catch (e) {}
        const raw = loadJSON('phone_memories_v1', null);
        if (Array.isArray(raw) && charId) saveJSON('phone_memories_v1', raw.filter(m => m.charId !== charId && m.targetId !== charId));
    }

    function weatherCodeToText(code) {
        const map = { 0: '晴', 1: '大部晴朗', 2: '多云', 3: '阴', 45: '雾', 48: '冻雾', 51: '小毛毛雨', 53: '毛毛雨', 55: '浓毛毛雨', 61: '小雨', 63: '中雨', 65: '大雨', 71: '小雪', 73: '中雪', 75: '大雪', 80: '阵雨', 81: '强阵雨', 82: '暴雨', 95: '雷阵雨', 96: '雷阵雨伴冰雹' };
        return map[code] || '多云';
    }
    function getRealContextCache() { return loadJSON(REAL_CTX_CACHE_KEY, {}); }
    async function fetchCoords() {
        if (navigator.geolocation) {
            try {
                const pos = await new Promise((resolve, reject) => navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: false, timeout: 5500, maximumAge: 300000 }));
                return { lat: pos.coords.latitude, lon: pos.coords.longitude };
            } catch (e) {}
        }
        const resp = await fetch('https://get.geojs.io/v1/ip/geo.json');
        if (!resp.ok) throw new Error('ip_geo_failed');
        const data = await resp.json();
        return { lat: Number(data.latitude), lon: Number(data.longitude), city: data.city || '', region: data.region || '' };
    }
    async function refreshRealContext(needLocation, needWeather) {
        const cache = getRealContextCache(), coords = await fetchCoords();
        let locationText = cache.locationText || '';
        if (needLocation || !locationText) {
            try {
                const gRes = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${coords.lat}&longitude=${coords.lon}&localityLanguage=zh`);
                if (gRes.ok) {
                    const gData = await gRes.json();
                    const parts = [gData.principalSubdivision, gData.city, gData.locality].filter(Boolean);
                    locationText = [...new Set(parts)].join(' · ') || gData.countryName || '';
                }
            } catch (e) {}
            if (!locationText && (coords.city || coords.region)) locationText = [coords.region, coords.city].filter(Boolean).join(' · ');
        }
        let weatherText = cache.weatherText || '';
        if (needWeather) {
            const wRes = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${coords.lat}&longitude=${coords.lon}&current=temperature_2m,relative_humidity_2m,weather_code&timezone=auto`);
            if (wRes.ok) {
                const wData = await wRes.json();
                if (wData && wData.current) weatherText = `${weatherCodeToText(wData.current.weather_code)} ${Math.round(wData.current.temperature_2m)}°C（湿度 ${wData.current.relative_humidity_2m}%）`;
            }
        }
        const nextCache = { lat: coords.lat, lon: coords.lon, locationText: locationText || cache.locationText || '', weatherText: weatherText || cache.weatherText || '', updatedAt: Date.now() };
        saveJSON(REAL_CTX_CACHE_KEY, nextCache);
        return nextCache;
    }

    function sortThreadsByPin() {
        if (window.PhoneChat && typeof window.PhoneChat.refreshHome === 'function') {
            window.PhoneChat.refreshHome();
            return;
        }
        syncHomeListUI();
    }
    async function syncHomeListUI(sortedThreads, allSettings) {
        const listEl = document.querySelector('#app-chat .ct-flat-list');
        if (!listEl) return;
        const settings = allSettings || getAllSettings(), threads = sortedThreads || getThreads(), rows = Array.from(listEl.children);
        if (!rows.length) return;
        for (let i = 0; i < rows.length; i++) {
            const row = rows[i];
            const tid = row.dataset.threadId || row.dataset.id || '';
            if (!tid) continue;
            const t = threads.find(item => item.id === tid);
            const st = t ? (settings[t.id] || {}) : {};
            if (t && st.remark) {
                const nameEl = row.querySelector('.ct-row-name, .ct-chat-name, .ct-name');
                if (nameEl && nameEl.textContent.trim() !== st.remark) nameEl.textContent = st.remark;
            }
            if (t && st.hasCustomAvatar) {
                const avData = await loadDBAsset('chat_custom_avatar_' + t.id, customAvatarCache);
                const avBox = row.querySelector('.ct-avatar');
                if (avData && avBox) {
                    let img = avBox.querySelector('img');
                    if (!img) avBox.innerHTML = `<img src="${escapeHtml(avData)}" alt="">`;
                    else if (img.src !== avData) img.src = avData;
                }
            }
        }
    }
    function syncRoomTitleAndBellUI() {
        const titleEl = document.getElementById('ctRoomTitle');
        if (!titleEl || titleEl.classList.contains('is-typing') || !isRoomCurrentlyOpen()) return;
        const tid = resolveActiveThreadId();
        if (!tid) return;
        const thread = getThreadById(tid), settings = getThreadSettings(tid), targetName = getDisplayName(thread, settings);
        let bell = titleEl.querySelector('#ctRoomMuteBell');
        const currentText = Array.from(titleEl.childNodes).filter(n => n.nodeType === 3).map(n => n.textContent).join('').trim();
        if (targetName && currentText !== targetName) { if (bell) bell.remove(); titleEl.textContent = targetName; bell = null; }
        if (settings.muted) {
            if (!bell) { bell = document.createElement('span'); bell.id = 'ctRoomMuteBell'; bell.className = 'ctd-mute-bell'; bell.innerHTML = SVG_MUTE_BELL; titleEl.appendChild(bell); }
        } else if (bell) bell.remove();
    }
    async function syncRoomCustomAvatarsUI() {
        const msgBox = document.getElementById('ctRoomMessages');
        if (!msgBox || !isRoomCurrentlyOpen()) return;
        const tid = resolveActiveThreadId();
        if (!tid) return;
        const settings = getThreadSettings(tid);
        if (!settings.hasCustomAvatar) return;
        const avData = await loadDBAsset('chat_custom_avatar_' + tid, customAvatarCache);
        if (!avData) return;
        msgBox.querySelectorAll('.ct-msg-row:not(.me) .ct-msg-avatar').forEach(avBox => {
            let img = avBox.querySelector('img');
            if (!img) avBox.innerHTML = `<img src="${escapeHtml(avData)}" alt="">`;
            else if (img.src !== avData) img.src = avData;
        });
    }
    async function syncRoomBackgroundUI() {
        const msgBox = document.getElementById('ctRoomMessages');
        if (!msgBox) return;
        const tid = resolveActiveThreadId();
        if (!tid || !window.PhoneDB || typeof window.PhoneDB.get !== 'function') { msgBox.style.backgroundImage = ''; msgBox.classList.remove('ctd-has-bg'); return; }
        try {
            const bgData = await window.PhoneDB.get('chat_bg_' + tid);
            if (bgData) { msgBox.style.backgroundImage = `url("${bgData}")`; msgBox.classList.add('ctd-has-bg'); }
            else { msgBox.style.backgroundImage = ''; msgBox.classList.remove('ctd-has-bg'); }
        } catch (e) { msgBox.style.backgroundImage = ''; msgBox.classList.remove('ctd-has-bg'); }
    }
    function resolveActiveThreadId() {
        try {
            if (window.PhoneChat && typeof window.PhoneChat.getCurrentThreadId === 'function') {
                const liveTid = window.PhoneChat.getCurrentThreadId();
                if (liveTid) { currentThreadId = liveTid; return liveTid; }
                if (!isRoomCurrentlyOpen()) { currentThreadId = null; return null; }
            }
        } catch (e) {}
        if (!isRoomCurrentlyOpen()) return null;
        if (currentThreadId) return currentThreadId;
        const titleEl = document.getElementById('ctRoomTitle');
        if (!titleEl || titleEl.classList.contains('is-typing')) return null;
        const clone = titleEl.cloneNode(true), bell = clone.querySelector('#ctRoomMuteBell');
        if (bell) bell.remove();
        const titleText = clone.textContent.trim();
        if (!titleText) return null;
        const allSettings = getAllSettings();
        const matched = getThreads().find(t => {
            const st = allSettings[t.id] || {};
            return (t.name || '').trim() === titleText || (st.remark || '').trim() === titleText;
        });
        if (matched) { currentThreadId = matched.id; return matched.id; }
        return null;
    }

    function jumpToMessageInRoom(msgId, msgIndex) {
        closeDetails();
        setTimeout(() => {
            const msgBox = document.getElementById('ctRoomMessages');
            if (!msgBox) return;
            let targetEl = null;
            if (msgId) targetEl = msgBox.querySelector(`[data-msg-id="${CSS.escape(String(msgId))}"]`) || msgBox.querySelector(`[data-id="${CSS.escape(String(msgId))}"]`);
            if (!targetEl && typeof msgIndex === 'number') { const rows = msgBox.querySelectorAll('.ct-msg-row'); if (rows[msgIndex]) targetEl = rows[msgIndex]; }
            if (!targetEl) { showToast('未在当前窗口找到该条消息'); return; }
            const boxRect = msgBox.getBoundingClientRect(), elRect = targetEl.getBoundingClientRect();
            const targetTop = msgBox.scrollTop + (elRect.top - boxRect.top) - Math.max(40, (boxRect.height - elRect.height) * 0.35);
            msgBox.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' });
            targetEl.classList.remove('ctd-msg-flash'); void targetEl.offsetWidth; targetEl.classList.add('ctd-msg-flash');
            setTimeout(() => targetEl.classList.remove('ctd-msg-flash'), 1600);
        }, 260);
    }

    function openActionSheet({ title, desc, checkboxLabel, searchable, searchPlaceholder, allowCustomInput, onCustomSelect, actions }) {
        const backdrop = document.createElement('div');
        backdrop.className = 'ctd-sheet-backdrop';
        let isChecked = false, longPressFired = false;
        const checkHtml = checkboxLabel ? `<div class="ctd-sheet-check-row" id="ctdSheetCheckRow"><div class="ctd-sheet-check-box">${SVG_CHECK}</div><span class="ctd-sheet-check-text">${escapeHtml(checkboxLabel)}</span></div>` : '';
        const searchHtml = searchable ? `<div class="ctd-sheet-search-wrap"><input type="text" class="ctd-sheet-search-input" id="ctdSheetSearchInput" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="${escapeHtml(searchPlaceholder || '搜索...')}"></div>` : '';
        backdrop.innerHTML = `<div class="ctd-sheet-box"><div class="ctd-sheet-group ctd-sheet-main">${title ? `<div class="ctd-sheet-header"><div class="ctd-sheet-title">${escapeHtml(title)}</div>${desc ? `<div class="ctd-sheet-desc">${escapeHtml(desc)}</div>` : ''}${checkHtml}</div>` : ''}${searchHtml}<div class="ctd-sheet-list" id="ctdSheetList"></div></div><div class="ctd-sheet-group ctd-sheet-cancel"><button type="button" class="ctd-sheet-btn cancel" data-cancel="1">取消</button></div></div>`;

        function close() {
            if (document.activeElement && backdrop.contains(document.activeElement)) document.activeElement.blur();
            activeInputEl = null; resetViewportContainers();
            backdrop.classList.remove('open');
            setTimeout(() => backdrop.remove(), 240);
        }
        const listBox = backdrop.querySelector('#ctdSheetList');
        function renderList(filterText) {
            const rawKw = (filterText || '').trim(), kw = rawKw.toLowerCase();
            const items = actions.map((a, idx) => ({ a, idx })).filter(({ a }) => !kw || ((a.label || '') + ' ' + (a.keywords || '')).toLowerCase().includes(kw));
            let html = items.map(({ a, idx }) => `<button type="button" class="ctd-sheet-btn ${a.danger ? 'danger' : ''} ${a.selected ? 'selected' : ''}" data-idx="${idx}">${escapeHtml(a.label)}</button>`).join('');
            const exactMatch = items.some(({ a }) => (a.rawName || a.label).toLowerCase() === kw);
            if (allowCustomInput && rawKw && !exactMatch) html += `<button type="button" class="ctd-sheet-btn selected" data-custom-val="${escapeHtml(rawKw)}">使用「${escapeHtml(rawKw)}」</button>`;
            if (!html) html = `<div class="ctd-empty-hint" style="padding:16px;">无匹配项</div>`;
            listBox.innerHTML = html;
            bindAllPressed(listBox);
            listBox.querySelectorAll('[data-idx]').forEach(btn => {
                const act = actions[Number(btn.dataset.idx)];
                if (!act || typeof act.onLongPress !== 'function') return;
                let lpTimer = null;
                btn.addEventListener('touchstart', () => { longPressFired = false; lpTimer = setTimeout(() => { longPressFired = true; close(); act.onLongPress(); }, 420); }, { passive: true });
                const cancelLP = () => clearTimeout(lpTimer);
                btn.addEventListener('touchmove', cancelLP, { passive: true });
                btn.addEventListener('touchend', cancelLP, { passive: true });
                btn.addEventListener('touchcancel', cancelLP, { passive: true });
                btn.addEventListener('contextmenu', (ev) => { ev.preventDefault(); close(); act.onLongPress(); });
            });
        }
        renderList('');
        document.body.appendChild(backdrop);
        bindAllPressed(backdrop);
        requestAnimationFrame(() => backdrop.classList.add('open'));
        const searchInput = backdrop.querySelector('#ctdSheetSearchInput');
        if (searchInput) searchInput.addEventListener('input', () => renderList(searchInput.value));
        const checkRow = backdrop.querySelector('#ctdSheetCheckRow');
        if (checkRow) checkRow.addEventListener('click', (e) => { e.stopPropagation(); isChecked = !isChecked; checkRow.classList.toggle('checked', isChecked); });
        backdrop.addEventListener('click', (e) => {
            if (longPressFired) { longPressFired = false; return; }
            if (e.target === backdrop || e.target.closest('[data-cancel="1"]')) { close(); return; }
            const customBtn = e.target.closest('[data-custom-val]');
            if (customBtn) { const val = customBtn.dataset.customVal; close(); if (typeof onCustomSelect === 'function') onCustomSelect(val); return; }
            const actBtn = e.target.closest('[data-idx]');
            if (actBtn) { const idx = Number(actBtn.dataset.idx); close(); if (actions[idx] && typeof actions[idx].onClick === 'function') actions[idx].onClick(isChecked); }
        });
    }

    function openLanguagePicker({ title, currentVal, extraTopItem, onSelect }) {
        const items = [];
        if (extraTopItem) items.push({ rawName: extraTopItem, label: extraTopItem + (currentVal === extraTopItem ? ' ✓' : ''), keywords: extraTopItem, selected: currentVal === extraTopItem, onClick: () => onSelect(extraTopItem) });
        ALL_LANGUAGES.forEach(lang => items.push({ rawName: lang.name, label: lang.name + (currentVal === lang.name ? ' ✓' : ''), keywords: lang.alias || '', selected: currentVal === lang.name, onClick: () => onSelect(lang.name) }));
        openActionSheet({ title, searchable: true, searchPlaceholder: '搜索任意语言或方言...', allowCustomInput: true, onCustomSelect: (val) => onSelect(val), actions: items });
    }

    function openBubbleFontPicker(fieldKey, title) {
        const cur = getThreadSettings(currentThreadId), currentFamily = cur[fieldKey] || '';
        const uploaded = getUploadedFonts(), appearanceFonts = getAppearanceFonts();
        const actions = [{
            label: '跟随全局' + (!currentFamily ? ' ✓' : ''), selected: !currentFamily,
            onClick: async () => { updateThreadSettings(currentThreadId, { [fieldKey]: '' }); await applyRoomThemeStyle(currentThreadId); renderThemeSubView(); }
        }];
        appearanceFonts.forEach(f => actions.push({
            label: `${f.name}（外观）` + (currentFamily === f.family ? ' ✓' : ''), selected: currentFamily === f.family,
            onClick: async () => { updateThreadSettings(currentThreadId, { [fieldKey]: f.family }); await applyRoomThemeStyle(currentThreadId); renderThemeSubView(); }
        }));
        uploaded.forEach(f => actions.push({
            label: f.name + (currentFamily === f.family ? ' ✓' : ''), selected: currentFamily === f.family,
            onClick: async () => { await ensureFontFaceLoaded(f); updateThreadSettings(currentThreadId, { [fieldKey]: f.family }); await applyRoomThemeStyle(currentThreadId); renderThemeSubView(); },
            onLongPress: () => openActionSheet({
                title: `删除字体「${f.name}」`, desc: '删除后不可恢复，使用该字体的气泡将恢复跟随全局。',
                actions: [{ label: '确认删除', danger: true, onClick: () => deleteUploadedFont(f) }]
            })
        }));
        actions.push({
            label: '+ 上传字体文件（.ttf / .otf / .woff2）',
            onClick: () => uploadCustomFontFile(async (newFont) => { updateThreadSettings(currentThreadId, { [fieldKey]: newFont.family }); await applyRoomThemeStyle(currentThreadId); renderThemeSubView(); })
        });
        openActionSheet({ title, desc: uploaded.length ? '长按已上传字体可删除' : '', actions });
    }

    function openInputModal({ title, value, placeholder, onConfirm }) {
        const backdrop = document.createElement('div');
        backdrop.className = 'ctd-modal-backdrop';
        backdrop.innerHTML = `<div class="ctd-modal-card"><div class="ctd-modal-body"><div class="ctd-modal-title">${escapeHtml(title)}</div><input type="text" class="ctd-modal-input" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" value="${escapeHtml(value || '')}" placeholder="${escapeHtml(placeholder || '')}" maxlength="32"></div><div class="ctd-modal-actions"><button type="button" class="ctd-modal-btn" data-act="cancel">取消</button><button type="button" class="ctd-modal-btn" data-act="ok">确定</button></div></div>`;
        document.body.appendChild(backdrop);
        bindAllPressed(backdrop);
        const input = backdrop.querySelector('.ctd-modal-input');
        requestAnimationFrame(() => { backdrop.classList.add('open'); setTimeout(() => input && input.focus(), 120); });
        function close() {
            if (input) input.blur();
            activeInputEl = null; resetViewportContainers();
            backdrop.classList.remove('open');
            setTimeout(() => backdrop.remove(), 220);
        }
        backdrop.addEventListener('click', (e) => {
            if (e.target === backdrop) close();
            const btn = e.target.closest('[data-act]');
            if (!btn) return;
            if (btn.dataset.act === 'cancel') close();
            else { const val = input ? input.value.trim() : ''; close(); if (typeof onConfirm === 'function') onConfirm(val); }
        });
    }

    function buildSubPage(id, title, scrollId, rightActionHtml) {
        return `<div class="ctd-page" id="${id}"><div class="ctd-topbar"><button type="button" class="ctd-back-btn" data-sub-back="${id}">${SVG_BACK}</button><div class="ctd-title">${title}</div>${rightActionHtml || ''}</div><div class="ctd-scroll" id="${scrollId}"></div></div>`;
    }
    function ensureOverlayDOM() {
        if (overlayEl) return;
        const appChat = document.getElementById('app-chat');
        const mountParent = (appChat && appChat.parentElement) ? appChat.parentElement : document.body;
        const themeRightHtml = `<div class="ctd-top-actions"><button type="button" class="ctd-top-action-btn" id="ctdThemeImportBtn">导入</button><button type="button" class="ctd-top-action-btn primary" id="ctdThemeSaveBtn">保存</button></div>`;
        overlayEl = document.createElement('div');
        overlayEl.id = 'ctDetailsOverlay';
        overlayEl.className = 'ctd-overlay';
        overlayEl.innerHTML = `
            <div class="ctd-page ctd-page-root" id="ctDetailsMainView">
                <div class="ctd-topbar"><button type="button" class="ctd-back-btn" id="ctdBackBtn">${SVG_BACK}</button><div class="ctd-title">聊天详情</div></div>
                <div class="ctd-scroll" id="ctdMainScroll"></div>
            </div>
            ${buildSubPage('ctDetailsProfileView', '资料设置', 'ctdProfileScroll')}
            ${buildSubPage('ctDetailsSearchView', '查找聊天记录', 'ctdSearchScroll')}
            ${buildSubPage('ctDetailsApiView', '独立 API', 'ctdApiScroll')}
            ${buildSubPage('ctDetailsCotView', '专属思维链', 'ctdCotScroll')}
            ${buildSubPage('ctDetailsPresetView', '专属预设', 'ctdPresetScroll')}
            ${buildSubPage('ctDetailsLoreView', '单独挂载世界书', 'ctdLoreScroll')}
            ${buildSubPage('ctDetailsVoiceView', '启用语音模型', 'ctdVoiceScroll')}
            ${buildSubPage('ctDetailsVoiceLoreView', '语音模型世界书', 'ctdVoiceLoreScroll')}
            ${buildSubPage('ctDetailsStickerView', '表情包', 'ctdStickerScroll')}
            ${buildSubPage('ctDetailsStickerPackView', '挂载表情包', 'ctdStickerPackScroll')}
            ${buildSubPage('ctDetailsThemeView', '聊天界面设定', 'ctdThemeScroll', themeRightHtml)}
            ${buildSubPage('ctDetailsMemoryView', '记忆宫殿', 'ctdMemoryScroll')}
        `;
        mountParent.appendChild(overlayEl);
        rootPageEl = document.getElementById('ctDetailsMainView');
        ['ctDetailsProfileView', 'ctDetailsSearchView', 'ctDetailsApiView', 'ctDetailsCotView', 'ctDetailsPresetView', 'ctDetailsLoreView', 'ctDetailsVoiceView', 'ctDetailsVoiceLoreView', 'ctDetailsStickerView', 'ctDetailsStickerPackView', 'ctDetailsThemeView', 'ctDetailsMemoryView'].forEach(id => { subPages[id] = document.getElementById(id); });
        document.getElementById('ctdBackBtn').addEventListener('click', closeDetails);
        overlayEl.querySelectorAll('[data-sub-back]').forEach(btn => btn.addEventListener('click', () => popSubPage()));
        document.getElementById('ctdThemeImportBtn').addEventListener('click', () => openThemeImportMenu());
        document.getElementById('ctdThemeSaveBtn').addEventListener('click', () => openInputModal({ title: '保存当前主题', value: '', placeholder: '输入主题名称', onConfirm: (name) => { if (name) saveCurrentAsTheme(name); } }));
        bindAllPressed(overlayEl);
    }
    function pushSubPage(pageEl) {
        if (!pageEl) return;
        const prevTop = pageStack.length ? pageStack[pageStack.length - 1] : rootPageEl;
        if (prevTop) prevTop.classList.add('is-behind');
        pageEl.classList.remove('is-behind'); pageEl.classList.add('open');
        pageStack.push(pageEl);
    }
    function popSubPage() {
        if (!pageStack.length) return;
        const top = pageStack.pop();
        if (document.activeElement && top.contains(document.activeElement)) document.activeElement.blur();
        activeInputEl = null; resetViewportContainers();
        top.classList.remove('open');
        const nextTop = pageStack.length ? pageStack[pageStack.length - 1] : rootPageEl;
        if (nextTop) nextTop.classList.remove('is-behind');
        if (nextTop === rootPageEl) renderMainView();
        else if (nextTop === subPages.ctDetailsStickerView) renderStickerSubView();
    }
    async function openDetails(threadId) {
        currentThreadId = threadId || resolveActiveThreadId();
        if (!currentThreadId) return;
        ensureOverlayDOM();
        mainSearchQuery = ''; pageStack = [];
        Object.values(subPages).forEach(p => { p.classList.remove('open'); p.classList.remove('is-behind'); });
        rootPageEl.classList.remove('is-behind');
        await renderMainView();
        requestAnimationFrame(() => overlayEl.classList.add('open'));
    }
    function closeDetails() {
        if (!overlayEl) return;
        if (document.activeElement && overlayEl.contains(document.activeElement)) document.activeElement.blur();
        activeInputEl = null; resetViewportContainers();
        overlayEl.classList.remove('open');
        pageStack = [];
        Object.values(subPages).forEach(p => { p.classList.remove('open'); p.classList.remove('is-behind'); });
        rootPageEl.classList.remove('is-behind');
    }

    function buildSearchableIndex(thread, settings) {
        return [
            { title: '资料设置（修改备注 / 修改头像）', kw: '备注 头像 资料 群名', action: () => { renderProfileSubView(); pushSubPage(subPages.ctDetailsProfileView); } },
            { title: '置顶聊天', kw: '置顶 排序', action: () => { const pinned = !settings.pinned; updateThreadSettings(currentThreadId, { pinned, pinnedAt: pinned ? Date.now() : 0 }); sortThreadsByPin(); showToast(pinned ? '已置顶该聊天' : '已取消置顶'); renderMainBody(); } },
            { title: '消息免打扰', kw: '免打扰 静音 铃铛', action: () => { const n = updateThreadSettings(currentThreadId, { muted: !settings.muted }); syncRoomTitleAndBellUI(); showToast(n.muted ? '已开启消息免打扰' : '已关闭消息免打扰'); renderMainBody(); } },
            { title: '聊天背景', kw: '背景 壁纸 图片', action: () => pickChatBackground() },
            { title: '查找聊天记录 / 感知真实时间', kw: '查找 搜索 记录 历史 日历 真实时间', action: () => { searchKeyword = ''; selectedDateStr = ''; renderSearchView(); pushSubPage(subPages.ctDetailsSearchView); } },
            { title: '感知真实天气 / 感知真实地点', kw: '天气 地点 位置 定位 实时', action: () => { mainSearchQuery = ''; renderMainView(); } },
            { title: '独立 API', kw: 'api 接口 模型 独立', action: () => { renderApiSubView(); pushSubPage(subPages.ctDetailsApiView); } },
            { title: '专属思维链', kw: '思维链 cot 思考', action: () => { renderCotSubView(); pushSubPage(subPages.ctDetailsCotView); } },
            { title: '专属预设', kw: '预设 提示词 prompt', action: () => { renderPresetView(); pushSubPage(subPages.ctDetailsPresetView); } },
            { title: '单独挂载世界书', kw: '世界书 设定集 lorebook', action: () => { renderLoreView(); pushSubPage(subPages.ctDetailsLoreView); } },
            { title: '语言与翻译', kw: '翻译 模式 独立翻译 语言 简中 繁中 粤语 沪语 方言', action: () => { mainSearchQuery = ''; renderMainView(); } },
            { title: '启用语音模型', kw: '语音 tts minimax elevenlabs fish openai 硅基 播放 情绪', action: () => { renderVoiceSubView(); pushSubPage(subPages.ctDetailsVoiceView); } },
            { title: '语音模型世界书', kw: '语音 世界书 音色', action: () => { renderVoiceLoreView(); pushSubPage(subPages.ctDetailsVoiceLoreView); } },
            { title: '表情包（联想搜图 / 挂载 / 识取 / 读取 / 偷表情包）', kw: '表情包 搜图 挂载 识取 读取 偷', action: () => { renderStickerSubView(); pushSubPage(subPages.ctDetailsStickerView); } },
            { title: '聊天界面设定（默认 / 微信 / 头像 / 气泡 / 字体 / 主题）', kw: '界面 设定 美化 微信 默认 皮肤 气泡 颜色 底色 字色 头像 头像框 字体 导入 保存 主题 png', action: () => { renderThemeSubView(); pushSubPage(subPages.ctDetailsThemeView); } },
            { title: '记忆宫殿（上下文条数 / 自动总结 / 长期记忆）', kw: '记忆 宫殿 上下文 轮数 总结 长期记忆', action: () => { renderMemorySubView(); pushSubPage(subPages.ctDetailsMemoryView); } },
            { title: '拉黑', kw: '拉黑 黑名单 屏蔽', action: () => triggerBlockSheet(thread) },
            { title: '导出聊天记录', kw: '导出 备份 json', action: () => exportThreadMessages(thread) },
            { title: '导入聊天记录', kw: '导入 恢复 json', action: () => importThreadMessages() },
            { title: '清空聊天记录', kw: '清空 删除 聊天记录 记忆', action: () => triggerClearSheet(thread) }
        ];
    }

    async function renderMainView() {
        const scrollEl = document.getElementById('ctdMainScroll');
        if (!scrollEl || !currentThreadId) return;
        scrollEl.innerHTML = `<div class="ctd-search-box"><span class="ctd-search-icon">${SVG_SEARCH}</span><input type="text" class="ctd-search-input" id="ctdMainSearchInput" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="搜索详情设置项..." value="${escapeHtml(mainSearchQuery)}"><button type="button" class="ctd-search-clear ${mainSearchQuery ? 'visible' : ''}" id="ctdMainSearchClear">${SVG_CLEAR}</button></div><div id="ctdMainBodySlot" style="display:flex;flex-direction:column;gap:16px;"></div>`;
        const inputEl = document.getElementById('ctdMainSearchInput'), clearBtn = document.getElementById('ctdMainSearchClear');
        inputEl.addEventListener('input', () => { mainSearchQuery = inputEl.value.trim(); clearBtn.classList.toggle('visible', Boolean(mainSearchQuery)); renderMainBody(); });
        clearBtn.addEventListener('click', () => { mainSearchQuery = ''; inputEl.value = ''; clearBtn.classList.remove('visible'); renderMainBody(); });
        await renderMainBody();
    }

    async function renderMainBody() {
        const bodySlot = document.getElementById('ctdMainBodySlot');
        if (!bodySlot || !currentThreadId) return;
        const thread = getThreadById(currentThreadId), settings = getThreadSettings(currentThreadId);
        if (mainSearchQuery) {
            const kw = mainSearchQuery.toLowerCase(), index = buildSearchableIndex(thread, settings);
            const matched = index.filter(item => (item.title + ' ' + item.kw).toLowerCase().includes(kw));
            if (!matched.length) { bodySlot.innerHTML = `<div class="ctd-empty-hint">未找到相关设置项</div>`; return; }
            bodySlot.innerHTML = `<div class="ctd-card">` + matched.map((item, i) => `<div class="ctd-row ctd-main-hit" data-hit-idx="${i}"><div class="ctd-row-left"><div class="ctd-row-title">${escapeHtml(item.title)}</div></div><div class="ctd-row-right"><span class="ctd-chevron">${SVG_CHEVRON}</span></div></div>`).join('') + `</div>`;
            bindAllPressed(bodySlot);
            bodySlot.querySelectorAll('.ctd-main-hit').forEach(row => row.addEventListener('click', () => { const hit = matched[Number(row.dataset.hitIdx)]; if (hit && typeof hit.action === 'function') hit.action(); }));
            return;
        }

        const cache = getRealContextCache(), isGroup = thread && thread.type === 'group', displayName = getDisplayName(thread, settings);
        const customAv = settings.hasCustomAvatar ? await loadDBAsset('chat_custom_avatar_' + currentThreadId, customAvatarCache) : '';
        let profileHtml = '';
        if (isGroup) {
            const memberIds = Array.isArray(thread.memberIds) ? thread.memberIds : [];
            const membersHtml = memberIds.map(id => {
                const c = getCharById(id), name = c ? (c.name || c.nickname || '未命名') : '成员', av = getArchiveCharAvatar(c);
                return `<div class="ctd-member-item"><div class="ctd-member-av">${av ? `<img src="${escapeHtml(av)}" alt="">` : escapeHtml(name.slice(0, 1))}</div><div class="ctd-member-name">${escapeHtml(name)}</div></div>`;
            }).join('');
            profileHtml = `<div class="ctd-card ctd-profile-card" id="ctdProfileCardEntry"><div class="ctd-profile-head"><div class="ctd-avatar-lg">${customAv ? `<img src="${escapeHtml(customAv)}" alt="">` : SVG_GROUP}</div><div class="ctd-profile-info"><div class="ctd-profile-name">${escapeHtml(displayName)}</div><div class="ctd-profile-sub">共 ${memberIds.length} 位成员</div></div><div class="ctd-chevron">${SVG_CHEVRON}</div></div>${membersHtml ? `<div class="ctd-group-members">${membersHtml}</div>` : ''}</div>`;
        } else {
            const c = thread ? getCharById(thread.charId) : null, av = customAv || getArchiveCharAvatar(c);
            const fallbackChar = (c && c.id === 'assistant-shuixiaojiu') ? '九' : displayName.slice(0, 1);
            profileHtml = `<div class="ctd-card ctd-profile-card" id="ctdProfileCardEntry"><div class="ctd-profile-head"><div class="ctd-avatar-lg">${av ? `<img src="${escapeHtml(av)}" alt="">` : escapeHtml(fallbackChar)}</div><div class="ctd-profile-info"><div class="ctd-profile-name">${escapeHtml(displayName)}</div><div class="ctd-profile-sub">备注与头像</div></div><div class="ctd-chevron">${SVG_CHEVRON}</div></div></div>`;
        }

        const weatherSub = settings.realWeather ? (cache.weatherText || '同步中...') : '';
        const locationSub = settings.realLocation ? (cache.locationText || '同步中...') : '';
        const cotLabel = settings.cotShow ? '已开启' : (settings.cotCustom ? '已自定义' : '默认');
        const presetInfo = getPresetDisplayInfo(settings);
        const loreCount = Array.isArray(settings.loreIds) ? settings.loreIds.length : 0;
        const isApiTrans = settings.translateMode === 'api';
        const voiceStatus = settings.voiceEnabled ? getProviderMeta(settings.voiceProvider).label : '未开启';
        const voiceLoreCount = Array.isArray(settings.voiceLoreIds) ? settings.voiceLoreIds.length : 0;
        const packCount = Array.isArray(settings.stickerPackIds) ? settings.stickerPackIds.length : 0;
        const stickerSummary = packCount ? `已挂载 ${packCount} 组` : (settings.stickerAssocSearch || settings.stickerVision ? '已启用' : '默认');
        const activeThemeObj = settings.uiActiveThemeId ? getSavedThemes().find(t => t.id === settings.uiActiveThemeId) : null;
        const baseSkinLabel = settings.uiThemeSkin === 'wechat' ? '微信' : '默认';
        const themeLabel = activeThemeObj ? activeThemeObj.name : (hasCustomThemeOverrides(settings) ? `${baseSkinLabel} · 已微调` : baseSkinLabel);
        const memCount = getCharMemories(thread).length;
        const memSummary = memCount ? `${memCount} 条` : (settings.memoryAutoSummary ? '自动总结' : '暂无');

        bodySlot.innerHTML = profileHtml + `
            <div class="ctd-card">
                <div class="ctd-row ctd-row-static"><div class="ctd-row-left"><div class="ctd-row-title">置顶聊天</div></div><div class="ctd-row-right"><button type="button" class="ctd-switch ${settings.pinned ? 'on' : ''}" id="ctdPinSwitch" aria-label="置顶聊天"></button></div></div>
                <div class="ctd-row ctd-row-static"><div class="ctd-row-left"><div class="ctd-row-title">消息免打扰</div></div><div class="ctd-row-right"><button type="button" class="ctd-switch ${settings.muted ? 'on' : ''}" id="ctdMuteSwitch" aria-label="消息免打扰"></button></div></div>
                <div class="ctd-row" id="ctdBgRow"><div class="ctd-row-left"><div class="ctd-row-title">聊天背景</div></div><div class="ctd-row-right"><span class="ctd-row-value">${settings.hasBg ? '已设置' : '默认'}</span><span class="ctd-chevron">${SVG_CHEVRON}</span></div></div>
            </div>
            <div class="ctd-card"><div class="ctd-row" id="ctdSearchEntryRow"><div class="ctd-row-left"><div class="ctd-row-title">查找聊天记录</div></div><div class="ctd-row-right"><span class="ctd-chevron">${SVG_CHEVRON}</span></div></div></div>
            <div class="ctd-card">
                <div class="ctd-row ctd-row-static"><div class="ctd-row-left"><div class="ctd-row-title">感知真实天气</div>${weatherSub ? `<div class="ctd-row-sub">${escapeHtml(weatherSub)}</div>` : ''}</div><div class="ctd-row-right"><button type="button" class="ctd-switch ${settings.realWeather ? 'on' : ''}" id="ctdWeatherSwitch" aria-label="感知真实天气"></button></div></div>
                <div class="ctd-row ctd-row-static"><div class="ctd-row-left"><div class="ctd-row-title">感知真实地点</div>${locationSub ? `<div class="ctd-row-sub">${escapeHtml(locationSub)}</div>` : ''}</div><div class="ctd-row-right"><button type="button" class="ctd-switch ${settings.realLocation ? 'on' : ''}" id="ctdLocationSwitch" aria-label="感知真实地点"></button></div></div>
            </div>
            <div class="ctd-card"><div class="ctd-row" id="ctdApiEntryRow"><div class="ctd-row-left"><div class="ctd-row-title">独立 API</div></div><div class="ctd-row-right"><span class="ctd-row-value">${escapeHtml(getApiDisplayLabel(settings))}</span><span class="ctd-chevron">${SVG_CHEVRON}</span></div></div></div>
            <div class="ctd-card">
                <div class="ctd-row" id="ctdCotEntryRow"><div class="ctd-row-left"><div class="ctd-row-title">专属思维链</div></div><div class="ctd-row-right"><span class="ctd-row-value">${escapeHtml(cotLabel)}</span><span class="ctd-chevron">${SVG_CHEVRON}</span></div></div>
                <div class="ctd-row" id="ctdPresetEntryRow"><div class="ctd-row-left"><div class="ctd-row-title">专属预设</div></div><div class="ctd-row-right"><span class="ctd-row-value">${escapeHtml(presetInfo.label)}</span><span class="ctd-chevron">${SVG_CHEVRON}</span></div></div>
                <div class="ctd-row" id="ctdLoreEntryRow"><div class="ctd-row-left"><div class="ctd-row-title">单独挂载世界书</div></div><div class="ctd-row-right"><span class="ctd-row-value">${escapeHtml(settings.loreOverride ? `已选 ${loreCount} 本` : '跟随全局')}</span><span class="ctd-chevron">${SVG_CHEVRON}</span></div></div>
            </div>
            <div class="ctd-card">
                <div class="ctd-row ctd-row-static"><div class="ctd-row-left"><div class="ctd-row-title">自动展开翻译</div></div><div class="ctd-row-right"><button type="button" class="ctd-switch ${settings.autoTranslate ? 'on' : ''}" id="ctdAutoTransSwitch" aria-label="自动展开翻译"></button></div></div>
                <div class="ctd-row" id="ctdTransModeRow"><div class="ctd-row-left"><div class="ctd-row-title">翻译方式</div>${isApiTrans ? `<div class="ctd-token-note">使用独立翻译接口将额外发起一次调用，将产生额外 Token 消耗</div>` : ''}</div><div class="ctd-row-right"><span class="ctd-row-value">${isApiTrans ? '独立翻译 API' : '随主回复生成'}</span><span class="ctd-chevron">${SVG_CHEVRON}</span></div></div>
                <div class="ctd-row" id="ctdOutLangRow"><div class="ctd-row-left"><div class="ctd-row-title">角色输出语言</div></div><div class="ctd-row-right"><span class="ctd-row-value">${escapeHtml(settings.charOutputLang || '跟随预设')}</span><span class="ctd-chevron">${SVG_CHEVRON}</span></div></div>
                <div class="ctd-row" id="ctdSecondLangRow"><div class="ctd-row-left"><div class="ctd-row-title">角色第二语言</div></div><div class="ctd-row-right"><span class="ctd-row-value">${escapeHtml(settings.charSecondLang || '无')}</span><span class="ctd-chevron">${SVG_CHEVRON}</span></div></div>
                <div class="ctd-row" id="ctdTransLangRow"><div class="ctd-row-left"><div class="ctd-row-title">翻译语言</div></div><div class="ctd-row-right"><span class="ctd-row-value">${escapeHtml(settings.translateLang || '简体中文')}</span><span class="ctd-chevron">${SVG_CHEVRON}</span></div></div>
            </div>
            <div class="ctd-card">
                <div class="ctd-row" id="ctdVoiceEntryRow"><div class="ctd-row-left"><div class="ctd-row-title">启用语音模型</div></div><div class="ctd-row-right"><span class="ctd-row-value">${escapeHtml(voiceStatus)}</span><span class="ctd-chevron">${SVG_CHEVRON}</span></div></div>
                <div class="ctd-row" id="ctdVoiceLoreEntryRow"><div class="ctd-row-left"><div class="ctd-row-title">语音模型世界书</div></div><div class="ctd-row-right"><span class="ctd-row-value">${escapeHtml(settings.voiceLoreOverride ? `已选 ${voiceLoreCount} 本` : '未挂载')}</span><span class="ctd-chevron">${SVG_CHEVRON}</span></div></div>
            </div>
            <div class="ctd-card"><div class="ctd-row" id="ctdStickerEntryRow"><div class="ctd-row-left"><div class="ctd-row-title">表情包</div></div><div class="ctd-row-right"><span class="ctd-row-value">${escapeHtml(stickerSummary)}</span><span class="ctd-chevron">${SVG_CHEVRON}</span></div></div></div>
            <div class="ctd-card"><div class="ctd-row" id="ctdThemeEntryRow"><div class="ctd-row-left"><div class="ctd-row-title">聊天界面设定</div></div><div class="ctd-row-right"><span class="ctd-row-value">${escapeHtml(themeLabel)}</span><span class="ctd-chevron">${SVG_CHEVRON}</span></div></div></div>
            <div class="ctd-card"><div class="ctd-row" id="ctdMemoryEntryRow"><div class="ctd-row-left"><div class="ctd-row-title">记忆宫殿</div></div><div class="ctd-row-right"><span class="ctd-row-value">${escapeHtml(memSummary)}</span><span class="ctd-chevron">${SVG_CHEVRON}</span></div></div></div>
            <div class="ctd-card"><div class="ctd-row ${settings.blocked ? 'ctd-row-center' : 'ctd-row-danger'}" id="ctdBlockRow"><div class="ctd-row-title">${settings.blocked ? '已拉黑（点击解除）' : '拉黑'}</div></div></div>
            <div class="ctd-card"><div class="ctd-row ctd-row-danger" id="ctdExportRow"><div class="ctd-row-title">导出聊天记录</div></div><div class="ctd-row ctd-row-danger" id="ctdImportRow"><div class="ctd-row-title">导入聊天记录</div></div></div>
            <div class="ctd-card"><div class="ctd-row ctd-row-danger" id="ctdClearChatRow"><div class="ctd-row-title">清空聊天记录</div></div></div>
        `;
        bindAllPressed(bodySlot);
        bindMainViewEvents(thread);
    }

    function triggerBlockSheet(thread) {
        const cur = getThreadSettings(currentThreadId), name = getDisplayName(thread, cur);
        if (cur.blocked) {
            openActionSheet({ title: '解除拉黑', desc: `确定将「${name}」移出黑名单吗？`, actions: [{ label: '解除拉黑', onClick: () => { updateThreadSettings(currentThreadId, { blocked: false }); renderMainBody(); showToast('已解除拉黑'); } }] });
        } else {
            openActionSheet({ title: '拉黑联系人', desc: `确定拉黑「${name}」吗？拉黑后将不再向其发送或接收消息。`, actions: [{ label: '确认拉黑', danger: true, onClick: () => { updateThreadSettings(currentThreadId, { blocked: true }); renderMainBody(); showToast('已拉黑该联系人'); } }] });
        }
    }
    function triggerClearSheet(thread) {
        const cur = getThreadSettings(currentThreadId), name = getDisplayName(thread, cur);
        openActionSheet({
            title: '清空聊天记录', desc: `确定清空与「${name}」的全部聊天记录吗？此操作无法撤销。`, checkboxLabel: '同时清空该角色记忆',
            actions: [{ label: '清空聊天记录', danger: true, onClick: (alsoClearMemory) => { clearThreadMessages(); if (alsoClearMemory) { clearCharMemories(thread); showToast('已清空聊天记录与角色记忆'); } else showToast('已清空聊天记录'); renderMainBody(); } }]
        });
    }

    function bindMainViewEvents(thread) {
        document.getElementById('ctdProfileCardEntry').addEventListener('click', () => { renderProfileSubView(); pushSubPage(subPages.ctDetailsProfileView); });
        document.getElementById('ctdPinSwitch').addEventListener('click', (e) => {
            e.stopPropagation();
            const nextPinned = !getThreadSettings(currentThreadId).pinned;
            const next = updateThreadSettings(currentThreadId, { pinned: nextPinned, pinnedAt: nextPinned ? Date.now() : 0 });
            e.currentTarget.classList.toggle('on', next.pinned);
            sortThreadsByPin(); showToast(next.pinned ? '已置顶该聊天' : '已取消置顶');
        });
        document.getElementById('ctdMuteSwitch').addEventListener('click', (e) => {
            e.stopPropagation();
            const next = updateThreadSettings(currentThreadId, { muted: !getThreadSettings(currentThreadId).muted });
            e.currentTarget.classList.toggle('on', next.muted);
            syncRoomTitleAndBellUI(); showToast(next.muted ? '已开启消息免打扰' : '已关闭消息免打扰');
        });
        document.getElementById('ctdBgRow').addEventListener('click', () => openActionSheet({
            title: '设置聊天背景',
            actions: [
                { label: '从相册选择背景图', onClick: () => pickChatBackground() },
                { label: '恢复默认背景', onClick: async () => { if (window.PhoneDB && typeof window.PhoneDB.del === 'function') await window.PhoneDB.del('chat_bg_' + currentThreadId); updateThreadSettings(currentThreadId, { hasBg: false }); await syncRoomBackgroundUI(); renderMainBody(); showToast('已恢复默认背景'); } }
            ]
        }));
        document.getElementById('ctdSearchEntryRow').addEventListener('click', () => {
            searchKeyword = ''; selectedDateStr = '';
            const now = new Date(); calYear = now.getFullYear(); calMonth = now.getMonth();
            renderSearchView(); pushSubPage(subPages.ctDetailsSearchView);
        });
        document.getElementById('ctdWeatherSwitch').addEventListener('click', async (e) => {
            e.stopPropagation();
            const cur = getThreadSettings(currentThreadId), enable = !cur.realWeather;
            updateThreadSettings(currentThreadId, { realWeather: enable });
            e.currentTarget.classList.toggle('on', enable); renderMainBody();
            if (enable) { try { await refreshRealContext(cur.realLocation, true); renderMainBody(); showToast('已开启实时天气感知'); } catch (err) { showToast('未能获取天气信息'); } }
            else showToast('已关闭实时天气感知');
        });
        document.getElementById('ctdLocationSwitch').addEventListener('click', async (e) => {
            e.stopPropagation();
            const cur = getThreadSettings(currentThreadId), enable = !cur.realLocation;
            updateThreadSettings(currentThreadId, { realLocation: enable });
            e.currentTarget.classList.toggle('on', enable); renderMainBody();
            if (enable) { try { await refreshRealContext(true, cur.realWeather); renderMainBody(); showToast('已开启实时地点感知'); } catch (err) { showToast('未能获取位置信息'); } }
            else showToast('已关闭实时地点感知');
        });
        document.getElementById('ctdApiEntryRow').addEventListener('click', () => { renderApiSubView(); pushSubPage(subPages.ctDetailsApiView); });
        document.getElementById('ctdCotEntryRow').addEventListener('click', () => { renderCotSubView(); pushSubPage(subPages.ctDetailsCotView); });
        document.getElementById('ctdPresetEntryRow').addEventListener('click', () => { renderPresetView(); pushSubPage(subPages.ctDetailsPresetView); });
        document.getElementById('ctdLoreEntryRow').addEventListener('click', () => { renderLoreView(); pushSubPage(subPages.ctDetailsLoreView); });
        document.getElementById('ctdAutoTransSwitch').addEventListener('click', (e) => {
            e.stopPropagation();
            const next = updateThreadSettings(currentThreadId, { autoTranslate: !getThreadSettings(currentThreadId).autoTranslate });
            e.currentTarget.classList.toggle('on', next.autoTranslate);
            showToast(next.autoTranslate ? '已开启自动展开翻译' : '已关闭自动展开翻译');
        });
        document.getElementById('ctdTransModeRow').addEventListener('click', () => {
            const cur = getThreadSettings(currentThreadId);
            openActionSheet({
                title: '选择翻译方式',
                actions: [
                    { label: '随主回复生成（不额外调用）' + (cur.translateMode !== 'api' ? ' ✓' : ''), selected: cur.translateMode !== 'api', onClick: () => { updateThreadSettings(currentThreadId, { translateMode: 'bundled' }); renderMainBody(); } },
                    { label: '独立翻译 API（读取「API」翻译配置）' + (cur.translateMode === 'api' ? ' ✓' : ''), selected: cur.translateMode === 'api', onClick: () => { updateThreadSettings(currentThreadId, { translateMode: 'api' }); renderMainBody(); } }
                ]
            });
        });
        document.getElementById('ctdOutLangRow').addEventListener('click', () => openLanguagePicker({ title: '选择角色输出语言', currentVal: getThreadSettings(currentThreadId).charOutputLang || '跟随预设', extraTopItem: '跟随预设', onSelect: (lang) => { updateThreadSettings(currentThreadId, { charOutputLang: lang }); renderMainBody(); } }));
        document.getElementById('ctdSecondLangRow').addEventListener('click', () => openLanguagePicker({ title: '选择角色第二语言', currentVal: getThreadSettings(currentThreadId).charSecondLang || '无', extraTopItem: '无', onSelect: (lang) => { updateThreadSettings(currentThreadId, { charSecondLang: lang }); renderMainBody(); } }));
        document.getElementById('ctdTransLangRow').addEventListener('click', () => openLanguagePicker({ title: '选择翻译语言', currentVal: getThreadSettings(currentThreadId).translateLang || '简体中文', extraTopItem: null, onSelect: (lang) => { updateThreadSettings(currentThreadId, { translateLang: lang }); renderMainBody(); } }));
        document.getElementById('ctdVoiceEntryRow').addEventListener('click', () => { renderVoiceSubView(); pushSubPage(subPages.ctDetailsVoiceView); });
        document.getElementById('ctdVoiceLoreEntryRow').addEventListener('click', () => { renderVoiceLoreView(); pushSubPage(subPages.ctDetailsVoiceLoreView); });
        document.getElementById('ctdStickerEntryRow').addEventListener('click', () => { renderStickerSubView(); pushSubPage(subPages.ctDetailsStickerView); });
        document.getElementById('ctdThemeEntryRow').addEventListener('click', () => { renderThemeSubView(); pushSubPage(subPages.ctDetailsThemeView); });
        document.getElementById('ctdMemoryEntryRow').addEventListener('click', () => { renderMemorySubView(); pushSubPage(subPages.ctDetailsMemoryView); });
        document.getElementById('ctdBlockRow').addEventListener('click', () => triggerBlockSheet(thread));
        document.getElementById('ctdExportRow').addEventListener('click', () => exportThreadMessages(thread));
        document.getElementById('ctdImportRow').addEventListener('click', () => importThreadMessages());
        document.getElementById('ctdClearChatRow').addEventListener('click', () => triggerClearSheet(thread));
    }

    function renderMemorySubView() {
        const scrollEl = document.getElementById('ctdMemoryScroll');
        if (!scrollEl || !currentThreadId) return;
        const thread = getThreadById(currentThreadId), s = getThreadSettings(currentThreadId), memories = getCharMemories(thread);
        const ctxLimit = Number(s.memoryContextLimit) || 30, autoEvery = Number(s.memoryAutoEvery) || 30;
        const listHtml = !memories.length ? `<div class="ctd-empty-hint">当前角色暂无已归档的长期记忆</div>` : `<div class="ctd-section-label">已归档长期记忆（${memories.length} 条）</div><div class="ctd-msg-list">` + memories.map(m => `<div class="ctd-msg-item"><div class="ctd-msg-meta"><span class="ctd-msg-sender">${escapeHtml(m.category || '记忆片段')}</span><span class="ctd-msg-time">${escapeHtml(m.date || '')}</span></div><div class="ctd-msg-body">${escapeHtml(m.content || m.text || m.summary || '')}</div></div>`).join('') + `</div>`;
        scrollEl.innerHTML = `
            <div class="ctd-card">
                <div class="ctd-slider-row"><div class="ctd-slider-head"><span class="ctd-row-title">携带上下文条数</span><span class="ctd-row-value" id="ctdCtxLimitVal">${ctxLimit} 条</span></div><input type="range" class="ctd-range" id="ctdCtxLimitRange" min="10" max="200" step="10" value="${ctxLimit}"></div>
                <div class="ctd-row ctd-row-static"><div class="ctd-row-left"><div class="ctd-row-title">自动总结进记忆宫殿</div><div class="ctd-token-note">达到设定条数时将额外发起一次总结调用，将产生额外 Token 消耗</div></div><div class="ctd-row-right"><button type="button" class="ctd-switch ${s.memoryAutoSummary ? 'on' : ''}" id="ctdMemAutoSw" aria-label="自动总结进记忆宫殿"></button></div></div>
                ${s.memoryAutoSummary ? `<div class="ctd-row" id="ctdMemEveryRow"><div class="ctd-row-left"><div class="ctd-row-title">自动总结频率</div></div><div class="ctd-row-right"><span class="ctd-row-value">每满 ${autoEvery} 条</span><span class="ctd-chevron">${SVG_CHEVRON}</span></div></div>` : ''}
            </div>
            <div class="ctd-card"><div class="ctd-row" id="ctdOpenMemoryAppRow"><div class="ctd-row-left"><div class="ctd-row-title">前往「记忆」管理</div></div><div class="ctd-row-right"><span class="ctd-chevron">${SVG_CHEVRON}</span></div></div></div>
            ${listHtml}
        `;
        bindAllPressed(scrollEl);
        const ctxRange = document.getElementById('ctdCtxLimitRange');
        ctxRange.addEventListener('input', () => { document.getElementById('ctdCtxLimitVal').textContent = ctxRange.value + ' 条'; });
        ctxRange.addEventListener('change', () => updateThreadSettings(currentThreadId, { memoryContextLimit: Number(ctxRange.value) }));
        document.getElementById('ctdMemAutoSw').addEventListener('click', (e) => { e.stopPropagation(); updateThreadSettings(currentThreadId, { memoryAutoSummary: !getThreadSettings(currentThreadId).memoryAutoSummary }); renderMemorySubView(); });
        const everyRow = document.getElementById('ctdMemEveryRow');
        if (everyRow) everyRow.addEventListener('click', () => {
            const cur = getThreadSettings(currentThreadId);
            openActionSheet({ title: '选择自动总结频率', actions: [20, 30, 50, 80, 100].map(n => ({ label: `每满 ${n} 条消息` + (cur.memoryAutoEvery === n ? ' ✓' : ''), selected: cur.memoryAutoEvery === n, onClick: () => { updateThreadSettings(currentThreadId, { memoryAutoEvery: n }); renderMemorySubView(); } })) });
        });
        document.getElementById('ctdOpenMemoryAppRow').addEventListener('click', () => { closeDetails(); if (typeof window.openApp === 'function') window.openApp('memory'); else { const icon = document.querySelector('[data-app="memory"]'); if (icon) icon.click(); } });
    }

    function renderStickerSubView() {
        const scrollEl = document.getElementById('ctdStickerScroll');
        if (!scrollEl || !currentThreadId) return;
        const settings = getThreadSettings(currentThreadId), packCount = Array.isArray(settings.stickerPackIds) ? settings.stickerPackIds.length : 0;
        scrollEl.innerHTML = `<div class="ctd-card">
            <div class="ctd-row ctd-row-static"><div class="ctd-row-left"><div class="ctd-row-title">联想搜图</div></div><div class="ctd-row-right"><button type="button" class="ctd-switch ${settings.stickerAssocSearch ? 'on' : ''}" id="ctdSubStickerAssocSw" aria-label="联想搜图"></button></div></div>
            <div class="ctd-row" id="ctdSubStickerPackRow"><div class="ctd-row-left"><div class="ctd-row-title">挂载表情包</div></div><div class="ctd-row-right"><span class="ctd-row-value">${packCount ? `已选 ${packCount} 组` : '未挂载'}</span><span class="ctd-chevron">${SVG_CHEVRON}</span></div></div>
            <div class="ctd-row ctd-row-static"><div class="ctd-row-left"><div class="ctd-row-title">表情包识取</div><div class="ctd-token-note">调用视觉模型识别并理解表情包图片内容，需额外发起一次调用，将产生额外 Token 消耗</div></div><div class="ctd-row-right"><button type="button" class="ctd-switch ${settings.stickerVision ? 'on' : ''}" id="ctdSubStickerVisionSw" aria-label="表情包识取"></button></div></div>
            <div class="ctd-row ctd-row-static"><div class="ctd-row-left"><div class="ctd-row-title">角色读取挂载的表情包</div><div class="ctd-row-sub">仅读取已挂载表情包的名称与标签清单供角色选用，不解析图片画面</div></div><div class="ctd-row-right"><button type="button" class="ctd-switch ${settings.stickerCharRead ? 'on' : ''}" id="ctdSubStickerReadSw" aria-label="角色读取挂载的表情包"></button></div></div>
            <div class="ctd-row ctd-row-static"><div class="ctd-row-left"><div class="ctd-row-title">允许偷我的表情包</div></div><div class="ctd-row-right"><button type="button" class="ctd-switch ${settings.stickerAllowSteal ? 'on' : ''}" id="ctdSubStickerStealSw" aria-label="允许偷我的表情包"></button></div></div>
        </div>`;
        bindAllPressed(scrollEl);
        const bindSw = (id, key) => document.getElementById(id).addEventListener('click', (e) => { e.stopPropagation(); const next = updateThreadSettings(currentThreadId, { [key]: !getThreadSettings(currentThreadId)[key] }); e.currentTarget.classList.toggle('on', next[key]); });
        bindSw('ctdSubStickerAssocSw', 'stickerAssocSearch'); bindSw('ctdSubStickerVisionSw', 'stickerVision');
        bindSw('ctdSubStickerReadSw', 'stickerCharRead'); bindSw('ctdSubStickerStealSw', 'stickerAllowSteal');
        document.getElementById('ctdSubStickerPackRow').addEventListener('click', () => { renderStickerPackSubView(); pushSubPage(subPages.ctDetailsStickerPackView); });
    }

    function renderStickerPackSubView() {
        const scrollEl = document.getElementById('ctdStickerPackScroll');
        if (!scrollEl || !currentThreadId) return;
        const settings = getThreadSettings(currentThreadId), packs = getAvailableStickerPacks();
        const selectedSet = new Set(Array.isArray(settings.stickerPackIds) ? settings.stickerPackIds : []);
        if (!packs.length) { scrollEl.innerHTML = `<div class="ctd-empty-hint">暂无已创建的表情包分组</div>`; return; }
        const rowsHtml = packs.map(p => {
            const pid = p.id || p.name, checked = selectedSet.has(pid);
            const count = Array.isArray(p.items) ? p.items.length : (Array.isArray(p.stickers) ? p.stickers.length : 0);
            return `<div class="ctd-row ctd-spack-row" data-pack-id="${escapeHtml(pid)}"><div class="ctd-row-left"><div class="ctd-row-title">${escapeHtml(p.name || p.title || '表情包')}</div>${count ? `<div class="ctd-row-sub">${count} 张表情</div>` : ''}</div><div class="ctd-row-right"><div class="ctd-check-circle ${checked ? 'checked' : ''}">${checked ? SVG_CHECK : ''}</div></div></div>`;
        }).join('');
        scrollEl.innerHTML = `<div class="ctd-section-label">选择挂载的表情包分组（可多选）</div><div class="ctd-card">${rowsHtml}</div>`;
        bindAllPressed(scrollEl);
        scrollEl.querySelectorAll('.ctd-spack-row').forEach(row => row.addEventListener('click', () => {
            const pid = row.dataset.packId, cur = getThreadSettings(currentThreadId), set = new Set(Array.isArray(cur.stickerPackIds) ? cur.stickerPackIds : []);
            if (set.has(pid)) set.delete(pid); else set.add(pid);
            updateThreadSettings(currentThreadId, { stickerPackIds: Array.from(set) });
            renderStickerPackSubView();
        }));
    }

    function openThemeImportMenu() {
        openActionSheet({
            title: '导入界面素材', desc: '支持 PNG / WebP / JPG 素材或 JSON 主题包',
            actions: [
                { label: '导入头像框（PNG / WebP）', onClick: () => pickThemeImageAsset('frame') },
                { label: '导入气泡贴图（PNG / WebP / JPG）', onClick: () => pickThemeImageAsset('bubble') },
                { label: '导入主题配置文件（JSON）', onClick: () => importThemeConfigJson() },
                { label: '恢复全部默认界面设置', danger: true, onClick: () => applyBuiltinSkin('default') }
            ]
        });
    }
    function pickThemeImageAsset(kind) {
        openNativeFilePicker('image/*', (file) => {
            const reader = new FileReader();
            reader.onload = async () => {
                const dataUrl = reader.result;
                if (!dataUrl) return;
                if (kind === 'frame') {
                    const key = 'chat_avatar_frame_' + currentThreadId;
                    if (window.PhoneDB && typeof window.PhoneDB.set === 'function') await window.PhoneDB.set(key, dataUrl);
                    avatarFrameCache.set(key, dataUrl);
                    updateThreadSettings(currentThreadId, { uiHasAvatarFrame: true });
                    showToast('已导入头像框');
                } else {
                    const key = 'chat_bubble_img_' + currentThreadId;
                    if (window.PhoneDB && typeof window.PhoneDB.set === 'function') await window.PhoneDB.set(key, dataUrl);
                    bubbleImgCache.set(key, dataUrl);
                    updateThreadSettings(currentThreadId, { uiHasBubbleImg: true });
                    showToast('已导入气泡贴图');
                }
                await applyRoomThemeStyle(currentThreadId);
                renderThemeSubView();
            };
            reader.readAsDataURL(file);
        });
    }
    function importThemeConfigJson() {
        openNativeFilePicker('.json,application/json', (file) => {
            const reader = new FileReader();
            reader.onload = async () => {
                try {
                    const cfg = JSON.parse(reader.result), themeId = 'theme_' + Date.now();
                    const themeName = (cfg && cfg.name) || file.name.replace(/\.json$/i, '') || '导入的主题';
                    let hasFrame = false, hasBubbleImg = false;
                    if (window.PhoneDB && typeof window.PhoneDB.set === 'function') {
                        if (cfg && cfg.frameDataUrl) { await window.PhoneDB.set('chat_theme_frame_' + themeId, cfg.frameDataUrl); hasFrame = true; }
                        if (cfg && cfg.bubbleDataUrl) { await window.PhoneDB.set('chat_theme_bubble_' + themeId, cfg.bubbleDataUrl); hasBubbleImg = true; }
                    }
                    const skin = cfg.uiThemeSkin === 'wechat' ? 'wechat' : 'default';
                    const newTheme = {
                        id: themeId, name: themeName, createdAt: Date.now(),
                        uiThemeSkin: skin,
                        uiAvatarShape: cfg.uiAvatarShape || (skin === 'wechat' ? 'squircle' : 'circle'), uiAvatarSize: Number(cfg.uiAvatarSize) || 40,
                        uiBubbleScale: Number(cfg.uiBubbleScale) || 100, uiBubbleFontOther: cfg.uiBubbleFontOther || '',
                        uiBubbleFontMe: cfg.uiBubbleFontMe || '', uiBubbleFontSize: Number(cfg.uiBubbleFontSize) || 0,
                        uiBubbleBgOther: cfg.uiBubbleBgOther || '', uiBubbleTextOther: cfg.uiBubbleTextOther || '',
                        uiBubbleBgMe: cfg.uiBubbleBgMe || '', uiBubbleTextMe: cfg.uiBubbleTextMe || '', hasFrame, hasBubbleImg
                    };
                    const list = getSavedThemes(); list.unshift(newTheme); saveThemesList(list);
                    await applySavedTheme(newTheme);
                } catch (e) { showToast('主题文件解析失败'); }
            };
            reader.readAsText(file);
        });
    }

    async function renderThemeSubView() {
        const scrollEl = document.getElementById('ctdThemeScroll');
        if (!scrollEl || !currentThreadId) return;
        await loadAllUploadedFonts();
        const thread = getThreadById(currentThreadId), s = getThreadSettings(currentThreadId), c = thread ? getCharById(thread.charId) : null;
        const customAv = s.hasCustomAvatar ? await loadDBAsset('chat_custom_avatar_' + currentThreadId, customAvatarCache) : '';
        const otherAv = customAv || getArchiveCharAvatar(c), otherInitial = getDisplayName(thread, s).slice(0, 1);
        const meAv = await getActiveMeAvatarUrl();
        const frameUrl = s.uiHasAvatarFrame ? await loadDBAsset('chat_avatar_frame_' + currentThreadId, avatarFrameCache) : '';
        const bubbleImgUrl = s.uiHasBubbleImg ? await loadDBAsset('chat_bubble_img_' + currentThreadId, bubbleImgCache) : '';

        const isWechat = s.uiThemeSkin === 'wechat';
        const curShape = s.uiAvatarShape || (isWechat ? 'squircle' : 'circle');
        const avSize = Number(s.uiAvatarSize) || 40;
        const avRadius = curShape === 'circle' ? '50%' : '5px';
        const scale = (Number(s.uiBubbleScale) || 100) / 100, padV = Math.round(9 * scale), padH = Math.round((isWechat ? 12 : 15) * scale);
        const bFontSize = s.uiBubbleFontSize > 0 ? `${s.uiBubbleFontSize}px` : 'var(--app-font-size, 15px)';
        const bgImgStyle = bubbleImgUrl ? `background-image:url('${bubbleImgUrl}');background-size:cover;background-position:center;` : '';
        const imgCls = (bubbleImgUrl || !s.uiShowAvatar || !isWechat) ? 'has-img' : '';
        const otherBg = s.uiBubbleBgOther || (isWechat ? '#ffffff' : '#ebebed');
        const otherColor = s.uiBubbleTextOther || '#1c1c1e';
        const meBg = s.uiBubbleBgMe || (isWechat ? '#95ec69' : '#ffffff');
        const meColor = s.uiBubbleTextMe || '#1c1c1e';
        const previewCanvasBg = isWechat ? '#ededed' : '#fafafa';
        const bRadius = isWechat ? '4px' : '20px';
        const meShadow = (!isWechat && !bubbleImgUrl) ? 'box-shadow:0 2px 8px rgba(0,0,0,0.06);' : '';

        const previewHtml = `<div class="ctd-theme-preview" style="background:${previewCanvasBg};">
            <div class="ctd-prev-row">${s.uiShowAvatar ? `<div class="ctd-prev-av-wrap"><div class="ctd-prev-av" style="width:${avSize}px;height:${avSize}px;border-radius:${avRadius};">${otherAv ? `<img src="${escapeHtml(otherAv)}" alt="">` : escapeHtml(otherInitial)}</div>${frameUrl ? `<img class="ctd-prev-frame" src="${escapeHtml(frameUrl)}" alt="">` : ''}</div>` : ''}<div class="ctd-prev-bubble ${imgCls}" style="--ctd-prev-bg:${otherBg};--ctd-prev-color:${otherColor};border-radius:${bRadius};padding:${padV}px ${padH}px;font-size:${bFontSize};${s.uiBubbleFontOther ? `font-family:'${s.uiBubbleFontOther}',sans-serif;` : ''}${bgImgStyle}">对方气泡样式预览</div></div>
            <div class="ctd-prev-row me">${s.uiShowAvatar ? `<div class="ctd-prev-av-wrap"><div class="ctd-prev-av" style="width:${avSize}px;height:${avSize}px;border-radius:${avRadius};">${meAv ? `<img src="${escapeHtml(meAv)}" alt="">` : '我'}</div>${frameUrl ? `<img class="ctd-prev-frame" src="${escapeHtml(frameUrl)}" alt="">` : ''}</div>` : ''}<div class="ctd-prev-bubble ${imgCls}" style="--ctd-prev-bg:${meBg};--ctd-prev-color:${meColor};border-radius:${bRadius};padding:${padV}px ${padH}px;font-size:${bFontSize};${meShadow}${s.uiBubbleFontMe ? `font-family:'${s.uiBubbleFontMe}',sans-serif;` : ''}${bgImgStyle}">hi</div></div>
        </div>`;

        const avatarSettingsHtml = s.uiShowAvatar ? `
            <div class="ctd-row ctd-row-static"><div class="ctd-row-left"><div class="ctd-row-title">头像形状</div></div><div class="ctd-row-right"><div class="ctd-region-bar" style="width:136px;"><button type="button" class="ctd-region-btn ${curShape !== 'circle' ? 'active' : ''}" data-av-shape="squircle">方圆</button><button type="button" class="ctd-region-btn ${curShape === 'circle' ? 'active' : ''}" data-av-shape="circle">圆形</button></div></div></div>
            <div class="ctd-slider-row"><div class="ctd-slider-head"><span class="ctd-row-title">头像大小</span><span class="ctd-row-value" id="ctdAvSizeVal">${avSize} px</span></div><input type="range" class="ctd-range" id="ctdAvSizeRange" min="32" max="56" step="2" value="${avSize}"></div>
            <div class="ctd-row" id="ctdAvFrameRow"><div class="ctd-row-left"><div class="ctd-row-title">头像框</div></div><div class="ctd-row-right"><span class="ctd-row-value">${s.uiHasAvatarFrame ? '已设置' : '未设置'}</span><span class="ctd-chevron">${SVG_CHEVRON}</span></div></div>
        ` : '';

        const savedThemes = getSavedThemes(), activeThemeId = s.uiActiveThemeId || '';
        const curSkin = isWechat ? 'wechat' : 'default';
        const noOverrides = !activeThemeId && !hasCustomThemeOverrides(s);
        const isDefaultActive = noOverrides && curSkin === 'default';
        const isWechatActive = noOverrides && curSkin === 'wechat';

        const savedCardsHtml = savedThemes.map(t => {
            const isActive = activeThemeId === t.id, isWc = t.uiThemeSkin === 'wechat';
            const ob = t.uiBubbleBgOther ? `background:${escapeHtml(t.uiBubbleBgOther)};` : (isWc ? '' : 'background:#e5e5ea;');
            const mb = t.uiBubbleBgMe ? `background:${escapeHtml(t.uiBubbleBgMe)};` : (isWc ? '' : 'background:#ffffff;');
            const avCls = t.uiAvatarShape === 'circle' || !isWc ? 'circle' : '';
            return `<div class="ctd-theme-card ctd-saved-theme-card ${isActive ? 'active' : ''}" data-theme-id="${escapeHtml(t.id)}">
                <div class="ctd-theme-card-preview ${isWc ? 'skin-wechat' : ''}">
                    <div class="ctd-mini-row"><div class="ctd-mini-av ${avCls}"></div><div class="ctd-mini-bbl other ${isWc ? '' : 'pill'}" style="${ob}"></div></div>
                    <div class="ctd-mini-row me"><div class="ctd-mini-av ${avCls}"></div><div class="ctd-mini-bbl me ${isWc ? '' : 'pill'}" style="${mb}"></div></div>
                </div>
                <div class="ctd-theme-card-foot">
                    <div class="ctd-theme-card-meta"><div class="ctd-theme-card-name">${escapeHtml(t.name)}</div><div class="ctd-theme-card-sub">${escapeHtml(buildThemeSummary(t))}</div></div>
                    <div class="ctd-theme-card-actions">
                        <div class="ctd-check-circle ${isActive ? 'checked' : ''}">${isActive ? SVG_CHECK : ''}</div>
                        <button type="button" class="ctd-icon-more-btn ctd-theme-more-btn" data-theme-more="${escapeHtml(t.id)}" aria-label="更多">${SVG_MORE}</button>
                    </div>
                </div>
            </div>`;
        }).join('');

        scrollEl.innerHTML = `
            ${previewHtml}
            <div class="ctd-card">
                <div class="ctd-row ctd-row-static"><div class="ctd-row-left"><div class="ctd-row-title">显示头像</div><div class="ctd-row-sub">独立于主题，切换主题时保持当前开关状态</div></div><div class="ctd-row-right"><button type="button" class="ctd-switch ${s.uiShowAvatar ? 'on' : ''}" id="ctdShowAvatarSw" aria-label="显示头像"></button></div></div>
                ${avatarSettingsHtml}
            </div>
            <div class="ctd-card">
                <div class="ctd-slider-row"><div class="ctd-slider-head"><span class="ctd-row-title">气泡大小</span><span class="ctd-row-value" id="ctdBubbleScaleVal">${s.uiBubbleScale}%</span></div><input type="range" class="ctd-range" id="ctdBubbleScaleRange" min="85" max="120" step="5" value="${s.uiBubbleScale}"></div>
                <div class="ctd-row ctd-row-static"><div class="ctd-row-left"><div class="ctd-row-title">对方气泡底色</div></div><div class="ctd-row-right">${s.uiBubbleBgOther ? `<button type="button" class="ctd-mini-reset" data-color-reset="uiBubbleBgOther">恢复</button>` : ''}<input type="color" class="ctd-color-picker" data-color-key="uiBubbleBgOther" value="${otherBg}"></div></div>
                <div class="ctd-row ctd-row-static"><div class="ctd-row-left"><div class="ctd-row-title">对方文字颜色</div></div><div class="ctd-row-right">${s.uiBubbleTextOther ? `<button type="button" class="ctd-mini-reset" data-color-reset="uiBubbleTextOther">恢复</button>` : ''}<input type="color" class="ctd-color-picker" data-color-key="uiBubbleTextOther" value="${otherColor}"></div></div>
                <div class="ctd-row ctd-row-static"><div class="ctd-row-left"><div class="ctd-row-title">我方气泡底色</div></div><div class="ctd-row-right">${s.uiBubbleBgMe ? `<button type="button" class="ctd-mini-reset" data-color-reset="uiBubbleBgMe">恢复</button>` : ''}<input type="color" class="ctd-color-picker" data-color-key="uiBubbleBgMe" value="${meBg}"></div></div>
                <div class="ctd-row ctd-row-static"><div class="ctd-row-left"><div class="ctd-row-title">我方文字颜色</div></div><div class="ctd-row-right">${s.uiBubbleTextMe ? `<button type="button" class="ctd-mini-reset" data-color-reset="uiBubbleTextMe">恢复</button>` : ''}<input type="color" class="ctd-color-picker" data-color-key="uiBubbleTextMe" value="${meColor}"></div></div>
                <div class="ctd-row" id="ctdFontOtherRow"><div class="ctd-row-left"><div class="ctd-row-title">对方气泡字体</div></div><div class="ctd-row-right"><span class="ctd-row-value">${escapeHtml(getFontLabel(s.uiBubbleFontOther))}</span><span class="ctd-chevron">${SVG_CHEVRON}</span></div></div>
                <div class="ctd-row" id="ctdFontMeRow"><div class="ctd-row-left"><div class="ctd-row-title">我方气泡字体</div></div><div class="ctd-row-right"><span class="ctd-row-value">${escapeHtml(getFontLabel(s.uiBubbleFontMe))}</span><span class="ctd-chevron">${SVG_CHEVRON}</span></div></div>
                <div class="ctd-slider-row"><div class="ctd-slider-head"><span class="ctd-row-title">气泡字体大小</span><span class="ctd-row-value" id="ctdBubbleFsVal">${s.uiBubbleFontSize > 0 ? s.uiBubbleFontSize + ' px' : '跟随全局'}</span></div><input type="range" class="ctd-range" id="ctdBubbleFsRange" min="0" max="22" step="1" value="${s.uiBubbleFontSize}"></div>
            </div>
            <div class="ctd-section-label">聊天室主题（含全套界面与日夜配色）</div>
            <div class="ctd-theme-grid">
                <div class="ctd-theme-card ${isDefaultActive ? 'active' : ''}" id="ctdThemeDefaultCard">
                    <div class="ctd-theme-card-preview" style="background:#f5f5f7;">
                        <div class="ctd-mini-row"><div class="ctd-mini-av circle"></div><div class="ctd-mini-bbl other pill" style="background:#e5e5ea;"></div></div>
                        <div class="ctd-mini-row me"><div class="ctd-mini-av circle"></div><div class="ctd-mini-bbl me pill" style="background:#ffffff;"></div></div>
                    </div>
                    <div class="ctd-theme-card-foot">
                        <div class="ctd-theme-card-meta"><div class="ctd-theme-card-name">默认</div><div class="ctd-theme-card-sub">系统默认界面</div></div>
                        <div class="ctd-check-circle ${isDefaultActive ? 'checked' : ''}">${isDefaultActive ? SVG_CHECK : ''}</div>
                    </div>
                </div>
                <div class="ctd-theme-card ${isWechatActive ? 'active' : ''}" id="ctdThemeWechatCard">
                    <div class="ctd-theme-card-preview skin-wechat">
                        <div class="ctd-mini-row"><div class="ctd-mini-av"></div><div class="ctd-mini-bbl other"></div></div>
                        <div class="ctd-mini-row me"><div class="ctd-mini-av"></div><div class="ctd-mini-bbl me"></div></div>
                    </div>
                    <div class="ctd-theme-card-foot">
                        <div class="ctd-theme-card-meta"><div class="ctd-theme-card-name">微信</div><div class="ctd-theme-card-sub">经典全套样式</div></div>
                        <div class="ctd-check-circle ${isWechatActive ? 'checked' : ''}">${isWechatActive ? SVG_CHECK : ''}</div>
                    </div>
                </div>
                ${savedCardsHtml}
            </div>
        `;
        bindAllPressed(scrollEl);

        document.getElementById('ctdShowAvatarSw').addEventListener('click', async (e) => { e.stopPropagation(); updateThreadSettings(currentThreadId, { uiShowAvatar: !getThreadSettings(currentThreadId).uiShowAvatar }); await applyRoomThemeStyle(currentThreadId); renderThemeSubView(); });
        scrollEl.querySelectorAll('[data-av-shape]').forEach(btn => btn.addEventListener('click', async () => { updateThreadSettings(currentThreadId, { uiAvatarShape: btn.dataset.avShape }); await applyRoomThemeStyle(currentThreadId); renderThemeSubView(); }));
        const avRange = document.getElementById('ctdAvSizeRange');
        if (avRange) {
            avRange.addEventListener('input', () => { document.getElementById('ctdAvSizeVal').textContent = avRange.value + ' px'; });
            avRange.addEventListener('change', async () => { updateThreadSettings(currentThreadId, { uiAvatarSize: Number(avRange.value) }); await applyRoomThemeStyle(currentThreadId); renderThemeSubView(); });
        }
        const avFrameRow = document.getElementById('ctdAvFrameRow');
        if (avFrameRow) avFrameRow.addEventListener('click', () => openActionSheet({
            title: '设置头像框',
            actions: [
                { label: '导入透明底 PNG 头像框', onClick: () => pickThemeImageAsset('frame') },
                { label: '清除头像框', danger: true, onClick: async () => { const key = 'chat_avatar_frame_' + currentThreadId; if (window.PhoneDB && typeof window.PhoneDB.del === 'function') await window.PhoneDB.del(key); avatarFrameCache.delete(key); updateThreadSettings(currentThreadId, { uiHasAvatarFrame: false }); await applyRoomThemeStyle(currentThreadId); renderThemeSubView(); showToast('已清除头像框'); } }
            ]
        }));
        const scaleRange = document.getElementById('ctdBubbleScaleRange');
        scaleRange.addEventListener('input', () => { document.getElementById('ctdBubbleScaleVal').textContent = scaleRange.value + '%'; });
        scaleRange.addEventListener('change', async () => { updateThreadSettings(currentThreadId, { uiBubbleScale: Number(scaleRange.value) }); await applyRoomThemeStyle(currentThreadId); renderThemeSubView(); });
        scrollEl.querySelectorAll('[data-color-key]').forEach(picker => picker.addEventListener('change', async () => { updateThreadSettings(currentThreadId, { [picker.dataset.colorKey]: picker.value }); await applyRoomThemeStyle(currentThreadId); renderThemeSubView(); }));
        scrollEl.querySelectorAll('[data-color-reset]').forEach(btn => btn.addEventListener('click', async () => { updateThreadSettings(currentThreadId, { [btn.dataset.colorReset]: '' }); await applyRoomThemeStyle(currentThreadId); renderThemeSubView(); }));
        document.getElementById('ctdFontOtherRow').addEventListener('click', () => openBubbleFontPicker('uiBubbleFontOther', '选择对方气泡字体'));
        document.getElementById('ctdFontMeRow').addEventListener('click', () => openBubbleFontPicker('uiBubbleFontMe', '选择我方气泡字体'));
        const fsRange = document.getElementById('ctdBubbleFsRange');
        fsRange.addEventListener('input', () => { const v = Number(fsRange.value); document.getElementById('ctdBubbleFsVal').textContent = v > 0 ? `${Math.max(12, v)} px` : '跟随全局'; });
        fsRange.addEventListener('change', async () => { const v = Number(fsRange.value); updateThreadSettings(currentThreadId, { uiBubbleFontSize: v > 0 ? Math.max(12, v) : 0 }); await applyRoomThemeStyle(currentThreadId); renderThemeSubView(); });
        document.getElementById('ctdThemeDefaultCard').addEventListener('click', () => applyBuiltinSkin('default'));
        document.getElementById('ctdThemeWechatCard').addEventListener('click', () => applyBuiltinSkin('wechat'));
        scrollEl.querySelectorAll('.ctd-saved-theme-card').forEach(card => card.addEventListener('click', (e) => {
            if (e.target.closest('.ctd-theme-more-btn')) return;
            const target = getSavedThemes().find(item => item.id === card.dataset.themeId);
            if (target) applySavedTheme(target);
        }));
        scrollEl.querySelectorAll('.ctd-theme-more-btn').forEach(btn => btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const tid = btn.dataset.themeMore, target = getSavedThemes().find(item => item.id === tid);
            if (!target) return;
            openActionSheet({
                title: target.name,
                actions: [
                    { label: '导出主题（JSON）', onClick: () => exportSavedThemeJson(target) },
                    { label: '重命名', onClick: () => openInputModal({ title: '重命名主题', value: target.name, placeholder: '输入新的主题名称', onConfirm: (newName) => { if (!newName) return; const list = getSavedThemes(), idx = list.findIndex(x => x.id === tid); if (idx >= 0) { list[idx].name = newName; saveThemesList(list); } renderThemeSubView(); showToast('已重命名主题'); } }) },
                    { label: '删除主题', danger: true, onClick: async () => { if (window.PhoneDB && typeof window.PhoneDB.del === 'function') { await window.PhoneDB.del('chat_theme_frame_' + tid); await window.PhoneDB.del('chat_theme_bubble_' + tid); } saveThemesList(getSavedThemes().filter(x => x.id !== tid)); if (getThreadSettings(currentThreadId).uiActiveThemeId === tid) updateThreadSettings(currentThreadId, { uiActiveThemeId: '' }); renderThemeSubView(); showToast('已删除主题'); } }
                ]
            });
        }));
    }

    async function renderProfileSubView() {
        const scrollEl = document.getElementById('ctdProfileScroll');
        if (!scrollEl || !currentThreadId) return;
        const thread = getThreadById(currentThreadId), settings = getThreadSettings(currentThreadId), isGroup = thread && thread.type === 'group';
        const c = thread ? getCharById(thread.charId) : null;
        const customAv = settings.hasCustomAvatar ? await loadDBAsset('chat_custom_avatar_' + currentThreadId, customAvatarCache) : '';
        const av = customAv || getArchiveCharAvatar(c), displayName = getDisplayName(thread, settings);
        scrollEl.innerHTML = `<div class="ctd-card">
            <div class="ctd-row" id="ctdSubRemarkRow"><div class="ctd-row-left"><div class="ctd-row-title">${isGroup ? '群聊备注' : '修改备注'}</div></div><div class="ctd-row-right"><span class="ctd-row-value">${escapeHtml(settings.remark || displayName)}</span><span class="ctd-chevron">${SVG_CHEVRON}</span></div></div>
            <div class="ctd-row" id="ctdSubAvatarRow"><div class="ctd-row-left"><div class="ctd-row-title">修改头像</div></div><div class="ctd-row-right"><div class="ctd-member-av" style="width:34px;height:34px;border-radius:50%;overflow:hidden;">${av ? `<img src="${escapeHtml(av)}" alt="">` : escapeHtml(displayName.slice(0, 1))}</div><span class="ctd-chevron">${SVG_CHEVRON}</span></div></div>
        </div>`;
        bindAllPressed(scrollEl);
        document.getElementById('ctdSubRemarkRow').addEventListener('click', () => openInputModal({ title: '修改聊天备注', value: settings.remark || '', placeholder: '留空则恢复默认名称', onConfirm: (val) => { updateThreadSettings(currentThreadId, { remark: val }); syncRoomTitleAndBellUI(); syncHomeListUI(); renderProfileSubView(); showToast(val ? '备注已更新' : '已恢复默认名称'); } }));
        document.getElementById('ctdSubAvatarRow').addEventListener('click', () => openActionSheet({
            title: '修改聊天头像',
            actions: [
                { label: '从相册选择头像', onClick: () => pickCustomAvatar() },
                { label: '恢复默认头像', onClick: async () => { const key = 'chat_custom_avatar_' + currentThreadId; if (window.PhoneDB && typeof window.PhoneDB.del === 'function') await window.PhoneDB.del(key); customAvatarCache.delete(key); updateThreadSettings(currentThreadId, { hasCustomAvatar: false }); syncHomeListUI(); renderProfileSubView(); showToast('已恢复默认头像'); } }
            ]
        }));
    }
    function pickCustomAvatar() {
        openNativeFilePicker('image/*', (file) => {
            const reader = new FileReader();
            reader.onload = async () => {
                const dataUrl = reader.result;
                if (!dataUrl) return;
                const key = 'chat_custom_avatar_' + currentThreadId;
                if (window.PhoneDB && typeof window.PhoneDB.set === 'function') await window.PhoneDB.set(key, dataUrl);
                customAvatarCache.set(key, dataUrl);
                updateThreadSettings(currentThreadId, { hasCustomAvatar: true });
                syncHomeListUI(); syncRoomCustomAvatarsUI(); renderProfileSubView(); showToast('头像已更新');
            };
            reader.readAsDataURL(file);
        });
    }

    function renderApiSubView() {
        const scrollEl = document.getElementById('ctdApiScroll');
        if (!scrollEl || !currentThreadId) return;
        const selectedId = getThreadSettings(currentThreadId).apiBundleId || '', bundles = getAvailableApiBundles();
        const followHtml = `<div class="ctd-card"><div class="ctd-row" id="ctdApiFollowGlobalRow"><div class="ctd-row-left"><div class="ctd-row-title">跟随全局 API</div></div><div class="ctd-row-right"><div class="ctd-check-circle ${!selectedId ? 'checked' : ''}">${!selectedId ? SVG_CHECK : ''}</div></div></div></div>`;
        const listHtml = !bundles.length ? `<div class="ctd-empty-hint">暂无已保存的配置组，请先在「API」中添加</div>` : `<div class="ctd-section-label">独立配置（单选）</div><div class="ctd-card">` + bundles.map(b => `<div class="ctd-row ctd-api-bundle-row" data-bundle-id="${escapeHtml(b.id)}"><div class="ctd-row-left"><div class="ctd-row-title">${escapeHtml(b.name || '未命名配置')}</div>${b.model ? `<div class="ctd-row-sub">${escapeHtml(b.model)}</div>` : ''}</div><div class="ctd-row-right"><div class="ctd-check-circle ${selectedId === b.id ? 'checked' : ''}">${selectedId === b.id ? SVG_CHECK : ''}</div></div></div>`).join('') + `</div>`;
        scrollEl.innerHTML = followHtml + listHtml;
        bindAllPressed(scrollEl);
        document.getElementById('ctdApiFollowGlobalRow').addEventListener('click', () => { updateThreadSettings(currentThreadId, { apiBundleId: '' }); renderApiSubView(); showToast('已恢复跟随全局 API'); });
        scrollEl.querySelectorAll('.ctd-api-bundle-row').forEach(row => row.addEventListener('click', () => { updateThreadSettings(currentThreadId, { apiBundleId: row.dataset.bundleId || '' }); renderApiSubView(); showToast('已指定独立 API'); }));
    }

    function renderCotSubView() {
        const scrollEl = document.getElementById('ctdCotScroll');
        if (!scrollEl || !currentThreadId) return;
        const settings = getThreadSettings(currentThreadId);
        scrollEl.innerHTML = `<div class="ctd-card"><div class="ctd-row ctd-row-static"><div class="ctd-row-left"><div class="ctd-row-title">显示思维链</div></div><div class="ctd-row-right"><button type="button" class="ctd-switch ${settings.cotShow ? 'on' : ''}" id="ctdCotShowSwitch" aria-label="显示思维链"></button></div></div></div><div class="ctd-card ctd-field-card"><div class="ctd-field-label">自定义思维链</div><textarea class="ctd-textarea" id="ctdCotTextarea" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="输入自定义思维链内容...">${escapeHtml(settings.cotCustom || '')}</textarea></div><button type="button" class="ctd-primary-btn" id="ctdCotSaveBtn">保存</button>`;
        bindAllPressed(scrollEl);
        document.getElementById('ctdCotShowSwitch').addEventListener('click', (e) => { e.stopPropagation(); const next = updateThreadSettings(currentThreadId, { cotShow: !getThreadSettings(currentThreadId).cotShow }); e.currentTarget.classList.toggle('on', next.cotShow); showToast(next.cotShow ? '已开启显示思维链' : '已关闭显示思维链'); });
        document.getElementById('ctdCotSaveBtn').addEventListener('click', () => { const ta = document.getElementById('ctdCotTextarea'); ta.blur(); updateThreadSettings(currentThreadId, { cotCustom: ta.value.trim() }); showToast('已保存思维链设置'); });
    }

    function renderVoiceSubView() {
        const scrollEl = document.getElementById('ctdVoiceScroll');
        if (!scrollEl || !currentThreadId) return;
        const settings = getThreadSettings(currentThreadId), provider = getProviderMeta(settings.voiceProvider), region = settings.voiceMinimaxRegion || 'cn';
        const providerGridHtml = VOICE_PROVIDERS.map(p => `<button type="button" class="ctd-provider-pill ${p.id === provider.id ? 'active' : ''}" data-provider="${p.id}">${escapeHtml(p.label)}</button>`).join('');
        const regionHtml = provider.id === 'minimax' ? `<div class="ctd-region-bar"><button type="button" class="ctd-region-btn ${region === 'cn' ? 'active' : ''}" data-mm-region="cn">国内站</button><button type="button" class="ctd-region-btn ${region === 'intl' ? 'active' : ''}" data-mm-region="intl">国际站</button></div>` : '';
        const groupIdHtml = provider.needGroupId ? `<div class="ctd-input-label">Group ID</div><input type="text" class="ctd-input-clean" id="ctdVoiceGroupInput" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="输入 MiniMax Group ID" value="${escapeHtml(settings.voiceGroupId || '')}">` : '';
        scrollEl.innerHTML = `
            <div class="ctd-card">
                <div class="ctd-row ctd-row-static"><div class="ctd-row-left"><div class="ctd-row-title">允许发送语音</div></div><div class="ctd-row-right"><button type="button" class="ctd-switch ${settings.voiceEnabled ? 'on' : ''}" id="ctdVoiceEnableSw" aria-label="允许发送语音"></button></div></div>
                <div class="ctd-row ctd-row-static"><div class="ctd-row-left"><div class="ctd-row-title">自动播放</div></div><div class="ctd-row-right"><button type="button" class="ctd-switch ${settings.voiceAutoPlay ? 'on' : ''}" id="ctdVoiceAutoSw" aria-label="自动播放"></button></div></div>
                <div class="ctd-row ctd-row-static"><div class="ctd-row-left"><div class="ctd-row-title">自动标注情绪</div></div><div class="ctd-row-right"><button type="button" class="ctd-switch ${settings.voiceEmotionTag ? 'on' : ''}" id="ctdVoiceEmotionSw" aria-label="自动标注情绪"></button></div></div>
            </div>
            <div class="ctd-card ctd-field-card">
                <div class="ctd-field-label">模型配置</div>
                <div class="ctd-provider-grid">${providerGridHtml}</div>
                ${regionHtml}
                <div class="ctd-input-label">接口地址（支持修改为第三方中转）</div>
                <input type="text" class="ctd-input-clean" id="ctdVoiceUrlInput" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="https://..." value="${escapeHtml(settings.voiceApiUrl || '')}">
                <div class="ctd-input-label">API Key</div>
                <input type="password" class="ctd-input-clean" id="ctdVoiceKeyInput" autocomplete="off" placeholder="输入 API Key" value="${escapeHtml(settings.voiceApiKey || '')}">
                ${groupIdHtml}
                <div class="ctd-input-label">模型名称</div>
                <div class="ctd-inline-input-row"><input type="text" class="ctd-input-clean" id="ctdVoiceModelInput" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="输入或拉取模型名" value="${escapeHtml(settings.voiceModel || '')}"><button type="button" class="ctd-fetch-btn" id="ctdVoiceFetchBtn">拉取</button></div>
                <div class="ctd-input-label">音色 ID</div>
                <input type="text" class="ctd-input-clean" id="ctdVoiceIdInput" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="${escapeHtml(provider.voicePlaceholder)}" value="${escapeHtml(settings.voiceVoiceId || '')}">
                <div class="ctd-input-label">语速</div>
                <input type="text" class="ctd-input-clean" id="ctdVoiceSpeedInput" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="1.0" value="${escapeHtml(settings.voiceSpeed || '1.0')}">
            </div>
            <button type="button" class="ctd-primary-btn" id="ctdVoiceSaveBtn">保存配置</button>
        `;
        bindAllPressed(scrollEl);
        const bindVSw = (id, key) => document.getElementById(id).addEventListener('click', (e) => { e.stopPropagation(); const next = updateThreadSettings(currentThreadId, { [key]: !getThreadSettings(currentThreadId)[key] }); e.currentTarget.classList.toggle('on', next[key]); });
        bindVSw('ctdVoiceEnableSw', 'voiceEnabled'); bindVSw('ctdVoiceAutoSw', 'voiceAutoPlay'); bindVSw('ctdVoiceEmotionSw', 'voiceEmotionTag');
        scrollEl.querySelectorAll('.ctd-provider-pill').forEach(btn => btn.addEventListener('click', () => {
            const pid = btn.dataset.provider, meta = getProviderMeta(pid), cur = getThreadSettings(currentThreadId);
            let autoUrl = meta.defaultUrl || '';
            if (pid === 'minimax') autoUrl = (cur.voiceMinimaxRegion === 'intl') ? meta.intlUrl : meta.cnUrl;
            updateThreadSettings(currentThreadId, { voiceProvider: pid, voiceApiUrl: autoUrl, voiceModel: meta.defaultModel || '' });
            renderVoiceSubView();
        }));
        scrollEl.querySelectorAll('.ctd-region-btn').forEach(btn => btn.addEventListener('click', () => {
            const reg = btn.dataset.mmRegion, meta = getProviderMeta('minimax');
            updateThreadSettings(currentThreadId, { voiceMinimaxRegion: reg, voiceApiUrl: reg === 'intl' ? meta.intlUrl : meta.cnUrl });
            renderVoiceSubView();
        }));
        const fetchBtn = document.getElementById('ctdVoiceFetchBtn');
        fetchBtn.addEventListener('click', async () => {
            if (document.activeElement) document.activeElement.blur();
            const curUrl = document.getElementById('ctdVoiceUrlInput').value.trim(), curKey = document.getElementById('ctdVoiceKeyInput').value.trim(), curModel = document.getElementById('ctdVoiceModelInput').value.trim();
            fetchBtn.textContent = '拉取中...'; fetchBtn.disabled = true;
            try {
                const { models, source } = await fetchVoiceModelsList(provider.id, curUrl, curKey);
                if (!models.length) { showToast('未拉取到模型，请核对接口地址与 API Key'); return; }
                openActionSheet({
                    title: source === 'remote' ? '选择拉取的模型' : '选择官方常用模型', searchable: models.length > 6, searchPlaceholder: '搜索模型名称...',
                    actions: models.map(m => ({ label: m + (curModel === m ? ' ✓' : ''), selected: curModel === m, onClick: () => { document.getElementById('ctdVoiceModelInput').value = m; updateThreadSettings(currentThreadId, { voiceModel: m }); showToast('已选择模型'); } }))
                });
            } finally { fetchBtn.textContent = '拉取'; fetchBtn.disabled = false; }
        });
        document.getElementById('ctdVoiceSaveBtn').addEventListener('click', () => {
            if (document.activeElement) document.activeElement.blur();
            const groupInput = document.getElementById('ctdVoiceGroupInput');
            updateThreadSettings(currentThreadId, {
                voiceApiUrl: document.getElementById('ctdVoiceUrlInput').value.trim(), voiceApiKey: document.getElementById('ctdVoiceKeyInput').value.trim(),
                voiceGroupId: groupInput ? groupInput.value.trim() : '', voiceModel: document.getElementById('ctdVoiceModelInput').value.trim(),
                voiceVoiceId: document.getElementById('ctdVoiceIdInput').value.trim(), voiceSpeed: document.getElementById('ctdVoiceSpeedInput').value.trim() || '1.0'
            });
            showToast('语音模型配置已保存');
        });
    }

    function renderVoiceLoreView() {
        const scrollEl = document.getElementById('ctdVoiceLoreScroll');
        if (!scrollEl || !currentThreadId) return;
        const settings = getThreadSettings(currentThreadId), books = getAvailableLorebooks();
        const selectedSet = new Set(Array.isArray(settings.voiceLoreIds) ? settings.voiceLoreIds : []);
        const toggleHtml = `<div class="ctd-card"><div class="ctd-row ctd-row-static"><div class="ctd-row-left"><div class="ctd-row-title">启用语音模型世界书</div></div><div class="ctd-row-right"><button type="button" class="ctd-switch ${settings.voiceLoreOverride ? 'on' : ''}" id="ctdVoiceLoreSwitch" aria-label="启用语音模型世界书"></button></div></div></div>`;
        const booksHtml = !books.length ? `<div class="ctd-empty-hint">暂无可用世界书，请先在「世界书」中添加</div>` : `<div class="ctd-section-label">选择语音专属世界书（可多选）</div><div class="ctd-card" style="${settings.voiceLoreOverride ? '' : 'opacity:0.55;'}">` + books.map(b => {
            const checked = selectedSet.has(b.id), entryCount = Array.isArray(b.entries) ? b.entries.length : 0;
            return `<div class="ctd-row ctd-vlore-book-row" data-book-id="${escapeHtml(b.id)}"><div class="ctd-row-left"><div class="ctd-row-title">${escapeHtml(b.name || b.title || '未命名世界书')}</div>${entryCount ? `<div class="ctd-row-sub">${entryCount} 条词条</div>` : ''}</div><div class="ctd-row-right"><div class="ctd-check-circle ${checked ? 'checked' : ''}">${checked ? SVG_CHECK : ''}</div></div></div>`;
        }).join('') + `</div>`;
        scrollEl.innerHTML = toggleHtml + booksHtml;
        bindAllPressed(scrollEl);
        document.getElementById('ctdVoiceLoreSwitch').addEventListener('click', (e) => { e.stopPropagation(); const next = updateThreadSettings(currentThreadId, { voiceLoreOverride: !getThreadSettings(currentThreadId).voiceLoreOverride }); renderVoiceLoreView(); showToast(next.voiceLoreOverride ? '已启用语音模型世界书' : '已关闭语音模型世界书'); });
        scrollEl.querySelectorAll('.ctd-vlore-book-row').forEach(row => row.addEventListener('click', () => {
            const bid = row.dataset.bookId, cur = getThreadSettings(currentThreadId), set = new Set(Array.isArray(cur.voiceLoreIds) ? cur.voiceLoreIds : []);
            if (set.has(bid)) set.delete(bid); else set.add(bid);
            updateThreadSettings(currentThreadId, { voiceLoreOverride: true, voiceLoreIds: Array.from(set) });
            renderVoiceLoreView();
        }));
    }

    function renderSearchView() {
        const scrollEl = document.getElementById('ctdSearchScroll');
        if (!scrollEl || !currentThreadId) return;
        const realTimeOn = Boolean(getThreadSettings(currentThreadId).realTime);
        scrollEl.innerHTML = `<div class="ctd-search-box"><span class="ctd-search-icon">${SVG_SEARCH}</span><input type="text" class="ctd-search-input" id="ctdSearchInput" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="搜索聊天内容" value="${escapeHtml(searchKeyword)}"><button type="button" class="ctd-search-clear ${searchKeyword ? 'visible' : ''}" id="ctdSearchClear">${SVG_CLEAR}</button></div><div class="ctd-card"><div class="ctd-row ctd-row-static"><div class="ctd-row-left"><div class="ctd-row-title">感知真实时间</div></div><div class="ctd-row-right"><button type="button" class="ctd-switch ${realTimeOn ? 'on' : ''}" id="ctdRealTimeSwitch" aria-label="感知真实时间"></button></div></div></div><div class="ctd-calendar-wrap" id="ctdCalendarSlot"></div><div id="ctdSearchResultSlot"></div>`;
        bindAllPressed(scrollEl);
        const inputEl = document.getElementById('ctdSearchInput'), clearBtn = document.getElementById('ctdSearchClear');
        inputEl.addEventListener('input', () => { searchKeyword = inputEl.value.trim(); clearBtn.classList.toggle('visible', Boolean(searchKeyword)); renderSearchBody(); });
        clearBtn.addEventListener('click', () => { searchKeyword = ''; inputEl.value = ''; clearBtn.classList.remove('visible'); inputEl.focus(); renderSearchBody(); });
        document.getElementById('ctdRealTimeSwitch').addEventListener('click', (e) => { e.stopPropagation(); const next = updateThreadSettings(currentThreadId, { realTime: !getThreadSettings(currentThreadId).realTime }); e.currentTarget.classList.toggle('on', next.realTime); selectedDateStr = ''; renderSearchBody(); });
        renderSearchBody();
    }

    function renderSearchBody() {
        const calSlot = document.getElementById('ctdCalendarSlot'), resultSlot = document.getElementById('ctdSearchResultSlot');
        if (!calSlot || !resultSlot || !currentThreadId) return;
        const settings = getThreadSettings(currentThreadId), realTimeOn = Boolean(settings.realTime), msgs = getThreadMessages(currentThreadId);
        if (!realTimeOn) calSlot.innerHTML = '';
        else if (selectedDateStr) {
            const [y, m, d] = selectedDateStr.split('-');
            calSlot.innerHTML = `<div class="ctd-date-pill-bar"><span class="ctd-date-pill-text">已选日期：${Number(y)}年${Number(m)}月${Number(d)}日</span><button type="button" class="ctd-date-pill-clear" id="ctdClearDateBtn">重选日期</button></div>`;
            bindAllPressed(calSlot);
            document.getElementById('ctdClearDateBtn').addEventListener('click', () => { selectedDateStr = ''; renderSearchBody(); });
        } else {
            const msgDates = new Set(); msgs.forEach(m => { const ds = getMsgDateStr(m); if (ds) msgDates.add(ds); });
            const firstDay = new Date(calYear, calMonth, 1).getDay(), daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
            let daysHtml = '';
            for (let i = 0; i < firstDay; i++) daysHtml += `<div class="ctd-cal-day"></div>`;
            for (let day = 1; day <= daysInMonth; day++) {
                const ds = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`, hasMsg = msgDates.has(ds);
                daysHtml += `<div class="ctd-cal-day ${hasMsg ? 'has-msg' : ''}" ${hasMsg ? `data-date="${ds}"` : ''}>${day}</div>`;
            }
            calSlot.innerHTML = `<div class="ctd-calendar-card"><div class="ctd-cal-header"><div class="ctd-cal-month">${calYear}年${calMonth + 1}月</div><div class="ctd-cal-nav"><button type="button" class="ctd-cal-nav-btn" id="ctdCalPrev">${SVG_BACK}</button><button type="button" class="ctd-cal-nav-btn" id="ctdCalNext">${SVG_CHEVRON}</button></div></div><div class="ctd-cal-weekdays"><span class="ctd-cal-weekday">日</span><span class="ctd-cal-weekday">一</span><span class="ctd-cal-weekday">二</span><span class="ctd-cal-weekday">三</span><span class="ctd-cal-weekday">四</span><span class="ctd-cal-weekday">五</span><span class="ctd-cal-weekday">六</span></div><div class="ctd-cal-grid">${daysHtml}</div></div>`;
            bindAllPressed(calSlot);
            document.getElementById('ctdCalPrev').addEventListener('click', () => { calMonth--; if (calMonth < 0) { calMonth = 11; calYear--; } renderSearchBody(); });
            document.getElementById('ctdCalNext').addEventListener('click', () => { calMonth++; if (calMonth > 11) { calMonth = 0; calYear++; } renderSearchBody(); });
            calSlot.querySelectorAll('.ctd-cal-day.has-msg').forEach(el => el.addEventListener('click', () => { selectedDateStr = el.dataset.date; renderSearchBody(); }));
        }
        if (realTimeOn && !selectedDateStr && !searchKeyword) { resultSlot.innerHTML = `<div class="ctd-empty-hint">点击黑色日期可查看当日记录</div>`; return; }
        let indexed = msgs.map((m, origIdx) => ({ m, origIdx }));
        if (realTimeOn && selectedDateStr) indexed = indexed.filter(x => getMsgDateStr(x.m) === selectedDateStr);
        if (searchKeyword) { const kw = searchKeyword.toLowerCase(); indexed = indexed.filter(x => formatMsgPreview(x.m).toLowerCase().includes(kw)); }
        if (!indexed.length) { resultSlot.innerHTML = `<div class="ctd-empty-hint">${selectedDateStr ? '该日期暂无聊天记录' : '未找到相关聊天记录'}</div>`; return; }
        const thread = getThreadById(currentThreadId);
        resultSlot.innerHTML = `<div class="ctd-msg-list">` + indexed.slice().reverse().map(({ m, origIdx }) => {
            let senderName = '我';
            if (m.sender !== 'me') {
                const c = m.charId ? getCharById(m.charId) : (thread && thread.charId ? getCharById(thread.charId) : null);
                senderName = (c && (c.name || c.nickname)) || getDisplayName(thread, settings);
            }
            return `<div class="ctd-msg-item ctd-search-jump-item" data-jump-id="${escapeHtml(m.id || '')}" data-jump-idx="${origIdx}"><div class="ctd-msg-meta"><span class="ctd-msg-sender">${escapeHtml(senderName)}</span><span class="ctd-msg-time">${escapeHtml(formatMsgTimeLabel(m, realTimeOn))}</span></div><div class="ctd-msg-body">${escapeHtml(formatMsgPreview(m))}</div></div>`;
        }).join('') + `</div>`;
        bindAllPressed(resultSlot);
        resultSlot.querySelectorAll('.ctd-search-jump-item').forEach(item => item.addEventListener('click', () => jumpToMessageInRoom(item.dataset.jumpId, Number(item.dataset.jumpIdx))));
    }

    function renderPresetView() {
        const scrollEl = document.getElementById('ctdPresetScroll');
        if (!scrollEl || !currentThreadId) return;
        const selectedId = getThreadSettings(currentThreadId).presetId || '', presets = getAvailableOnlinePresets();
        const globalPreset = getGlobalActivePreset(), globalName = globalPreset ? (globalPreset.name || '未命名预设') : '未选择';
        const followHtml = `<div class="ctd-card"><div class="ctd-row" id="ctdPresetFollowGlobalRow"><div class="ctd-row-left"><div class="ctd-row-title">跟随全局预设</div><div class="ctd-row-sub">当前全局：${escapeHtml(globalName)}</div></div><div class="ctd-row-right"><div class="ctd-check-circle ${!selectedId ? 'checked' : ''}">${!selectedId ? SVG_CHECK : ''}</div></div></div></div>`;
        const listHtml = !presets.length ? `<div class="ctd-empty-hint">暂无可用预设，请先在「预设」中添加</div>` : `<div class="ctd-section-label">指定专属预设（单选）</div><div class="ctd-card">` + presets.map(p => {
            const count = Array.isArray(p.prompts) ? p.prompts.length : (Array.isArray(p.items) ? p.items.length : 0);
            return `<div class="ctd-row ctd-preset-item-row" data-preset-id="${escapeHtml(p.id)}"><div class="ctd-row-left"><div class="ctd-row-title">${escapeHtml(p.name || '未命名预设')}</div>${count ? `<div class="ctd-row-sub">${count} 条提示词</div>` : ''}</div><div class="ctd-row-right"><div class="ctd-check-circle ${selectedId === p.id ? 'checked' : ''}">${selectedId === p.id ? SVG_CHECK : ''}</div></div></div>`;
        }).join('') + `</div>`;
        scrollEl.innerHTML = followHtml + listHtml;
        bindAllPressed(scrollEl);
        document.getElementById('ctdPresetFollowGlobalRow').addEventListener('click', () => { updateThreadSettings(currentThreadId, { presetId: '' }); renderPresetView(); showToast('已恢复跟随全局预设'); });
        scrollEl.querySelectorAll('.ctd-preset-item-row').forEach(row => row.addEventListener('click', () => { updateThreadSettings(currentThreadId, { presetId: row.dataset.presetId || '' }); renderPresetView(); showToast('已指定专属预设'); }));
    }

    function renderLoreView() {
        const scrollEl = document.getElementById('ctdLoreScroll');
        if (!scrollEl || !currentThreadId) return;
        const settings = getThreadSettings(currentThreadId), books = getAvailableLorebooks();
        const selectedSet = new Set(Array.isArray(settings.loreIds) ? settings.loreIds : []);
        const toggleHtml = `<div class="ctd-card"><div class="ctd-row ctd-row-static"><div class="ctd-row-left"><div class="ctd-row-title">启用单独挂载</div></div><div class="ctd-row-right"><button type="button" class="ctd-switch ${settings.loreOverride ? 'on' : ''}" id="ctdLoreOverrideSwitch" aria-label="启用单独挂载"></button></div></div></div>`;
        const booksHtml = !books.length ? `<div class="ctd-empty-hint">暂无可用世界书，请先在「世界书」中添加</div>` : `<div class="ctd-section-label">选择世界书（可多选）</div><div class="ctd-card" style="${settings.loreOverride ? '' : 'opacity:0.55;'}">` + books.map(b => {
            const checked = selectedSet.has(b.id), entryCount = Array.isArray(b.entries) ? b.entries.length : 0;
            return `<div class="ctd-row ctd-lore-book-row" data-book-id="${escapeHtml(b.id)}"><div class="ctd-row-left"><div class="ctd-row-title">${escapeHtml(b.name || b.title || '未命名世界书')}</div>${entryCount ? `<div class="ctd-row-sub">${entryCount} 条词条</div>` : ''}</div><div class="ctd-row-right"><div class="ctd-check-circle ${checked ? 'checked' : ''}">${checked ? SVG_CHECK : ''}</div></div></div>`;
        }).join('') + `</div>`;
        scrollEl.innerHTML = toggleHtml + booksHtml;
        bindAllPressed(scrollEl);
        document.getElementById('ctdLoreOverrideSwitch').addEventListener('click', (e) => { e.stopPropagation(); const next = updateThreadSettings(currentThreadId, { loreOverride: !getThreadSettings(currentThreadId).loreOverride }); renderLoreView(); showToast(next.loreOverride ? '已开启单独挂载' : '已切换为跟随全局'); });
        scrollEl.querySelectorAll('.ctd-lore-book-row').forEach(row => row.addEventListener('click', () => {
            const bid = row.dataset.bookId, cur = getThreadSettings(currentThreadId), set = new Set(Array.isArray(cur.loreIds) ? cur.loreIds : []);
            if (set.has(bid)) set.delete(bid); else set.add(bid);
            updateThreadSettings(currentThreadId, { loreOverride: true, loreIds: Array.from(set) });
            renderLoreView();
        }));
    }

    function pickChatBackground() {
        openNativeFilePicker('image/*', (file) => {
            const reader = new FileReader();
            reader.onload = async () => {
                const dataUrl = reader.result;
                if (!dataUrl) return;
                try {
                    if (window.PhoneDB && typeof window.PhoneDB.set === 'function') await window.PhoneDB.set('chat_bg_' + currentThreadId, dataUrl);
                    updateThreadSettings(currentThreadId, { hasBg: true });
                    await syncRoomBackgroundUI(); renderMainBody(); showToast('已更新聊天背景');
                } catch (e) { showToast('背景保存失败'); }
            };
            reader.readAsDataURL(file);
        });
    }
    function exportThreadMessages(thread) {
        if (!currentThreadId) return;
        const msgs = getThreadMessages(currentThreadId), name = getDisplayName(thread, getThreadSettings(currentThreadId));
        const blob = new Blob([JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), threadId: currentThreadId, name, messages: msgs }, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob), a = document.createElement('a');
        a.href = url; a.download = `chat_${name}_${toDateStr(new Date())}.json`;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showToast(`已导出 ${msgs.length} 条记录`);
    }
    function importThreadMessages() {
        if (!currentThreadId) return;
        openNativeFilePicker('.json,application/json', (file) => {
            const reader = new FileReader();
            reader.onload = () => {
                try {
                    const parsed = JSON.parse(reader.result);
                    const arr = Array.isArray(parsed) ? parsed : (Array.isArray(parsed && parsed.messages) ? parsed.messages : null);
                    if (!arr) { showToast('文件格式无效'); return; }
                    saveJSON(MSGS_PREFIX + currentThreadId, arr);
                    const threads = loadJSON(THREADS_KEY, []), idx = threads.findIndex(t => t.id === currentThreadId);
                    if (idx >= 0 && arr.length) {
                        const last = arr[arr.length - 1];
                        threads[idx].lastMsg = formatMsgPreview(last);
                        threads[idx].lastTime = formatMsgTimeLabel(last, false);
                        saveJSON(THREADS_KEY, threads);
                    }
                    showToast(`已导入 ${arr.length} 条记录`);
                } catch (e) { showToast('导入文件解析失败'); }
            };
            reader.readAsText(file);
        });
    }
    function clearThreadMessages() {
        if (!currentThreadId) return;
        saveJSON(MSGS_PREFIX + currentThreadId, []);
        const threads = loadJSON(THREADS_KEY, []), idx = threads.findIndex(t => t.id === currentThreadId);
        if (idx >= 0) { threads[idx].lastMsg = ''; threads[idx].lastTime = ''; saveJSON(THREADS_KEY, threads); }
        const msgBox = document.getElementById('ctRoomMessages');
        if (msgBox) msgBox.innerHTML = '';
    }

    function syncActiveRoomIfChanged() {
        if (!isRoomCurrentlyOpen()) {
            if (lastAppliedRoomTid !== null) {
                lastAppliedRoomTid = null;
                currentThreadId = null;
                clearRoomSkinClass();
            }
            return;
        }
        const liveTid = resolveActiveThreadId();
        if (!liveTid) return;
        if (liveTid !== lastAppliedRoomTid) {
            lastAppliedRoomTid = liveTid;
            syncRoomTitleAndBellUI();
            syncRoomBackgroundUI();
            syncRoomCustomAvatarsUI();
            applyRoomThemeStyle(liveTid);
        } else {
            syncRoomTitleAndBellUI();
            syncRoomCustomAvatarsUI();
            syncRoomSkinClass(liveTid);
        }
    }

    function setupObserversAndHooks() {
        document.addEventListener('click', (e) => {
            if (e.target.closest('#ctRoomMoreBtn')) { e.preventDefault(); e.stopImmediatePropagation(); openDetails(resolveActiveThreadId()); return; }
            if (e.target.closest('#ctRoomSendBtn')) {
                const tid = resolveActiveThreadId();
                if (tid && getThreadSettings(tid).blocked) { e.preventDefault(); e.stopImmediatePropagation(); showToast('已拉黑该联系人，请先解除拉黑'); return; }
            }
            const entry = e.target.closest('#app-chat [data-thread-id], #app-chat [data-pinned-id]');
            if (entry) {
                const tid = entry.dataset.threadId || entry.dataset.pinnedId || '';
                if (tid) currentThreadId = tid;
                setTimeout(syncActiveRoomIfChanged, 40);
            }
        }, true);

        window.addEventListener('phone:chat-room-opened', (e) => {
            const tid = (e && e.detail && e.detail.threadId) || resolveActiveThreadId();
            if (tid) { currentThreadId = tid; lastAppliedRoomTid = null; syncActiveRoomIfChanged(); }
        });
        window.addEventListener('phone:chat-room-closed', () => {
            currentThreadId = null;
            lastAppliedRoomTid = null;
            clearRoomSkinClass();
            setTimeout(() => syncHomeListUI(), 60);
        });

        const appChat = document.getElementById('app-chat');
        if (appChat) {
            let syncQueued = false;
            new MutationObserver(() => {
                if (syncQueued) return;
                syncQueued = true;
                requestAnimationFrame(() => { syncQueued = false; syncHomeListUI(); syncActiveRoomIfChanged(); });
            }).observe(appChat, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style'] });
        }
        const roomBackBtn = document.getElementById('ctRoomBackBtn');
        if (roomBackBtn) roomBackBtn.addEventListener('click', () => {
            currentThreadId = null;
            lastAppliedRoomTid = null;
            clearRoomSkinClass();
            setTimeout(() => syncHomeListUI(), 60);
        });
    }

    window.PhoneChatDetails = {
        open: openDetails,
        close: closeDetails,
        getSettings: getThreadSettings,
        getActiveSkin: (threadId) => (getThreadSettings(threadId || resolveActiveThreadId()).uiThemeSkin === 'wechat' ? 'wechat' : 'default'),
        getEffectivePreset: (threadId) => getPresetDisplayInfo(getThreadSettings(threadId || resolveActiveThreadId())).preset,
        getEffectiveLorebookIds: (threadId) => { const s = getThreadSettings(threadId || resolveActiveThreadId()); return !s.loreOverride ? null : (Array.isArray(s.loreIds) ? s.loreIds : []); },
        getEffectiveVoiceLorebookIds: (threadId) => { const s = getThreadSettings(threadId || resolveActiveThreadId()); return !s.voiceLoreOverride ? [] : (Array.isArray(s.voiceLoreIds) ? s.voiceLoreIds : []); },
        getRealContext: async (threadId) => {
            const s = getThreadSettings(threadId || resolveActiveThreadId()), cache = getRealContextCache();
            if ((s.realWeather || s.realLocation) && (!cache.updatedAt || Date.now() - cache.updatedAt > 600000)) {
                try {
                    const fresh = await refreshRealContext(s.realLocation, s.realWeather);
                    return { realTime: Boolean(s.realTime), timeText: s.realTime ? new Date().toLocaleString('zh-CN', { hour12: false }) : '', weatherText: s.realWeather ? (fresh.weatherText || '') : '', locationText: s.realLocation ? (fresh.locationText || '') : '' };
                } catch (e) {}
            }
            return { realTime: Boolean(s.realTime), timeText: s.realTime ? new Date().toLocaleString('zh-CN', { hour12: false }) : '', weatherText: s.realWeather ? (cache.weatherText || '') : '', locationText: s.realLocation ? (cache.locationText || '') : '' };
        }
    };

    function init() { setupKeyboardViewportFix(); setupObserversAndHooks(); loadAllUploadedFonts(); syncHomeListUI(); syncActiveRoomIfChanged(); }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
