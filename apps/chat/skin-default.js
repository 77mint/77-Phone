/* =========================================================
   Chat 默认聊天室皮肤 (apps/chat-skin-default.js)
   - 仅在 body.ct-skin-default 生效（切「微信」或退出聊天室自动无损还原）
   - 始终保持极简浅色空气感，三态屏蔽深色侵入
   - 全套配套：底部留白 / 白底长按菜单 / 悬浮确认框 / 悬浮多选胶囊 / 卡片化转发页
   ========================================================= */
(function () {
    const STYLE_ID = 'ctSkinDefaultStyle';
    const SVG_PLUS = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`;
    const SVG_MIC = `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="2" width="6" height="11" rx="3"/><path d="M5 10v1a7 7 0 0 0 14 0v-1"/><line x1="12" y1="18" x2="12" y2="22"/><line x1="9" y1="22" x2="15" y2="22"/></svg>`;
    const SVG_SMILE = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M8.5 14.5c1 1.4 2.2 2 3.5 2s2.5-.6 3.5-2"/><circle cx="9" cy="10" r="0.9" fill="currentColor" stroke="none"/><circle cx="15" cy="10" r="0.9" fill="currentColor" stroke="none"/></svg>`;
    const SVG_SEND = `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3L4.5 20.5l7.5-4 7.5 4L12 3z"/></svg>`;

    let myAvatarUrl = '';
    let myDisplayName = '';
    let savedFooterNodes = null;
    let savedIcons = new WeakMap();
    let savedPlaceholder = null;
    let savedMoreHtml = null;
    let footerWrapped = false;
    let syncQueued = false;

    const LIGHT_BASE_RULES = `
body.ct-skin-default #ctRoomView {
    background: #fafafa !important;
    color: #1c1c1e !important;
    font-family: var(--app-font, -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", sans-serif) !important;
}
body.ct-skin-default #ctRoomView .ct-room-head {
    display: grid !important;
    grid-template-columns: 48px 1fr 48px !important;
    align-items: center !important;
    padding: calc(env(safe-area-inset-top) + 6px) 14px 10px !important;
    background: #ffffff !important;
    border-bottom: none !important;
    box-shadow: 0 1px 0 rgba(0, 0, 0, 0.03) !important;
    position: relative;
    z-index: 6;
}
body.ct-skin-default #ctRoomView .ct-room-head .ct-glass-circle {
    color: #1c1c1e !important;
    background: transparent !important;
}
body.ct-skin-default #ctRoomTitle,
body.ct-skin-default #ctRoomTitle.is-typing {
    color: #1c1c1e !important;
    font-size: calc(var(--app-font-size, 15px) + 1.5px) !important;
    font-weight: 700 !important;
    letter-spacing: -0.01em !important;
}
body.ct-skin-default #ctRoomMoreBtn {
    width: auto !important;
    height: 32px !important;
    padding: 0 !important;
    justify-self: end !important;
    overflow: visible !important;
}
.ctsd-dual-av { display: inline-flex; align-items: center; pointer-events: none; }
.ctsd-dual-av-item {
    width: 28px; height: 28px; border-radius: 50%;
    background: #e5e5ea; color: #1c1c1e;
    font-size: calc(var(--app-font-size, 15px) - 4px); font-weight: 700;
    display: flex; align-items: center; justify-content: center;
    overflow: hidden; border: 1.5px solid #ffffff;
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.08); flex-shrink: 0;
}
.ctsd-dual-av-item + .ctsd-dual-av-item { margin-left: -10px; }
.ctsd-dual-av-item img { width: 100%; height: 100%; object-fit: cover; display: block; }

/* 消息画布（支持背景透出 + 底部安全区防遮挡） */
body.ct-skin-default #ctRoomMessages {
    background-color: #fafafa !important;
    padding: 12px 14px calc(96px + env(safe-area-inset-bottom, 0px)) !important;
    gap: 10px !important;
}
body.ct-skin-default #ctRoomView.is-kb-open #ctRoomMessages {
    padding-bottom: 18px !important;
}
body.ct-skin-default #ctRoomView.ctmu-multiselect #ctRoomMessages {
    padding-top: 64px !important;
    padding-bottom: calc(96px + env(safe-area-inset-bottom, 0px)) !important;
}
body.ct-skin-default #ctRoomMessages.ctd-has-bg {
    background-color: transparent !important;
    background-size: cover !important;
    background-position: center !important;
    background-repeat: no-repeat !important;
}
body.ct-skin-default #ctRoomMessages .ct-msg-time {
    color: #a0a0a6 !important;
    font-size: calc(var(--app-font-size, 15px) - 3.5px) !important;
    margin: 6px 0 2px !important;
}

/* 消息分组与顶部发信人头 */
body.ct-skin-default #ctRoomMessages .ct-msg-group {
    display: flex !important; flex-direction: column !important; gap: 4px !important;
}
body.ct-skin-default #ctRoomMessages .ct-msg-group.ctsd-cont { margin-top: -5px !important; }
.ctsd-sender-head {
    order: -3; display: flex; align-items: center; gap: 8px;
    margin-bottom: 3px; padding: 0 2px;
}
body.ct-skin-default #ctRoomMessages .ct-msg-group.me .ctsd-sender-head { flex-direction: row-reverse; }
.ctsd-head-av {
    width: 34px; height: 34px; border-radius: 50%;
    background: #e5e5ea; color: #1c1c1e;
    font-size: calc(var(--app-font-size, 15px) - 2px); font-weight: 700;
    display: flex; align-items: center; justify-content: center;
    overflow: hidden; flex-shrink: 0;
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06);
}
.ctsd-head-av img { width: 100%; height: 100%; object-fit: cover; display: block; }
.ctsd-head-meta { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
body.ct-skin-default #ctRoomMessages .ct-msg-group.me .ctsd-head-meta { align-items: flex-end; }
.ctsd-head-name {
    font-size: calc(var(--app-font-size, 15px) - 2px); font-weight: 600;
    color: #3a3a3c; line-height: 1.25;
}
.ctsd-head-time {
    font-size: calc(var(--app-font-size, 15px) - 4px);
    color: #9a9aa0; line-height: 1.2;
}
body.ct-skin-default.ctsd-hide-avatar .ctsd-head-av { display: none !important; }

body.ct-skin-default #ctRoomMessages .ct-msg-row .ct-msg-avatar { display: none !important; }
body.ct-skin-default #ctRoomMessages .ct-msg-row { order: 0; gap: 0 !important; }
body.ct-skin-default #ctRoomMessages .ct-cot-wrap { order: -2; margin-left: 2px !important; }
body.ct-skin-default #ctRoomMessages .ct-cot-pill {
    background: #ffffff !important; border-color: rgba(0, 0, 0, 0.06) !important; color: #636366 !important;
}
body.ct-skin-default #ctRoomMessages .ct-cot-card {
    background: #ffffff !important; border-left-color: #d1d1d6 !important; color: #48484a !important;
}

/* 胶囊气泡 */
body.ct-skin-default #ctRoomMessages .ct-msg-bubble:not(.ctp-img-bubble):not(.ctp-transfer-bubble):not(.ct-gift-bubble):not(.ctp-gift-bubble):not(.ctl-listen-bubble):not(.ctp-card-bubble):not(.ctp-loc-bubble):not(.ctp-rich-card) {
    border-radius: 20px !important;
    padding: 9px 15px !important;
    min-height: 38px !important;
    background: #ebebed !important;
    color: #1c1c1e !important;
    box-shadow: none !important;
    line-height: 1.48 !important;
}
body.ct-skin-default #ctRoomMessages .ct-msg-row.me .ct-msg-bubble:not(.ctp-img-bubble):not(.ctp-transfer-bubble):not(.ct-gift-bubble):not(.ctp-gift-bubble):not(.ctl-listen-bubble):not(.ctp-card-bubble):not(.ctp-loc-bubble):not(.ctp-rich-card) {
    background: #ffffff !important;
    color: #1c1c1e !important;
    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.06) !important;
}
body.ct-skin-default #ctRoomMessages .ct-msg-bubble::before,
body.ct-skin-default #ctRoomMessages .ct-msg-bubble::after {
    display: none !important; content: none !important; border: none !important;
}
body.ct-skin-default #ctRoomMessages .ct-voice-sec { color: #1c1c1e !important; }

/* 引用行 */
body.ct-skin-default #ctRoomMessages .ct-msg-quote {
    order: -1; margin: 0 4px 2px !important; padding: 0 !important;
    max-width: 76% !important; background: transparent !important;
    color: #48484a !important; font-size: calc(var(--app-font-size, 15px) - 3px) !important;
    font-weight: 600 !important; line-height: 1.35 !important; border-radius: 0 !important;
}
body.ct-skin-default #ctRoomMessages .ct-msg-quote::before { content: "Re : "; color: #636366; }

/* 翻译 / 转文字浮卡 */
body.ct-skin-default #ctRoomMessages .ct-msg-subcard {
    order: 1; position: relative; z-index: 2;
    margin: -8px 0 2px 10px !important;
    max-width: 74% !important;
    background: #ffffff !important; color: #1c1c1e !important;
    border-radius: 2px !important;
    padding: 6px 10px !important;
    font-size: calc(var(--app-font-size, 15px) - 1.5px) !important;
    line-height: 1.42 !important;
    box-shadow: 0 3px 12px rgba(0, 0, 0, 0.08) !important;
    border: 0.5px solid rgba(0, 0, 0, 0.04) !important;
}
body.ct-skin-default #ctRoomMessages .ct-msg-group.me .ct-msg-subcard {
    margin: -8px 10px 2px 0 !important;
}
body.ct-skin-default #ctRoomMessages .ct-msg-subdivider,
body.ct-skin-default #ctRoomMessages .ct-msg-trans-foot { display: none !important; }

/* 底部悬浮双胶囊输入区 */
body.ct-skin-default #ctRoomView .ct-room-footer {
    position: relative !important;
    margin-top: -66px !important;
    z-index: 12 !important;
    background: transparent !important;
    border-top: none !important;
    box-shadow: none !important;
    padding: 8px 12px max(12px, env(safe-area-inset-bottom, 0px)) !important;
    pointer-events: none;
}
body.ct-skin-default #ctRoomView .ct-room-footer > * { pointer-events: auto; }
body.ct-skin-default #ctRoomView.is-kb-open .ct-room-footer {
    margin-top: 0 !important;
    padding-bottom: 8px !important;
    background: #fafafa !important;
}
body.ct-skin-default #ctRoomView .ct-room-input-bar {
    padding: 0 !important; gap: 8px !important; align-items: center !important;
    background: transparent !important;
}
.ctsd-pill-left,
.ctsd-pill-right {
    display: flex; align-items: center; height: 44px; border-radius: 999px;
    background: #ffffff !important;
    border: 1px solid rgba(0, 0, 0, 0.04);
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.07);
    box-sizing: border-box;
}
.ctsd-pill-left { flex: 1; min-width: 0; padding: 0 8px; gap: 6px; }
.ctsd-pill-right { flex-shrink: 0; padding: 0 6px; gap: 2px; }

body.ct-skin-default #ctRoomView .ct-room-icon-btn,
body.ct-skin-default #ctRoomSendBtn {
    display: inline-flex !important; align-items: center !important; justify-content: center !important;
    width: 32px !important; height: 32px !important; border-radius: 50% !important;
    border: none !important; background: transparent !important; color: #1c1c1e !important;
    padding: 0 !important; margin: 0 !important; flex-shrink: 0 !important; box-shadow: none !important;
    transition: transform 0.16s cubic-bezier(0.32, 0.72, 0, 1), opacity 0.14s ease !important;
}
body.ct-skin-default #ctRoomView .ct-room-icon-btn.is-pressed,
body.ct-skin-default #ctRoomSendBtn.is-pressed { transform: scale(0.86) !important; opacity: 0.55 !important; }

body.ct-skin-default #ctRoomInput {
    flex: 1 !important; min-width: 0 !important; height: 36px !important;
    background: transparent !important; color: #1c1c1e !important;
    padding: 0 4px !important; border-radius: 0 !important;
    font-size: max(16px, var(--app-font-size, 15px)) !important; text-align: left !important;
}
body.ct-skin-default #ctRoomInput::placeholder {
    color: #aeaeb2 !important; text-align: left !important;
    font-size: calc(var(--app-font-size, 15px) - 0.5px) !important;
}
body.ct-skin-default .ct-hold-talk-btn {
    background: transparent !important; color: #1c1c1e !important; font-size: var(--app-font-size, 15px) !important;
}
body.ct-skin-default .ct-quote-bar {
    margin: 0 4px 8px !important; background: #ffffff !important; color: #48484a !important;
    border-radius: 14px !important; padding: 7px 12px !important;
    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.06) !important;
}

/* 隐藏浮层强制 display:none，不占合成层 */
body.ct-skin-default .ctmu-backdrop:not(.open),
body.ct-skin-default .ctmu-sheet-mask:not(.open),
body.ct-skin-default .ctmu-modal-mask:not(.open),
body.ct-skin-default .ctmu-fwd-page:not(.open) {
    display: none !important;
}

/* 配套长按消息菜单（纯白圆角空气感卡片） */
body.ct-skin-default .ctmu-backdrop.open { display: block !important; background: transparent !important; }
body.ct-skin-default .ctmu-popover {
    background: #ffffff !important;
    color: #1c1c1e !important;
    border-radius: 20px !important;
    padding: 8px 6px !important;
    box-shadow: 0 12px 34px rgba(0, 0, 0, 0.11) !important;
    border: 0.5px solid rgba(0, 0, 0, 0.06) !important;
}
body.ct-skin-default .ctmu-arrow { display: none !important; }
body.ct-skin-default .ctmu-item {
    color: #1c1c1e !important;
    border-radius: 14px !important;
    transition: background-color 0.14s ease, transform 0.16s cubic-bezier(0.32, 0.72, 0, 1) !important;
}
body.ct-skin-default .ctmu-item span {
    color: #1c1c1e !important;
    font-size: calc(var(--app-font-size, 15px) - 3.5px) !important;
    font-weight: 500 !important;
}
body.ct-skin-default .ctmu-item.is-pressed {
    background: #f2f2f7 !important;
    transform: scale(0.92) !important;
}

/* 配套多选顶栏 / 悬浮底栏胶囊 / 勾选圆圈 */
body.ct-skin-default .ctmu-multi-head {
    background: #fafafa !important;
    border-bottom: none !important;
    padding-bottom: 10px !important;
    color: #1c1c1e !important;
}
body.ct-skin-default .ctmu-multi-cancel {
    color: #636366 !important;
    font-size: var(--app-font-size, 15px) !important;
    font-weight: 500 !important;
    transition: opacity 0.14s ease, transform 0.16s ease !important;
}
body.ct-skin-default .ctmu-multi-cancel.is-pressed { opacity: 0.55 !important; transform: scale(0.94) !important; }
body.ct-skin-default .ctmu-multi-count {
    color: #1c1c1e !important;
    font-size: calc(var(--app-font-size, 15px) + 0.5px) !important;
    font-weight: 700 !important;
}
body.ct-skin-default .ctmu-multi-search,
body.ct-skin-default .ctmu-fwd-search {
    background: transparent !important;
    padding: 4px 14px 6px !important;
}
body.ct-skin-default .ctmu-multi-search-box,
body.ct-skin-default .ctmu-fwd-search-box {
    background: #ffffff !important;
    border-radius: 999px !important;
    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.04) !important;
    border: 0.5px solid rgba(0, 0, 0, 0.04) !important;
    color: #8e8e93 !important;
}
body.ct-skin-default .ctmu-multi-search-box input,
body.ct-skin-default .ctmu-fwd-search-box input {
    color: #1c1c1e !important;
    font-size: max(16px, var(--app-font-size, 15px)) !important;
}
body.ct-skin-default .ctmu-multi-bar {
    position: absolute !important;
    left: 14px !important;
    right: 14px !important;
    bottom: max(14px, env(safe-area-inset-bottom, 0px)) !important;
    width: auto !important;
    height: 52px !important;
    padding: 0 10px !important;
    background: #ffffff !important;
    border-radius: 999px !important;
    border: 0.5px solid rgba(0, 0, 0, 0.05) !important;
    box-shadow: 0 6px 22px rgba(0, 0, 0, 0.08) !important;
    color: #1c1c1e !important;
}
body.ct-skin-default .ctmu-multi-icon-btn {
    color: #1c1c1e !important;
    border-radius: 50% !important;
    transition: transform 0.16s cubic-bezier(0.32, 0.72, 0, 1), opacity 0.14s ease !important;
}
body.ct-skin-default .ctmu-multi-icon-btn.is-pressed { transform: scale(0.86) !important; opacity: 0.55 !important; }
body.ct-skin-default .ctmu-sel-box {
    border-radius: 50% !important;
    border-color: #c7c7cc !important;
    background: #ffffff !important;
}
body.ct-skin-default .ct-msg-group.ctmu-selected .ctmu-sel-box {
    background: #1c1c1e !important;
    border-color: #1c1c1e !important;
    color: #ffffff !important;
}

/* 配套悬浮底部 Sheet（删除确认 / 转发方式：分离式圆角卡片 + 低饱和克制色调） */
body.ct-skin-default .ctmu-sheet-mask.open {
    display: flex !important;
    align-items: flex-end !important;
    justify-content: center !important;
    background: rgba(0, 0, 0, 0.22) !important;
    padding: 0 14px max(16px, env(safe-area-inset-bottom, 0px)) !important;
    box-sizing: border-box !important;
}
body.ct-skin-default .ctmu-sheet {
    width: 100% !important;
    max-width: 420px !important;
    background: transparent !important;
    border-radius: 0 !important;
    box-shadow: none !important;
    padding: 0 !important;
    overflow: visible !important;
}
body.ct-skin-default .ctmu-sheet-btn {
    width: 100% !important;
    height: 52px !important;
    background: #ffffff !important;
    color: #1c1c1e !important;
    font-size: var(--app-font-size, 15px) !important;
    font-weight: 500 !important;
    border: none !important;
    border-bottom: 0.5px solid rgba(0, 0, 0, 0.06) !important;
    box-shadow: 0 6px 22px rgba(0, 0, 0, 0.08) !important;
    transition: transform 0.16s cubic-bezier(0.32, 0.72, 0, 1), background-color 0.14s ease !important;
}
body.ct-skin-default .ctmu-sheet-btn.is-pressed {
    background: #f2f2f7 !important;
    transform: scale(0.98) !important;
}
body.ct-skin-default .ctmu-sheet-btn.danger {
    color: #c84b4b !important;
    font-weight: 600 !important;
}
body.ct-skin-default .ctmu-sheet-gap {
    height: 10px !important;
    background: transparent !important;
}
body.ct-skin-default #ctmuSheetDelConfirm,
body.ct-skin-default #ctmuSheetDelCancel,
body.ct-skin-default #ctmuSheetFwdCancel {
    border-radius: 20px !important;
    border-bottom: none !important;
}
body.ct-skin-default #ctmuSheetDelCancel,
body.ct-skin-default #ctmuSheetFwdCancel {
    color: #636366 !important;
}
body.ct-skin-default #ctmuSheetSingleFwd {
    border-radius: 20px 20px 0 0 !important;
}
body.ct-skin-default #ctmuSheetMergedFwd {
    border-radius: 0 0 20px 20px !important;
    border-bottom: none !important;
}

/* 配套模态弹窗（编辑 / 重roll：顶部对齐防键盘遮挡） */
body.ct-skin-default .ctmu-modal-mask.open {
    display: flex !important;
    align-items: flex-start !important;
    justify-content: center !important;
    padding: calc(env(safe-area-inset-top) + 84px) 22px 20px !important;
    background: rgba(0, 0, 0, 0.24) !important;
    box-sizing: border-box !important;
}
body.ct-skin-default .ctmu-modal {
    width: 100% !important;
    max-width: 320px !important;
    background: #ffffff !important;
    color: #1c1c1e !important;
    border-radius: 22px !important;
    box-shadow: 0 18px 44px rgba(0, 0, 0, 0.14) !important;
    overflow: hidden !important;
}
body.ct-skin-default .ctmu-modal-title {
    color: #1c1c1e !important;
    font-size: calc(var(--app-font-size, 15px) + 1px) !important;
    font-weight: 700 !important;
}
body.ct-skin-default .ctmu-edit-area {
    background: #f2f2f7 !important;
    color: #1c1c1e !important;
    border-radius: 14px !important;
    border: none !important;
    font-size: max(16px, var(--app-font-size, 15px)) !important;
}
body.ct-skin-default .ctmu-modal-actions { border-top: 0.5px solid rgba(0, 0, 0, 0.06) !important; }
body.ct-skin-default .ctmu-modal-act-btn {
    background: #ffffff !important;
    color: #636366 !important;
    font-size: var(--app-font-size, 15px) !important;
    border-right-color: rgba(0, 0, 0, 0.06) !important;
    transition: background-color 0.14s ease !important;
}
body.ct-skin-default .ctmu-modal-act-btn.is-pressed { background: #f2f2f7 !important; }
body.ct-skin-default .ctmu-modal-act-btn.primary { color: #1c1c1e !important; font-weight: 600 !important; }

/* 配套转发选人页（浅灰底 + 圆形头像 + 白色圆角卡片 + 去微信蓝绿） */
body.ct-skin-default .ctmu-fwd-page.open {
    display: flex !important;
    flex-direction: column !important;
    background: #fafafa !important;
    color: #1c1c1e !important;
}
body.ct-skin-default .ctmu-fwd-head {
    background: #fafafa !important;
    border-bottom: none !important;
    color: #1c1c1e !important;
}
body.ct-skin-default .ctmu-fwd-head-btn {
    color: #636366 !important;
    font-size: var(--app-font-size, 15px) !important;
    font-weight: 500 !important;
    transition: opacity 0.14s ease, transform 0.16s ease !important;
}
body.ct-skin-default .ctmu-fwd-head-btn.is-pressed { opacity: 0.55 !important; transform: scale(0.94) !important; }
body.ct-skin-default .ctmu-fwd-head-btn.send-ready {
    background: #1c1c1e !important;
    color: #ffffff !important;
    border-radius: 999px !important;
    padding: 5px 12px !important;
    font-size: calc(var(--app-font-size, 15px) - 1.5px) !important;
    font-weight: 600 !important;
}
body.ct-skin-default .ctmu-fwd-head-title {
    color: #1c1c1e !important;
    font-size: calc(var(--app-font-size, 15px) + 1px) !important;
    font-weight: 700 !important;
}
body.ct-skin-default .ctmu-fwd-scroll {
    background: #fafafa !important;
    padding: 6px 14px calc(24px + env(safe-area-inset-bottom, 0px)) !important;
}
body.ct-skin-default .ctmu-fwd-sec {
    background: #ffffff !important;
    border-radius: 20px !important;
    padding: 12px 14px 14px !important;
    margin-bottom: 12px !important;
    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.04) !important;
}
body.ct-skin-default .ctmu-fwd-sec-title,
body.ct-skin-default .ctmu-fwd-list-title {
    color: #8e8e93 !important;
    font-size: calc(var(--app-font-size, 15px) - 2.5px) !important;
    font-weight: 600 !important;
}
body.ct-skin-default .ctmu-fwd-gap { display: none !important; }
body.ct-skin-default .ctmu-fwd-recent-item {
    transition: transform 0.16s cubic-bezier(0.32, 0.72, 0, 1), opacity 0.14s ease !important;
}
body.ct-skin-default .ctmu-fwd-recent-item.is-pressed { transform: scale(0.92) !important; opacity: 0.7 !important; }
body.ct-skin-default .ctmu-fwd-recent-av,
body.ct-skin-default .ctmu-fwd-av {
    border-radius: 50% !important;
    background: #ebebed !important;
    color: #1c1c1e !important;
    overflow: hidden !important;
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06) !important;
}
body.ct-skin-default .ctmu-fwd-recent-name {
    color: #3a3a3c !important;
    font-size: calc(var(--app-font-size, 15px) - 3px) !important;
}
body.ct-skin-default .ctmu-fwd-list-head {
    background: transparent !important;
    padding: 6px 4px 10px !important;
    border-bottom: none !important;
}
body.ct-skin-default .ctmu-fwd-new-btn {
    background: #ebebed !important;
    color: #1c1c1e !important;
    border-radius: 999px !important;
    padding: 5px 12px !important;
    font-size: calc(var(--app-font-size, 15px) - 2.5px) !important;
    font-weight: 600 !important;
    transition: transform 0.16s ease, opacity 0.14s ease !important;
}
body.ct-skin-default .ctmu-fwd-new-btn.is-pressed { transform: scale(0.94) !important; opacity: 0.7 !important; }
body.ct-skin-default .ctmu-fwd-row {
    background: #ffffff !important;
    color: #1c1c1e !important;
    padding: 12px 14px !important;
    border-radius: 0 !important;
    border-bottom: 0.5px solid rgba(0, 0, 0, 0.05) !important;
    transition: background-color 0.14s ease !important;
}
body.ct-skin-default .ctmu-fwd-list-head + .ctmu-fwd-row {
    border-top-left-radius: 20px !important;
    border-top-right-radius: 20px !important;
}
body.ct-skin-default .ctmu-fwd-row:last-child {
    border-bottom-left-radius: 20px !important;
    border-bottom-right-radius: 20px !important;
    border-bottom: none !important;
}
body.ct-skin-default .ctmu-fwd-row.is-pressed { background: #f2f2f7 !important; }
body.ct-skin-default .ctmu-fwd-name {
    color: #1c1c1e !important;
    font-size: var(--app-font-size, 15px) !important;
    font-weight: 600 !important;
}
body.ct-skin-default .ctmu-fwd-tag {
    background: #f2f2f7 !important;
    color: #8e8e93 !important;
    border-radius: 999px !important;
    padding: 3px 9px !important;
    font-size: calc(var(--app-font-size, 15px) - 3.5px) !important;
}
body.ct-skin-default .ctmu-fwd-check {
    border-radius: 50% !important;
    border-color: #c7c7cc !important;
    background: #ffffff !important;
}
body.ct-skin-default .ctmu-fwd-row.picked .ctmu-fwd-check {
    background: #1c1c1e !important;
    border-color: #1c1c1e !important;
    color: #ffffff !important;
}

/* 配套 + 号扩展面板与表情面板 */
body.ct-skin-default .ctp-drawer,
body.ct-skin-default .ct-emoji-panel {
    background: #fafafa !important;
    border-top: 0.5px solid rgba(0, 0, 0, 0.05) !important;
    color: #1c1c1e !important;
}
body.ct-skin-default .ctp-item-icon {
    background: #ffffff !important;
    border-radius: 18px !important;
    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.05) !important;
    color: #1c1c1e !important;
}
body.ct-skin-default .ctp-item-label { color: #48484a !important; }
body.ct-skin-default .ctp-drawer-dot { background: rgba(0, 0, 0, 0.14) !important; }
body.ct-skin-default .ctp-drawer-dot.active { background: #1c1c1e !important; }
`;

    function buildCssText() {
        const darkManual = LIGHT_BASE_RULES.replace(/body\.ct-skin-default/g, 'html[data-theme="dark"] body.ct-skin-default');
        const darkSys = LIGHT_BASE_RULES.replace(/body\.ct-skin-default/g, 'html:not([data-theme="light"]) body.ct-skin-default');
        return LIGHT_BASE_RULES + '\n' + darkManual + '\n@media (prefers-color-scheme: dark) {\n' + darkSys + '\n}';
    }

    function injectStyle() {
        if (document.getElementById(STYLE_ID)) return;
        const st = document.createElement('style');
        st.id = STYLE_ID;
        st.textContent = buildCssText();
        document.head.appendChild(st);
    }

    function esc(s) {
        return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    function nowHHMM() {
        const d = new Date();
        return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    }

    function bindPress(el) {
        if (!el || el.dataset.ctsdPress) return;
        el.dataset.ctsdPress = '1';
        const off = () => el.classList.remove('is-pressed');
        el.addEventListener('touchstart', () => el.classList.add('is-pressed'), { passive: true });
        el.addEventListener('touchmove', off, { passive: true });
        el.addEventListener('touchend', off, { passive: true });
        el.addEventListener('touchcancel', off, { passive: true });
    }

    function resolveMyNameFromSources() {
        try {
            const me = window.PhoneChatMe;
            if (me) {
                for (const fn of ['getActiveAccount', 'getActiveProfile', 'getCurrentAccount', 'getProfile', 'getMe', 'getActiveMask']) {
                    if (typeof me[fn] === 'function') {
                        const obj = me[fn]();
                        const n = obj && (obj.name || obj.nickname || obj.displayName || obj.title);
                        if (n && String(n).trim()) return String(n).trim();
                    }
                }
                for (const fn of ['getActiveName', 'getName', 'getDisplayName']) {
                    if (typeof me[fn] === 'function') {
                        const n = me[fn]();
                        if (n && String(n).trim()) return String(n).trim();
                    }
                }
            }
        } catch (e) {}

        try {
            const domName = document.querySelector('#app-chat .ct-me-name, #app-chat .ctm-me-name, #app-chat [data-me-name]');
            if (domName && domName.textContent.trim()) return domName.textContent.trim();
        } catch (e) {}

        try {
            const preferredKeys = ['chat_me_profile_v1', 'chat_me_state_v1', 'phone_chat_me_v1', 'chat_me_v1', 'phone_chat_profile_v1', 'phone_mask_active_v1'];
            for (const k of preferredKeys) {
                const raw = localStorage.getItem(k);
                if (!raw) continue;
                const d = JSON.parse(raw);
                if (d && typeof d === 'object') {
                    const n = d.name || d.nickname || (d.profile && d.profile.name) || (d.me && d.me.name);
                    if (n && String(n).trim()) return String(n).trim();
                }
            }
            for (let i = 0; i < localStorage.length; i++) {
                const k = localStorage.key(i);
                if (!k || (!k.includes('chat_me') && !k.includes('chat-me') && !k.includes('me_profile'))) continue;
                const raw = localStorage.getItem(k);
                if (!raw || raw[0] !== '{') continue;
                const d = JSON.parse(raw);
                const n = d && (d.name || d.nickname || d.userName || (d.user && d.user.name));
                if (n && String(n).trim()) return String(n).trim();
            }
        } catch (e) {}

        return '我';
    }

    function refreshMyProfile() {
        const resolved = resolveMyNameFromSources();
        if (resolved && resolved !== myDisplayName) myDisplayName = resolved;
        try {
            if (window.PhoneChatMe && typeof window.PhoneChatMe.getActiveAvatarDataUrl === 'function') {
                Promise.resolve(window.PhoneChatMe.getActiveAvatarDataUrl()).then((url) => {
                    if (url && url !== myAvatarUrl) {
                        myAvatarUrl = url;
                        scheduleSync();
                    }
                }).catch(() => {});
            }
        } catch (e) {}
    }

    function getPeerInfo() {
        const titleEl = document.getElementById('ctRoomTitle');
        let name = 'Ta';
        if (titleEl && !titleEl.classList.contains('is-typing')) {
            const c = titleEl.cloneNode(true);
            const bell = c.querySelector('#ctRoomMuteBell');
            if (bell) bell.remove();
            name = c.textContent.trim() || 'Ta';
        }
        let av = '';
        const peerImg = document.querySelector('#ctRoomMessages .ct-msg-row:not(.me) .ct-msg-avatar img');
        if (peerImg && peerImg.getAttribute('src')) av = peerImg.getAttribute('src');
        if (!av && window.PhoneChat && typeof window.PhoneChat.getThreads === 'function') {
            const t = (window.PhoneChat.getThreads() || []).find(x => x.name === name || x.title === name);
            if (t) {
                if (t.avatar) av = t.avatar;
                else if (t.charId && window.PhoneArchive && typeof window.PhoneArchive.getCharAvatar === 'function') {
                    av = window.PhoneArchive.getCharAvatar(t.charId) || '';
                }
            }
        }
        return { name, av };
    }

    function syncHeaderDualAvatar(isDefault) {
        const moreBtn = document.getElementById('ctRoomMoreBtn');
        if (!moreBtn) return;
        if (!isDefault) {
            if (savedMoreHtml !== null) { moreBtn.innerHTML = savedMoreHtml; savedMoreHtml = null; }
            return;
        }
        if (savedMoreHtml === null) savedMoreHtml = moreBtn.innerHTML;
        bindPress(moreBtn);
        const peer = getPeerInfo();
        const meName = myDisplayName || resolveMyNameFromSources();
        const meAv = myAvatarUrl || (document.querySelector('#ctRoomMessages .ct-msg-row.me .ct-msg-avatar img')?.getAttribute('src') || '');
        const pHtml = peer.av ? `<img src="${esc(peer.av)}" alt="">` : esc(peer.name.slice(0, 1));
        const mHtml = meAv ? `<img src="${esc(meAv)}" alt="">` : esc(meName.slice(0, 1));
        const nextHtml = `<span class="ctsd-dual-av"><span class="ctsd-dual-av-item">${pHtml}</span><span class="ctsd-dual-av-item">${mHtml}</span></span>`;
        if (moreBtn.innerHTML !== nextHtml) moreBtn.innerHTML = nextHtml;
    }

    function detectFooterButtons(bar) {
        const inputEl = bar.querySelector('#ctRoomInput');
        const holdBtn = bar.querySelector('.ct-hold-talk-btn');
        const sendBtn = bar.querySelector('#ctRoomSendBtn');
        const iconBtns = Array.from(bar.querySelectorAll('.ct-room-icon-btn')).filter(b => b !== sendBtn);
        let voiceBtn = bar.querySelector('#ctRoomVoiceBtn, [id*="Voice"], [aria-label*="语音"]') || iconBtns[0] || null;
        let plusBtn = bar.querySelector('#ctRoomPlusBtn, [id*="Plus"], [aria-label*="更多"], [aria-label*="加"]') || iconBtns[iconBtns.length - 1] || null;
        let emojiBtn = bar.querySelector('#ctRoomEmojiBtn, [id*="Emoji"], [aria-label*="表情"]') || iconBtns.find(b => b !== voiceBtn && b !== plusBtn) || null;
        if (plusBtn === voiceBtn) plusBtn = null;
        return { inputEl, holdBtn, sendBtn, voiceBtn, emojiBtn, plusBtn };
    }

    function setBtnIcon(btn, svg) {
        if (!btn) return;
        if (!savedIcons.has(btn)) savedIcons.set(btn, btn.innerHTML);
        if (btn.innerHTML !== svg) btn.innerHTML = svg;
        bindPress(btn);
    }

    function restoreBtnIcon(btn) {
        if (btn && savedIcons.has(btn)) { btn.innerHTML = savedIcons.get(btn); savedIcons.delete(btn); }
    }

    function syncFooterPills(isDefault) {
        const bar = document.querySelector('#ctRoomView .ct-room-input-bar');
        if (!bar) return;
        const inputEl = bar.querySelector('#ctRoomInput');

        if (!isDefault) {
            if (footerWrapped && savedFooterNodes) {
                savedFooterNodes.forEach(n => { restoreBtnIcon(n); bar.appendChild(n); });
                bar.querySelectorAll('.ctsd-pill-left, .ctsd-pill-right').forEach(w => w.remove());
                if (inputEl && savedPlaceholder !== null) { inputEl.setAttribute('placeholder', savedPlaceholder); savedPlaceholder = null; }
                footerWrapped = false;
            }
            return;
        }

        if (!footerWrapped) {
            savedFooterNodes = Array.from(bar.children);
            const { holdBtn, sendBtn, voiceBtn, emojiBtn, plusBtn } = detectFooterButtons(bar);
            const leftPill = document.createElement('div'); leftPill.className = 'ctsd-pill-left';
            const rightPill = document.createElement('div'); rightPill.className = 'ctsd-pill-right';

            if (plusBtn) leftPill.appendChild(plusBtn);
            if (inputEl) leftPill.appendChild(inputEl);
            if (holdBtn) leftPill.appendChild(holdBtn);
            if (voiceBtn) leftPill.appendChild(voiceBtn);

            if (emojiBtn) rightPill.appendChild(emojiBtn);
            if (sendBtn) rightPill.appendChild(sendBtn);

            bar.appendChild(leftPill);
            bar.appendChild(rightPill);

            setBtnIcon(plusBtn, SVG_PLUS);
            setBtnIcon(voiceBtn, SVG_MIC);
            setBtnIcon(emojiBtn, SVG_SMILE);
            setBtnIcon(sendBtn, SVG_SEND);

            if (inputEl) { savedPlaceholder = inputEl.getAttribute('placeholder') || ''; inputEl.setAttribute('placeholder', 'Send...'); }
            footerWrapped = true;
        } else {
            const sendBtn = bar.querySelector('#ctRoomSendBtn');
            if (sendBtn && sendBtn.innerHTML !== SVG_SEND) sendBtn.innerHTML = SVG_SEND;
        }
    }

    function syncMessageGroups(isDefault) {
        const box = document.getElementById('ctRoomMessages');
        if (!box) return;
        if (!isDefault) {
            box.querySelectorAll('.ctsd-sender-head').forEach(el => el.remove());
            box.querySelectorAll('.ct-msg-group.ctsd-cont').forEach(el => el.classList.remove('ctsd-cont'));
            return;
        }

        const latestName = resolveMyNameFromSources();
        if (latestName) myDisplayName = latestName;

        try {
            const s = window.PhoneChatDetails && typeof window.PhoneChatDetails.getSettings === 'function'
                ? window.PhoneChatDetails.getSettings(null) : null;
            if (s && s.uiShowAvatar === false) document.body.classList.add('ctsd-hide-avatar');
            else document.body.classList.remove('ctsd-hide-avatar');
        } catch (e) {}

        const peer = getPeerInfo();
        const meAv = myAvatarUrl || (box.querySelector('.ct-msg-row.me .ct-msg-avatar img')?.getAttribute('src') || '');
        const children = Array.from(box.children);
        let prevSender = null;

        children.forEach((el) => {
            if (el.classList.contains('ct-msg-time')) { prevSender = null; return; }
            if (!el.classList.contains('ct-msg-group')) return;

            const isMe = el.classList.contains('me') || Boolean(el.querySelector('.ct-msg-row.me'));
            const senderName = isMe ? (myDisplayName || '我') : peer.name;
            const senderKey = (isMe ? 'me:' : 'other:') + senderName;

            if (!el.dataset.ctsdTime) el.dataset.ctsdTime = nowHHMM();

            const existingHead = el.querySelector(':scope > .ctsd-sender-head');
            if (prevSender === senderKey) {
                el.classList.add('ctsd-cont');
                if (existingHead) existingHead.remove();
            } else {
                el.classList.remove('ctsd-cont');
                const rowAvImg = el.querySelector('.ct-msg-avatar img');
                const avUrl = isMe ? meAv : ((rowAvImg && rowAvImg.getAttribute('src')) || peer.av || '');
                const avHtml = avUrl ? `<img src="${esc(avUrl)}" alt="">` : esc(senderName.slice(0, 1));
                const headHtml = `<div class="ctsd-head-av">${avHtml}</div><div class="ctsd-head-meta"><div class="ctsd-head-name">@${esc(senderName)}</div><div class="ctsd-head-time">${esc(el.dataset.ctsdTime)}</div></div>`;
                if (existingHead) {
                    if (existingHead.innerHTML !== headHtml) existingHead.innerHTML = headHtml;
                } else {
                    const head = document.createElement('div');
                    head.className = 'ctsd-sender-head';
                    head.innerHTML = headHtml;
                    el.insertBefore(head, el.firstChild);
                }
            }
            prevSender = senderKey;
        });
    }

    function runSync() {
        syncQueued = false;
        const isDefault = document.body.classList.contains('ct-skin-default');
        syncHeaderDualAvatar(isDefault);
        syncFooterPills(isDefault);
        syncMessageGroups(isDefault);
    }

    function scheduleSync() {
        if (syncQueued) return;
        syncQueued = true;
        requestAnimationFrame(runSync);
    }

    function init() {
        injectStyle();
        refreshMyProfile();
        new MutationObserver(scheduleSync).observe(document.body, { attributes: true, attributeFilter: ['class'] });
        const appChat = document.getElementById('app-chat');
        if (appChat) new MutationObserver(scheduleSync).observe(appChat, { childList: true, subtree: true });
        window.addEventListener('phone:chat-account-changed', () => { myAvatarUrl = ''; myDisplayName = ''; refreshMyProfile(); scheduleSync(); });
        window.addEventListener('phone-mask-updated', () => { myAvatarUrl = ''; myDisplayName = ''; refreshMyProfile(); scheduleSync(); });
        scheduleSync();
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
