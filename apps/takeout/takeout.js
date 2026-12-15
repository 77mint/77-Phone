/* =========================================================
   小团外卖主入口 (apps/takeout/takeout.js)
   - 启动时先挂载轻骨架（兼容 app.js children.length > 0 判断）
   - 仅在点开小团外卖时才渲染店铺与拉取图片，不占桌面首屏带宽
   - 统一 34px 纯白圆润返回键 + 52px 液态玻璃双底栏
   ========================================================= */
(function () {
    const D = window._TakeoutData;
    const O = window._TakeoutOrders;
    if (!D || !O) return;

    const SVG = {
        back: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>',
        close: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>',
        search: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
        plus: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14"/><path d="M5 12h14"/></svg>',
        minus: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/></svg>',
        heart: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>',
        camera: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></svg>',
        bag: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>',
        dice: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="3"/><circle cx="8.5" cy="8.5" r="1"/><circle cx="15.5" cy="15.5" r="1"/><circle cx="15.5" cy="8.5" r="1"/><circle cx="8.5" cy="15.5" r="1"/></svg>',
        ticket: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/></svg>',
        pin: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>',
        tabTakeout: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-hamburger preview-icon"><path d="M12 16H4a2 2 0 1 1 0-4h16a2 2 0 1 1 0 4h-4.25"/><path d="M5 12a2 2 0 0 1-2-2 9 7 0 0 1 18 0 2 2 0 0 1-2 2"/><path d="M5 16a2 2 0 0 0-2 2 3 3 0 0 0 3 3h12a3 3 0 0 0 3-3 2 2 0 0 0-2-2"/><path d="m6.67 12 6.13 4.6a2 2 0 0 0 2.8-.4l3.15-4.2"/></svg>',
        tabOrders: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-paper-bag preview-icon"><path d="M5.364 3.848C4 6 3 9.652 3 12.652V19a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5c0-2.334-1.816-4.668-2.622-7.002"/><path d="M7 3h11.379a2 2 0 0 1 1.789 1.106l.723 1.447A1 1 0 0 1 19.997 7h-8.525a2 2 0 0 1-1.789-1.106L8.79 4.105a2 2 0 1 0-3.579 1.789l2.261 4.522A5 5 0 0 1 8 12.652V21"/></svg>'
    };

    const SORTS = [
        { id: 'default', label: '综合推荐' },
        { id: 'rating', label: '评分最高' },
        { id: 'eta', label: '配送最快' },
        { id: 'freeFee', label: '免配送费' },
        { id: 'fav', label: '仅看收藏' }
    ];

    let shellReady = false;
    let dataActivated = false;
    let root = null;
    let scrollEl = null;
    let titleEl = null;
    let topRightEl = null;
    let bottomBar = null;
    let catView = null;
    let storeView = null;
    let cartBar = null;
    let drawerMask = null;
    let drawerEl = null;
    let modalMask = null;
    let modalBody = null;
    let toastEl = null;
    let toastTimer = null;
    let coverInput = null;

    let activeTab = 'home';
    let searchQuery = '';
    let isComposing = false;
    let sortMode = 'default';
    let activeCat = null;
    let activeStoreId = null;
    let cart = [];
    let storePickBanner = null;
    let lastPickedChar = null;

    function toast(msg) {
        if (!toastEl) return;
        toastEl.textContent = msg;
        toastEl.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
    }

    function exitApp() {
        const app = document.getElementById('app-takeout');
        if (app) app.classList.remove('open');
    }

    function getAllStores() {
        return D.buildStores();
    }

    function getStoreById(id) {
        return getAllStores().find(s => s.id === id) || null;
    }

    function bindImgFallback(container) {
        container.querySelectorAll('img[data-meal-cat]').forEach(img => {
            img.onerror = function () {
                const tries = Number(this.getAttribute('data-fb-try') || 0);
                if (tries >= 2) {
                    this.style.opacity = '0';
                    return;
                }
                this.setAttribute('data-fb-try', String(tries + 1));
                const nextUrl = D.getFallbackImage(this.getAttribute('data-meal-cat'), this.src);
                if (nextUrl && nextUrl !== this.src) this.src = nextUrl;
                else this.style.opacity = '0';
            };
        });
    }

    function bindTouchPress(el) {
        let sx = 0, sy = 0, target = null;
        el.addEventListener('touchstart', e => {
            const t = e.target.closest('button, .tk-store-card, .tk-action-card, .tk-order-card');
            if (!t || t.disabled) return;
            target = t;
            sx = e.touches[0].clientX;
            sy = e.touches[0].clientY;
            t.classList.add('is-pressed');
        }, { passive: true });
        el.addEventListener('touchmove', e => {
            if (!target) return;
            if (Math.hypot(e.touches[0].clientX - sx, e.touches[0].clientY - sy) > 10) {
                target.classList.remove('is-pressed');
                target = null;
            }
        }, { passive: true });
        const clear = () => {
            if (target) target.classList.remove('is-pressed');
            target = null;
        };
        el.addEventListener('touchend', clear, { passive: true });
        el.addEventListener('touchcancel', clear, { passive: true });
    }

    function ensureShell() {
        if (shellReady) return;
        const container = document.getElementById('app-takeout');
        if (!container) return;
        shellReady = true;

        container.innerHTML = `
            <div class="tk-app">
                <div class="tk-topbar">
                    <div class="tk-topbar-left">
                        <button type="button" class="tk-back-btn" id="tk-exit-btn" data-close-app="1" aria-label="返回桌面">${SVG.back}</button>
                        <div class="tk-title" id="tk-top-title">小团外卖</div>
                    </div>
                    <div class="tk-topbar-right" id="tk-top-right"></div>
                </div>

                <div class="tk-scroll" id="tk-main-scroll"></div>

                <div class="lg-bottom-bar tk-bottom-bar" id="tk-bottom-bar" data-active="0">
                    <div class="tk-dock-indicator"></div>
                    <button type="button" class="tk-tab-btn active" data-tab="home">${SVG.tabTakeout}<span>外卖</span></button>
                    <button type="button" class="tk-tab-btn" data-tab="orders">${SVG.tabOrders}<span>订单</span></button>
                </div>

                <div class="tk-subview" id="tk-cat-view">
                    <div class="tk-subview-head">
                        <div class="tk-subview-left">
                            <button type="button" class="tk-back-btn" id="tk-cat-back" aria-label="返回">${SVG.back}</button>
                            <div class="tk-subview-title" id="tk-cat-title">分类</div>
                        </div>
                        <div class="tk-subview-count" id="tk-cat-count"></div>
                    </div>
                    <div class="tk-subview-scroll" id="tk-cat-scroll"></div>
                </div>

                <div class="tk-store-view" id="tk-store-view"></div>

                <div class="tk-cart-drawer-mask" id="tk-drawer-mask"></div>
                <div class="tk-cart-drawer" id="tk-cart-drawer"></div>
                <div class="tk-cart-bar" id="tk-cart-bar"></div>

                <div class="tk-modal-mask" id="tk-main-modal-mask">
                    <div class="tk-modal" id="tk-main-modal"></div>
                </div>
                <input type="file" id="tk-cover-input" accept="image/*" style="display:none;">
                <div class="tk-toast" id="tk-toast"></div>
            </div>
        `;

        root = container.querySelector('.tk-app');
        scrollEl = root.querySelector('#tk-main-scroll');
        titleEl = root.querySelector('#tk-top-title');
        topRightEl = root.querySelector('#tk-top-right');
        bottomBar = root.querySelector('#tk-bottom-bar');
        catView = root.querySelector('#tk-cat-view');
        storeView = root.querySelector('#tk-store-view');
        cartBar = root.querySelector('#tk-cart-bar');
        drawerMask = root.querySelector('#tk-drawer-mask');
        drawerEl = root.querySelector('#tk-cart-drawer');
        modalMask = root.querySelector('#tk-main-modal-mask');
        modalBody = root.querySelector('#tk-main-modal');
        toastEl = root.querySelector('#tk-toast');
        coverInput = root.querySelector('#tk-cover-input');

        root.querySelector('#tk-exit-btn').onclick = exitApp;
        root.querySelector('#tk-cat-back').onclick = () => {
            catView.classList.remove('open');
            activeCat = null;
        };
        drawerMask.onclick = closeDrawer;
        modalMask.onclick = e => { if (e.target === modalMask) closeModal(); };
        bottomBar.querySelectorAll('.tk-tab-btn').forEach(btn => {
            btn.onclick = () => switchTab(btn.getAttribute('data-tab'));
        });

        coverInput.onchange = async () => {
            const file = coverInput.files && coverInput.files[0];
            coverInput.value = '';
            if (!file || !activeStoreId) return;
            toast('正在保存封面...');
            const ok = await D.saveStoreCover(activeStoreId, file);
            if (ok) {
                toast('已更新店铺封面');
                renderStoreDetail();
                if (activeTab === 'home') renderStoreListOnly();
            } else {
                toast('封面保存失败');
            }
        };

        O.mount({
            root,
            toast,
            onOrderCreated: () => {
                cart = [];
                closeDrawer();
                updateCartBar();
                closeStoreView();
                switchTab('orders');
            },
            onOrdersChanged: () => {
                if (activeTab === 'orders') O.renderOrdersView(scrollEl);
            },
            onReorder: order => {
                const st = getStoreById(order.storeId);
                if (!st) return toast('该店铺暂不可用');
                openStore(st.id);
                cart = (order.items || []).map(it => ({
                    key: `${it.id}__${it.specText || ''}`,
                    id: it.id,
                    name: it.name,
                    specText: it.specText || '',
                    unitPrice: Number(it.unitPrice || 0),
                    qty: Number(it.qty || 1),
                    img: (st.items.find(x => x.id === it.id) || {}).img || ''
                }));
                updateCartBar();
                toast('已将上次菜品加入购物车');
            }
        });

        bindTouchPress(root);
    }

    function activateOnOpen() {
        ensureShell();
        if (!dataActivated) {
            dataActivated = true;
            renderTab();
            D.loadAssetsOnce(() => {
                if (activeTab === 'home') renderStoreListOnly();
                if (activeCat) renderCategoryList();
                if (activeStoreId) renderStoreDetail();
            });
        } else if (activeTab === 'orders') {
            O.renderOrdersView(scrollEl);
        }
    }

    function openModal(html) {
        modalBody.innerHTML = html;
        modalMask.classList.add('open');
    }

    function closeModal() {
        modalMask.classList.remove('open');
    }

    function switchTab(tab) {
        activeTab = tab;
        bottomBar.setAttribute('data-active', tab === 'orders' ? '1' : '0');
        bottomBar.querySelectorAll('.tk-tab-btn').forEach(b => {
            b.classList.toggle('active', b.getAttribute('data-tab') === tab);
        });
        renderTab();
    }

    function renderTab() {
        if (activeTab === 'orders') {
            titleEl.textContent = '我的订单';
            topRightEl.innerHTML = `<button type="button" class="tk-head-pill" id="tk-open-coupon-top">神券</button>`;
            topRightEl.querySelector('#tk-open-coupon-top').onclick = () => O.openCouponsModal();
            O.renderOrdersView(scrollEl);
            return;
        }
        titleEl.textContent = '小团外卖';
        topRightEl.innerHTML = `<button type="button" class="tk-head-pill" id="tk-new-store-btn">${SVG.plus} <span>新建店铺</span></button>`;
        topRightEl.querySelector('#tk-new-store-btn').onclick = openCreateStoreModal;
        renderHome();
    }

    /* ================= 首页 ================= */
    function renderHome() {
        const slot = D.getTimeSlot();
        const coupons = D.getCouponsState();
        const availCoupons = coupons.list.filter(c => !c.used).length;
        const addrCount = D.getAddresses().length;

        scrollEl.innerHTML = `
            <div class="tk-search-box">
                ${SVG.search}
                <input class="tk-search-input" id="tk-search-inp" autocomplete="off" placeholder="搜索店铺、菜品或分类..." value="${D.esc(searchQuery)}">
                <button type="button" class="tk-search-clear ${searchQuery ? 'show' : ''}" id="tk-search-clr" aria-label="清空">${SVG.close}</button>
            </div>

            <div class="tk-action-grid">
                <button type="button" class="tk-action-card" id="tk-act-blindbox">
                    <div class="tk-action-title">${SVG.dice} 帮我选</div>
                    <div class="tk-action-sub">随机盲盒点餐</div>
                </button>
                <button type="button" class="tk-action-card" id="tk-act-coupons">
                    <div class="tk-action-title">${SVG.ticket} 每日神券</div>
                    <div class="tk-action-sub">${coupons.claimed ? `可用 ${availCoupons} 张` : '今日待领取'}</div>
                </button>
                <button type="button" class="tk-action-card" id="tk-act-addrs">
                    <div class="tk-action-title">${SVG.pin} 地址簿</div>
                    <div class="tk-action-sub">${addrCount ? `已存 ${addrCount} 个` : '添加收货地址'}</div>
                </button>
            </div>

            <div class="tk-cat-card">
                <div class="tk-cat-grid">
                    ${D.CATEGORIES.map(c => `
                        <button type="button" class="tk-cat-item" data-cat-id="${c.id}">
                            <div class="tk-cat-icon">${c.icon}</div>
                            <div class="tk-cat-label">${c.name}</div>
                        </button>
                    `).join('')}
                </div>
            </div>

            <div class="tk-sec-head">
                <div class="tk-sec-title">${D.esc(slot.label)}</div>
                <div class="tk-sec-sub" id="tk-store-count"></div>
            </div>

            <div class="tk-sort-row" id="tk-sort-row">
                ${SORTS.map(s => `<button type="button" class="tk-sort-chip ${sortMode === s.id ? 'active' : ''}" data-sort="${s.id}">${s.label}</button>`).join('')}
            </div>

            <div class="tk-store-list" id="tk-home-store-list"></div>
        `;

        const inp = scrollEl.querySelector('#tk-search-inp');
        const clr = scrollEl.querySelector('#tk-search-clr');
        inp.addEventListener('compositionstart', () => { isComposing = true; });
        inp.addEventListener('compositionend', () => {
            isComposing = false;
            searchQuery = inp.value.trim();
            clr.classList.toggle('show', !!searchQuery);
            renderStoreListOnly();
        });
        inp.addEventListener('input', () => {
            if (isComposing) return;
            searchQuery = inp.value.trim();
            clr.classList.toggle('show', !!searchQuery);
            renderStoreListOnly();
        });
        clr.onclick = () => {
            searchQuery = '';
            inp.value = '';
            clr.classList.remove('show');
            renderStoreListOnly();
        };

        scrollEl.querySelector('#tk-act-blindbox').onclick = openBlindBoxModal;
        scrollEl.querySelector('#tk-act-coupons').onclick = () => O.openCouponsModal();
        scrollEl.querySelector('#tk-act-addrs').onclick = () => O.openAddressModal();

        scrollEl.querySelectorAll('[data-cat-id]').forEach(btn => {
            btn.onclick = () => {
                const cid = btn.getAttribute('data-cat-id');
                if (cid === 'all') {
                    searchQuery = '';
                    sortMode = 'default';
                    renderHome();
                } else {
                    openCategoryView(cid);
                }
            };
        });

        scrollEl.querySelectorAll('[data-sort]').forEach(btn => {
            btn.onclick = () => {
                sortMode = btn.getAttribute('data-sort');
                scrollEl.querySelectorAll('[data-sort]').forEach(x => x.classList.toggle('active', x === btn));
                renderStoreListOnly();
            };
        });

        renderStoreListOnly();
    }

    function filterAndSortStores(list) {
        let arr = list.slice();
        if (searchQuery) {
            const q = searchQuery.toLowerCase();
            arr = arr.filter(s =>
                s.name.toLowerCase().includes(q) ||
                D.getCatName(s.category).includes(q) ||
                (s.items || []).some(it => it.name.toLowerCase().includes(q))
            );
        }
        if (sortMode === 'freeFee') arr = arr.filter(s => Number(s.fee || 0) === 0);
        else if (sortMode === 'fav') arr = arr.filter(s => s.isFav);

        if (sortMode === 'rating') arr.sort((a, b) => Number(b.rating) - Number(a.rating));
        else if (sortMode === 'eta') arr.sort((a, b) => parseInt(a.eta, 10) - parseInt(b.eta, 10));
        else {
            const slotCats = D.getTimeSlot().cats;
            arr.sort((a, b) => {
                const sa = (a.isCustom ? 4 : 0) + (a.isFav ? 2 : 0) + (slotCats.includes(a.category) ? 1 : 0);
                const sb = (b.isCustom ? 4 : 0) + (b.isFav ? 2 : 0) + (slotCats.includes(b.category) ? 1 : 0);
                return sb - sa;
            });
        }
        return arr;
    }

    function buildStoreCardHtml(s) {
        const bg = D.BANNER_GRADIENTS[s.category] || D.BANNER_GRADIENTS.lunch;
        const cover = D.getStoreCoverUrl(s);
        const previews = (s.items || []).slice(0, 3).map(it => `<span class="tk-preview-chip">${D.esc(it.name)}</span>`).join('');
        const promos = (s.promos || []).slice(0, 2).map(p => `<span class="tk-promo-tag">满${p.min}减${p.off}</span>`).join('');

        return `
            <div class="tk-store-card" data-open-store="${D.esc(s.id)}">
                <div class="tk-store-banner" style="background:${bg};">
                    ${cover ? `<img class="tk-store-banner-img" src="${D.esc(cover)}" data-meal-cat="${D.esc(s.mealCat || 'lunch')}" alt="" loading="lazy">` : ''}
                    <div class="tk-store-banner-scrim"></div>
                    <span class="tk-store-badge">${D.esc(s.isCustom ? '自建店铺' : D.getCatName(s.category))}</span>
                    ${s.isFav ? '<span class="tk-store-fav-tag">已收藏</span>' : ''}
                </div>
                <div class="tk-store-body">
                    <div class="tk-store-row1">
                        <div class="tk-store-name">${D.esc(s.name)}</div>
                        <div class="tk-store-rating">★ ${D.esc(s.rating)}</div>
                    </div>
                    <div class="tk-store-meta">
                        <span>月售 ${s.monthlySales || 320}+</span>
                        <span>${D.esc(s.eta)}</span>
                        <span>${Number(s.fee || 0) === 0 ? '免配送费' : `配送 ¥${s.fee}`}</span>
                    </div>
                    ${promos ? `<div class="tk-promo-row">${promos}</div>` : ''}
                    ${previews ? `<div class="tk-store-preview">${previews}</div>` : ''}
                </div>
            </div>
        `;
    }

    function renderStoreListOnly() {
        const listEl = scrollEl.querySelector('#tk-home-store-list');
        const countEl = scrollEl.querySelector('#tk-store-count');
        if (!listEl) return;
        const stores = filterAndSortStores(getAllStores());
        if (countEl) countEl.textContent = `共 ${stores.length} 家`;
        listEl.innerHTML = stores.length
            ? stores.map(buildStoreCardHtml).join('')
            : '<div class="tk-empty">未找到符合条件的店铺</div>';
        bindImgFallback(listEl);
        listEl.querySelectorAll('[data-open-store]').forEach(card => {
            card.onclick = () => openStore(card.getAttribute('data-open-store'));
        });
    }

    /* ================= 分类全屏页 ================= */
    function openCategoryView(catId) {
        activeCat = catId;
        catView.querySelector('#tk-cat-title').textContent = D.getCatName(catId);
        renderCategoryList();
        catView.classList.add('open');
    }

    function renderCategoryList() {
        const stores = getAllStores().filter(s => s.category === activeCat);
        catView.querySelector('#tk-cat-count').textContent = `${stores.length} 家店铺`;
        const box = catView.querySelector('#tk-cat-scroll');
        box.innerHTML = `<div class="tk-store-list">${stores.map(buildStoreCardHtml).join('')}</div>`;
        bindImgFallback(box);
        box.querySelectorAll('[data-open-store]').forEach(card => {
            card.onclick = () => openStore(card.getAttribute('data-open-store'));
        });
    }

    /* ================= 店铺详情与购物车 ================= */
    function openStore(storeId) {
        if (activeStoreId !== storeId) {
            cart = [];
            storePickBanner = null;
            lastPickedChar = null;
        }
        activeStoreId = storeId;
        const st = getStoreById(storeId);
        if (!st) return;
        D.ensureMealPhotos(st.mealCat || 'lunch', () => {
            if (activeStoreId === storeId) renderStoreDetail();
        });
        renderStoreDetail();
        storeView.classList.add('open');
        updateCartBar();
    }

    function closeStoreView() {
        storeView.classList.remove('open');
        cartBar.classList.remove('show');
        closeDrawer();
        activeStoreId = null;
    }

    function renderStoreDetail() {
        const st = getStoreById(activeStoreId);
        if (!st) return closeStoreView();
        const bg = D.BANNER_GRADIENTS[st.category] || D.BANNER_GRADIENTS.lunch;
        const cover = D.getStoreCoverUrl(st);
        const qtyByDish = {};
        cart.forEach(c => { qtyByDish[c.id] = (qtyByDish[c.id] || 0) + c.qty; });

        storeView.innerHTML = `
            <div class="tk-store-header" style="background:${bg};">
                ${cover ? `<img class="tk-store-header-img" src="${D.esc(cover)}" data-meal-cat="${D.esc(st.mealCat || 'lunch')}" alt="">` : ''}
                <div class="tk-store-header-scrim"></div>
                <div class="tk-store-header-actions">
                    <button type="button" class="tk-back-btn" id="tk-st-back" aria-label="返回">${SVG.back}</button>
                    <div class="tk-store-header-right">
                        <button type="button" class="tk-circle-btn" id="tk-st-cover" aria-label="更换封面">${SVG.camera}</button>
                        <button type="button" class="tk-circle-btn ${st.isFav ? 'is-fav' : ''}" id="tk-st-fav" aria-label="收藏">${SVG.heart}</button>
                    </div>
                </div>
                <div class="tk-store-header-info">
                    <div class="tk-store-header-name">${D.esc(st.name)}</div>
                    <div class="tk-store-header-sub">★ ${D.esc(st.rating)} · ${D.esc(st.eta)} · ${Number(st.fee || 0) === 0 ? '免配送费' : `配送 ¥${st.fee}`} · 包装 ¥${st.packFee || 2}</div>
                </div>
            </div>

            <div class="tk-store-toolbar">
                <button type="button" class="tk-tool-btn" id="tk-st-charpick">让角色挑菜</button>
                <button type="button" class="tk-tool-btn" id="tk-st-adddish">${SVG.plus} 新增菜品</button>
                ${st.isCustom ? '<button type="button" class="tk-tool-btn is-danger" id="tk-st-del">删除店铺</button>' : ''}
            </div>

            ${storePickBanner ? `<div style="padding:0 16px 8px;"><div class="tk-quote-box"><strong>${D.esc(storePickBanner.charName)} 帮你选好了：</strong>${D.esc(storePickBanner.reason)}</div></div>` : ''}

            <div class="tk-dish-list">
                ${(st.items || []).map(it => {
                    const q = qtyByDish[it.id] || 0;
                    return `
                        <div class="tk-dish-card">
                            <img class="tk-dish-img" src="${D.esc(it.img || D.getFallbackImage(st.mealCat))}" data-meal-cat="${D.esc(st.mealCat || 'lunch')}" alt="" loading="lazy">
                            <div class="tk-dish-info">
                                <div class="tk-dish-name">${D.esc(it.name)}</div>
                                <div class="tk-dish-desc">${D.esc(it.desc || '门店人气推荐')}</div>
                                <div class="tk-dish-bottom">
                                    <div class="tk-dish-price">¥${Number(it.price).toFixed(2)}</div>
                                    <div class="tk-qty-ctrl">
                                        ${q > 0 ? `<button type="button" class="tk-qty-btn minus" data-dish-minus="${D.esc(it.id)}" aria-label="减少">${SVG.minus}</button><span class="tk-qty-num">${q}</span>` : ''}
                                        <button type="button" class="tk-spec-btn" data-dish-spec="${D.esc(it.id)}">选规格</button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    `;
                }).join('')}
            </div>
        `;

        bindImgFallback(storeView);
        storeView.querySelector('#tk-st-back').onclick = closeStoreView;
        storeView.querySelector('#tk-st-cover').onclick = () => coverInput.click();
        storeView.querySelector('#tk-st-fav').onclick = () => {
            const on = D.toggleFavorite(st.id);
            toast(on ? '已收藏该店铺' : '已取消收藏');
            renderStoreDetail();
            if (activeTab === 'home') renderStoreListOnly();
        };
        storeView.querySelector('#tk-st-charpick').onclick = () => openCharPickModal(st);
        storeView.querySelector('#tk-st-adddish').onclick = () => openAddDishModal(st);
        const delBtn = storeView.querySelector('#tk-st-del');
        if (delBtn) {
            delBtn.onclick = () => {
                D.deleteCustomStore(st.id);
                toast('已删除自定义店铺');
                closeStoreView();
                if (activeTab === 'home') renderStoreListOnly();
            };
        }
        storeView.querySelectorAll('[data-dish-spec]').forEach(b => {
            b.onclick = () => {
                const dish = (st.items || []).find(x => x.id === b.getAttribute('data-dish-spec'));
                if (dish) openSpecModal(st, dish);
            };
        });
        storeView.querySelectorAll('[data-dish-minus]').forEach(b => {
            b.onclick = () => {
                const did = b.getAttribute('data-dish-minus');
                const idx = cart.map(x => x.id).lastIndexOf(did);
                if (idx >= 0) {
                    cart[idx].qty -= 1;
                    if (cart[idx].qty <= 0) cart.splice(idx, 1);
                    renderStoreDetail();
                    updateCartBar();
                }
            };
        });
    }

    function addToCart(dish, specText, unitPrice) {
        const key = `${dish.id}__${specText}`;
        const found = cart.find(x => x.key === key);
        if (found) found.qty += 1;
        else cart.push({ key, id: dish.id, name: dish.name, specText, unitPrice, qty: 1, img: dish.img || '' });
        renderStoreDetail();
        updateCartBar();
    }

    function cartSubtotal() {
        return +cart.reduce((s, x) => s + x.unitPrice * x.qty, 0).toFixed(2);
    }

    function updateCartBar() {
        const st = getStoreById(activeStoreId);
        const count = cart.reduce((s, x) => s + x.qty, 0);
        if (!st || !activeStoreId || count === 0) {
            cartBar.classList.remove('show');
            closeDrawer();
            return;
        }
        const sub = cartSubtotal();
        const promo = D.calcPromo(st.promos, sub);
        const est = Math.max(0.01, +(sub - promo.off).toFixed(2));
        cartBar.innerHTML = `
            <div class="tk-cart-bar-info" id="tk-cart-toggle">
                <div class="tk-cart-icon-wrap">${SVG.bag}<span class="tk-cart-badge">${count}</span></div>
                <div class="tk-cart-text-wrap">
                    <div class="tk-cart-total">¥${est.toFixed(2)}</div>
                    <div class="tk-cart-count">${promo.off > 0 ? `已享满减 -¥${promo.off}` : (promo.next ? `再凑 ¥${promo.gap.toFixed(0)} 减 ¥${promo.next.off}` : `共 ${count} 件商品`)}</div>
                </div>
            </div>
            <button type="button" class="tk-cart-submit" id="tk-go-checkout">去结算</button>
        `;
        cartBar.classList.add('show');
        cartBar.querySelector('#tk-cart-toggle').onclick = toggleDrawer;
        cartBar.querySelector('#tk-go-checkout').onclick = () => {
            closeDrawer();
            O.openCheckout({
                store: st,
                items: cart.slice(),
                subtotal: sub,
                defaultMode: lastPickedChar ? 'split' : 'self',
                defaultCharId: lastPickedChar ? lastPickedChar.id : ''
            });
        };
        if (drawerEl.classList.contains('open')) renderDrawer();
    }

    function toggleDrawer() {
        if (drawerEl.classList.contains('open')) closeDrawer();
        else {
            renderDrawer();
            drawerMask.classList.add('open');
            drawerEl.classList.add('open');
        }
    }

    function closeDrawer() {
        drawerMask.classList.remove('open');
        drawerEl.classList.remove('open');
    }

    function renderDrawer() {
        const st = getStoreById(activeStoreId);
        if (!st) return;
        const sub = cartSubtotal();
        const promo = D.calcPromo(st.promos, sub);
        const bannerText = promo.next
            ? (promo.off > 0 ? `已减 ¥${promo.off}，再凑 ¥${promo.gap.toFixed(1)} 可减 ¥${promo.next.off}` : `再凑 ¥${promo.gap.toFixed(1)} 立享满 ${promo.next.min} 减 ${promo.next.off}`)
            : (promo.off > 0 ? `已享最高满减优惠 -¥${promo.off}` : '已选好心仪餐品，可直接结算');

        drawerEl.innerHTML = `
            <div class="tk-promo-banner">${bannerText}</div>
            <div class="tk-cart-drawer-head">
                <div class="tk-cart-drawer-title">已选餐品（${cart.reduce((s, x) => s + x.qty, 0)}）</div>
                <button type="button" class="tk-cart-clear-btn" id="tk-cart-clear">清空</button>
            </div>
            <div class="tk-cart-drawer-list">
                ${cart.map((x, idx) => `
                    <div class="tk-cart-drawer-item">
                        <img class="tk-cart-drawer-thumb" src="${D.esc(x.img || D.getFallbackImage(st.mealCat))}" data-meal-cat="${D.esc(st.mealCat || 'lunch')}" alt="">
                        <div class="tk-cart-drawer-info">
                            <div class="tk-cart-drawer-name">${D.esc(x.name)}</div>
                            ${x.specText ? `<div class="tk-cart-drawer-spec">${D.esc(x.specText)}</div>` : ''}
                            <div class="tk-cart-drawer-sub">¥${(x.unitPrice * x.qty).toFixed(2)}</div>
                        </div>
                        <div class="tk-qty-ctrl">
                            <button type="button" class="tk-qty-btn minus" data-dr-minus="${idx}" aria-label="减少">${SVG.minus}</button>
                            <span class="tk-qty-num">${x.qty}</span>
                            <button type="button" class="tk-qty-btn plus" data-dr-plus="${idx}" aria-label="增加">${SVG.plus}</button>
                        </div>
                    </div>
                `).join('')}
            </div>
            <div class="tk-cart-drawer-foot">点击上方空白处收起购物车</div>
        `;
        bindImgFallback(drawerEl);
        drawerEl.querySelector('#tk-cart-clear').onclick = () => {
            cart = [];
            renderStoreDetail();
            updateCartBar();
        };
        drawerEl.querySelectorAll('[data-dr-minus]').forEach(b => {
            b.onclick = () => {
                const i = Number(b.getAttribute('data-dr-minus'));
                if (!cart[i]) return;
                cart[i].qty -= 1;
                if (cart[i].qty <= 0) cart.splice(i, 1);
                renderStoreDetail();
                updateCartBar();
            };
        });
        drawerEl.querySelectorAll('[data-dr-plus]').forEach(b => {
            b.onclick = () => {
                const i = Number(b.getAttribute('data-dr-plus'));
                if (!cart[i]) return;
                cart[i].qty += 1;
                renderStoreDetail();
                updateCartBar();
            };
        });
    }

    /* ================= 规格 / 角色挑菜 / 盲盒 / 自建弹窗 ================= */
    function openSpecModal(store, dish) {
        const groups = D.getSpecGroups(store.category);
        const state = {};
        groups.forEach(g => {
            state[g.key] = g.multi ? [] : [g.options[0].name];
        });

        function renderSpec() {
            let extra = 0;
            const chosen = [];
            groups.forEach(g => {
                (state[g.key] || []).forEach(nm => {
                    chosen.push(nm);
                    const opt = g.options.find(o => o.name === nm);
                    if (opt && opt.add) extra += opt.add;
                });
            });
            const unit = +(Number(dish.price) + extra).toFixed(2);

            openModal(`
                <div class="tk-modal-head">
                    <div class="tk-modal-title">${D.esc(dish.name)}</div>
                    <button type="button" class="tk-modal-close" data-act="close-m" aria-label="关闭">${SVG.close}</button>
                </div>
                ${groups.map(g => `
                    <div class="tk-field-label">${D.esc(g.label)}${g.multi ? '（可多选）' : ''}</div>
                    <div class="tk-spec-opts">
                        ${g.options.map(o => {
                            const act = (state[g.key] || []).includes(o.name);
                            return `<button type="button" class="tk-spec-opt ${act ? 'active' : ''}" data-g="${D.esc(g.key)}" data-o="${D.esc(o.name)}">${D.esc(o.name)}${o.add ? ` +¥${o.add}` : ''}</button>`;
                        }).join('')}
                    </div>
                `).join('')}
                <button type="button" class="tk-primary-btn" data-act="add-spec">加入购物车 · ¥${unit.toFixed(2)}</button>
            `);

            modalBody.querySelector('[data-act="close-m"]').onclick = closeModal;
            modalBody.querySelectorAll('[data-g]').forEach(b => {
                b.onclick = () => {
                    const gk = b.getAttribute('data-g');
                    const on = b.getAttribute('data-o');
                    const g = groups.find(x => x.key === gk);
                    if (g.multi) {
                        const i = state[gk].indexOf(on);
                        if (i >= 0) state[gk].splice(i, 1);
                        else state[gk].push(on);
                    } else {
                        state[gk] = [on];
                    }
                    renderSpec();
                };
            });
            modalBody.querySelector('[data-act="add-spec"]').onclick = () => {
                addToCart(dish, chosen.join('/'), unit);
                closeModal();
            };
        }
        renderSpec();
    }

    function openCharPickModal(store) {
        const chars = D.getChars();
        if (!chars.length) return toast('请先在聊天中创建角色');
        openModal(`
            <div class="tk-modal-head">
                <div class="tk-modal-title">让角色一起挑菜</div>
                <button type="button" class="tk-modal-close" data-act="close-m" aria-label="关闭">${SVG.close}</button>
            </div>
            <div class="tk-field-label">选择拼单角色</div>
            <div class="tk-char-list">
                ${chars.map(ch => `
                    <button type="button" class="tk-char-chip" data-cp-char="${D.esc(ch.id)}">
                        <img class="tk-char-ava" data-cid="${D.esc(ch.id)}" src="${D.esc(D.getSyncAvatar(ch))}" alt="">
                        <span>${D.esc(ch.name)}</span>
                    </button>
                `).join('')}
            </div>
        `);
        modalBody.querySelector('[data-act="close-m"]').onclick = closeModal;
        chars.forEach(ch => {
            const img = modalBody.querySelector(`img[data-cid="${CSS.escape(ch.id)}"]`);
            if (img) D.resolveAvatar(ch).then(u => { if (u && img.isConnected) img.src = u; });
        });
        modalBody.querySelectorAll('[data-cp-char]').forEach(b => {
            b.onclick = async () => {
                const ch = chars.find(x => x.id === b.getAttribute('data-cp-char'));
                if (!ch) return;
                b.disabled = true;
                b.textContent = `${ch.name} 正在看菜单...`;
                const res = await D.askCharPick(ch, store);
                (res.picked || []).forEach(it => addToCart(it, '角色推荐', Number(it.price)));
                lastPickedChar = ch;
                storePickBanner = { charName: ch.name, reason: res.reason };
                closeModal();
                renderStoreDetail();
                toast(`${ch.name} 已把想吃的菜加入购物车`);
            };
        });
    }

    function openBlindBoxModal() {
        let scope = 'all';
        let result = null;

        function roll() {
            const pool = getAllStores().filter(s => scope === 'all' || s.category === scope);
            if (!pool.length) return;
            const st = pool[Math.floor(Math.random() * pool.length)];
            const dish = st.items[Math.floor(Math.random() * st.items.length)];
            result = { store: st, dish };
            renderBB();
        }

        function renderBB() {
            openModal(`
                <div class="tk-modal-head">
                    <div class="tk-modal-title">${SVG.dice} 今天吃什么 · 盲盒</div>
                    <button type="button" class="tk-modal-close" data-act="close-m" aria-label="关闭">${SVG.close}</button>
                </div>
                <div class="tk-field-label">抽取范围</div>
                <div class="tk-spec-opts">
                    ${D.CATEGORIES.map(c => `<button type="button" class="tk-spec-opt ${scope === c.id ? 'active' : ''}" data-bb-cat="${c.id}">${c.name}</button>`).join('')}
                </div>
                ${result ? `
                    <div class="tk-detail-card" style="background:#f7f7fa;box-shadow:none;margin-top:8px;">
                        <div style="font-size:12px;color:#8e8e93;">为你抽中</div>
                        <div style="font-size:16px;font-weight:700;margin-top:4px;">${D.esc(result.store.name)}</div>
                        <div style="font-size:13px;color:#3a3a3c;margin-top:4px;">推荐菜品：${D.esc(result.dish.name)} · ¥${Number(result.dish.price).toFixed(2)}</div>
                    </div>
                ` : ''}
                <div style="display:flex;gap:8px;margin-top:10px;">
                    <button type="button" class="tk-soft-btn" style="flex:1;margin-top:0;" data-act="bb-roll">${result ? '换一个' : '开始抽取'}</button>
                    ${result ? '<button type="button" class="tk-primary-btn" style="flex:1;margin-top:0;" data-act="bb-go">进店点单</button>' : ''}
                </div>
            `);
            modalBody.querySelector('[data-act="close-m"]').onclick = closeModal;
            modalBody.querySelectorAll('[data-bb-cat]').forEach(b => {
                b.onclick = () => { scope = b.getAttribute('data-bb-cat'); roll(); };
            });
            modalBody.querySelector('[data-act="bb-roll"]').onclick = roll;
            const go = modalBody.querySelector('[data-act="bb-go"]');
            if (go && result) {
                go.onclick = () => {
                    const target = result;
                    closeModal();
                    openStore(target.store.id);
                    addToCart(target.dish, '盲盒推荐', Number(target.dish.price));
                };
            }
        }
        roll();
    }

    function openCreateStoreModal() {
        const cats = D.CATEGORIES.filter(c => c.id !== 'all');
        openModal(`
            <div class="tk-modal-head">
                <div class="tk-modal-title">新建自定义店铺</div>
                <button type="button" class="tk-modal-close" data-act="close-m" aria-label="关闭">${SVG.close}</button>
            </div>
            <div class="tk-field-label">店铺名称</div>
            <input class="tk-input" id="tk-ns-name" autocomplete="off" placeholder="例如：街角手作烘焙屋">
            <div class="tk-field-label">所属分类</div>
            <select class="tk-select" id="tk-ns-cat">${cats.map(c => `<option value="${c.id}">${c.name}</option>`).join('')}</select>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px;">
                <div><div class="tk-field-label" style="margin-top:0;">配送费（元）</div><input class="tk-input" id="tk-ns-fee" type="number" autocomplete="off" value="0"></div>
                <div><div class="tk-field-label" style="margin-top:0;">预计送达</div><input class="tk-input" id="tk-ns-eta" autocomplete="off" value="25分钟"></div>
            </div>
            <div class="tk-field-label">招牌菜品（名称与价格）</div>
            <div style="display:grid;grid-template-columns:2fr 1fr;gap:8px;">
                <input class="tk-input" id="tk-ns-dish" autocomplete="off" placeholder="例如：海盐焦糖卷">
                <input class="tk-input" id="tk-ns-price" type="number" autocomplete="off" placeholder="价格" value="28">
            </div>
            <button type="button" class="tk-primary-btn" data-act="ns-save">创建并进店</button>
        `);
        modalBody.querySelector('[data-act="close-m"]').onclick = closeModal;
        modalBody.querySelector('[data-act="ns-save"]').onclick = () => {
            const name = (modalBody.querySelector('#tk-ns-name').value || '').trim();
            const dish = (modalBody.querySelector('#tk-ns-dish').value || '').trim();
            if (!name || !dish) return toast('请填写店铺名和招牌菜品');
            const cat = modalBody.querySelector('#tk-ns-cat').value;
            const st = D.saveCustomStore({
                name,
                category: cat,
                fee: Number(modalBody.querySelector('#tk-ns-fee').value || 0),
                eta: (modalBody.querySelector('#tk-ns-eta').value || '').trim() || '25分钟',
                items: [{ id: D.uid('dish'), name: dish, desc: '门店招牌推荐', price: Math.max(1, Number(modalBody.querySelector('#tk-ns-price').value || 25)) }]
            });
            closeModal();
            toast('自定义店铺已创建');
            if (activeTab === 'home') renderStoreListOnly();
            openStore(st.id);
        };
    }

    function openAddDishModal(store) {
        openModal(`
            <div class="tk-modal-head">
                <div class="tk-modal-title">新增菜品 · ${D.esc(store.name)}</div>
                <button type="button" class="tk-modal-close" data-act="close-m" aria-label="关闭">${SVG.close}</button>
            </div>
            <div class="tk-field-label">菜品名称</div>
            <input class="tk-input" id="tk-nd-name" autocomplete="off" placeholder="例如：芝士厚蛋烧">
            <div class="tk-field-label">价格（元）</div>
            <input class="tk-input" id="tk-nd-price" type="number" autocomplete="off" value="22">
            <div class="tk-field-label">简短描述（选填）</div>
            <input class="tk-input" id="tk-nd-desc" autocomplete="off" placeholder="例如：现做热食，香浓拉丝">
            <button type="button" class="tk-primary-btn" data-act="nd-save">添加菜品</button>
        `);
        modalBody.querySelector('[data-act="close-m"]').onclick = closeModal;
        modalBody.querySelector('[data-act="nd-save"]').onclick = () => {
            const name = (modalBody.querySelector('#tk-nd-name').value || '').trim();
            const price = Number(modalBody.querySelector('#tk-nd-price').value || 0);
            if (!name || price <= 0) return toast('请填写菜品名称和有效价格');
            D.addDishToStore(store.id, {
                name,
                price,
                desc: (modalBody.querySelector('#tk-nd-desc').value || '').trim() || '门店人气推荐'
            });
            closeModal();
            toast('已添加新菜品');
            renderStoreDetail();
        };
    }

    function boot() {
        const app = document.getElementById('app-takeout');
        if (!app) return;
        ensureShell();
        const check = () => {
            if (app.classList.contains('open')) activateOnOpen();
        };
        check();
        new MutationObserver(check).observe(app, { attributes: true, attributeFilter: ['class'] });
    }

    window.openTakeoutApp = activateOnOpen;
    window.initTakeoutApp = boot;
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
})();