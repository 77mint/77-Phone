/* =========================================================
   小团外卖 - 结算、订单、详情、地址簿与神券 (apps/takeout-orders.js)
   ========================================================= */
(function () {
    const D = window._TakeoutData;
    if (!D) return;

    const SVG = {
        back: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>',
        close: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>',
        star: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
        check: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
        pin: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>',
        ticket: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M13 5v2"/><path d="M13 17v2"/><path d="M13 11v2"/></svg>'
    };

    const MODES = [
        { id: 'self', label: '自己享用' },
        { id: 'gift', label: '投喂角色' },
        { id: 'pay', label: '找角色代付' },
        { id: 'split', label: '和角色拼单' }
    ];

    const QUICK_NOTES = ['不要香菜', '少油少盐', '多配餐具', '放门口即可', '勿按门铃', '加冰分开装'];

    let host = null;
    let detailEl = null;
    let modalMask = null;
    let modalBody = null;
    let orderFilter = 'all';
    let currentDetailId = null;
    let checkoutCtx = null;

    function showToast(msg) {
        if (host && typeof host.toast === 'function') host.toast(msg);
    }

    function fmtTime(ts) {
        const d = new Date(ts || Date.now());
        const pad = n => String(n).padStart(2, '0');
        return `${d.getMonth() + 1}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
    }

    function modeLabel(mode) {
        const m = MODES.find(x => x.id === mode);
        return m ? m.label : '自己享用';
    }

    function copyText(text) {
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(() => showToast('已复制订单信息')).catch(() => fallbackCopy(text));
            return;
        }
        fallbackCopy(text);
    }

    function fallbackCopy(text) {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try {
            document.execCommand('copy');
            showToast('已复制订单信息');
        } catch (e) {
            showToast('复制失败，请手动复制');
        }
        document.body.removeChild(ta);
    }

    function autoAdvanceStage(order) {
        if (!order || order.stage === 'pending_pay' || order.stage === 'delivered') return order;
        const mins = (Date.now() - (order.createdAt || Date.now())) / 60000;
        let next = order.stage;
        if (mins >= 25) next = 'delivered';
        else if (mins >= 10 && (order.stage === 'placed' || order.stage === 'preparing')) next = 'delivering';
        else if (mins >= 3 && order.stage === 'placed') next = 'preparing';
        if (next !== order.stage) {
            order.stage = next;
            D.updateOrder(order.id, { stage: next });
        }
        return order;
    }

    function mount(opts) {
        host = opts;
        const root = opts.root;
        detailEl = document.createElement('div');
        detailEl.className = 'tk-order-detail';
        detailEl.innerHTML = `
            <div class="tk-subview-head">
                <div class="tk-subview-left">
                    <button type="button" class="tk-back-btn" data-act="close-detail" aria-label="返回">${SVG.back}</button>
                    <div class="tk-subview-title">订单详情</div>
                </div>
                <div class="tk-subview-count" id="tk-detail-stage"></div>
            </div>
            <div class="tk-subview-scroll" id="tk-detail-scroll"></div>
        `;
        root.appendChild(detailEl);

        modalMask = document.createElement('div');
        modalMask.className = 'tk-modal-mask';
        modalMask.innerHTML = `<div class="tk-modal" id="tk-ord-modal"></div>`;
        root.appendChild(modalMask);
        modalBody = modalMask.querySelector('#tk-ord-modal');

        detailEl.addEventListener('click', handleDetailClick);
        modalMask.addEventListener('click', e => {
            if (e.target === modalMask) closeModal();
        });
    }

    function openModal(html) {
        modalBody.innerHTML = html;
        modalMask.classList.add('open');
        hydrateAvatars(modalBody);
    }

    function closeModal() {
        modalMask.classList.remove('open');
    }

    function closeAll() {
        if (modalMask) modalMask.classList.remove('open');
        if (detailEl) detailEl.classList.remove('open');
        currentDetailId = null;
    }

    function hydrateAvatars(container) {
        const chars = D.getChars();
        const map = {};
        chars.forEach(c => { map[c.id] = c; });
        container.querySelectorAll('img[data-char-id]').forEach(img => {
            const ch = map[img.getAttribute('data-char-id')];
            if (!ch) return;
            D.resolveAvatar(ch).then(url => {
                if (url && img.isConnected) img.src = url;
            });
        });
    }

    /* ================= 结算弹窗 ================= */
    function openCheckout(payload) {
        const addrs = D.getAddresses();
        const defAddr = addrs.find(a => a.isDefault) || addrs[0] || null;
        const chars = D.getChars();
        const coupons = D.getCouponsState().list.filter(c => !c.used);

        checkoutCtx = {
            store: payload.store,
            items: payload.items,
            subtotal: payload.subtotal,
            promo: D.calcPromo(payload.store.promos, payload.subtotal),
            mode: payload.defaultMode || 'self',
            charId: payload.defaultCharId || (chars[0] ? chars[0].id : ''),
            addressId: defAddr ? defAddr.id : '',
            couponId: '',
            note: '',
            giftNote: payload.defaultGiftNote || ''
        };

        const bestCoupon = coupons.find(c => payload.subtotal >= c.min);
        if (bestCoupon) checkoutCtx.couponId = bestCoupon.id;

        renderCheckoutModal();
    }

    function calcCheckoutBill() {
        const c = checkoutCtx;
        const packFee = Number(c.store.packFee || 0);
        const rawDelivery = Number(c.store.fee || 0);
        const promoOff = c.promo ? c.promo.off : 0;
        const coupons = D.getCouponsState().list.filter(x => !x.used);
        const selCoupon = coupons.find(x => x.id === c.couponId && c.subtotal >= x.min) || null;
        let couponOff = 0;
        let delivery = rawDelivery;
        if (selCoupon) {
            if (selCoupon.type === 'freeFee') {
                couponOff = rawDelivery;
                delivery = 0;
            } else {
                couponOff = selCoupon.off;
            }
        }
        const total = Math.max(0.01, +(c.subtotal + packFee + rawDelivery - promoOff - couponOff).toFixed(2));
        return { packFee, rawDelivery, delivery, promoOff, couponOff, selCoupon, total };
    }

    function renderCheckoutModal() {
        const c = checkoutCtx;
        const chars = D.getChars();
        const addrs = D.getAddresses();
        const selAddr = addrs.find(a => a.id === c.addressId) || addrs[0] || null;
        if (selAddr && !c.addressId) c.addressId = selAddr.id;
        const coupons = D.getCouponsState().list.filter(x => !x.used);
        const bill = calcCheckoutBill();
        const needChar = c.mode !== 'self';

        const charHtml = chars.length ? chars.map(ch => `
            <button type="button" class="tk-char-chip ${c.charId === ch.id ? 'active' : ''}" data-pick-char="${D.esc(ch.id)}">
                <img class="tk-char-ava" data-char-id="${D.esc(ch.id)}" src="${D.esc(D.getSyncAvatar(ch))}" alt="">
                <span>${D.esc(ch.name)}</span>
            </button>
        `).join('') : '<div style="font-size:12px;color:#8e8e93;">暂无可用角色，请先在聊天中创建角色</div>';

        const couponHtml = coupons.length ? coupons.map(cp => {
            const ok = c.subtotal >= cp.min;
            const act = c.couponId === cp.id && ok;
            return `<button type="button" class="tk-spec-opt ${act ? 'active' : ''}" data-pick-coupon="${D.esc(cp.id)}" ${ok ? '' : 'disabled style="opacity:.45"'}>${D.esc(cp.title)}${ok ? '' : '（未满门槛）'}</button>`;
        }).join('') : '<div style="font-size:12px;color:#8e8e93;">今日神券尚未领取或已用完</div>';

        openModal(`
            <div class="tk-modal-head">
                <div class="tk-modal-title">确认订单 · ${D.esc(c.store.name)}</div>
                <button type="button" class="tk-modal-close" data-act="close-modal" aria-label="关闭">${SVG.close}</button>
            </div>

            <div class="tk-field-label">下单方式</div>
            <div class="tk-mode-row">
                ${MODES.map(m => `<button type="button" class="tk-mode-btn ${c.mode === m.id ? 'active' : ''}" data-pick-mode="${m.id}">${m.label}</button>`).join('')}
            </div>

            ${needChar ? `
                <div class="tk-field-label">选择互动角色</div>
                <div class="tk-char-list">${charHtml}</div>
                <div class="tk-field-label">${c.mode === 'pay' ? '代付撒娇/说明留言' : '随单附言'}</div>
                <input class="tk-input" id="tk-ck-giftnote" autocomplete="off" placeholder="${c.mode === 'pay' ? '例如：今天好想吃这家，帮我付一下嘛' : '例如：趁热吃，特意给你点的'}" value="${D.esc(c.giftNote)}">
            ` : ''}

            <div class="tk-field-label">收货地址</div>
            <div class="tk-list-row ${selAddr ? 'active' : ''}" data-act="pick-addr-from-ck">
                <div>
                    <div style="font-weight:700;font-size:13px;">${selAddr ? `${D.esc(selAddr.tag || '地址')} · ${D.esc(selAddr.detail)}` : '尚未添加收货地址'}</div>
                    <div style="font-size:12px;color:#8e8e93;margin-top:2px;">${selAddr ? `${D.esc(selAddr.name)} ${D.esc(selAddr.phone)}` : '点击此处添加或选择地址'}</div>
                </div>
                <span style="font-size:12px;color:#636366;">切换</span>
            </div>

            <div class="tk-field-label">每日神券</div>
            <div class="tk-spec-opts">
                <button type="button" class="tk-spec-opt ${!c.couponId ? 'active' : ''}" data-pick-coupon="">不使用神券</button>
                ${couponHtml}
            </div>

            <div class="tk-field-label">订单备注</div>
            <div class="tk-quick-notes">
                ${QUICK_NOTES.map(n => `<button type="button" class="tk-spec-opt" data-add-note="${D.esc(n)}">${n}</button>`).join('')}
            </div>
            <input class="tk-input" id="tk-ck-note" autocomplete="off" placeholder="填写忌口或配送说明（选填）" value="${D.esc(c.note)}">

            <div class="tk-detail-card" style="margin-top:12px;background:#f7f7fa;box-shadow:none;">
                <div class="tk-bill-row"><span>商品小计（${c.items.reduce((s, x) => s + x.qty, 0)}件）</span><span>¥${c.subtotal.toFixed(2)}</span></div>
                <div class="tk-bill-row"><span>包装费</span><span>¥${bill.packFee.toFixed(2)}</span></div>
                <div class="tk-bill-row"><span>配送费</span><span>¥${bill.rawDelivery.toFixed(2)}</span></div>
                ${bill.promoOff > 0 ? `<div class="tk-bill-row"><span>店铺满减</span><span style="color:#d93829;">-¥${bill.promoOff.toFixed(2)}</span></div>` : ''}
                ${bill.couponOff > 0 ? `<div class="tk-bill-row"><span>神券抵扣</span><span style="color:#d93829;">-¥${bill.couponOff.toFixed(2)}</span></div>` : ''}
                <div class="tk-bill-row total"><span>实付金额</span><span>¥${bill.total.toFixed(2)}</span></div>
            </div>

            <button type="button" class="tk-primary-btn" data-act="submit-order">
                ${c.mode === 'pay' ? `提交并发起代付 · ¥${bill.total.toFixed(2)}` : `确认下单 · ¥${bill.total.toFixed(2)}`}
            </button>
        `);

        bindCheckoutEvents();
    }

    function bindCheckoutEvents() {
        modalBody.querySelectorAll('[data-act="close-modal"]').forEach(b => b.onclick = closeModal);
        modalBody.querySelectorAll('[data-pick-mode]').forEach(b => {
            b.onclick = () => {
                syncCheckoutInputs();
                checkoutCtx.mode = b.getAttribute('data-pick-mode');
                renderCheckoutModal();
            };
        });
        modalBody.querySelectorAll('[data-pick-char]').forEach(b => {
            b.onclick = () => {
                syncCheckoutInputs();
                checkoutCtx.charId = b.getAttribute('data-pick-char');
                renderCheckoutModal();
            };
        });
        modalBody.querySelectorAll('[data-pick-coupon]').forEach(b => {
            b.onclick = () => {
                syncCheckoutInputs();
                checkoutCtx.couponId = b.getAttribute('data-pick-coupon');
                renderCheckoutModal();
            };
        });
        modalBody.querySelectorAll('[data-add-note]').forEach(b => {
            b.onclick = () => {
                const inp = modalBody.querySelector('#tk-ck-note');
                const tag = b.getAttribute('data-add-note');
                if (!inp) return;
                const cur = inp.value.trim();
                inp.value = cur ? (cur.includes(tag) ? cur : `${cur}，${tag}`) : tag;
                checkoutCtx.note = inp.value;
            };
        });
        const addrBtn = modalBody.querySelector('[data-act="pick-addr-from-ck"]');
        if (addrBtn) {
            addrBtn.onclick = () => {
                syncCheckoutInputs();
                openAddressModal(picked => {
                    if (picked) checkoutCtx.addressId = picked.id;
                    renderCheckoutModal();
                });
            };
        }
        const subBtn = modalBody.querySelector('[data-act="submit-order"]');
        if (subBtn) subBtn.onclick = submitOrder;
    }

    function syncCheckoutInputs() {
        const noteEl = modalBody.querySelector('#tk-ck-note');
        const giftEl = modalBody.querySelector('#tk-ck-giftnote');
        if (noteEl) checkoutCtx.note = noteEl.value.trim();
        if (giftEl) checkoutCtx.giftNote = giftEl.value.trim();
    }

    function submitOrder() {
        syncCheckoutInputs();
        const c = checkoutCtx;
        const chars = D.getChars();
        const charObj = c.mode === 'self' ? null : (chars.find(x => x.id === c.charId) || null);
        if (c.mode !== 'self' && !charObj) {
            showToast('请先选择互动角色');
            return;
        }
        const addrs = D.getAddresses();
        const addr = addrs.find(a => a.id === c.addressId) || addrs[0] || null;
        const bill = calcCheckoutBill();
        if (bill.selCoupon) D.consumeCoupon(bill.selCoupon.id);

        const order = {
            id: D.uid('ord'),
            storeId: c.store.id,
            storeName: c.store.name,
            category: c.store.category,
            mode: c.mode,
            charId: charObj ? charObj.id : '',
            charName: charObj ? charObj.name : '',
            items: c.items.map(x => ({
                id: x.id,
                name: x.name,
                specText: x.specText || '',
                unitPrice: x.unitPrice,
                qty: x.qty
            })),
            subtotal: c.subtotal,
            packFee: bill.packFee,
            deliveryFee: bill.rawDelivery,
            promoOff: bill.promoOff,
            couponOff: bill.couponOff,
            total: bill.total,
            addressText: addr ? `${addr.tag ? '[' + addr.tag + '] ' : ''}${addr.detail}（${addr.name} ${addr.phone}）` : '未填写收货地址',
            note: c.note,
            giftNote: c.giftNote,
            stage: c.mode === 'pay' ? 'pending_pay' : 'placed',
            aiReply: '',
            payReply: '',
            review: null,
            syncedMem: false,
            createdAt: Date.now()
        };

        D.addOrder(order);
        closeModal();
        showToast(c.mode === 'pay' ? '已生成待代付订单' : '下单成功，商家已接单');
        if (host && typeof host.onOrderCreated === 'function') host.onOrderCreated(order);
        openOrderDetail(order.id);
    }

    /* ================= 订单列表页 ================= */
    function renderOrdersView(scrollEl) {
        const orders = D.getOrders().map(autoAdvanceStage);
        const totalSpent = orders.reduce((s, o) => s + Number(o.total || 0), 0);
        const interactCount = orders.filter(o => o.mode && o.mode !== 'self').length;

        const filtered = orders.filter(o => {
            if (orderFilter === 'active') return o.stage === 'placed' || o.stage === 'preparing' || o.stage === 'delivering';
            if (orderFilter === 'pending_pay') return o.stage === 'pending_pay';
            if (orderFilter === 'delivered') return o.stage === 'delivered';
            return true;
        });

        const filters = [
            { id: 'all', label: `全部 (${orders.length})` },
            { id: 'active', label: '配送中' },
            { id: 'pending_pay', label: '待代付' },
            { id: 'delivered', label: '已完成' }
        ];

        scrollEl.innerHTML = `
            <div class="tk-stats-card">
                <div><div class="tk-stat-num">${orders.length}</div><div class="tk-stat-lbl">累计订单</div></div>
                <div><div class="tk-stat-num">¥${totalSpent.toFixed(0)}</div><div class="tk-stat-lbl">累计消费</div></div>
                <div><div class="tk-stat-num">${interactCount}</div><div class="tk-stat-lbl">角色互动</div></div>
            </div>

            <div class="tk-sort-row">
                ${filters.map(f => `<button type="button" class="tk-sort-chip ${orderFilter === f.id ? 'active' : ''}" data-ord-filter="${f.id}">${f.label}</button>`).join('')}
            </div>

            ${filtered.length ? filtered.map(o => {
                const summary = (o.items || []).map(x => `${x.name}${x.specText ? '(' + x.specText + ')' : ''}×${x.qty}`).join('、');
                const warn = o.stage === 'pending_pay';
                return `
                    <div class="tk-order-card" data-open-order="${D.esc(o.id)}">
                        <div class="tk-order-top">
                            <div class="tk-order-store">${D.esc(o.storeName)}</div>
                            <span class="tk-order-status ${warn ? 'is-warn' : ''}">${D.esc(D.getStageLabel(o.stage))}</span>
                        </div>
                        <div class="tk-order-items">
                            ${o.charName ? `<strong>${modeLabel(o.mode)} · ${D.esc(o.charName)}</strong><br>` : ''}
                            ${D.esc(summary)}
                        </div>
                        <div class="tk-order-foot">
                            <div>
                                <span class="tk-order-price">¥${Number(o.total || 0).toFixed(2)}</span>
                                <span style="font-size:11px;color:#8e8e93;margin-left:6px;">${fmtTime(o.createdAt)}</span>
                            </div>
                            <div class="tk-order-ops">
                                ${o.stage !== 'delivered' && o.stage !== 'pending_pay' ? `<button type="button" class="tk-mini-btn primary" data-quick-done="${D.esc(o.id)}">确认收货</button>` : ''}
                                <button type="button" class="tk-mini-btn" data-quick-reorder="${D.esc(o.id)}">再来一单</button>
                            </div>
                        </div>
                    </div>
                `;
            }).join('') : `<div class="tk-empty">暂无符合条件的订单<br>去逛逛心仪的店铺吧</div>`}
        `;

        scrollEl.querySelectorAll('[data-ord-filter]').forEach(b => {
            b.onclick = () => {
                orderFilter = b.getAttribute('data-ord-filter');
                renderOrdersView(scrollEl);
            };
        });
        scrollEl.querySelectorAll('[data-open-order]').forEach(card => {
            card.onclick = e => {
                if (e.target.closest('button')) return;
                openOrderDetail(card.getAttribute('data-open-order'));
            };
        });
        scrollEl.querySelectorAll('[data-quick-done]').forEach(btn => {
            btn.onclick = () => {
                const id = btn.getAttribute('data-quick-done');
                D.updateOrder(id, { stage: 'delivered' });
                showToast('已确认收货');
                renderOrdersView(scrollEl);
            };
        });
        scrollEl.querySelectorAll('[data-quick-reorder]').forEach(btn => {
            btn.onclick = () => {
                const id = btn.getAttribute('data-quick-reorder');
                const o = D.getOrders().find(x => x.id === id);
                if (o && host && typeof host.onReorder === 'function') host.onReorder(o);
            };
        });
    }

    /* ================= 订单详情页 ================= */
    function openOrderDetail(orderId) {
        currentDetailId = orderId;
        renderOrderDetail();
        detailEl.classList.add('open');
    }

    function renderOrderDetail() {
        const order = autoAdvanceStage(D.getOrders().find(x => x.id === currentDetailId));
        if (!order) {
            detailEl.classList.remove('open');
            return;
        }
        const stageBadge = detailEl.querySelector('#tk-detail-stage');
        if (stageBadge) stageBadge.textContent = D.getStageLabel(order.stage);

        const steps = [
            { id: 'placed', label: '已下单' },
            { id: 'preparing', label: '备餐中' },
            { id: 'delivering', label: '配送中' },
            { id: 'delivered', label: '已送达' }
        ];
        const idxMap = { pending_pay: -1, placed: 0, preparing: 1, delivering: 2, delivered: 3 };
        const curIdx = idxMap[order.stage] ?? 0;

        const scroll = detailEl.querySelector('#tk-detail-scroll');
        scroll.innerHTML = `
            <div class="tk-detail-card">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                    <div style="font-weight:700;font-size:16px;">${D.esc(order.storeName)}</div>
                    <span class="tk-order-status ${order.stage === 'pending_pay' ? 'is-warn' : ''}">${D.esc(D.getStageLabel(order.stage))}</span>
                </div>
                <div class="tk-timeline">
                    ${steps.map((s, i) => `
                        <div class="tk-tl-step ${i <= curIdx ? 'done' : ''}">
                            <div class="tk-tl-dot"></div>
                            <span>${s.label}</span>
                        </div>
                    `).join('')}
                </div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;">
                    ${order.stage === 'pending_pay' ? `<button type="button" class="tk-mini-btn primary" data-act="ask-pay">请求 ${D.esc(order.charName || '角色')} 代付</button>` : ''}
                    ${order.stage !== 'pending_pay' && order.stage !== 'delivered' ? `<button type="button" class="tk-mini-btn" data-act="urge-order">催单推进进度</button><button type="button" class="tk-mini-btn primary" data-act="confirm-receipt">确认收货</button>` : ''}
                    ${order.charName ? `<button type="button" class="tk-mini-btn" data-act="ask-feedback">${order.aiReply ? '重新生成角色反馈' : '获取角色收餐反馈'}</button>` : ''}
                </div>
                ${order.payReply ? `<div class="tk-quote-box"><strong>${D.esc(order.charName)}（代付回复）：</strong>${D.esc(order.payReply)}</div>` : ''}
                ${order.aiReply ? `<div class="tk-quote-box"><strong>${D.esc(order.charName)}（收餐反馈）：</strong>${D.esc(order.aiReply)}</div>` : ''}
            </div>

            <div class="tk-detail-card">
                <div style="font-weight:700;font-size:14px;margin-bottom:8px;">菜品与账单</div>
                ${(order.items || []).map(it => `
                    <div class="tk-bill-row">
                        <span>${D.esc(it.name)}${it.specText ? `（${D.esc(it.specText)}）` : ''} ×${it.qty}</span>
                        <span>¥${(Number(it.unitPrice || 0) * Number(it.qty || 1)).toFixed(2)}</span>
                    </div>
                `).join('')}
                <div class="tk-bill-row" style="margin-top:6px;padding-top:6px;border-top:1px solid #f2f2f7;"><span>包装与配送费</span><span>¥${(Number(order.packFee || 0) + Number(order.deliveryFee || 0)).toFixed(2)}</span></div>
                ${order.promoOff > 0 ? `<div class="tk-bill-row"><span>店铺满减</span><span style="color:#d93829;">-¥${Number(order.promoOff).toFixed(2)}</span></div>` : ''}
                ${order.couponOff > 0 ? `<div class="tk-bill-row"><span>神券抵扣</span><span style="color:#d93829;">-¥${Number(order.couponOff).toFixed(2)}</span></div>` : ''}
                <div class="tk-bill-row total"><span>实付金额</span><span>¥${Number(order.total || 0).toFixed(2)}</span></div>
            </div>

            <div class="tk-detail-card">
                <div style="font-weight:700;font-size:14px;margin-bottom:6px;">配送与订单信息</div>
                <div class="tk-bill-row"><span>下单方式</span><span>${modeLabel(order.mode)}${order.charName ? ' · ' + D.esc(order.charName) : ''}</span></div>
                <div class="tk-bill-row"><span>收货地址</span><span style="text-align:right;max-width:66%;">${D.esc(order.addressText || '未填写')}</span></div>
                ${order.note ? `<div class="tk-bill-row"><span>订单备注</span><span style="text-align:right;max-width:66%;">${D.esc(order.note)}</span></div>` : ''}
                ${order.giftNote ? `<div class="tk-bill-row"><span>随单附言</span><span style="text-align:right;max-width:66%;">${D.esc(order.giftNote)}</span></div>` : ''}
                <div class="tk-bill-row"><span>下单时间</span><span>${fmtTime(order.createdAt)}</span></div>
            </div>

            <div class="tk-detail-card">
                <div style="font-weight:700;font-size:14px;margin-bottom:6px;">订单评价</div>
                ${order.review ? `
                    <div style="font-size:13px;color:#1c1c1e;margin-bottom:4px;">评分：${order.review.stars} 星</div>
                    ${order.review.tags && order.review.tags.length ? `<div class="tk-promo-row" style="margin-bottom:6px;">${order.review.tags.map(t => `<span class="tk-promo-tag">${D.esc(t)}</span>`).join('')}</div>` : ''}
                    <div style="font-size:13px;color:#3a3a3c;line-height:1.5;">${D.esc(order.review.text || '已给予好评')}</div>
                ` : `
                    <div class="tk-star-row" id="tk-rev-stars">
                        ${[1, 2, 3, 4, 5].map(n => `<button type="button" class="tk-star-btn active" data-star="${n}" aria-label="${n}星">${SVG.star}</button>`).join('')}
                    </div>
                    <div class="tk-spec-opts" id="tk-rev-tags">
                        ${D.REVIEW_TAGS.map(t => `<button type="button" class="tk-spec-opt" data-rev-tag="${D.esc(t)}">${D.esc(t)}</button>`).join('')}
                    </div>
                    <textarea class="tk-textarea" id="tk-rev-text" autocomplete="off" placeholder="写下口味、包装或配送体验（选填）"></textarea>
                    <button type="button" class="tk-soft-btn" data-act="save-review">提交评价</button>
                `}
            </div>

            <div style="display:flex;gap:8px;flex-wrap:wrap;padding:2px 0 18px;">
                ${order.charId ? `<button type="button" class="tk-mini-btn primary" data-act="sync-mem">${order.syncedMem ? '已同步至角色记忆' : '同步至角色短期记忆'}</button>` : ''}
                <button type="button" class="tk-mini-btn" data-act="copy-order">复制订单</button>
                <button type="button" class="tk-mini-btn" data-act="reorder-detail">再来一单</button>
                <button type="button" class="tk-mini-btn danger" data-act="delete-order">删除订单</button>
            </div>
        `;
    }

    async function handleDetailClick(e) {
        const btn = e.target.closest('button');
        if (!btn) return;

        if (btn.hasAttribute('data-star')) {
            const val = Number(btn.getAttribute('data-star'));
            detailEl.querySelectorAll('#tk-rev-stars .tk-star-btn').forEach(b => {
                b.classList.toggle('active', Number(b.getAttribute('data-star')) <= val);
            });
            return;
        }
        if (btn.hasAttribute('data-rev-tag')) {
            btn.classList.toggle('active');
            return;
        }

        const act = btn.getAttribute('data-act');
        if (!act) return;
        if (act === 'close-detail') {
            detailEl.classList.remove('open');
            currentDetailId = null;
            if (host && typeof host.onOrdersChanged === 'function') host.onOrdersChanged();
            return;
        }

        const order = D.getOrders().find(x => x.id === currentDetailId);
        if (!order) return;

        if (act === 'urge-order') {
            const flow = { placed: 'preparing', preparing: 'delivering', delivering: 'delivered' };
            const next = flow[order.stage] || 'delivered';
            D.updateOrder(order.id, { stage: next });
            showToast(`已催单，当前状态：${D.getStageLabel(next)}`);
            renderOrderDetail();
        } else if (act === 'confirm-receipt') {
            D.updateOrder(order.id, { stage: 'delivered' });
            showToast('已确认收货');
            renderOrderDetail();
        } else if (act === 'ask-pay') {
            const ch = D.getChars().find(x => x.id === order.charId);
            if (!ch) return showToast('未找到对应角色');
            btn.disabled = true;
            btn.textContent = '请求代付中...';
            const reply = await D.askCharPay(ch, order);
            D.updateOrder(order.id, { stage: 'placed', payReply: reply });
            showToast(`${ch.name} 已完成代付`);
            renderOrderDetail();
        } else if (act === 'ask-feedback') {
            const ch = D.getChars().find(x => x.id === order.charId);
            if (!ch) return showToast('未找到对应角色');
            btn.disabled = true;
            btn.textContent = '生成反馈中...';
            const reply = await D.askCharFeedback(ch, order);
            D.updateOrder(order.id, { aiReply: reply });
            showToast('已收到角色反馈');
            renderOrderDetail();
        } else if (act === 'save-review') {
            const stars = detailEl.querySelectorAll('#tk-rev-stars .tk-star-btn.active').length || 5;
            const tags = Array.from(detailEl.querySelectorAll('#tk-rev-tags .tk-spec-opt.active')).map(x => x.getAttribute('data-rev-tag'));
            const text = (detailEl.querySelector('#tk-rev-text')?.value || '').trim();
            D.updateOrder(order.id, { review: { stars, tags, text, time: Date.now() } });
            showToast('评价已保存');
            renderOrderDetail();
        } else if (act === 'sync-mem') {
            const ok = D.syncOrderToMemory(order);
            if (ok) {
                D.updateOrder(order.id, { syncedMem: true });
                showToast('已同步至角色短期记忆');
                renderOrderDetail();
            } else {
                showToast('未检测到可用的角色记忆存储');
            }
        } else if (act === 'copy-order') {
            const lines = [
                `【小团外卖订单】${order.storeName}`,
                `状态：${D.getStageLabel(order.stage)} | 方式：${modeLabel(order.mode)}${order.charName ? '（' + order.charName + '）' : ''}`,
                `菜品：${(order.items || []).map(x => `${x.name}${x.specText ? '(' + x.specText + ')' : ''}×${x.qty}`).join('、')}`,
                `实付：¥${Number(order.total || 0).toFixed(2)}`,
                `地址：${order.addressText || '未填写'}`
            ];
            copyText(lines.join('\n'));
        } else if (act === 'reorder-detail') {
            detailEl.classList.remove('open');
            if (host && typeof host.onReorder === 'function') host.onReorder(order);
        } else if (act === 'delete-order') {
            D.deleteOrder(order.id);
            detailEl.classList.remove('open');
            currentDetailId = null;
            showToast('已删除订单');
            if (host && typeof host.onOrdersChanged === 'function') host.onOrdersChanged();
        }
    }

    /* ================= 地址簿弹窗 ================= */
    function openAddressModal(onPicked, editingAddr) {
        const list = D.getAddresses();
        const ed = editingAddr || null;

        openModal(`
            <div class="tk-modal-head">
                <div class="tk-modal-title">${SVG.pin} 收货地址簿</div>
                <button type="button" class="tk-modal-close" data-act="close-modal" aria-label="关闭">${SVG.close}</button>
            </div>

            ${list.length ? list.map(a => `
                <div class="tk-list-row ${a.isDefault ? 'active' : ''}" data-pick-addr="${D.esc(a.id)}">
                    <div style="min-width:0;flex:1;">
                        <div style="font-weight:700;font-size:13px;">${D.esc(a.tag || '地址')}${a.isDefault ? ' · 默认' : ''}</div>
                        <div style="font-size:12px;color:#3a3a3c;margin-top:2px;">${D.esc(a.detail)}</div>
                        <div style="font-size:11px;color:#8e8e93;margin-top:2px;">${D.esc(a.name)} ${D.esc(a.phone)}</div>
                    </div>
                    <div style="display:flex;gap:6px;flex-shrink:0;">
                        ${!a.isDefault ? `<button type="button" class="tk-mini-btn" data-def-addr="${D.esc(a.id)}">默认</button>` : ''}
                        <button type="button" class="tk-mini-btn danger" data-del-addr="${D.esc(a.id)}">删除</button>
                    </div>
                </div>
            `).join('') : '<div style="font-size:12px;color:#8e8e93;margin-bottom:10px;">暂无保存的地址，可在下方新增</div>'}

            <div class="tk-field-label">${ed ? '编辑地址' : '新增收货地址'}</div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;">
                <input class="tk-input" id="tk-addr-tag" autocomplete="off" placeholder="标签（如 家/公司）" value="${D.esc(ed ? ed.tag : '')}">
                <input class="tk-input" id="tk-addr-name" autocomplete="off" placeholder="联系人姓名" value="${D.esc(ed ? ed.name : '')}">
            </div>
            <input class="tk-input" id="tk-addr-phone" autocomplete="off" placeholder="联系电话（选填）" style="margin-bottom:8px;" value="${D.esc(ed ? ed.phone : '')}">
            <input class="tk-input" id="tk-addr-detail" autocomplete="off" placeholder="详细地址（门牌号/楼栋）" value="${D.esc(ed ? ed.detail : '')}">
            <button type="button" class="tk-primary-btn" data-act="save-addr">保存地址</button>
        `);

        modalBody.querySelector('[data-act="close-modal"]').onclick = () => {
            if (typeof onPicked === 'function') onPicked(null);
            else closeModal();
        };
        modalBody.querySelectorAll('[data-pick-addr]').forEach(row => {
            row.onclick = e => {
                if (e.target.closest('button')) return;
                const found = D.getAddresses().find(x => x.id === row.getAttribute('data-pick-addr'));
                if (typeof onPicked === 'function') onPicked(found);
            };
        });
        modalBody.querySelectorAll('[data-def-addr]').forEach(b => {
            b.onclick = () => {
                D.setDefaultAddress(b.getAttribute('data-def-addr'));
                showToast('已设为默认地址');
                openAddressModal(onPicked);
            };
        });
        modalBody.querySelectorAll('[data-del-addr]').forEach(b => {
            b.onclick = () => {
                D.deleteAddress(b.getAttribute('data-del-addr'));
                showToast('已删除地址');
                openAddressModal(onPicked);
            };
        });
        modalBody.querySelector('[data-act="save-addr"]').onclick = () => {
            const detail = (modalBody.querySelector('#tk-addr-detail')?.value || '').trim();
            const name = (modalBody.querySelector('#tk-addr-name')?.value || '').trim();
            if (!detail || !name) return showToast('请填写联系人和详细地址');
            const saved = D.saveAddress({
                id: ed ? ed.id : undefined,
                tag: (modalBody.querySelector('#tk-addr-tag')?.value || '').trim() || '常用',
                name,
                phone: (modalBody.querySelector('#tk-addr-phone')?.value || '').trim(),
                detail
            });
            showToast('地址已保存');
            if (typeof onPicked === 'function') onPicked(saved);
            else openAddressModal();
        };
    }

    /* ================= 每日神券弹窗 ================= */
    function openCouponsModal() {
        const st = D.getCouponsState();
        openModal(`
            <div class="tk-modal-head">
                <div class="tk-modal-title">${SVG.ticket} 每日神券</div>
                <button type="button" class="tk-modal-close" data-act="close-modal" aria-label="关闭">${SVG.close}</button>
            </div>
            ${st.list.length ? st.list.map(cp => `
                <div class="tk-list-row ${cp.used ? '' : 'active'}">
                    <div>
                        <div style="font-weight:700;font-size:14px;">${D.esc(cp.title)}</div>
                        <div style="font-size:12px;color:#8e8e93;margin-top:2px;">${cp.min > 0 ? `满 ¥${cp.min} 可用` : '无门槛可用'} · 当日有效</div>
                    </div>
                    <span class="tk-order-status">${cp.used ? '已使用' : '可使用'}</span>
                </div>
            `).join('') : '<div style="font-size:13px;color:#636366;margin-bottom:10px;">每日可免费领取 3 张外卖神券，结算时自动匹配最优抵扣。</div>'}
            <button type="button" class="tk-primary-btn" data-act="claim-coupons" ${st.claimed ? 'disabled style="opacity:.55"' : ''}>
                ${st.claimed ? '今日神券已领取' : '一键领取今日神券'}
            </button>
        `);

        modalBody.querySelector('[data-act="close-modal"]').onclick = closeModal;
        const claimBtn = modalBody.querySelector('[data-act="claim-coupons"]');
        if (claimBtn && !st.claimed) {
            claimBtn.onclick = () => {
                D.claimDailyCoupons();
                showToast('已领取今日 3 张外卖神券');
                openCouponsModal();
            };
        }
    }

    window._TakeoutOrders = {
        mount,
        openCheckout,
        renderOrdersView,
        openOrderDetail,
        openAddressModal,
        openCouponsModal,
        closeAll
    };
})();
