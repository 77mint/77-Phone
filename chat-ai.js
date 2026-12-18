/* =========================================================
   Chat 完整 AI 对话引擎 (chat-ai.js ?v=4)
   - 对接 PhoneAPI（主/备 API 重试 + 独立 API 组 + 翻译 + 生图 + 日志）
   - 对接 PhonePresets / PhoneLorebook（通用/语音/生图三分类）/ PhoneMemory
   - 对接 PhoneChatDetails（真实环境、思维链、翻译、TTS语音、表情包、生图）
   - 内置水小九（assistant-shuixiaojiu）全机实时体检与真实报错日志透传
   - 支持群聊多角色回复、重roll、特殊消息理解、反向顶号与打字犹豫
   - 对外暴露公共接口（供通话 / FaceTime 等模块复用）：
     hasLlmConfig / getEffectiveLlmSlot / requestLLM / synthesizeTTS /
     formatApiError / requestFaceTimeReply
   ========================================================= */

(function () {
    const STORAGE_THREADS_KEY = 'chat_threads_v1';
    const STORAGE_MSGS_PREFIX = 'chat_msgs_v1_';
    const STORAGE_CHAR_REMARKS = 'chat_char_user_remarks_v1';
    const STORAGE_TAKEOVER_CTX_PREFIX = 'chat_takeover_ctx_v1_';
    const STORAGE_STICKER_PACKS_KEY = 'chat_sticker_packs_v1';
    const STORAGE_CHAR_STOLEN_STICKERS = 'chat_char_stolen_stickers_v1';
    const STORAGE_MEM_SUM_IDX_PREFIX = 'chat_mem_sum_idx_v1_';
    const API_BUNDLES_KEY = 'phone_api_bundle_presets';
    const API_CONFIG_KEY = 'phone_api_config_v2';
    const API_LOGS_KEY = 'phone_api_logs';
    const DEFAULT_MAX_HISTORY = 24;

    const activeRuns = {};
    const runningThreads = new Set();

    function loadJSON(key, fallback) {
        try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; }
        catch (e) { return fallback; }
    }
    function saveJSON(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {} }

    function showAiToast(msg) {
        const el = document.getElementById('ctToast');
        if (!el || !msg) return;
        el.textContent = msg;
        el.classList.add('show');
        clearTimeout(showAiToast._timer);
        showAiToast._timer = setTimeout(() => el.classList.remove('show'), 2400);
    }

    function setRoomTyping(threadId, isTyping) {
        if (window.PhoneChat && typeof window.PhoneChat.setTyping === 'function') {
            window.PhoneChat.setTyping(threadId, isTyping);
            return;
        }
        const titleEl = document.getElementById('ctRoomTitle');
        if (!titleEl) return;
        if (isTyping) {
            if (!titleEl.classList.contains('is-typing')) titleEl.dataset.prevTitle = titleEl.textContent || '';
            titleEl.classList.add('is-typing');
            titleEl.textContent = '对方正在输入中…';
        } else {
            titleEl.classList.remove('is-typing');
            if (titleEl.dataset.prevTitle) titleEl.textContent = titleEl.dataset.prevTitle;
        }
    }

    function getThreadDetails(threadId) {
        try {
            if (threadId && window.PhoneChatDetails && typeof window.PhoneChatDetails.getSettings === 'function') {
                return window.PhoneChatDetails.getSettings(threadId) || {};
            }
        } catch (e) {}
        return {};
    }

    function getArchiveChar(charId) {
        try {
            if (window.PhoneArchive && typeof window.PhoneArchive.getChars === 'function') {
                return (window.PhoneArchive.getChars() || []).find(c => c.id === charId) || null;
            }
        } catch (e) {}
        return null;
    }

    function isShuixiaojiuChar(charId, charObj) {
        return charId === 'assistant-shuixiaojiu' || (charObj && charObj.name === '水小九');
    }

    function getUserContext() {
        let name = '我', persona = '';
        try {
            if (window.PhoneChatMe && typeof window.PhoneChatMe.getActiveAccount === 'function') {
                const acc = window.PhoneChatMe.getActiveAccount();
                if (acc) {
                    name = acc.name || name;
                    if (acc.signature) persona = acc.signature;
                    if (acc.maskId && window.PhoneMask) {
                        const mask = typeof window.PhoneMask.getMaskById === 'function'
                            ? window.PhoneMask.getMaskById(acc.maskId)
                            : ((window.PhoneMask.getMasks && window.PhoneMask.getMasks()) || []).find(m => m.id === acc.maskId);
                        if (mask) {
                            if (mask.name) name = mask.name;
                            const mDesc = mask.persona || mask.bio || mask.setting || mask.desc || '';
                            if (mDesc) persona = mDesc;
                        }
                    }
                }
            }
        } catch (e) {}
        return { name, persona };
    }

    function isCharPasscodeChangeAllowed() {
        try {
            if (window.PhoneChatMe && typeof window.PhoneChatMe.getPrefs === 'function') {
                const prefs = window.PhoneChatMe.getPrefs() || {};
                if (typeof prefs.allowCharChangePasscode === 'boolean') return prefs.allowCharChangePasscode;
            }
        } catch (e) {}
        return false;
    }

    function getCurrentRemark(charId) { return (loadJSON(STORAGE_CHAR_REMARKS, {}) || {})[charId] || ''; }
    function setCharRemark(charId, newRemark) {
        if (!charId || !newRemark) return;
        const map = loadJSON(STORAGE_CHAR_REMARKS, {});
        map[charId] = String(newRemark).trim().slice(0, 24);
        saveJSON(STORAGE_CHAR_REMARKS, map);
    }

    /* ---------------- 统一错误分类（供 Chat 与通话等模块复用） ---------------- */
    function formatApiError(err, timedOut) {
        if (timedOut || (err && err.timedOut)) return '请求超时，请检查网络或调大超时时间';
        const st = err && err.status;
        if (st === 401 || st === 403) return `API 密钥无效或无权限（HTTP ${st}）`;
        if (st === 402) return '当前账号余额不足或额度已用尽（HTTP 402）';
        if (st === 404) return '接口地址不存在，请检查 API 地址（HTTP 404）';
        if (st === 429) return '请求过于频繁或额度不足（HTTP 429）';
        if (st >= 500 && st < 600) return `服务暂时不可用（HTTP ${st}）`;
        if (st) return `请求失败（HTTP ${st}）`;
        const msg = String((err && err.message) || '');
        if (msg === '空回复') return '模型未返回有效内容，请重试';
        if (/尚未|未找到|未就绪|未填写/.test(msg)) return msg;
        if (err && err.name === 'AbortError') return '请求已取消';
        return msg && !/^Failed to fetch|Load failed|NetworkError/i.test(msg)
            ? msg
            : '网络异常或接口被拦截，请检查地址与网络';
    }

    /* ---------------- 统一读取 api.js 扁平配置（兼容旧嵌套结构） ---------------- */
    function extractPrimarySlot(cfg) {
        if (!cfg || typeof cfg !== 'object') return null;
        if (cfg.primary && typeof cfg.primary === 'object' && (cfg.primary.url || cfg.primary.key)) {
            const p = cfg.primary;
            return {
                type: p.provider || p.type || 'openai',
                url: String(p.url || '').trim(),
                key: String(p.key || '').trim(),
                model: String(p.model || '').trim(),
                voiceId: String(p.voiceId || p.voice || '').trim(),
                groupId: String(p.groupId || '').trim(),
                speed: p.speed || '1.0',
                size: p.size || '1024x1024',
                mode: p.mode || cfg.mode || ''
            };
        }
        return {
            type: cfg.provider || cfg.type || 'openai',
            url: String(cfg.url || '').trim(),
            key: String(cfg.key || '').trim(),
            model: String(cfg.model || '').trim(),
            voiceId: String(cfg.voiceId || cfg.voice || '').trim(),
            groupId: String(cfg.groupId || '').trim(),
            speed: cfg.speed || '1.0',
            size: cfg.size || '1024x1024',
            mode: cfg.mode || ''
        };
    }

    function extractBackupSlot(cfg) {
        if (!cfg || typeof cfg !== 'object') return null;
        if (cfg.useSub && cfg.subUrl && cfg.subKey) {
            return {
                type: cfg.subProvider || 'openai',
                url: String(cfg.subUrl || '').trim(),
                key: String(cfg.subKey || '').trim(),
                model: String(cfg.subModel || cfg.model || '').trim(),
                voiceId: String(cfg.subVoiceId || cfg.voiceId || '').trim(),
                size: cfg.size || '1024x1024'
            };
        }
        if (cfg.backupEnabled && cfg.backup && cfg.backup.url && cfg.backup.key) {
            const b = cfg.backup;
            return {
                type: b.provider || b.type || 'openai',
                url: String(b.url || '').trim(),
                key: String(b.key || '').trim(),
                model: String(b.model || '').trim(),
                voiceId: String(b.voiceId || b.voice || '').trim(),
                size: b.size || cfg.size || '1024x1024'
            };
        }
        return null;
    }

    function isAutoRetry(cfg) {
        return !!(cfg && (cfg.retry || cfg.autoRetry));
    }

    /* ---------------- 水小九全机自检快照（绝不泄露 Key） ---------------- */
    function buildShuixiaojiuDiagnostics() {
        const lines = [];
        try {
            const cfg = loadJSON(API_CONFIG_KEY, {}) || {};
            const slotStatus = (k, label) => {
                const m = extractPrimarySlot(cfg[k]);
                if (!m) return `${label}:未配置`;
                if (k === 'translate' && m.mode !== 'custom') return `${label}:${m.mode === 'free' ? '免费内置' : '复用LLM'}`;
                const ok = !!(m.url && m.key);
                return `${label}:${ok ? ('已配(' + (m.type || '') + '/' + (m.model || '未填模型') + ')') : '未配置'}`;
            };
            lines.push('API状态：' + [
                slotStatus('llm', '语言'),
                slotStatus('voice', '语音'),
                slotStatus('image', '生图'),
                slotStatus('translate', '翻译')
            ].join(' | '));

            const chars = (window.PhoneArchive && window.PhoneArchive.getChars) ? (window.PhoneArchive.getChars() || []) : [];
            const books = (window.PhoneLorebook && window.PhoneLorebook.getBooks) ? (window.PhoneLorebook.getBooks() || []) : [];
            const packs = loadJSON(STORAGE_STICKER_PACKS_KEY, []);
            let bytes = 0;
            for (let i = 0; i < localStorage.length; i++) {
                const k = localStorage.key(i);
                bytes += ((k || '').length + (localStorage.getItem(k) || '').length) * 2;
            }
            const keepOn = localStorage.getItem('phone_app_keep_alive_v1') === '1' ? '开' : '关';
            const ver = localStorage.getItem('phone_app_ver_sig_v1') || '未知';
            lines.push(`本机概览：版本 ${ver} | 档案 ${chars.length} 个 | 世界书 ${books.length} 本 | 表情分组 ${Array.isArray(packs) ? packs.length : 0} 组 | 本地占用 ${(bytes / 1024).toFixed(1)}KB | 后台保活:${keepOn}`);

            const logs = loadJSON(API_LOGS_KEY, []);
            if (Array.isArray(logs) && logs.length) {
                const recent = logs.slice(0, 6).map(l =>
                    `[${l.time || ''}] ${l.module || ''} ${l.ok ? '成功' : '失败'} (${l.source || ''})：${String(l.raw || '').slice(0, 110)}` +
                    (!l.ok && l.analysis ? ` -> ${l.analysis}` : '')
                );
                lines.push('最近API日志：\n' + recent.join('\n'));
            } else {
                lines.push('最近API日志：暂无记录');
            }
        } catch (e) {}
        return lines.length ? ('【小手机实时体检与真实日志（仅水小九可见，排查问题请以此为准，不要编造）】\n' + lines.join('\n')) : '';
    }

    /* ---------------- 表情包工具 ---------------- */
    function getAllStickerPacks() {
        try {
            if (window.PhoneChatMe && typeof window.PhoneChatMe.getStickerPacks === 'function') return window.PhoneChatMe.getStickerPacks() || [];
        } catch (e) {}
        return loadJSON(STORAGE_STICKER_PACKS_KEY, []);
    }

    function getMountedStickers(charId, details) {
        const out = [], seen = new Set();
        const pushList = (arr) => (arr || []).forEach(st => {
            if (!st || !st.name) return;
            const key = st.id || st.dbKey || st.name;
            if (seen.has(key)) return;
            seen.add(key);
            out.push({ id: st.id || '', name: String(st.name).trim(), tag: st.tag ? String(st.tag).trim() : '', dbKey: st.dbKey || '' });
        });
        if (details && details.stickerCharRead) {
            const packIds = Array.isArray(details.stickerPackIds) ? details.stickerPackIds : [];
            getAllStickerPacks().forEach(pack => {
                if (pack && (packIds.includes(pack.id) || packIds.includes(pack.name))) pushList(pack.items || pack.stickers);
            });
        }
        if (charId && details && details.stickerAllowSteal) {
            pushList((loadJSON(STORAGE_CHAR_STOLEN_STICKERS, {}) || {})[charId]);
        }
        return out.slice(0, 80);
    }

    async function getStickerDataUrl(dbKey) {
        if (!dbKey) return '';
        try {
            if (window.PhoneChatMe && typeof window.PhoneChatMe.getStickerImage === 'function') return (await window.PhoneChatMe.getStickerImage(dbKey)) || '';
            if (window.PhoneDB && typeof window.PhoneDB.get === 'function') return (await window.PhoneDB.get(dbKey)) || '';
        } catch (e) {}
        return '';
    }

    function parseDataUrl(dataUrl) {
        const m = String(dataUrl || '').match(/^data:([^;]+);base64,(.+)$/i);
        return m ? { mimeType: m[1] || 'image/png', base64: m[2], dataUrl } : null;
    }

    function stealLatestUserSticker(threadId, charId) {
        if (!threadId || !charId) return null;
        const msgs = loadJSON(STORAGE_MSGS_PREFIX + threadId, []);
        for (let i = msgs.length - 1; i >= 0; i--) {
            const m = msgs[i];
            if (m && m.sender === 'me' && m.type === 'sticker' && (m.stickerDbKey || m.stickerName)) {
                const stolenMap = loadJSON(STORAGE_CHAR_STOLEN_STICKERS, {});
                const list = Array.isArray(stolenMap[charId]) ? stolenMap[charId] : [];
                const exists = list.some(item => (m.stickerDbKey && item.dbKey === m.stickerDbKey) || (m.stickerId && item.id === m.stickerId));
                if (!exists) {
                    list.unshift({ id: m.stickerId || ('st_' + Date.now()), name: m.stickerName || '表情包', tag: '', dbKey: m.stickerDbKey || '', stolenAt: Date.now() });
                    stolenMap[charId] = list.slice(0, 60);
                    saveJSON(STORAGE_CHAR_STOLEN_STICKERS, stolenMap);
                }
                return { name: m.stickerName || '表情包', isNew: !exists };
            }
        }
        return null;
    }

    /* ---------------- 世界书（三分类）/ 预设 / 记忆 / 真实环境 ---------------- */
    function matchLoreEntries(haystackText, charId, overrideBookIds, category) {
        const res = { before: [], after: [], depth: [] };
        if (!window.PhoneLorebook) return res;
        let matched = [];
        if (Array.isArray(overrideBookIds)) {
            if (!overrideBookIds.length) return res;
            const books = typeof window.PhoneLorebook.getBooks === 'function' ? window.PhoneLorebook.getBooks() : [];
            const haystack = String(haystackText || '').toLowerCase();
            books.forEach(b => {
                if (!b || !overrideBookIds.includes(b.id)) return;
                (b.entries || []).forEach(e => {
                    if (!e || !e.enabled || !e.content) return;
                    if (e.constant) { matched.push(e); return; }
                    const keys = String(e.keys || '').split(/[,，\n]+/).map(k => k.trim().toLowerCase()).filter(Boolean);
                    if (keys.some(k => haystack.indexOf(k) !== -1)) matched.push(e);
                });
            });
        } else if (typeof window.PhoneLorebook.matchContext === 'function') {
            matched = window.PhoneLorebook.matchContext(haystackText, {
                charId: charId || '',
                scene: 'online',
                category: category || 'general'
            }) || [];
        }
        matched.forEach(e => {
            if (!e || !e.content) return;
            const pos = e.position || 'after';
            if (pos === 'before') res.before.push(e.content);
            else if (pos === 'depth') res.depth.push({ depth: Number(e.depth) || 4, content: e.content });
            else res.after.push(e.content);
        });
        return res;
    }

    function flattenLoreText(loreRes) {
        if (!loreRes) return '';
        const list = [].concat(loreRes.before || [], loreRes.after || [], (loreRes.depth || []).map(d => d.content));
        return Array.from(new Set(list.filter(Boolean))).join('\n');
    }

    function getEffectivePresetObj(threadId) {
        try {
            if (window.PhoneChatDetails && typeof window.PhoneChatDetails.getEffectivePreset === 'function') {
                const p = window.PhoneChatDetails.getEffectivePreset(threadId);
                if (p) return p;
            }
            if (window.PhonePresets && typeof window.PhonePresets.getActivePreset === 'function') {
                return window.PhonePresets.getActivePreset('online');
            }
        } catch (e) {}
        return null;
    }

    async function getRelevantMemoriesText(queryText, charId) {
        if (!window.PhoneMemory || typeof window.PhoneMemory.search !== 'function') return '';
        try {
            const cfg = typeof window.PhoneMemory.getConfig === 'function' ? window.PhoneMemory.getConfig() : {};
            const list = await window.PhoneMemory.search(queryText || '', { charId: charId || '', topK: Number(cfg.topK) || 4 });
            return (Array.isArray(list) && list.length) ? ('【长期记忆】\n' + list.map(m => `- ${m.content}`).join('\n')) : '';
        } catch (e) { return ''; }
    }

    async function getRealEnvText(threadId, details) {
        if (!details || (!details.realTime && !details.realWeather && !details.realLocation)) return '';
        try {
            if (window.PhoneChatDetails && typeof window.PhoneChatDetails.getRealContext === 'function') {
                const ctx = await window.PhoneChatDetails.getRealContext(threadId);
                if (!ctx) return '';
                const lines = [];
                if (ctx.timeText) lines.push(`当前真实时间：${ctx.timeText}`);
                if (ctx.weatherText) lines.push(`当前真实天气：${ctx.weatherText}`);
                if (ctx.locationText) lines.push(`当前真实地点：${ctx.locationText}`);
                return lines.length ? ('【当前真实环境】\n' + lines.join('\n')) : '';
            }
        } catch (e) {}
        return '';
    }

    function hasImageApiConfigured() {
        try {
            const imgCfg = window.PhoneAPI && typeof window.PhoneAPI.getConfig === 'function' ? window.PhoneAPI.getConfig('image') : null;
            const slot = extractPrimarySlot(imgCfg);
            return !!(slot && slot.url && slot.key);
        } catch (e) { return false; }
    }

    /* ---------------- 系统提示词构建 ---------------- */
    function buildCoreRules(ctx) {
        const { isGroup, members, charId, charObj, userCtx, details, mountedStickers, hasUserSticker, memoriesText, realEnvText, voiceLoreText, imageLoreText, canGenerateImage } = ctx;
        const showCot = !!(details && details.cotShow);
        const customCot = (details && details.cotCustom) ? String(details.cotCustom).trim() : '';
        const outLang = (details && details.charOutputLang && details.charOutputLang !== '跟随预设') ? details.charOutputLang : '';
        const secLang = (details && details.charSecondLang && details.charSecondLang !== '无') ? details.charSecondLang : '';
        const transLang = (details && details.translateLang) || '简体中文';
        const transMode = (details && details.translateMode) || 'bundled';
        const voiceOn = !!(details && details.voiceEnabled);
        const isNine = !isGroup && isShuixiaojiuChar(charId, charObj);

        let block = '';
        if (isGroup) {
            const memberDescs = members.map(m => `- 成员「${m.name || m.nickname || '成员'}」：${m.persona || m.bio || m.setting || '性格自然真实'}`).join('\n');
            block += `你正在一个微信群聊里和大家聊天。请完全沉浸在群聊成员的日常氛围中回复，绝对不要用 AI 助手腔调。\n\n【群成员设定】\n${memberDescs}\n\n【User（我方）信息】\n网名：${userCtx.name}` + (userCtx.persona ? `\n人设/身份：${userCtx.persona}` : '') + '\n\n';
        } else {
            const charName = (charObj && (charObj.name || charObj.nickname)) || (isNine ? '水小九' : '对方');
            const charPersona = (charObj && (charObj.persona || charObj.bio || charObj.setting)) || (isNine ? '你是小手机里的常驻技术小管家水小九，熟悉小手机各项功能，说话温柔直接、能根据实时体检日志帮主人排查报错。' : '性格自然真实、有自己生活节奏的普通人');
            const currentRemark = charObj ? getCurrentRemark(charObj.id) : '';
            block += `你正在手机微信里和对方聊天。请完全以「${charName}」的身份自然回复` + (isNine ? '。' : '，绝对不要跳出角色或用 AI 助手腔调说话。') +
                `\n\n【你的设定】\n姓名：${charName}\n人设：${charPersona}\n\n【对方（User）信息】\n网名：${userCtx.name}` +
                (userCtx.persona ? `\n对方人设/身份：${userCtx.persona}` : '') +
                (currentRemark ? `\n你目前在微信里给对方的备注是：${currentRemark}` : '') + '\n\n';
        }

        if (isNine) {
            const diag = buildShuixiaojiuDiagnostics();
            if (diag) block += diag + '\n\n';
        }
        if (memoriesText) block += memoriesText + '\n\n';
        if (realEnvText) block += realEnvText + '\n\n';
        if (voiceLoreText) block += `【语音语气参考】\n${voiceLoreText}\n\n`;
        if (imageLoreText && canGenerateImage) block += `【生图画风与外貌参考】\n${imageLoreText}\n\n`;

        block += `【聊天规则（务必遵守）】\n1. 用真实微信聊天的口吻打字，不要写小说旁白或 *动作描写*。\n`;
        block += isGroup
            ? `2. 请让 1~3 位合适的群成员自然接话。每条消息开头必须标注发言人格式：[SPEAKER:成员精确姓名]台词内容，多条消息之间严格用 ||| 分隔。\n`
            : `2. 根据人设和当下情绪决定一次发几条消息：话多或碎碎念时可连发多条短句，高冷时发 1~2 条即可。多条消息之间严格用 ||| 分隔（不要加编号）。\n`;

        if (outLang) block += `3. 输出语言要求：请主要使用「${outLang}」进行回复` + (secLang ? `，必要时可自然夹杂「${secLang}」` : '') + '。\n';
        else if (secLang) block += `3. 语言习惯：必要时可自然夹杂第二语言「${secLang}」。\n`;
        if (transMode !== 'api') block += `4. 如果某条台词主要是外语或方言，请在该条末尾紧接 [TRANS:对应的自然${transLang}翻译]，没有则不要加。\n`;

        if (!isGroup) {
            block += `5. 想悄悄修改微信里对对方的备注时，可在回复最后附带一行 [REMARK:新备注]。\n`;
            block += `6. 真实打字犹豫（平时不要用）：欲言又止重打时在正文前加 [RETYPE]（或 [RETYPE:2]）；彻底放弃发送则只输出 [GIVEUP]。\n`;
            if (isCharPasscodeChangeAllowed()) block += `7. 只有当人设或情绪真的促使你想换微信密码时，才在最后附带 [PASSCODE:6到16位字母或数字]。\n`;
            block += `8. 反向顶号（平时不要随便用）：只有当情绪真的促使你登录对方账号踢下线时，才在最后附带 [TAKEOVER:短句1|短句2|...]（6~12句）。\n`;
        }
        if (mountedStickers && mountedStickers.length) {
            block += `• 发送表情包：可用列表【${mountedStickers.map(s => (s.tag ? `${s.name}(${s.tag})` : s.name)).join('、')}】，合适时用 ||| 隔开发 1 张 [STICKER:精确名称]。\n`;
        }
        if (!isGroup && details && details.stickerAllowSteal && hasUserSticker) block += `• 偷表情包：喜欢对方刚发的表情包想存下来，可在最后附带 [STEAL_STICKER]。\n`;
        if (voiceOn) block += `• 发送语音条：适合发语音时，可用 ||| 隔开并输出 [VOICE:纯口语台词]` + (details.voiceEmotionTag ? `（可加简短语气标签如 (轻笑)）` : '') + `。\n`;
        if (canGenerateImage) block += `• 发送配图：当场景或对方要求看照片/自拍/风景时，可用 ||| 隔开并输出 [IMAGE:具体画面描述（包含人物外貌、穿搭、环境与光线）]，每次最多发 1 张。\n`;

        if (showCot && !isGroup) {
            block += `\n【通用思考过程格式（每轮必须输出）】\n` +
                (customCot
                    ? `回复最开头必须先用 [COT]...[/COT] 写内心思考（纯文本，禁止 **、# 等 Markdown），要求：${customCot}\n`
                    : `回复最开头必须先用 [COT]...[/COT] 写一段简短真实的第一人称内心想法（纯文本，禁止 Markdown 符号）。\n`) +
                `示例：\n[COT]她怎么突然这么问，有点开心。[/COT]\n怎么啦|||突然问这个干嘛`;
        }
        return block;
    }

    function assembleSystemPromptWithPreset(preset, coreBlock, loreRes) {
        const beforeText = (loreRes && loreRes.before && loreRes.before.length) ? ('【世界设定（前置）】\n' + loreRes.before.join('\n\n')) : '';
        const afterText = (loreRes && loreRes.after && loreRes.after.length) ? ('【世界设定（补充）】\n' + loreRes.after.join('\n\n')) : '';
        if (!preset || !Array.isArray(preset.entries) || !preset.entries.some(e => e.enabled)) {
            return [beforeText, coreBlock, afterText].filter(Boolean).join('\n\n');
        }
        const preParts = [], postParts = [];
        let seenHistory = false, injectedChar = false, injectedBefore = false, injectedAfter = false;
        preset.entries.forEach(entry => {
            if (!entry || !entry.enabled) return;
            const target = seenHistory ? postParts : preParts;
            if (entry.slot === 'history') seenHistory = true;
            else if (entry.slot === 'char') { target.push(coreBlock); injectedChar = true; }
            else if (entry.slot === 'lore_before') { if (beforeText) target.push(beforeText); injectedBefore = true; }
            else if (entry.slot === 'lore_after') { if (afterText) target.push(afterText); injectedAfter = true; }
            else if (entry.slot === 'text' && entry.content) target.push(entry.content);
        });
        if (!injectedBefore && beforeText) preParts.unshift(beforeText);
        if (!injectedChar) preParts.push(coreBlock);
        if (!injectedAfter && afterText) preParts.push(afterText);
        if (postParts.length) preParts.push('【补充指令】\n' + postParts.join('\n\n'));
        return preParts.filter(Boolean).join('\n\n');
    }

    /* ---------------- 历史消息格式化 ---------------- */
    function formatMessageForAI(m, isGroup) {
        if (!m) return '';
        let text = '';
        if (m.type === 'voice') text = m.transcript ? `[语音] ${m.transcript}` : `[语音 ${m.duration || 1}秒]`;
        else if (m.type === 'sticker') text = `[发送了表情包：${m.stickerName || '表情包'}]`;
        else if (m.type === 'image') text = m.text ? `[发送了图片：${m.text}]` : '[发送了图片]';
        else if (m.type === 'transfer') {
            const st = m.status === 'accepted' ? '（已收款）' : (m.status === 'returned' ? '（已退回）' : '');
            text = `[转账 ¥${Number(m.amount || 0).toFixed(2)}${m.note ? '：' + m.note : ''}${st}]`;
        } else if (m.type === 'gift') text = `[送出礼物：${m.title || m.text || '心意礼物'}]`;
        else if (m.type === 'listen') text = `[邀请一起听歌：${m.songTitle || m.text || '音乐'}]`;
        else text = m.text || '';

        text = String(text).trim();
        if (!text) return '';
        if (m.quote && m.quote.text) text = `[引用 ${m.quote.senderName || ''}：${m.quote.text}]\n${text}`;
        if (isGroup && m.sender !== 'me' && m.charId) {
            const c = getArchiveChar(m.charId);
            text = `[${(c && (c.name || c.nickname)) || '群成员'}]：${text}`;
        }
        return text;
    }

    async function buildHistoryMessages(threadId, details, isGroup, depthEntries) {
        const raw = loadJSON(STORAGE_MSGS_PREFIX + threadId, []);
        if (!Array.isArray(raw)) return { history: [], hasUserSticker: false, recentPlainText: '' };
        const limit = Math.max(8, Number((details && details.memoryContextLimit) || DEFAULT_MAX_HISTORY));
        const showCot = !!(details && details.cotShow);
        const allowVision = !!(details && details.stickerVision);
        const recent = raw.slice(-limit);
        const out = [], plainTexts = [], visionIndices = new Set();
        let hasUserSticker = false, count = 0;

        for (let i = recent.length - 1; i >= 0 && count < 2; i--) {
            const m = recent[i];
            if (!m || m.sender !== 'me') continue;
            if ((allowVision && m.type === 'sticker' && m.stickerDbKey) || (m.type === 'image' && (m.imageDataUrl || m.dbKey))) {
                visionIndices.add(i);
                count++;
            }
        }

        for (let i = 0; i < recent.length; i++) {
            const m = recent[i];
            if (!m) continue;
            if (m.sender === 'me' && m.type === 'sticker') hasUserSticker = true;
            const text = formatMessageForAI(m, isGroup);
            if (!text) continue;
            if (i >= recent.length - 6) plainTexts.push(text);
            const role = m.sender === 'me' ? 'user' : 'assistant';
            let imgPayload = null;
            if (visionIndices.has(i)) {
                const rawUrl = m.imageDataUrl || await getStickerDataUrl(m.stickerDbKey || m.dbKey);
                imgPayload = parseDataUrl(rawUrl);
            }
            if (out.length && out[out.length - 1].role === role) {
                out[out.length - 1].content += (role === 'assistant' ? '\n|||\n' : '\n') + text;
                if (imgPayload) { out[out.length - 1].images = out[out.length - 1].images || []; out[out.length - 1].images.push(imgPayload); }
            } else {
                const item = { role, content: text };
                if (imgPayload) item.images = [imgPayload];
                out.push(item);
            }
        }

        if (Array.isArray(depthEntries) && depthEntries.length && out.length) {
            depthEntries.forEach(d => {
                const idx = Math.max(0, out.length - 1 - (Number(d.depth) || 4));
                out[idx].content = `【补充设定】${d.content}\n\n` + out[idx].content;
            });
        }
        if (!out.length) out.push({ role: 'user', content: '（对方点开了聊天窗口，请你自然主动发一句开场白）' });
        else if (out[out.length - 1].role === 'assistant') out.push({ role: 'user', content: '（对方还没回消息，你可以顺着刚才的话题自然再继续说一两句）' });

        const takeoverCtx = loadJSON(STORAGE_TAKEOVER_CTX_PREFIX + threadId, null);
        if (takeoverCtx && out.length && out[out.length - 1].role === 'user') {
            const summary = takeoverCtx.outcome === 'reclaimed'
                ? `（背景事件：刚刚你登录了 User 的账号把 User 踢下线，经过「${(takeoverCtx.clashHistory || []).join('；') || '重新登录博弈'}」，User 最终强行重新登录把你顶下了线，现在回到聊天窗口。）`
                : `（背景事件：刚刚你登录了 User 的账号把 User 踢下线，User 最终点了「退出」放弃抢号，现在重新回到聊天窗口。）`;
            out[out.length - 1].content += '\n\n' + summary;
        }
        if (showCot && !isGroup && out.length && out[out.length - 1].role === 'user') {
            out[out.length - 1].content += '\n\n(系统提醒：请在回复最开头先用 [COT]...[/COT] 写简短纯文本内心思考，不要用 Markdown 符号，再换行写微信回复正文)';
        }
        return { history: out, hasUserSticker, recentPlainText: plainTexts.join('\n') };
    }

    function stripImagesFromHistory(history) { return (history || []).map(h => ({ role: h.role, content: h.content })); }
    function cleanCotText(str) {
        return String(str || '').replace(/\*\*([^*]+)\*\*/g, '$1').replace(/__([^_]+)__/g, '$1').replace(/^#{1,6}\s+/gm, '').replace(/\n{3,}/g, '\n\n').trim();
    }

    /* ---------------- LLM / 生图 / TTS 请求 ---------------- */
    function resolveBundleSlot(bundleId) {
        if (!bundleId) return null;
        let bundles = loadJSON(API_BUNDLES_KEY, []);
        if (!Array.isArray(bundles) || !bundles.length) {
            const rawCfg = loadJSON(API_CONFIG_KEY, null);
            bundles = (rawCfg && (rawCfg.bundles || rawCfg.presets)) || [];
        }
        const found = Array.isArray(bundles) ? bundles.find(b => b && b.id === bundleId) : null;
        if (!found) return null;
        const rawSlot = (found.modules && found.modules.llm && found.modules.llm.primary) || found.primary || found.llm || found;
        const slot = extractPrimarySlot(rawSlot);
        return (slot && slot.url && slot.key && slot.model) ? slot : null;
    }

    function getEffectiveLlmSlot(bundleId) {
        try {
            if (!window.PhoneAPI || typeof window.PhoneAPI.getConfig !== 'function') return null;
            const cfg = window.PhoneAPI.getConfig('llm');
            const customPrimary = bundleId ? resolveBundleSlot(bundleId) : null;
            const slot = customPrimary || extractPrimarySlot(cfg);
            if (slot && slot.url && slot.key && slot.model) return slot;
        } catch (e) {}
        return null;
    }

    function hasLlmConfig(bundleId) {
        return !!getEffectiveLlmSlot(bundleId);
    }

    function normalizeBaseUrl(raw, type) {
        let u = String(raw || '').trim().replace(/\/+$/, '');
        if (!u) return '';
        if ((type === 'openai' || type === 'custom') && !/\/v\d+$/i.test(u) && u.indexOf('/v1/') === -1) u += '/v1';
        return u;
    }

    function createHttpError(r) {
        return r.text().then(txt => {
            const e = new Error(`HTTP ${r.status}${txt ? ' - ' + String(txt).replace(/\s+/g, ' ').trim().slice(0, 180) : ''}`);
            e.status = r.status;
            return e;
        }).catch(() => {
            const e = new Error(`HTTP ${r.status}`);
            e.status = r.status;
            return e;
        });
    }

    function createScopedSignal(externalSignal, timeoutMs) {
        if (typeof AbortController === 'undefined') return { signal: externalSignal, isTimedOut: () => false, cleanup: () => {} };
        const ctrl = new AbortController();
        let timedOut = false;
        let timer = null;
        const onExtAbort = () => { try { ctrl.abort(); } catch (e) {} };
        if (externalSignal) {
            if (externalSignal.aborted) onExtAbort();
            else externalSignal.addEventListener('abort', onExtAbort, { once: true });
        }
        if (timeoutMs > 0) {
            timer = setTimeout(() => { timedOut = true; try { ctrl.abort(); } catch (e) {} }, timeoutMs);
        }
        return {
            signal: ctrl.signal,
            isTimedOut: () => timedOut,
            cleanup: () => {
                if (timer) clearTimeout(timer);
                if (externalSignal) externalSignal.removeEventListener('abort', onExtAbort);
            }
        };
    }

    async function callSingleSlot(slot, temperature, systemPrompt, history, opts) {
        opts = opts || {};
        const base = normalizeBaseUrl(slot.url, slot.type);
        if (!base || !slot.key) throw new Error('尚未在「API配置」填写语言模型地址或 Key');
        if (!slot.model) throw new Error('尚未在「API配置」填写语言模型名称');

        const signal = opts.signal;
        if (slot.type === 'google' && !/\/openai$/i.test(base)) {
            const gRoot = /\/v\d+(?:beta)?$/i.test(base) ? base : `${base}/v1beta`;
            const url = `${gRoot}/models/${encodeURIComponent(slot.model)}:generateContent?key=${encodeURIComponent(slot.key)}`;
            const contents = history.map(h => {
                const parts = [{ text: h.content }];
                (h.images || []).forEach(img => parts.push({ inlineData: { mimeType: img.mimeType, data: img.base64 } }));
                return { role: h.role === 'assistant' ? 'model' : 'user', parts };
            });
            const genCfg = { temperature };
            if (Number(opts.maxTokens) > 0) genCfg.maxOutputTokens = Number(opts.maxTokens);
            if (Number(opts.topP) > 0 && Number(opts.topP) <= 1) genCfg.topP = Number(opts.topP);
            const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ systemInstruction: { parts: [{ text: systemPrompt }] }, contents, generationConfig: genCfg }), signal });
            if (!res.ok) throw await createHttpError(res);
            const data = await res.json();
            const parts = (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts) || [];
            let text = '', cot = '';
            parts.forEach(p => {
                if (p.thought === true) cot += (p.text || '');
                else if (typeof p.thought === 'string') cot += p.thought;
                else text += (p.text || '');
            });
            return { text: text.trim(), cot: cot.trim() };
        }

        if (slot.type === 'anthropic') {
            const formattedMessages = history.map(h => {
                if (Array.isArray(h.images) && h.images.length) {
                    const blocks = [{ type: 'text', text: h.content }];
                    h.images.forEach(img => blocks.push({ type: 'image', source: { type: 'base64', media_type: img.mimeType, data: img.base64 } }));
                    return { role: h.role, content: blocks };
                }
                return { role: h.role, content: h.content };
            });
            const body = { model: slot.model, max_tokens: Number(opts.maxTokens) > 0 ? Number(opts.maxTokens) : 1536, temperature, system: systemPrompt, messages: formattedMessages };
            if (Number(opts.topP) > 0 && Number(opts.topP) <= 1) body.top_p = Number(opts.topP);
            const aRoot = /\/v\d+$/i.test(base) ? base : `${base}/v1`;
            const res = await fetch(`${aRoot}/messages`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'x-api-key': slot.key, 'anthropic-version': '2023-06-01' },
                body: JSON.stringify(body),
                signal
            });
            if (!res.ok) throw await createHttpError(res);
            const data = await res.json();
            let text = '', cot = '';
            (Array.isArray(data.content) ? data.content : []).forEach(b => {
                if (b.type === 'thinking' || b.type === 'reasoning') cot += (b.thinking || b.reasoning || b.text || '');
                else if (b.type === 'text') text += (b.text || '');
            });
            return { text: text.trim(), cot: cot.trim() };
        }

        const formattedMessages = history.map(h => {
            if (Array.isArray(h.images) && h.images.length) {
                const blocks = [{ type: 'text', text: h.content }];
                h.images.forEach(img => blocks.push({ type: 'image_url', image_url: { url: img.dataUrl } }));
                return { role: h.role, content: blocks };
            }
            return { role: h.role, content: h.content };
        });
        const body = { model: slot.model, messages: [{ role: 'system', content: systemPrompt }].concat(formattedMessages), temperature, stream: false };
        if (Number(opts.maxTokens) > 0) body.max_tokens = Number(opts.maxTokens);
        if (Number(opts.topP) > 0 && Number(opts.topP) <= 1) body.top_p = Number(opts.topP);
        const res = await fetch(`${base}/chat/completions`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${slot.key}` },
            body: JSON.stringify(body),
            signal
        });
        if (!res.ok) throw await createHttpError(res);
        const data = await res.json();
        const choice = (data.choices && data.choices[0]) || {}, msg = choice.message || {};
        let text = '', cot = String(msg.reasoning_content || msg.reasoning || msg.thinking || msg.thought || choice.reasoning_content || '').trim();
        if (Array.isArray(msg.content)) {
            msg.content.forEach(b => {
                if (!b) return;
                if (b.type === 'thinking' || b.type === 'reasoning') cot += (cot ? '\n' : '') + String(b.thinking || b.reasoning || b.text || '').trim();
                else if (b.type === 'text' || typeof b.text === 'string') text += b.text || '';
            });
        } else text = String(msg.content || '');
        return { text: text.trim(), cot: cot.trim() };
    }

    async function callWithVisionFallback(slot, temperature, systemPrompt, history, opts) {
        const hasImages = Array.isArray(history) && history.some(h => Array.isArray(h.images) && h.images.length > 0);
        try { return await callSingleSlot(slot, temperature, systemPrompt, history, opts); }
        catch (err) {
            if (err && err.name === 'AbortError') throw err;
            if (hasImages) return await callSingleSlot(slot, temperature, systemPrompt, stripImagesFromHistory(history), opts);
            throw err;
        }
    }

    async function requestLLM(systemPrompt, history, details, presetObj, opts) {
        opts = opts || {};
        const logSource = opts.source || 'Chat 对话回复';
        if (!window.PhoneAPI || typeof window.PhoneAPI.getConfig !== 'function') throw new Error('PhoneAPI 未就绪');
        const cfg = window.PhoneAPI.getConfig('llm');
        const customPrimary = details && details.apiBundleId ? resolveBundleSlot(details.apiBundleId) : null;
        const primarySlot = customPrimary || extractPrimarySlot(cfg);
        if (!primarySlot || !primarySlot.url || !primarySlot.key) {
            window.PhoneAPI.addLog({ module: 'LLM', source: logSource, ok: false, raw: '未找到语言模型配置' });
            throw new Error('尚未在「API配置」填写语言模型地址或 Key');
        }
        const temp = (presetObj && typeof presetObj.temperature === 'number') ? presetObj.temperature : (cfg && typeof cfg.temperature === 'number' ? cfg.temperature : 0.8);
        const timeoutMs = Number(opts.timeoutMs) > 0
            ? Number(opts.timeoutMs)
            : (Number(cfg && cfg.timeout) > 0 ? Math.max(5000, Math.min(120000, Number(cfg.timeout) * 1000)) : 45000);
        const slotOpts = { maxTokens: opts.maxTokens || (cfg && cfg.maxTokens), topP: opts.topP || (cfg && cfg.topP) };

        const runAttempt = async (slot) => {
            const scoped = createScopedSignal(opts.signal, timeoutMs);
            try {
                const res = await callWithVisionFallback(slot, temp, systemPrompt, history, Object.assign({}, slotOpts, { signal: scoped.signal }));
                if (!res || !String(res.text || '').trim()) throw new Error('空回复');
                return res;
            } catch (err) {
                if (scoped.isTimedOut()) {
                    const te = new Error('请求超时');
                    te.timedOut = true;
                    throw te;
                }
                throw err;
            } finally {
                scoped.cleanup();
            }
        };

        try {
            const out = await runAttempt(primarySlot);
            if (opts.logSuccess) {
                window.PhoneAPI.addLog({ module: 'LLM', source: logSource, ok: true, endpoint: primarySlot.url, raw: `模型 ${primarySlot.model} 回复成功` });
            }
            return { out, model: primarySlot.model, retried: false, usedCustomBundle: !!customPrimary };
        } catch (err) {
            if (err && err.name === 'AbortError' && !err.timedOut) throw err;
            const backupSlot = extractBackupSlot(cfg);
            if (isAutoRetry(cfg)) {
                const retrySlot = backupSlot || primarySlot;
                try {
                    const out2 = await runAttempt(retrySlot);
                    if (opts.logSuccess) {
                        window.PhoneAPI.addLog({ module: 'LLM', source: backupSlot ? `${logSource}（副 API 重试）` : `${logSource}（自动重试）`, ok: true, endpoint: retrySlot.url, raw: `模型 ${retrySlot.model} 回复成功` });
                    }
                    return { out: out2, model: retrySlot.model, retried: true, usedBackup: !!backupSlot, usedCustomBundle: !!customPrimary };
                } catch (err2) {
                    if (err2 && err2.name === 'AbortError' && !err2.timedOut) throw err2;
                    window.PhoneAPI.addLog({ module: 'LLM', source: logSource, ok: false, endpoint: retrySlot.url, status: err2.status, raw: err2.message || String(err2) });
                    throw err2;
                }
            }
            window.PhoneAPI.addLog({ module: 'LLM', source: logSource, ok: false, endpoint: primarySlot.url, status: err.status, raw: err.message || String(err) });
            throw err;
        }
    }

    /* ---------------- FaceTime 视频通话专属提示词与回复引擎 ---------------- */
    function buildFaceTimeSystemPrompt(charId, charObj, userCtx, memoriesText, opts) {
        const isNine = isShuixiaojiuChar(charId, charObj);
        const charName = (charObj && (charObj.name || charObj.nickname)) || (isNine ? '水小九' : '对方');
        const charPersona = String((charObj && (charObj.persona || charObj.bio || charObj.setting)) || (isNine ? '你是小手机里的常驻技术小管家水小九，熟悉小手机各项功能，说话温柔直接。' : '性格自然真实、有自己生活节奏的普通人')).slice(0, 1400);
        const currentRemark = charId ? getCurrentRemark(charId) : '';
        const dirText = opts.direction === 'incoming' ? '你主动打来 FaceTime 视频电话，对方刚刚接通' : '对方打来 FaceTime 视频电话，你刚刚接通';
        const camText = opts.cameraOn === false ? '对方目前关闭了摄像头（你看不到对方的画面，只能听到声音）' : '对方开启了摄像头（你能清楚看到对方）';

        let sys = `你正在和对方进行实时 FaceTime 视频通话（${dirText}）。请完全以「${charName}」的身份自然开口说话` + (isNine ? '。' : '，严禁跳出角色或使用 AI 助手腔调。') +
            `\n\n【你的设定】\n姓名：${charName}\n人设：${charPersona}\n\n【对方（User）信息】\n称呼：${userCtx.name}` +
            (userCtx.persona ? `\n对方身份：${String(userCtx.persona).slice(0, 500)}` : '') +
            (currentRemark ? `\n你平时给对方的备注：${currentRemark}` : '') +
            `\n\n【当前视频画面状态】\n${camText}` +
            (opts.flippedScene ? `\n对方刚刚切换镜头给你看：${opts.flippedScene}` : '');

        if (isNine) {
            const diag = buildShuixiaojiuDiagnostics();
            if (diag) sys += '\n\n' + diag;
        }
        if (memoriesText) sys += '\n\n' + memoriesText;

        sys += `\n\n【视频通话输出格式（务必严格遵守）】\n` +
            `1. 第一行请写对方在屏幕里看到的你的实时镜头画面或神态微动作，格式：[SCENE:12~28字简洁画面描写]\n` +
            `2. 第二行起写你对着镜头直接说出口的口语台词（简短自然，1~3 句即可）。\n` +
            `3. 口语台词严禁出现旁白、动作括号（如“（笑）”或“*点头*”）、Markdown 符号、表情符号、以及微信控制标签（如 |||、[REMARK]、[TAKEOVER] 等）。`;
        return sys;
    }

    function parseFaceTimeReply(rawText) {
        let text = String(rawText || '').trim();
        text = text.replace(/[\[【]COT[\]】][\s\S]*?[\[【]\s*[\/／]\s*COT[\]】]/gi, '')
            .replace(/<(think|thinking|thought|cot)>[\s\S]*?<\/\1>/gi, '').trim();
        let scene = '';
        text = text.replace(/[\[【]\s*(?:SCENE|画面)\s*[:：]\s*([^\]】\n]+)\s*[\]】]/i, (_, s) => {
            scene = String(s || '').trim().slice(0, 48);
            return '';
        }).trim();
        const speech = text
            .replace(/\[(REMARK|PASSCODE|TAKEOVER|RETYPE|GIVEUP|STEAL_STICKER|STICKER|VOICE|IMAGE|TRANS|SPEAKER)(?::[^\]]*)?\]/gi, '')
            .replace(/\|\|\|/g, ' ')
            .replace(/\*\*([^*]+)\*\*/g, '$1')
            .replace(/\*[^*\n]{1,36}\*/g, '')
            .replace(/[（(][^()（）\n]{1,28}[）)]/g, '')
            .replace(/^#{1,6}\s+/gm, '')
            .replace(/\s*\n+\s*/g, ' ')
            .trim();
        return { scene, speech: speech || text.replace(/\s+/g, ' ').trim() };
    }

    async function requestFaceTimeReply(opts) {
        opts = opts || {};
        const charId = opts.charId || '';
        const charObj = getArchiveChar(charId);
        const userCtx = getUserContext();
        const rawHist = Array.isArray(opts.history) ? opts.history.slice(-16) : [];
        const probeText = rawHist.slice(-4).map(h => h.content || '').join('\n');
        const memoriesText = charId ? await getRelevantMemoriesText(probeText, charId) : '';
        const sysPrompt = buildFaceTimeSystemPrompt(charId, charObj, userCtx, memoriesText, opts);

        const messages = rawHist.map(h => ({ role: h.role === 'assistant' ? 'assistant' : 'user', content: String(h.content || '') })).filter(h => h.content);
        if (opts.isOpening || !messages.length) {
            const openHint = opts.direction === 'incoming'
                ? '（对方刚刚接通了你的视频来电，请自然开口说第一句话）'
                : '（视频电话刚刚接通，你出现在镜头里，请自然开口和对方打招呼）';
            messages.push({ role: 'user', content: openHint });
        } else if (messages[messages.length - 1].role === 'assistant') {
            messages.push({ role: 'user', content: '（对方正看着镜头听你说话，请自然接着说一句）' });
        }
        if (opts.sceneImageDataUrl && messages.length) {
            const imgPayload = parseDataUrl(opts.sceneImageDataUrl);
            if (imgPayload) {
                const last = messages[messages.length - 1];
                last.images = (last.images || []).concat([imgPayload]);
            }
        }
        const req = await requestLLM(sysPrompt, messages, null, null, {
            source: 'FaceTime 视频通话',
            logSuccess: true,
            signal: opts.signal
        });
        return parseFaceTimeReply(req.out.text);
    }

    /* ---------------- 聊天角色生图（压缩存入 PhoneDB） ---------------- */
    function compressDataUrl(rawUrl, maxEdge) {
        return new Promise(resolve => {
            if (!rawUrl || !rawUrl.startsWith('data:')) return resolve(rawUrl || '');
            const img = new Image();
            img.onerror = () => resolve(rawUrl);
            img.onload = () => {
                const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height, lim = maxEdge || 960;
                if (!w || !h) return resolve(rawUrl);
                const r = Math.min(lim / w, lim / h, 1), cw = Math.max(1, Math.round(w * r)), ch = Math.max(1, Math.round(h * r));
                const c = document.createElement('canvas');
                c.width = cw; c.height = ch;
                c.getContext('2d').drawImage(img, 0, 0, cw, ch);
                try { resolve(c.toDataURL('image/jpeg', 0.84)); } catch (e) { resolve(rawUrl); }
            };
            img.src = rawUrl;
        });
    }

    function blobToDataUrl(blob) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result || '');
            reader.onerror = reject;
            reader.readAsDataURL(blob);
        });
    }

    async function callImageSlot(slot, fullPrompt) {
        const base = normalizeBaseUrl(slot.url, slot.type);
        if (!base || !slot.key) throw new Error('生图模型未填写地址或 Key');
        const size = slot.size || '1024x1024';

        if (slot.type === 'google') {
            const model = slot.model || 'imagen-3.0-generate-002';
            const isImagen = /imagen/i.test(model);
            const gRoot = /\/v\d+(?:beta)?$/i.test(base) ? base : `${base}/v1beta`;
            const url = isImagen
                ? `${gRoot}/models/${encodeURIComponent(model)}:predict?key=${encodeURIComponent(slot.key)}`
                : `${gRoot}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(slot.key)}`;
            const body = isImagen
                ? { instances: [{ prompt: fullPrompt }], parameters: { sampleCount: 1 } }
                : { contents: [{ role: 'user', parts: [{ text: fullPrompt }] }], generationConfig: { responseModalities: ['IMAGE', 'TEXT'] } };
            const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
            if (!res.ok) throw await createHttpError(res);
            const data = await res.json();
            if (isImagen) {
                const b64 = data && data.predictions && data.predictions[0] && data.predictions[0].bytesBase64Encoded;
                if (!b64) throw new Error('Google Imagen 未返回图片数据');
                return await compressDataUrl('data:image/png;base64,' + b64, 960);
            }
            const parts = (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts) || [];
            const imgPart = parts.find(p => p.inlineData && p.inlineData.data);
            if (!imgPart) throw new Error('Google 生图模型未返回图片');
            return await compressDataUrl(`data:${imgPart.inlineData.mimeType || 'image/png'};base64,${imgPart.inlineData.data}`, 960);
        }

        if (slot.type === 'flux') {
            const url = slot.url.trim();
            const res = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Key ${slot.key}` },
                body: JSON.stringify({ prompt: fullPrompt, image_size: size === '1024x1536' ? 'portrait_4_3' : (size === '1536x1024' ? 'landscape_4_3' : 'square_hd') })
            });
            if (!res.ok) throw await createHttpError(res);
            const data = await res.json();
            const imgUrl = (data.images && data.images[0] && data.images[0].url) || (data.data && data.data[0] && data.data[0].url) || '';
            const b64 = (data.data && data.data[0] && data.data[0].b64_json) || '';
            if (b64) return await compressDataUrl('data:image/png;base64,' + b64, 960);
            if (!imgUrl) throw new Error('Flux 接口未返回图片地址');
            try { return await compressDataUrl(await blobToDataUrl(await (await fetch(imgUrl)).blob()), 960); }
            catch (e) { return imgUrl; }
        }

        const res = await fetch(`${base}/images/generations`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${slot.key}` },
            body: JSON.stringify({ model: slot.model || 'gpt-image-1', prompt: fullPrompt, size, n: 1 })
        });
        if (!res.ok) throw await createHttpError(res);
        const data = await res.json();
        const item = (data.data && data.data[0]) || {};
        if (item.b64_json) return await compressDataUrl('data:image/png;base64,' + item.b64_json, 960);
        if (item.url) {
            try { return await compressDataUrl(await blobToDataUrl(await (await fetch(item.url)).blob()), 960); }
            catch (e) { return item.url; }
        }
        throw new Error('生图接口未返回有效图片');
    }

    async function generateChatImage(rawPrompt, imageLoreText) {
        if (!window.PhoneAPI || typeof window.PhoneAPI.getConfig !== 'function') return '';
        const cfg = window.PhoneAPI.getConfig('image');
        const primarySlot = extractPrimarySlot(cfg);
        if (!primarySlot || !primarySlot.url || !primarySlot.key) return '';
        const fullPrompt = [imageLoreText, rawPrompt].filter(Boolean).join('\n').trim();
        try {
            const out = await callImageSlot(primarySlot, fullPrompt);
            window.PhoneAPI.addLog({ module: 'IMAGE', source: 'Chat 角色生图', ok: true, endpoint: primarySlot.url, raw: `生图成功（${primarySlot.model || primarySlot.type}）` });
            return out;
        } catch (err) {
            const backupSlot = extractBackupSlot(cfg);
            if (isAutoRetry(cfg)) {
                const retrySlot = backupSlot || primarySlot;
                try {
                    const out2 = await callImageSlot(retrySlot, fullPrompt);
                    window.PhoneAPI.addLog({ module: 'IMAGE', source: backupSlot ? 'Chat 角色生图（副 API 重试）' : 'Chat 角色生图（重试）', ok: true, endpoint: retrySlot.url, raw: '生图重试成功' });
                    return out2;
                } catch (err2) {
                    window.PhoneAPI.addLog({ module: 'IMAGE', source: 'Chat 角色生图', ok: false, endpoint: retrySlot.url, status: err2.status, raw: err2.message || String(err2) });
                    showAiToast('生图失败：' + (err2.message || '请查看 API 日志'));
                    return '';
                }
            }
            window.PhoneAPI.addLog({ module: 'IMAGE', source: 'Chat 角色生图', ok: false, endpoint: primarySlot.url, status: err.status, raw: err.message || String(err) });
            showAiToast('生图失败：' + (err.message || '请查看 API 日志'));
            return '';
        }
    }

    /* ---------------- TTS 语音合成（兼容单聊配置与全局 API 语音槽位） ---------------- */
    function hexToBytes(hex) {
        const clean = String(hex || '').trim(), bytes = new Uint8Array(clean.length / 2);
        for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(clean.substr(i * 2, 2), 16);
        return bytes;
    }

    function resolveVoiceDetails(details, opts) {
        if (details && details.voiceEnabled && details.voiceApiUrl && details.voiceApiKey) return details;
        if (opts && opts.useGlobalVoice) {
            try {
                const vCfg = window.PhoneAPI && typeof window.PhoneAPI.getConfig === 'function' ? window.PhoneAPI.getConfig('voice') : null;
                const p = extractPrimarySlot(vCfg);
                if (p && p.url && p.key) {
                    return {
                        voiceEnabled: true,
                        voiceProvider: p.type || 'openai',
                        voiceApiUrl: p.url,
                        voiceApiKey: p.key,
                        voiceModel: p.model || 'tts-1',
                        voiceVoiceId: p.voiceId || '',
                        voiceGroupId: p.groupId || '',
                        voiceSpeed: p.speed || '1.0'
                    };
                }
            } catch (e) {}
        }
        return null;
    }

    async function synthesizeTTS(text, details, opts) {
        opts = opts || {};
        const v = resolveVoiceDetails(details, opts);
        if (!v) return '';
        const provider = v.voiceProvider || 'minimax';
        const speed = Math.min(2.0, Math.max(0.5, parseFloat(v.voiceSpeed || '1.0') || 1.0));
        const cleanText = String(text || '').trim();
        if (!cleanText) return '';
        const logSrc = opts.source || '语音合成';
        const signal = opts.signal;
        const logVoice = (ok, ep, raw, status) => {
            try { if (window.PhoneAPI && typeof window.PhoneAPI.addLog === 'function') window.PhoneAPI.addLog({ module: 'VOICE', source: logSrc, ok, endpoint: ep, status, raw }); } catch (e) {}
        };
        let ep = String(v.voiceApiUrl || '').trim().replace(/\/+$/, '');
        try {
            if (provider === 'minimax') {
                if (!/\/(?:t2a_v2|text_to_speech)/i.test(ep)) ep += '/t2a_v2';
                const url = v.voiceGroupId ? `${ep}${ep.includes('?') ? '&' : '?'}GroupId=${encodeURIComponent(v.voiceGroupId)}` : ep;
                const res = await fetch(url, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${v.voiceApiKey}` },
                    body: JSON.stringify({ model: v.voiceModel || 'speech-02-hd', text: cleanText, voice_setting: { voice_id: v.voiceVoiceId || 'male-qn-qingse', speed, vol: 1, pitch: 0 }, audio_setting: { format: 'mp3', sample_rate: 32000 } }),
                    signal
                });
                if (!res.ok) { const e = await createHttpError(res); logVoice(false, url, e.message, res.status); return ''; }
                const hex = (await res.json())?.data?.audio;
                if (!hex) { logVoice(false, url, 'MiniMax 未返回音频数据'); return ''; }
                logVoice(true, url, `语音合成成功（${v.voiceModel || 'speech-02-hd'}）`);
                return await blobToDataUrl(new Blob([hexToBytes(hex)], { type: 'audio/mpeg' }));
            }
            if (provider === 'elevenlabs') {
                const vid = encodeURIComponent(v.voiceVoiceId || '21m00Tcm4TlvDq8ikWAM');
                const url = ep.includes('{voice_id}') ? ep.replace('{voice_id}', vid) : (/\/text-to-speech\//i.test(ep) ? ep : `${ep}/text-to-speech/${vid}`);
                const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'xi-api-key': v.voiceApiKey }, body: JSON.stringify({ text: cleanText, model_id: v.voiceModel || 'eleven_multilingual_v2' }), signal });
                if (!res.ok) { const e = await createHttpError(res); logVoice(false, url, e.message, res.status); return ''; }
                logVoice(true, url, `语音合成成功（${v.voiceModel || 'eleven_multilingual_v2'}）`);
                return await blobToDataUrl(await res.blob());
            }
            if (provider === 'fish') {
                if (!/\/tts$/i.test(ep)) ep += '/tts';
                const res = await fetch(ep, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${v.voiceApiKey}` }, body: JSON.stringify({ text: cleanText, reference_id: v.voiceVoiceId || undefined, format: 'mp3' }), signal });
                if (!res.ok) { const e = await createHttpError(res); logVoice(false, ep, e.message, res.status); return ''; }
                logVoice(true, ep, '语音合成成功（Fish Audio）');
                return await blobToDataUrl(await res.blob());
            }
            if (!/\/audio\/speech$/i.test(ep)) ep += /\/v\d+$/i.test(ep) ? '/audio/speech' : '/v1/audio/speech';
            const res = await fetch(ep, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${v.voiceApiKey}` }, body: JSON.stringify({ model: v.voiceModel || 'tts-1', input: cleanText, voice: v.voiceVoiceId || 'alloy', speed }), signal });
            if (!res.ok) { const e = await createHttpError(res); logVoice(false, ep, e.message, res.status); return ''; }
            logVoice(true, ep, `语音合成成功（${v.voiceModel || 'tts-1'}）`);
            return await blobToDataUrl(await res.blob());
        } catch (e) {
            if (e && e.name === 'AbortError') return '';
            logVoice(false, ep, (e && e.message) || String(e), e && e.status);
            return '';
        }
    }

    /* ---------------- 回复解析 ---------------- */
    function matchStickerByName(rawName, mountedStickers) {
        const target = String(rawName || '').trim().toLowerCase();
        if (!target || !Array.isArray(mountedStickers) || !mountedStickers.length) return null;
        return mountedStickers.find(s => s.name.toLowerCase() === target) ||
            mountedStickers.find(s => s.name.toLowerCase().includes(target) || target.includes(s.name.toLowerCase())) || null;
    }

    function resolveMemberByName(rawName, members) {
        const target = String(rawName || '').trim().toLowerCase();
        if (!Array.isArray(members) || !members.length) return '';
        const hit = members.find(m => (m.name && m.name.toLowerCase() === target) || (m.nickname && m.nickname.toLowerCase() === target)) ||
            members.find(m => (m.name && target.includes(m.name.toLowerCase())) || (m.name && m.name.toLowerCase().includes(target)));
        return hit ? hit.id : members[0].id;
    }

    function parseReplyPayload(rawText, initialCot, charId, mountedStickers, isGroup, members) {
        let text = String(rawText || '').trim(), tagCot = '', retypeCount = 0, giveUp = false, takeover = false, takeoverLines = [], stealSticker = false;

        text = text.replace(/[\[【]COT[\]】]([\s\S]*?)[\[【]\s*[\/／]\s*COT[\]】]/gi, (_, inner) => {
            const c = String(inner || '').trim(); if (c) tagCot = tagCot ? (tagCot + '\n' + c) : c; return '';
        }).replace(/<(think|thinking|thought|cot)>([\s\S]*?)<\/\1>/gi, (_, _t, inner) => {
            const c = String(inner || '').trim(); if (c) tagCot = tagCot ? (tagCot + '\n' + c) : c; return '';
        }).trim();

        const orphanEnd = text.match(/^([\s\S]*?)(?:[\[【]\s*[\/／]\s*COT[\]】]|<\/(?:think|thinking|thought|cot)>)\s*/i);
        if (orphanEnd) {
            const c = String(orphanEnd[1] || '').replace(/^[\[【]COT[\]】]/i, '').trim();
            if (c) tagCot = tagCot ? (tagCot + '\n' + c) : c;
            text = text.slice(orphanEnd[0].length).trim();
        }
        if (/^[\[【]COT[\]】]/i.test(text)) {
            const nl = text.indexOf('\n');
            if (nl !== -1) {
                const head = text.slice(0, nl).replace(/^[\[【]COT[\]】]/i, '').trim();
                if (head) tagCot = tagCot ? (tagCot + '\n' + head) : head;
                text = text.slice(nl + 1).trim();
            } else text = text.replace(/^[\[【]COT[\]】]/i, '').trim();
        }

        const cot = cleanCotText(tagCot || String(initialCot || '').trim());
        text = text.replace(/\[RETYPE(?::(\d+))?\]/gi, (_, n) => { retypeCount = Math.min(3, retypeCount + (n ? Math.min(3, Math.max(1, parseInt(n, 10) || 1)) : 1)); return ''; });
        if (/\[GIVEUP\]/i.test(text)) { giveUp = true; text = text.replace(/\[GIVEUP\]/gi, ''); }
        if (/\[STEAL_STICKER\]/i.test(text)) { stealSticker = true; text = text.replace(/\[STEAL_STICKER\]/gi, ''); }
        text = text.replace(/\[TAKEOVER(?::([^\]]*))?\]/gi, (_, body) => { takeover = true; if (body) takeoverLines = String(body).split('|').map(s => s.trim()).filter(Boolean); return ''; });
        text = text.replace(/\[REMARK:([^\]]+)\]/gi, (_, val) => { if (!isGroup && charId && val) setCharRemark(charId, val.trim()); return ''; });
        text = text.replace(/\[PASSCODE:([^\]]+)\]/gi, (_, val) => {
            const pwd = String(val || '').trim();
            if (!isGroup && charId && pwd && isCharPasscodeChangeAllowed() && window.PhoneChatMe && typeof window.PhoneChatMe.setCharPasscode === 'function') {
                window.PhoneChatMe.setCharPasscode(charId, pwd, true);
            }
            return '';
        });

        const parts = text.split('|||').map(s => s.trim()).filter(Boolean);
        const rawSegments = (parts.length ? parts : [text.trim()]).filter(Boolean);
        const bubbles = [];

        rawSegments.forEach(seg => {
            let speakerCharId = charId;
            if (isGroup) {
                const spMatch = seg.match(/^\[SPEAKER:([^\]]+)\]\s*/i);
                if (spMatch) { speakerCharId = resolveMemberByName(spMatch[1], members); seg = seg.slice(spMatch[0].length).trim(); }
                else speakerCharId = members[0] ? members[0].id : charId;
            }
            const voiceMatch = seg.match(/^\[VOICE:([\s\S]+?)\]$/i);
            if (voiceMatch) {
                const vText = String(voiceMatch[1] || '').trim();
                if (vText) bubbles.push({ type: 'voice', charId: speakerCharId, text: vText, duration: Math.max(2, Math.min(60, Math.round(vText.length / 4))) });
                return;
            }
            const imgMatch = seg.match(/^\[IMAGE:([\s\S]+?)\]$/i);
            if (imgMatch) {
                const pText = String(imgMatch[1] || '').trim();
                if (pText) bubbles.push({ type: 'image', charId: speakerCharId, prompt: pText, text: pText });
                return;
            }

            const stickerRegex = /\[STICKER:([^\]]+)\]/gi;
            let lastIdx = 0, match, hasTag = false;
            const pushText = (rawSeg) => {
                let tr = '';
                const clean = rawSeg.replace(/\[TRANS:([^\]]+)\]/gi, (_, t) => { tr = String(t || '').trim(); return ''; }).trim();
                if (clean) bubbles.push({ type: 'text', charId: speakerCharId, text: clean, translation: tr });
            };
            while ((match = stickerRegex.exec(seg)) !== null) {
                hasTag = true;
                const before = seg.slice(lastIdx, match.index).trim();
                if (before) pushText(before);
                const st = matchStickerByName(match[1], mountedStickers);
                if (st) bubbles.push({ type: 'sticker', charId: speakerCharId, sticker: st, text: `[表情:${st.name}]` });
                lastIdx = match.index + match[0].length;
            }
            const tail = hasTag ? seg.slice(lastIdx).trim() : seg;
            if (tail) pushText(tail);
        });

        return { cot, bubbles, retypeCount, giveUp, takeover, takeoverLines, stealSticker };
    }

    /* ---------------- 气泡上屏与记忆自动归档 ---------------- */
    async function appendCharBubble(threadId, fallbackCharId, bubble, cotText, details, imageLoreText) {
        const msgs = loadJSON(STORAGE_MSGS_PREFIX + threadId, []);
        const nowTime = new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
        const msgId = 'm-' + Date.now() + '-' + Math.floor(Math.random() * 1000);
        const msgObj = { id: msgId, sender: 'char', charId: bubble.charId || fallbackCharId, text: bubble.text, time: nowTime, ts: Date.now() };

        if (bubble.type === 'sticker' && bubble.sticker) {
            msgObj.type = 'sticker';
            msgObj.stickerId = bubble.sticker.id || '';
            msgObj.stickerName = bubble.sticker.name || '表情包';
            msgObj.stickerDbKey = bubble.sticker.dbKey || '';
            msgObj.text = `[表情:${msgObj.stickerName}]`;
        } else if (bubble.type === 'image') {
            const imgUrl = await generateChatImage(bubble.prompt || bubble.text, imageLoreText);
            if (imgUrl) {
                msgObj.type = 'image';
                msgObj.text = bubble.text || '图片';
                if (window.PhoneDB && typeof window.PhoneDB.set === 'function') {
                    const dbKey = 'chat_img_' + msgId;
                    await window.PhoneDB.set(dbKey, imgUrl);
                    msgObj.dbKey = dbKey;
                } else {
                    msgObj.imageDataUrl = imgUrl;
                }
            } else {
                msgObj.text = `[图片] ${bubble.text}`;
            }
        } else if (bubble.type === 'voice') {
            msgObj.type = 'voice';
            msgObj.transcript = bubble.text;
            msgObj.duration = bubble.duration || 3;
            const audioDataUrl = await synthesizeTTS(bubble.text, details);
            if (audioDataUrl && window.PhoneDB && typeof window.PhoneDB.set === 'function') {
                const dbKey = 'chat_voice_' + msgId;
                await window.PhoneDB.set(dbKey, audioDataUrl);
                msgObj.audioDbKey = dbKey;
            }
        } else {
            if (bubble.translation) msgObj.translation = bubble.translation;
            else if (details && details.translateMode === 'api' && window.PhoneAPI && typeof window.PhoneAPI.translate === 'function') {
                if (/[a-zA-Z]{4,}|[\u3040-\u30ff\uac00-\ud7af]/.test(bubble.text)) {
                    try { const tr = await window.PhoneAPI.translate(bubble.text, details.translateLang || '简体中文'); if (tr) msgObj.translation = tr; } catch (e) {}
                }
            }
        }

        if (cotText) msgObj.cot = cotText;
        msgs.push(msgObj);
        saveJSON(STORAGE_MSGS_PREFIX + threadId, msgs);

        const threads = loadJSON(STORAGE_THREADS_KEY, []);
        const idx = threads.findIndex(t => t.id === threadId);
        if (idx !== -1) {
            threads[idx].lastMsg = msgObj.type === 'voice' ? `[语音] ${msgObj.transcript}` : (msgObj.type === 'image' ? '[图片]' : msgObj.text);
            threads[idx].lastTime = nowTime;
            saveJSON(STORAGE_THREADS_KEY, threads);
        }
        if (window.PhoneChat && window.PhoneChat.getCurrentThreadId && window.PhoneChat.getCurrentThreadId() === threadId && typeof window.PhoneChat.refreshMessages === 'function') {
            window.PhoneChat.refreshMessages();
        }
    }

    async function maybeAutoCaptureMemory(threadId, charId, charObj, details, isGroup) {
        if (isGroup || !window.PhoneMemory || typeof window.PhoneMemory.autoCapture !== 'function') return;
        const memCfg = typeof window.PhoneMemory.getConfig === 'function' ? window.PhoneMemory.getConfig() : {};
        if (!((details && details.memoryAutoSummary) || memCfg.autoEnabled)) return;
        const every = Number((details && details.memoryAutoSummary && details.memoryAutoEvery) || memCfg.autoEvery || 20);
        const msgs = loadJSON(STORAGE_MSGS_PREFIX + threadId, []);
        const lastIdx = Number(localStorage.getItem(STORAGE_MEM_SUM_IDX_PREFIX + threadId) || '0') || 0;
        if (msgs.length - lastIdx < every) return;
        const slice = msgs.slice(lastIdx).map(m => ({ role: m.sender === 'me' ? 'user' : 'assistant', content: formatMessageForAI(m, false) })).filter(m => m.content);
        if (!slice.length) return;
        try {
            localStorage.setItem(STORAGE_MEM_SUM_IDX_PREFIX + threadId, String(msgs.length));
            await window.PhoneMemory.autoCapture({
                charId,
                charName: (charObj && (charObj.name || charObj.nickname)) || '对方',
                messages: slice,
                callLLM: async (prompt) => (await requestLLM('你是精准提炼对话长期记忆的助手。', [{ role: 'user', content: prompt }], details, null)).out.text
            });
        } catch (e) {}
    }

    function waitMs(ms) { return new Promise(resolve => setTimeout(resolve, ms)); }
    function randRange(min, max) { return Math.round(min + Math.random() * (max - min)); }

    /* ---------------- 主流程与重roll ---------------- */
    async function runReplyForThread(threadId) {
        if (!threadId || runningThreads.has(threadId)) return;
        if (window.PhoneChatMe && typeof window.PhoneChatMe.getActiveAccount === 'function') {
            const acc = window.PhoneChatMe.getActiveAccount();
            if (acc && acc.type === 'char') return;
        }
        const threads = loadJSON(STORAGE_THREADS_KEY, []);
        const t = threads.find(item => item.id === threadId);
        const isGroup = !!(t && t.type === 'group');
        let charId = '', members = [];
        if (isGroup) {
            members = (Array.isArray(t.memberIds) ? t.memberIds : []).map(id => getArchiveChar(id)).filter(Boolean);
            if (!members.length) { showAiToast('群聊暂无角色成员'); return; }
            charId = members[0].id;
        } else if (t) charId = t.charId || '';
        else if (threadId.indexOf('dm-') === 0) charId = threadId.slice(3);
        if (!charId) { showAiToast('未识别到聊天对象'); return; }

        const runToken = Date.now() + '_' + Math.random();
        activeRuns[threadId] = runToken;
        runningThreads.add(threadId);
        setRoomTyping(threadId, true);

        try {
            const details = getThreadDetails(threadId);
            const charObj = isGroup ? null : getArchiveChar(charId);
            const userCtx = getUserContext();
            const mountedStickers = isGroup ? [] : getMountedStickers(charId, details);
            const canGenerateImage = hasImageApiConfigured();

            const overrideLoreIds = (window.PhoneChatDetails && typeof window.PhoneChatDetails.getEffectiveLorebookIds === 'function')
                ? window.PhoneChatDetails.getEffectiveLorebookIds(threadId) : null;
            const voiceLoreIds = (window.PhoneChatDetails && typeof window.PhoneChatDetails.getEffectiveVoiceLorebookIds === 'function')
                ? window.PhoneChatDetails.getEffectiveVoiceLorebookIds(threadId) : [];

            const rawMsgs = loadJSON(STORAGE_MSGS_PREFIX + threadId, []);
            const probeText = (Array.isArray(rawMsgs) ? rawMsgs.slice(-6) : []).map(m => formatMessageForAI(m, isGroup)).join('\n');

            const loreRes = matchLoreEntries(probeText, charId, overrideLoreIds, 'general');
            const voiceLoreTexts = [];
            if (voiceLoreIds.length) voiceLoreTexts.push(flattenLoreText(matchLoreEntries(probeText, charId, voiceLoreIds, 'voice')));
            if (details && details.voiceEnabled) voiceLoreTexts.push(flattenLoreText(matchLoreEntries(probeText, charId, null, 'voice')));
            const voiceLoreText = Array.from(new Set(voiceLoreTexts.filter(Boolean))).join('\n');
            const imageLoreText = canGenerateImage ? flattenLoreText(matchLoreEntries(probeText, charId, null, 'image')) : '';

            const [histPack, memoriesText, realEnvText] = await Promise.all([
                buildHistoryMessages(threadId, details, isGroup, loreRes.depth),
                isGroup ? Promise.resolve('') : getRelevantMemoriesText(probeText, charId),
                getRealEnvText(threadId, details)
            ]);
            if (activeRuns[threadId] !== runToken) return;

            const presetObj = getEffectivePresetObj(threadId);
            const coreBlock = buildCoreRules({
                isGroup, members, charId, charObj, userCtx, details, mountedStickers,
                hasUserSticker: histPack.hasUserSticker, memoriesText, realEnvText,
                voiceLoreText, imageLoreText, canGenerateImage
            });
            const systemPrompt = assembleSystemPromptWithPreset(presetObj, coreBlock, loreRes);

            const req = await requestLLM(systemPrompt, histPack.history, details, presetObj);
            if (activeRuns[threadId] !== runToken) return;

            const parsed = parseReplyPayload(req.out.text, req.out.cot, charId, mountedStickers, isGroup, members);
            try { localStorage.removeItem(STORAGE_TAKEOVER_CTX_PREFIX + threadId); } catch (e) {}

            if (window.PhoneAPI && typeof window.PhoneAPI.addLog === 'function') {
                const cotTag = details.cotShow ? (parsed.cot ? ' · 已提取思维链' : ' · 模型未返回思维链') : ' · 思维链开关未开';
                window.PhoneAPI.addLog({
                    module: 'LLM',
                    source: req.retried ? (req.usedBackup ? 'Chat 对话（副 API 重试）' : 'Chat 对话（自动重试）') : (req.usedCustomBundle ? 'Chat 对话（独立 API）' : 'Chat 对话回复'),
                    ok: true,
                    raw: `模型 ${req.model} 回复成功${cotTag}`
                });
            }

            if (!isGroup && parsed.stealSticker && details.stickerAllowSteal) {
                const stolen = stealLatestUserSticker(threadId, charId);
                if (stolen && stolen.isNew) showAiToast(`对方偷走了你的表情包「${stolen.name}」`);
            }

            for (let r = 0; r < parsed.retypeCount; r++) {
                if (activeRuns[threadId] !== runToken) return;
                setRoomTyping(threadId, false);
                await waitMs(randRange(1100, 2300));
                if (activeRuns[threadId] !== runToken) return;
                setRoomTyping(threadId, true);
                await waitMs(randRange(950, 1950));
            }
            if (parsed.giveUp && !parsed.bubbles.length && !parsed.takeover) { setRoomTyping(threadId, false); return; }

            for (let i = 0; i < parsed.bubbles.length; i++) {
                if (activeRuns[threadId] !== runToken) break;
                if (i > 0) {
                    await waitMs(Math.min(1300, randRange(420, 680) + (parsed.bubbles[i].text || '').length * 22));
                    if (activeRuns[threadId] !== runToken) break;
                }
                await appendCharBubble(threadId, charId, parsed.bubbles[i], (!isGroup && i === 0) ? parsed.cot : '', details, imageLoreText);
            }

            maybeAutoCaptureMemory(threadId, charId, charObj, details, isGroup);

            if (!isGroup && parsed.takeover && window.PhoneChatTakeover && typeof window.PhoneChatTakeover.trigger === 'function') {
                setRoomTyping(threadId, false);
                await waitMs(280);
                window.PhoneChatTakeover.trigger({ charId, threadId, initialLines: parsed.takeoverLines });
            }
        } catch (err) {
            showAiToast(formatApiError(err, !!(err && err.timedOut)));
        } finally {
            runningThreads.delete(threadId);
            if (activeRuns[threadId] === runToken) setRoomTyping(threadId, false);
        }
    }

    async function rerollThread(threadId) {
        if (!threadId || runningThreads.has(threadId)) return;
        const msgs = loadJSON(STORAGE_MSGS_PREFIX + threadId, []);
        if (!Array.isArray(msgs) || !msgs.length) return;
        let removed = false;
        while (msgs.length && msgs[msgs.length - 1].sender === 'char') { msgs.pop(); removed = true; }
        if (!removed) return;
        saveJSON(STORAGE_MSGS_PREFIX + threadId, msgs);
        const threads = loadJSON(STORAGE_THREADS_KEY, []);
        const idx = threads.findIndex(t => t.id === threadId);
        if (idx !== -1) {
            const last = msgs[msgs.length - 1];
            threads[idx].lastMsg = last ? (last.text || '') : '';
            threads[idx].lastTime = last ? (last.time || '') : '';
            saveJSON(STORAGE_THREADS_KEY, threads);
        }
        if (window.PhoneChat && window.PhoneChat.getCurrentThreadId && window.PhoneChat.getCurrentThreadId() === threadId && typeof window.PhoneChat.refreshMessages === 'function') window.PhoneChat.refreshMessages();
        await runReplyForThread(threadId);
    }

    window.addEventListener('phone:chat-takeover-ended', (e) => {
        const d = (e && e.detail) || {};
        if (d.threadId) saveJSON(STORAGE_TAKEOVER_CTX_PREFIX + d.threadId, { outcome: d.outcome || 'reclaimed', clashHistory: Array.isArray(d.clashHistory) ? d.clashHistory : [], lastModalText: d.lastModalText || '', at: Date.now() });
    });
    window.addEventListener('phone:chat-request-reply', (e) => { const d = (e && e.detail) || {}; if (d.threadId) runReplyForThread(d.threadId); });
    window.addEventListener('phone:chat-reroll', (e) => {
        const d = (e && e.detail) || {};
        const tid = d.threadId || (window.PhoneChat && window.PhoneChat.getCurrentThreadId && window.PhoneChat.getCurrentThreadId());
        if (tid) rerollThread(tid);
    });

    window.PhoneChatAI = {
        triggerReply: runReplyForThread,
        reroll: rerollThread,
        hasLlmConfig,
        getEffectiveLlmSlot,
        requestLLM,
        synthesizeTTS,
        formatApiError,
        requestFaceTimeReply
    };
})();