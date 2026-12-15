/* =========================================================
   小团外卖 - 数据、极简留白 Emoji 图库、分类图标与存储 (apps/takeout/takeout-data.js)
   ========================================================= */
(function () {
    const K = {
        ORDERS: 'takeout_orders_v2',
        FAVS: 'takeout_favs_v1',
        ADDRS: 'takeout_addrs_v1',
        COUPONS: 'takeout_coupons_v1',
        CUSTOM_STORES: 'takeout_custom_stores_v1',
        EXTRA_DISHES: 'takeout_extra_dishes_v1',
        COVER_IDS: 'takeout_cover_ids_v1'
    };

    /* 轻量样式补丁：极简留白底色（三态日夜适配）+ 去掉发暗遮罩 + 区分 Emoji 与自定义实拍图 */
    if (!document.getElementById('tk-photo-tune-style')) {
        const st = document.createElement('style');
        st.id = 'tk-photo-tune-style';
        st.textContent = `
            #app-takeout .tk-store-banner-scrim {
                background: none !important;
            }
            #app-takeout .tk-store-banner,
            #app-takeout .tk-store-header-banner,
            #app-takeout .tk-dish-img-wrap,
            #app-takeout .tk-dish-img,
            #app-takeout .tk-cart-drawer-thumb {
                background: #fafafa !important;
            }
            #app-takeout .tk-store-banner-img[src^="data:image/svg+xml"],
            #app-takeout .tk-store-header-img[src^="data:image/svg+xml"],
            #app-takeout .tk-dish-img[src^="data:image/svg+xml"],
            #app-takeout .tk-cart-drawer-thumb[src^="data:image/svg+xml"] {
                object-fit: contain !important;
                padding: 0 !important;
                background: transparent !important;
            }
            #app-takeout .tk-store-banner-img:not([src^="data:image/svg+xml"]),
            #app-takeout .tk-store-header-img:not([src^="data:image/svg+xml"]),
            #app-takeout .tk-dish-img:not([src^="data:image/svg+xml"]),
            #app-takeout .tk-cart-drawer-thumb:not([src^="data:image/svg+xml"]) {
                object-fit: cover !important;
                padding: 0 !important;
            }
            html[data-theme="dark"] #app-takeout .tk-store-banner,
            html[data-theme="dark"] #app-takeout .tk-store-header-banner,
            html[data-theme="dark"] #app-takeout .tk-dish-img-wrap,
            html[data-theme="dark"] #app-takeout .tk-dish-img,
            html[data-theme="dark"] #app-takeout .tk-cart-drawer-thumb {
                background: #242426 !important;
            }
            @media (prefers-color-scheme: dark) {
                html:not([data-theme="light"]) #app-takeout .tk-store-banner,
                html:not([data-theme="light"]) #app-takeout .tk-store-header-banner,
                html:not([data-theme="light"]) #app-takeout .tk-dish-img-wrap,
                html:not([data-theme="light"]) #app-takeout .tk-dish-img,
                html:not([data-theme="light"]) #app-takeout .tk-cart-drawer-thumb {
                    background: #242426 !important;
                }
            }
        `;
        document.head.appendChild(st);
    }

    const CATEGORIES = [
        { id: 'all', name: '全部', icon: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18h6"/><path d="M18 15v6"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="3" y="3" width="7" height="7" rx="1"/></svg>' },
        { id: 'breakfast', name: '早餐', icon: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 256 256"><rect width="256" height="256" fill="none"/><path d="M88,207.3A96,96,0,0,1,32,120H224a96,96,0,0,1-56,87.3V216a8,8,0,0,1-8,8H96a8,8,0,0,1-8-8Z" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="16"/><path d="M168,88s-18-5.6,0-28,0-28,0-28" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="16"/><path d="M128,88s-18-5.6,0-28,0-28,0-28" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="16"/><path d="M88,88s-18-5.6,0-28,0-28,0-28" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="16"/></svg>' },
        { id: 'lunch', name: '午餐', icon: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 256 256"><rect width="256" height="256" fill="none"/><path d="M48,112a80,80,0,0,1,160,0" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="16"/><path d="M89.6,112A80,80,0,0,1,168,48a81.61,81.61,0,0,1,8.61.46" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="16"/><path d="M134.66,112A80.13,80.13,0,0,1,193,65.4" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="16"/><path d="M88,199.3A96,96,0,0,1,32,112H224a96,96,0,0,1-56,87.3V208a8,8,0,0,1-8,8H96a8,8,0,0,1-8-8Z" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="16"/></svg>' },
        { id: 'dinner', name: '晚餐', icon: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12h20"/><path d="M20 12v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8"/><path d="m4 8 16-4"/><path d="m8.86 6.78-.45-1.81a2 2 0 0 1 1.45-2.43l1.94-.48a2 2 0 0 1 2.43 1.46l.45 1.8"/></svg>' },
        { id: 'supper', name: '夜宵', icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M8.5 14.5L5 22" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 6C8 6 9 4.9387 9 4C9 2.66667 8 2 8 2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 6C12 6 13 4.9387 13 4C13 2.66667 12 2 12 2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M16 6C16 6 17 4.9387 17 4C17 2.66667 16 2 16 2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M16.5 17.5L7.5 17.5" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M15.5 14.5L17.6 19" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M18.5 22C19.3284 22 20 21.3284 20 20.5C20 19.6716 19.3284 19 18.5 19C17.6716 19 17 19.6716 17 20.5C17 21.3284 17.6716 22 18.5 22Z" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 15C15.664 15 18.6705 12.185 18.9747 8.59974C19.0027 8.26956 18.7314 8 18.4 8H5.6C5.26863 8 4.99732 8.26956 5.02533 8.59974C5.32955 12.185 8.33603 15 12 15Z" stroke="currentColor" stroke-width="1.8"/></svg>' },
        { id: 'milktea', name: '奶茶', icon: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 8 1.75 12.28a2 2 0 0 0 2 1.72h4.54a2 2 0 0 0 2-1.72L18 8"/><path d="M5 8h14"/><path d="M7 15a6.47 6.47 0 0 1 5 0 6.47 6.47 0 0 0 5 0"/><path d="m12 8 1-6h2"/></svg>' },
        { id: 'dessert', name: '甜点', icon: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22v-9"/><path d="M14 4h1a3 3 0 0 1 3 3l-.004.125A4 4 0 0 1 21 11v2"/><path d="m15.5 22 1.5-9"/><path d="M21 13a1 1 0 0 1 .919 1.394l-2.74 6.394A2 2 0 0 1 17.34 22H6.659a2 2 0 0 1-1.838-1.212l-2.74-6.394A1 1 0 0 1 3 13z"/><path d="M3 13v-2a4 4 0 0 1 3.003-3.875L6 7a3 3 0 0 1 3-3h1"/><path d="M8.5 22 7 13"/><circle cx="12" cy="4" r="2"/></svg>' },
        { id: 'japanese', name: '日料', icon: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 256 256"><rect width="256" height="256" fill="none"/><path d="M88,224V168a8,8,0,0,1,8-8h64a8,8,0,0,1,8,8v56" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="16"/><path d="M31.29,150.69C11.45,182.66,34.44,224,72.08,224H183.92c37.64,0,60.63-41.34,40.79-73.31l-55.93-96C150,24.44,106,24.44,87.22,54.69Z" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="16"/></svg>' },
        { id: 'korean', name: '韩料', icon: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M4 11h16a1 1 0 0 1 1 1v.5c0 1.5 -2.517 5.573 -4 6.5v1a1 1 0 0 1 -1 1h-8a1 1 0 0 1 -1 -1v-1c-1.687 -1.054 -4 -5 -4 -6.5v-.5a1 1 0 0 1 1 -1"/><path d="M8 7c1.657 0 3 -.895 3 -2s-1.343 -2 -3 -2s-3 .895 -3 2s1.343 2 3 2"/><path d="M11 5h9"/></svg>' },
        { id: 'western', name: '西餐', icon: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2zm0 0v7"/></svg>' }
    ];

    const BANNER_GRADIENTS = {
        breakfast: '#fafafa',
        lunch: '#fafafa',
        dinner: '#fafafa',
        supper: '#fafafa',
        milktea: '#fafafa',
        dessert: '#fafafa',
        japanese: '#fafafa',
        korean: '#fafafa',
        western: '#fafafa'
    };

    const REVIEW_TAGS = ['口味很赞', '分量充足', '包装精致', '配送准时', '食材新鲜', '还会再点'];

    /* ================= 极简留白 + iOS 原生 Emoji 图库 ================= */
    const CAT_EMOJI_POOLS = {
        breakfast: ['🥐', '🥯', '🥞', '🍳', '🥪', '🥛', '🫓', '🧇', '🍞', '☕️'],
        lunch: ['🍱', '🍛', '🍜', '🍲', '🥗', '🍚', '🥟', '🥘', '🥣', '🍤'],
        dinner: ['🥘', '🍲', '🍖', '🥩', '🍤', '🥟', '🍜', '🫕', '🍗', '🍚'],
        supper: ['🍢', '🍤', '🦪', '🍗', '🌭', '🍟', '🍲', '🍺', '🍖', '🥣'],
        milktea: ['🧋', '🍵', '☕️', '🧃', '🥤', '🍹', '🥛', '🫖', '🧊', '🍸'],
        dessert: ['🍰', '🧁', '🍮', '🥞', '🍨', '🍧', '🍩', '🍪', '🍡', '🥧'],
        japanese: ['🍣', '🍜', '🍱', '🍙', '🍤', '🍡', '🍢', '🍵', '🍶', '🍘'],
        korean: ['🍗', '🍲', '🥘', '🍚', '🍖', '🍙', '🍜', '🥟', '🍟', '🥤'],
        western: ['🥩', '🍝', '🍔', '🍕', '🥗', '🍟', '🥐', '🍷', '🍰', '🧀']
    };

    const ALL_FOOD_EMOJIS = [
        '🥐', '🥯', '🍞', '🥖', '🥨', '🧀', '🥚', '🍳', '🥓', '🧇', '🥞', '🥩', '🍗', '🍖',
        '🌭', '🍔', '🍟', '🍕', '🫓', '🥪', '🥗', '🫕', '🥘', '🍝', '🍜', '🍲', '🍛', '🍱',
        '🍣', '🥟', '🦪', '🍤', '🍙', '🍚', '🍘', '🍥', '🍢', '🍡', '🍧', '🍨', '🍦', '🥧',
        '🧁', '🍰', '🎂', '🍮', '🍩', '🍪', '🥛', '☕️', '🫖', '🍵', '🧃', '🥤', '🧋', '🍶',
        '🍷', '🍺', '🍹', '🍽️', '🥣'
    ];

    const emojiUrlCache = {};

    function emojiArtUrl(emoji, wide) {
        const ch = emoji || '🍽️';
        const key = `${wide ? 'w' : 's'}_${ch}`;
        if (emojiUrlCache[key]) return emojiUrlCache[key];
        const svg = wide
            ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 180"><text x="50%" y="54%" text-anchor="middle" dominant-baseline="central" font-size="88" font-family="Apple Color Emoji,Segoe UI Emoji,Noto Color Emoji,sans-serif">${ch}</text></svg>`
            : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160"><text x="50%" y="54%" text-anchor="middle" dominant-baseline="central" font-size="82" font-family="Apple Color Emoji,Segoe UI Emoji,Noto Color Emoji,sans-serif">${ch}</text></svg>`;
        const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
        emojiUrlCache[key] = url;
        return url;
    }

    function pickEmoji(name, cat) {
        const n = String(name || '');
        if (/可颂/.test(n)) return '🥐';
        if (/贝果/.test(n)) return '🥯';
        if (/华夫/.test(n)) return '🧇';
        if (/舒芙蕾|松饼/.test(n)) return '🥞';
        if (/三明治|菠萝油/.test(n)) return '🥪';
        if (/吐司|发糕|面包/.test(n)) return '🍞';
        if (/法棍|油条/.test(n)) return '🥖';
        if (/手抓饼|煎饼|大阪烧|蛋饼/.test(n)) return '🫓';
        if (/溏心蛋|班尼迪克|荷包蛋|玉子烧|蛋卷/.test(n)) return '🍳';
        if (/培根/.test(n)) return '🥓';
        if (/芝士|奶酪/.test(n)) return '🧀';
        if (/豆浆|牛乳|豆奶|鲜奶|豆乳|双皮奶/.test(n)) return '🥛';
        if (/拿铁|咖啡|美式|冷萃/.test(n)) return '☕️';
        if (/奶茶|波霸|珍珠|奶盖|芋泥|奶昔/.test(n)) return '🧋';
        if (/抹茶|乌龙|茶|茉莉|柚子/.test(n)) return '🍵';
        if (/柠檬|果茶|鲜榨|气泡|苏打|特饮|可尔必思|米露|酸梅汤|莫吉托|饮/.test(n)) return '🧃';
        if (/千层|提拉米苏|布朗尼|巴斯克|慕斯|蛋糕/.test(n)) return '🍰';
        if (/泡芙|纸杯/.test(n)) return '🧁';
        if (/布丁|布蕾/.test(n)) return '🍮';
        if (/雪冰|刨冰|冰粉|冰沙|糖水/.test(n)) return '🍧';
        if (/冰淇淋/.test(n)) return '🍦';
        if (/大福|雪媚娘|麻薯|青团|圆子|糍粑|蕨饼/.test(n)) return '🍡';
        if (/寿司|刺身|三文鱼/.test(n)) return '🍣';
        if (/饭团|手卷|紫菜包饭|包饭卷/.test(n)) return '🍙';
        if (/小龙虾|虾仁|开背虾|鲜虾|天妇罗/.test(n)) return '🍤';
        if (/生蚝|青口/.test(n)) return '🦪';
        if (/小笼包|汤包|烧卖|抄手|云吞|饺/.test(n)) return '🥟';
        if (/意面/.test(n)) return '🍝';
        if (/拉面|乌冬|米线|拌面|小面|河粉|焖面|炸酱面|冷面|红薯粉|荞麦面|捞面/.test(n)) return '🍜';
        if (/咖喱/.test(n)) return '🍛';
        if (/汉堡|蛋堡/.test(n)) return '🍔';
        if (/薯条|地瓜条|脆薯/.test(n)) return '🍟';
        if (/披萨/.test(n)) return '🍕';
        if (/烤冷面|热狗/.test(n)) return '🌭';
        if (/烧烤|羊肉串|烤串|串串|鸡腿肉串|章鱼小丸子/.test(n)) return '🍢';
        if (/炸鸡|盐酥鸡|鸡翅|鸡排|烤鸡|鸭腿|宫保鸡丁|鸡块/.test(n)) return '🍗';
        if (/牛排|羊排|红烧肉|五花肉|叉烧|牛肉|烤肉|排骨|肥牛|毛血旺/.test(n)) return '🥩';
        if (/火锅|酸汤|部队锅|年糕锅|参鸡汤|大酱汤|味增|蘑菇汤|焗汤|牛肉丸汤|砂锅粥|粥|豆腐煲|煲仔/.test(n)) return '🍲';
        if (/沙拉|藜麦|时蔬|黄瓜|毛豆|泡菜|萝卜|四季豆|海草|酸奶/.test(n)) return '🥗';
        if (/便当|波奇|盖饭|双拼饭|鳗鱼饭|拌饭|猪排滑蛋丼/.test(n)) return '🍱';
        if (/鱼/.test(n)) return '🥘';
        const pool = CAT_EMOJI_POOLS[cat] || ['🍽️'];
        return pool[0];
    }

    function pickUniqueEmoji(name, cat, used) {
        const primary = pickEmoji(name, cat);
        if (!used || !used.has(primary)) {
            if (used) used.add(primary);
            return primary;
        }
        const pool = CAT_EMOJI_POOLS[cat] || ALL_FOOD_EMOJIS;
        const alt = pool.find(e => !used.has(e)) || ALL_FOOD_EMOJIS.find(e => !used.has(e)) || primary;
        used.add(alt);
        return alt;
    }

    /* ================= 45 家内置店铺（9 分类 × 5 家） ================= */
    const RAW_STORES = {
        breakfast: [
            ['晨光手作烘焙坊', '4.9', '22分钟', 0, [[25, 4], [45, 9]], [['黄油可颂', '法国发酵黄油酥脆起层', 16], ['海盐焦糖拿铁', '绵密奶泡配现磨豆香', 22], ['培根滑蛋贝果', '现烤杂粮贝果夹滑蛋', 24], ['草莓奶油三明治', '手打淡奶油配鲜草莓', 19], ['法式枫糖吐司', '外酥里嫩蛋奶香十足', 21]]],
            ['阿婆现磨豆浆铺', '4.8', '18分钟', 1, [[20, 3], [35, 7]], [['现磨原味热豆浆', '非转基因黄豆每日现磨', 7], ['酥脆安心大油条', '现炸蓬松无矾好油', 6], ['鲜肉爆汁小笼包', '一笼八只汤汁鲜甜', 16], ['溏心蛋肉松饭团', '紫米软糯配脆油条碎', 14], ['皮蛋瘦肉绵密粥', '小火慢熬暖胃鲜香', 13]]],
            ['暖阳元气早午餐', '4.9', '26分钟', 2, [[35, 6], [60, 12]], [['班尼迪克溏心蛋', '英式松饼配荷兰酱', 34], ['牛油果滑蛋吐司', '熟度刚好撒海盐黑椒', 29], ['烟熏三文鱼贝果', '奶油奶酪配酸豆风味', 36], ['燕麦拿铁', '丝滑燕麦奶配中烘浓缩', 24], ['蓝莓酸奶奇亚籽碗', '希腊酸奶配脆谷物', 26]]],
            ['江南鲜肉包点局', '4.7', '20分钟', 0, [[20, 4], [38, 8]], [['蟹粉鲜肉汤包', '皮薄透亮鲜香浓郁', 24], ['黑松露香菇烧卖', '软糯糯米配黑松露香', 15], ['葱油拌面', '焦香小葱熬制经典老味', 16], ['红糖发糕', '松软清甜带红枣颗粒', 10], ['咸蛋黄肉松青团', '软糯艾草皮流沙咸蛋黄', 12]]],
            ['街角蛋饼研究所', '4.8', '19分钟', 1, [[22, 4], [40, 8]], [['双蛋芝士培根手抓饼', '层层酥脆拉丝芝士', 16], ['里脊火腿杂粮煎饼', '现摊脆薄脆配秘制甜面酱', 15], ['黑椒嫩牛蛋堡', '现煎牛肉饼流心荷包蛋', 18], ['冰镇桂花乌龙豆乳', '清甜茶香解腻爽口', 11], ['流心麻薯华夫饼', '外脆内软拉丝麻薯', 15]]]
        ],
        lunch: [
            ['禾丰现炒盖饭社', '4.9', '25分钟', 0, [[30, 5], [50, 10]], [['辣椒炒肉盖码饭', '鲜辣入味现点现炒', 28], ['滑蛋虾仁盖饭', '嫩滑鸡蛋配弹牙大虾仁', 32], ['黑椒杏鲍菇牛肉饭', '嫩滑牛肉粒黑椒浓香', 35], ['番茄牛腩烩饭', '慢炖牛腩酸甜开胃', 34], ['老坛酸菜鱼片饭', '无骨黑鱼片酸爽下饭', 33]]],
            ['广记明炉煲仔饭', '4.8', '30分钟', 2, [[32, 5], [55, 11]], [['广式腊味双拼煲仔', '腊肠腊肉配金黄锅巴', 32], ['豉汁排骨煲仔饭', '豆豉蒜香排骨软烂脱骨', 34], ['窝蛋牛肉煲仔饭', '嫩滑牛肉拌流心窝蛋', 35], ['北菇滑鸡煲仔饭', '鲜嫩鸡腿肉配花菇香', 31], ['白灼时蔬配蚝油', '清爽解腻每日鲜菜', 14]]],
            ['山城小面与抄手', '4.8', '22分钟', 1, [[25, 4], [45, 9]], [['招牌豌杂干拌面', '绵密豌豆配浓香肉酱', 22], ['红油鲜肉老麻抄手', '皮薄馅大麻香过瘾', 24], ['番茄肥牛米线', '浓郁鲜番茄汤配嫩肥牛', 28], ['酸辣红薯粉', '筋道爽滑配酥脆花生', 19], ['冰粉红糖糍粑', '解辣神器清甜爽口', 12]]],
            ['轻食能量沙拉碗', '4.9', '24分钟', 0, [[35, 6], [60, 12]], [['炙烤鸡胸藜麦碗', '低脂高蛋白配焙煎芝麻酱', 32], ['照烧三文鱼波奇饭', '鲜嫩三文鱼配牛油果', 42], ['黑椒嫩牛荞麦面', '低卡荞麦配低温慢煮牛肉', 36], ['凯撒烤鸡沙拉', '脆培根帕玛森芝士碎', 29], ['羽衣甘蓝牛油果昔', '清爽顺滑每日鲜打', 22]]],
            ['金汤肥牛酸菜鱼', '4.8', '28分钟', 2, [[38, 6], [68, 13]], [['金汤酸菜嫩鱼饭', '酸爽金汤无刺黑鱼片', 38], ['藤椒肥牛米饭套餐', '鲜麻藤椒香气扑鼻', 36], ['毛血旺一人食小锅', '鸭血毛肚午餐肉超满足', 42], ['红糖爆浆糍粑', '外酥里糯配黄豆粉', 14], ['鲜榨冰爽金桔柠檬', '解辣解腻清爽一夏', 12]]]
        ],
        dinner: [
            ['江南私房小厨', '4.9', '32分钟', 2, [[45, 7], [80, 15]], [['外婆红烧肉配米饭', '肥而不腻入口即化', 46], ['清炒河虾仁', '鲜甜弹牙配镇江香醋', 52], ['松鼠桂鱼单人份', '外酥里嫩酸甜茄汁', 58], ['蟹粉嫩豆腐煲', '金黄蟹粉拌饭一绝', 42], ['酒酿圆子小甜汤', '桂花清香软糯微甜', 16]]],
            ['川味沸腾江湖菜', '4.8', '30分钟', 1, [[40, 6], [75, 14]], [['水煮嫩牛肉', '麻辣鲜香大片嫩牛肉', 48], ['宫保鸡丁配米饭', '荔枝口酸甜微辣经典菜', 34], ['蒜蓉粉丝开背虾', '蒜香浓郁粉丝吸满汁', 54], ['干煸四季豆', '焦香下饭配脆肉末', 26], ['鲜榨西瓜冰沙', '清甜冰爽解辣搭档', 15]]],
            ['粤味烧腊茶餐厅', '4.9', '27分钟', 0, [[38, 6], [68, 12]], [['蜜汁叉烧双拼饭', '半肥瘦焦糖边配烧鸭', 38], ['干炒牛河', '镬气十足牛肉嫩滑', 34], ['冰火菠萝油', '现烤酥皮夹冰黄油', 16], ['丝袜港式冻奶茶', '茶味醇厚丝滑回甘', 18], ['鲜虾云吞捞面', '颗颗整只大虾仁', 32]]],
            ['老北京铜锅焖面', '4.7', '29分钟', 1, [[35, 5], [60, 11]], [['排骨豆角铁锅焖面', '根根裹满浓香肉汁', 34], ['老北京炸酱面', '五花肉丁手工干黄酱', 26], ['葱爆嫩羊肉盖饭', '大葱焦香羊肉鲜嫩', 38], ['蒜泥拍黄瓜', '爽脆开胃经典凉菜', 14], ['老北京桂花酸梅汤', '古法熬制冰爽解腻', 12]]],
            ['云贵酸汤小火锅', '4.9', '34分钟', 2, [[50, 8], [90, 16]], [['贵州红酸汤肥牛锅', '木姜子风味酸辣开胃', 54], ['云南野生菌菇鸡汤', '鲜掉眉毛清甜滋补', 58], ['包浆豆腐配折耳根', '外焦里嫩爆浆口感', 24], ['鲜切吊龙涮肉拼盘', '现切鲜牛肉嫩滑多汁', 48], ['玫瑰冰粉', '云南鲜花酱清甜爽口', 14]]]
        ],
        supper: [
            ['深夜炭火烧烤局', '4.9', '30分钟', 2, [[45, 7], [80, 15]], [['呼伦贝尔羊肉串6串', '炭火现烤肥瘦相间', 36], ['蒜蓉烤大生蚝4只', '肥美鲜嫩满满金银蒜', 38], ['蜜汁烤鸡翅2串', '外皮微焦鲜嫩多汁', 22], ['炭烤锡纸金针菇', '蒜香微辣爽脆入味', 18], ['东北烤冷面加肠蛋', '酸甜微辣夜宵灵魂', 16]]],
            ['十三香龙虾馆', '4.8', '35分钟', 3, [[68, 10], [120, 22]], [['招牌十三香小龙虾', '个大肉紧回味悠长', 78], ['金蒜蓉小龙虾', '满满蒜蓉拌面绝配', 78], ['蒜蓉小龙虾拌面', '劲道碱水面裹满虾汁', 24], ['秘制卤毛豆花生', '冰镇入味下酒绝配', 18], ['冰镇青柠气泡饮', '清爽解腻透心凉', 14]]],
            ['潮汕深夜砂锅粥', '4.9', '28分钟', 0, [[38, 6], [68, 12]], [['鲜虾蟹黄砂锅粥', '生米现熬鲜甜暖胃', 48], ['干贝鲜虾滑鸡粥', '清润滋补深夜慰藉', 42], ['普宁酥炸嫩豆腐', '外酥里嫩配韭菜盐水', 20], ['潮汕手打牛肉丸汤', '弹牙爆汁配芹菜粒', 26], ['卤水拼盘小份', '鹅翅卤蛋豆腐干', 32]]],
            ['川渝冷锅串串香', '4.8', '26分钟', 1, [[35, 5], [60, 11]], [['荤素精选串串30串', '牛油红汤麻香醇厚', 39], ['鲜嫩麻辣鸭血', '滑嫩入味吸满红油', 14], ['爆浆兔腰牛肉卷', '嫩滑爽脆特色必点', 24], ['红糖手搓冰粉', '山楂碎葡萄干料超足', 12], ['唯怡冰镇豆奶', '川渝夜宵经典搭档', 10]]],
            ['台式盐酥鸡夜宵档', '4.8', '24分钟', 0, [[30, 5], [50, 9]], [['九层塔现炸盐酥鸡', '外酥里嫩九层塔香气', 24], ['甘梅脆炸地瓜条', '香甜软糯撒台湾梅粉', 16], ['爆浆芝士嫩鸡排', '大块现炸拉丝芝士', 22], ['蒜香甜不辣鱼豆腐', 'Q弹微脆夜宵必点', 18], ['古早味冬瓜柠檬茶', '清甜解腻冰爽回甘', 14]]]
        ],
        milktea: [
            ['云朵鲜奶茶研究所', '4.9', '20分钟', 0, [[25, 4], [45, 9]], [['白桃乌龙鲜奶茶', '轻乳茶底清甜不腻', 18], ['黑糖波霸厚牛乳', '手工熬制黑糖软糯珍珠', 21], ['桂花酒酿米麻薯', '绵密米麻薯配桂花香', 22], ['抹茶芝士奶盖', '宇治抹茶配咸香芝士', 23], ['生椰丝绒拿铁', '清甜生椰配浓郁咖啡', 20]]],
            ['鲜果茶室·四季集', '4.9', '22分钟', 0, [[28, 4], [50, 10]], [['满杯多肉葡萄', '手剥鲜葡萄配脆波波', 22], ['杨枝甘露冰爽杯', '厚切鲜芒果配西柚粒', 23], ['手打香水柠檬茶', '暴打青柠香气清冽', 17], ['芝士莓莓鲜果茶', '现榨草莓沙冰配奶盖', 24], ['百香果双响炮', '酸甜爽口椰果珍珠', 18]]],
            ['茶颜东方轻乳茶', '4.9', '24分钟', 1, [[30, 5], [55, 11]], [['幽兰碧根果拿铁', '动物奶油顶撒碎碧根果', 21], ['声声乌龙轻乳茶', '清雅白桃乌龙茶香', 19], ['栀子花开鲜奶绿', '淡雅花香清润回甘', 19], ['桂子飘香燕麦乳', '秋日桂花配丝滑燕麦', 20], ['青提茉莉冰茶', '脆爽青提配七窨茉莉', 21]]],
            ['手作芋泥波波社', '4.8', '25分钟', 1, [[26, 4], [48, 9]], [['厚芋泥波波鲜奶', '荔浦芋头每日现蒸捣泥', 22], ['芋泥麻薯布丁奶茶', '三重绵密口感超满足', 24], ['草莓酸奶麻薯杯', '浓稠酸奶配鲜草莓丁', 23], ['豆乳玉麒麟', '浓郁黄豆粉配奶盖', 21], ['烤布蕾黑糖奶茶', '现烤焦糖脆壳配热奶茶', 23]]],
            ['海盐手冲咖啡馆', '4.9', '21分钟', 0, [[30, 5], [55, 11]], [['海盐焦糖冰拿铁', '咸甜平衡顺滑浓郁', 24], ['柑橘冷萃美式', '清爽果酸唤醒午后', 22], ['开心果巴斯克拿铁', '坚果香气绵密丝滑', 26], ['桂花酒酿冰美式', '中式桂花配清冽浓缩', 23], ['玫瑰荔枝气泡咖啡', '清甜果香轻盈冒泡', 25]]]
        ],
        dessert: [
            ['白日梦法式甜品屋', '4.9', '26分钟', 2, [[45, 7], [80, 15]], [['草莓奶油切件蛋糕', '动物淡奶油配鲜甜草莓', 36], ['半熟流心巴斯克', '焦香外皮绵密流心芝士', 34], ['法式香草焦糖布蕾', '现烤脆焦糖配香草籽', 28], ['开心果覆盆子慕斯', '酸甜平衡坚果醇香', 38], ['经典提拉米苏', '马斯卡彭配意式浓缩', 35]]],
            ['云端舒芙蕾松饼社', '4.9', '28分钟', 1, [[38, 6], [68, 12]], [['原味海盐奶盖舒芙蕾', '空气感蓬松入口即化', 36], ['黑糖珍珠爆浆松饼', '温热珍珠淋面超治愈', 39], ['宇治抹茶红豆舒芙蕾', '微苦抹茶配绵密蜜豆', 38], ['焦糖香蕉华夫饼', '酥脆格纹配香草冰球', 32], ['焦糖布丁杯', '丝滑蛋奶香微苦焦糖', 18]]],
            ['京味糖水与双皮奶', '4.8', '22分钟', 0, [[25, 4], [45, 8]], [['招牌姜撞双皮奶', '浓郁水牛奶滑嫩清甜', 18], ['芒果白雪黑糯米', '鲜甜芒果配温润黑米', 24], ['桂花红豆芋圆烧仙草', '手工芋圆弹牙料超足', 21], ['杨枝甘露糖水碗', '浓厚芒果汁配西米露', 25], ['核桃芝麻糊双拼', '现磨浓香丝滑暖胃', 19]]],
            ['雪国手作千层工坊', '4.9', '27分钟', 2, [[42, 6], [78, 14]], [['榴莲爆浆千层切件', '金枕榴莲果肉层层厚铺', 42], ['海盐奥利奥千层', '咸甜微苦奶油不腻', 34], ['白桃乌龙千层蛋糕', '清雅茶香夹蜜桃果粒', 36], ['冰皮草莓雪媚娘2枚', '软糯冰皮整颗鲜草莓', 22], ['生巧脆皮泡芙3枚', '现挤丝滑生巧卡仕达', 24]]],
            ['和风大福与刨冰社', '4.8', '25分钟', 1, [[32, 5], [58, 11]], [['草莓红豆和风大福', '软糯外皮包裹整颗草莓', 18], ['宇治金时抹茶雪冰', '绵密奶冰配抹茶白玉', 34], ['黄豆粉黑糖蕨饼', 'Q弹清凉入口绵软', 22], ['海盐芝士冰淇淋泡芙', '冰凉丝滑酥脆泡芙壳', 20], ['蜜桃乌龙冻布丁', '清甜果冻配绵密奶冻', 19]]]
        ],
        japanese: [
            ['筑地鲜切寿司屋', '4.9', '28分钟', 2, [[48, 8], [88, 16]], [['厚切三文鱼握寿司', '挪威鲜切油脂丰腴', 38], ['炙烤鹅肝芒果寿司', '入口即化酸甜解腻', 42], ['鳗鱼玉子双拼手卷', '现烤海苔脆香满足', 32], ['综合刺身拼盘单人', '三文鱼北极贝甜虾', 68], ['味增海带嫩豆腐汤', '日式鲜甜暖胃配汤', 12]]],
            ['博多浓汤拉面馆', '4.9', '25分钟', 0, [[36, 5], [65, 12]], [['招牌豚骨叉烧拉面', '熬煮12小时醇厚骨汤', 38], ['黑蒜油溏心蛋拉面', '焦香黑蒜风味浓郁', 40], ['地狱辛辣豚骨拉面', '微辣开胃配厚切叉烧', 39], ['日式唐扬脆炸鸡块', '外脆里嫩配美乃滋', 22], ['照烧章鱼小丸子6颗', '柴鱼片跳舞大颗章鱼', 19]]],
            ['京都炭烤鳗鱼饭', '4.9', '30分钟', 2, [[50, 8], [95, 18]], [['炭烤活鳗鱼玉子饭', '秘制蒲烧酱汁香甜入味', 62], ['日式寿喜烧肥牛饭', '甜口寿喜汁配温泉蛋', 38], ['厚切猪排滑蛋丼', '酥脆猪排裹嫩滑蛋液', 36], ['明太子烤土豆泥', '咸香微辣绵密拉丝', 24], ['冰镇白桃可尔必思', '酸甜清爽日式特饮', 14]]],
            ['大阪铁板烧与乌冬', '4.8', '26分钟', 1, [[35, 5], [62, 11]], [['咖喱厚猪排乌冬面', '浓稠日式甜咖喱弹滑面', 36], ['温泉蛋寿喜牛肉乌冬', '清甜昆布汤配鲜嫩肥牛', 35], ['海鲜什锦大阪烧', '卷心菜虾仁配木鱼花', 32], ['铁板黑椒嫩牛粒', '外焦里嫩蒜片增香', 42], ['日式毛豆与中华海草', '经典清爽小菜拼盘', 15]]],
            ['深夜居酒屋小食局', '4.8', '29分钟', 1, [[40, 6], [75, 14]], [['明太子烤鸡翅2串', '饱满鱼籽鲜香爆珠', 26], ['盐烤京葱鸡腿肉串', '炭火焦香原汁原味', 22], ['日式芝士玉子烧', '层层嫩滑拉丝芝士', 24], ['芥末章鱼脆海苔', '微冲爽脆下酒小菜', 22], ['柚子蜂蜜气泡水', '清香解腻爽口特饮', 14]]]
        ],
        korean: [
            ['首尔芝士炸鸡屋', '4.9', '26分钟', 1, [[38, 6], [68, 13]], [['蜂蜜芥末半半炸鸡', '原味酥脆配甜咸酱料', 46], ['甜辣蒜香无骨炸鸡', '裹满韩式秘制甜辣酱', 44], ['芝士粉摇摇薯条', '咸香芝士粉脆爽满口', 18], ['韩式芝士玉米粒', '铁板甜玉米拉丝芝士', 22], ['冰镇白葡萄果粒饮', '清爽解腻韩剧同款', 12]]],
            ['明洞芝士年糕锅', '4.8', '29分钟', 2, [[45, 7], [80, 15]], [['芝士瀑布辣炒年糕锅', '软糯年糕鱼饼拉面', 48], ['韩式经典部队火锅', '午餐肉肥牛辛拉面芝士', 58], ['金枪鱼手抓紫菜饭团', '海苔碎沙拉酱超香', 20], ['韩式海鲜泡菜煎饼', '外脆内软配秘制蘸汁', 28], ['冰爽米露甜饮', '清甜米香解辣神器', 13]]],
            ['全州石锅拌饭馆', '4.8', '24分钟', 0, [[32, 5], [58, 11]], [['招牌烤牛肉石锅拌饭', '溏心蛋时蔬配韩式辣酱', 34], ['五花肉泡菜石锅拌饭', '酸辣泡菜脆焦五花肉', 33], ['海鲜嫩豆腐大酱汤', '鲜辣暖胃配白米饭', 32], ['韩式紫菜包饭卷', '牛肉火腿胡萝卜黄瓜', 24], ['辣白菜与爽口萝卜', '正宗发酵开胃小菜', 10]]],
            ['釜山炭火烤肉便当', '4.9', '28分钟', 2, [[42, 7], [75, 14]], [['厚切炭烤五花肉便当', '配生菜蒜片包饭酱', 42], ['秘制果味牛五花便当', '微甜果香嫩滑多汁', 46], ['韩式冷面冰汤碗', '荞麦面酸甜冰沙汤底', 28], ['芝士爆浆鸡蛋卷', '嫩滑蛋卷满满拉丝芝士', 26], ['梨汁苏打冰饮', '清甜梨香爽口解腻', 13]]],
            ['弘大参鸡汤与冷面', '4.8', '31分钟', 2, [[48, 8], [88, 16]], [['滋补糯米嫩参鸡汤', '童子鸡慢炖软烂鲜美', 58], ['辣拌海鲜荞麦冷面', '酸甜爽辣劲道解暑', 32], ['韩式辣炖牛排骨小份', '软烂脱骨微甜微辣', 56], ['酥炸紫菜粉丝卷', '韩式街头脆香小吃', 20], ['柚子蜂蜜热茶', '温润清香润喉解腻', 14]]]
        ],
        western: [
            ['炉火熟成牛排馆', '4.9', '32分钟', 3, [[60, 9], [110, 20]], [['澳洲谷饲眼肉牛排', '七分熟配黑椒红酒汁', 78], ['黑松露奶油蘑菇汤', '浓稠顺滑配烤蒜香法棍', 28], ['迷迭香烤小羊排', '鲜嫩无膻香草气息', 82], ['凯撒烟熏鸡肉沙拉', '清爽罗马生菜帕玛森', 32], ['焦糖海盐布朗尼', '浓郁微苦巧克力蛋糕', 26]]],
            ['罗马手工意面坊', '4.9', '27分钟', 1, [[40, 6], [75, 14]], [['意式肉酱番茄意面', '慢炖牛肉酱配罗勒叶', 38], ['黑松露培根奶油意面', '浓香白酱撒芝士碎', 42], ['蒜香橄榄油海鲜意面', '大虾蛤蜊清爽鲜美', 46], ['玛格丽特窑烤披萨', '手工薄底水牛芝士番茄', 48], ['青柠薄荷莫吉托无醇', '清凉气泡爽口解腻', 18]]],
            ['布鲁克林手打汉堡', '4.9', '24分钟', 0, [[38, 6], [68, 13]], [['双层安格斯芝士堡', '手打鲜牛肉饼爆汁拉丝', 42], ['黑松露蘑菇和牛堡', '焦糖洋葱配黑松露酱', 48], ['香脆酪乳炸鸡腿堡', '酥脆多汁配酸黄瓜酱', 34], ['黑松露帕玛森脆薯', '粗切带皮现炸香脆', 20], ['香草奥利奥奶昔', '浓醇丝滑美式经典', 22]]],
            ['托斯卡纳窑烤披萨', '4.8', '30分钟', 2, [[48, 8], [88, 16]], [['帕尔马火腿芝麻菜披萨', '意式薄脆咸香高级', 58], ['榴莲芝士爆浆披萨', '拉丝马苏里拉厚果肉', 56], ['美式辣肉肠经典披萨', '微辣焦香芝士浓郁', 48], ['奥尔良蜜汁烤鸡翅4只', '鲜嫩多汁香甜入味', 26], ['冰镇西柚气泡特饮', '酸甜微苦清爽解腻', 16]]],
            ['巴黎左岸轻法餐', '4.9', '31分钟', 2, [[55, 8], [100, 18]], [['法式油封鸭腿配土豆泥', '外皮酥脆肉质软嫩', 68], ['白葡萄酒奶油煮青口', '鲜甜嫩滑配烤面包', 56], ['法式洋葱芝士焗汤', '焦糖洋葱拉丝法棍顶', 30], ['无花果布拉塔沙拉', '清甜果香配黑醋汁', 44], ['树莓玫瑰气泡饮', '清雅果香浪漫微甜', 20]]]
        ]
    };

    /* ================= 通用工具与本地存储 ================= */
    function esc(s) {
        return String(s == null ? '' : s)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;')
            .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    function uid(prefix) {
        return `${prefix || 'tk'}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    }

    function readJson(key, fallback) {
        try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; }
        catch (e) { return fallback; }
    }

    function writeJson(key, val) {
        try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
    }

    function getCatName(catId) {
        const c = CATEGORIES.find(x => x.id === catId);
        return c ? c.name : '精选';
    }

    function getTimeSlot() {
        const h = new Date().getHours();
        if (h >= 5 && h < 10) return { label: '早安 · 活力早餐推荐', cats: ['breakfast', 'milktea'] };
        if (h >= 10 && h < 14) return { label: '午间 · 人气快餐优选', cats: ['lunch', 'japanese', 'korean'] };
        if (h >= 14 && h < 17) return { label: '午后 · 奶茶甜点时光', cats: ['milktea', 'dessert'] };
        if (h >= 17 && h < 21) return { label: '晚间 · 丰盛正餐精选', cats: ['dinner', 'western', 'japanese'] };
        return { label: '深夜 · 治愈夜宵食堂', cats: ['supper', 'korean', 'milktea'] };
    }

    function getSpecGroups(catId) {
        if (catId === 'milktea') {
            return [
                { key: 'ice', label: '温度', multi: false, options: [{ name: '少冰', add: 0 }, { name: '去冰', add: 0 }, { name: '正常冰', add: 0 }, { name: '热饮', add: 0 }] },
                { key: 'sugar', label: '甜度', multi: false, options: [{ name: '五分糖', add: 0 }, { name: '三分糖', add: 0 }, { name: '标准糖', add: 0 }, { name: '不另外加糖', add: 0 }] },
                { key: 'top', label: '加料', multi: true, options: [{ name: '波霸珍珠', add: 3 }, { name: '芝士奶盖', add: 5 }, { name: '米麻薯', add: 4 }, { name: '脆波波', add: 3 }] }
            ];
        }
        if (catId === 'dessert') {
            return [
                { key: 'size', label: '规格', multi: false, options: [{ name: '标准份', add: 0 }, { name: '双人分享装', add: 14 }] },
                { key: 'add', label: '搭配', multi: true, options: [{ name: '附赠冰袋', add: 1 }, { name: '加鲜果粒', add: 5 }, { name: '淋焦糖酱', add: 3 }] }
            ];
        }
        return [
            { key: 'taste', label: '口味', multi: false, options: [{ name: '招牌原味', add: 0 }, { name: '微辣', add: 0 }, { name: '中辣', add: 0 }, { name: '清淡少油', add: 0 }] },
            { key: 'size', label: '分量', multi: false, options: [{ name: '标准份', add: 0 }, { name: '加量大份', add: 6 }] },
            { key: 'extra', label: '加料', multi: true, options: [{ name: '溏心荷包蛋', add: 3 }, { name: '加一份主食', add: 3 }, { name: '加芝士片', add: 4 }] }
        ];
    }

    function calcPromo(promos, subtotal) {
        const list = (promos || []).slice().sort((a, b) => a.min - b.min);
        let hit = null, next = null;
        for (const p of list) {
            if (subtotal >= p.min) hit = p;
            else if (!next) next = p;
        }
        return { off: hit ? hit.off : 0, hit, next, gap: next ? Math.max(0, next.min - subtotal) : 0 };
    }

    function todayStr() {
        const d = new Date();
        return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
    }

    function getCouponsState() {
        const cur = readJson(K.COUPONS, null);
        const t = todayStr();
        if (cur && cur.date === t) return cur;
        return { date: t, claimed: false, list: [] };
    }

    function claimDailyCoupons() {
        const t = todayStr();
        const st = {
            date: t, claimed: true,
            list: [
                { id: uid('cp'), title: '满 25 减 5 元通用券', min: 25, off: 5, type: 'discount', used: false },
                { id: uid('cp'), title: '满 50 减 12 元大额券', min: 50, off: 12, type: 'discount', used: false },
                { id: uid('cp'), title: '无门槛免配送费券', min: 0, off: 0, type: 'freeFee', used: false }
            ]
        };
        writeJson(K.COUPONS, st);
        return { ok: true, list: st.list };
    }

    function consumeCoupon(couponId) {
        const st = getCouponsState();
        const item = st.list.find(x => x.id === couponId);
        if (item) { item.used = true; writeJson(K.COUPONS, st); }
    }

    function getFavorites() { return readJson(K.FAVS, []); }
    function toggleFavorite(storeId) {
        const list = getFavorites();
        const i = list.indexOf(storeId);
        if (i >= 0) { list.splice(i, 1); writeJson(K.FAVS, list); return false; }
        list.push(storeId); writeJson(K.FAVS, list); return true;
    }

    function getAddresses() { return readJson(K.ADDRS, []); }
    function saveAddress(addr) {
        const list = getAddresses();
        const item = { id: addr.id || uid('addr'), tag: addr.tag || '常用', name: addr.name || '', phone: addr.phone || '', detail: addr.detail || '', isDefault: list.length === 0 || !!addr.isDefault };
        const idx = list.findIndex(x => x.id === item.id);
        if (idx >= 0) list[idx] = { ...list[idx], ...item };
        else list.unshift(item);
        writeJson(K.ADDRS, list);
        return item;
    }
    function deleteAddress(id) {
        const list = getAddresses().filter(x => x.id !== id);
        if (list.length && !list.some(x => x.isDefault)) list[0].isDefault = true;
        writeJson(K.ADDRS, list);
    }
    function setDefaultAddress(id) { writeJson(K.ADDRS, getAddresses().map(x => ({ ...x, isDefault: x.id === id }))); }

    /* ================= 自定义店铺、菜品与封面(PhoneDB) ================= */
    const customCoverCache = {};

    function saveCustomStore(payload) {
        const list = readJson(K.CUSTOM_STORES, []);
        const st = {
            id: uid('cst'), isCustom: true, category: payload.category || 'lunch',
            name: payload.name || '我的小店', rating: '5.0', eta: payload.eta || '25分钟',
            fee: Number(payload.fee || 0), packFee: 1, promos: [{ min: 30, off: 5 }], monthlySales: 100,
            items: (payload.items || []).map(it => ({ id: it.id || uid('dish'), name: it.name, desc: it.desc || '门店招牌推荐', price: Number(it.price || 25) }))
        };
        list.unshift(st);
        writeJson(K.CUSTOM_STORES, list);
        return st;
    }

    function deleteCustomStore(id) { writeJson(K.CUSTOM_STORES, readJson(K.CUSTOM_STORES, []).filter(x => x.id !== id)); }

    function addDishToStore(storeId, dish) {
        const d = { id: uid('dish'), name: dish.name, desc: dish.desc || '门店人气推荐', price: Number(dish.price || 20) };
        const customs = readJson(K.CUSTOM_STORES, []);
        const cst = customs.find(x => x.id === storeId);
        if (cst) { cst.items.unshift(d); writeJson(K.CUSTOM_STORES, customs); return d; }
        const map = readJson(K.EXTRA_DISHES, {});
        map[storeId] = map[storeId] || [];
        map[storeId].unshift(d);
        writeJson(K.EXTRA_DISHES, map);
        return d;
    }

    function compressImage(file, maxW) {
        return new Promise(resolve => {
            const reader = new FileReader();
            reader.onload = () => {
                const img = new Image();
                img.onload = () => {
                    const scale = Math.min(1, (maxW || 720) / Math.max(img.width, 1));
                    const c = document.createElement('canvas');
                    c.width = Math.round(img.width * scale);
                    c.height = Math.round(img.height * scale);
                    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
                    resolve(c.toDataURL('image/jpeg', 0.82));
                };
                img.onerror = () => resolve('');
                img.src = reader.result;
            };
            reader.onerror = () => resolve('');
            reader.readAsDataURL(file);
        });
    }

    async function saveStoreCover(storeId, file) {
        const dataUrl = await compressImage(file, 720);
        if (!dataUrl) return false;
        customCoverCache[storeId] = dataUrl;
        const ids = readJson(K.COVER_IDS, []);
        if (!ids.includes(storeId)) { ids.push(storeId); writeJson(K.COVER_IDS, ids); }
        if (window.PhoneDB && typeof window.PhoneDB.set === 'function') await window.PhoneDB.set(`takeout_cover_${storeId}`, dataUrl);
        return true;
    }

    function getStoreCoverUrl(store) {
        if (customCoverCache[store.id]) return customCoverCache[store.id];
        if (store.coverArt) return store.coverArt;
        const firstDish = store.items && store.items[0] ? store.items[0].name : store.name;
        return emojiArtUrl(pickEmoji(firstDish + store.name, store.category), true);
    }

    function getFallbackImage(mealCat, excludeUrl) {
        const pool = CAT_EMOJI_POOLS[mealCat] || ['🍽️', '🍱', '🍜'];
        for (const e of pool) {
            const u = emojiArtUrl(e, false);
            if (u !== excludeUrl) return u;
        }
        return emojiArtUrl('🍽️', false);
    }

    function loadAssetsOnce(onReady) {
        const ids = readJson(K.COVER_IDS, []);
        if (!ids.length || !window.PhoneDB || typeof window.PhoneDB.get !== 'function') {
            if (typeof onReady === 'function') onReady();
            return;
        }
        Promise.all(ids.map(id => window.PhoneDB.get(`takeout_cover_${id}`).then(v => { if (v) customCoverCache[id] = v; })))
            .then(() => { if (typeof onReady === 'function') onReady(); });
    }

    function ensureMealPhotos(mealCat, onReady) { if (typeof onReady === 'function') onReady(); }

    function buildStores() {
        const favs = new Set(getFavorites());
        const extraMap = readJson(K.EXTRA_DISHES, {});
        const customs = readJson(K.CUSTOM_STORES, []).map(s => {
            const used = new Set();
            return {
                ...s, mealCat: s.category, isFav: favs.has(s.id),
                coverArt: emojiArtUrl(pickEmoji(s.name, s.category), true),
                items: (s.items || []).map(it => ({ ...it, img: emojiArtUrl(pickUniqueEmoji(it.name, s.category, used), false) }))
            };
        });

        const builtins = [];
        Object.keys(RAW_STORES).forEach(cat => {
            const catUsedCover = new Set();
            RAW_STORES[cat].forEach((row, idx) => {
                const id = `st_${cat}_${idx + 1}`;
                const used = new Set();
                const extras = (extraMap[id] || []).map(d => ({
                    ...d, sales: 30, img: emojiArtUrl(pickUniqueEmoji(d.name, cat, used), false)
                }));
                const baseItems = row[5].map((d, di) => ({
                    id: `${id}_d${di + 1}`, name: d[0], desc: d[1], price: d[2],
                    sales: 120 + (5 - di) * 37,
                    img: emojiArtUrl(pickUniqueEmoji(d[0], cat, used), false)
                }));
                const coverEmoji = pickUniqueEmoji(row[5][0][0] + row[0], cat, catUsedCover);
                builtins.push({
                    id, isCustom: false, category: cat, mealCat: cat, name: row[0], rating: row[1],
                    eta: row[2], fee: row[3], packFee: cat === 'milktea' ? 1 : 2,
                    promos: row[4].map(p => ({ min: p[0], off: p[1] })),
                    monthlySales: 480 + idx * 173, isFav: favs.has(id),
                    coverArt: emojiArtUrl(coverEmoji, true),
                    items: extras.concat(baseItems)
                });
            });
        });
        return customs.concat(builtins);
    }

    /* ================= 订单存储与角色 AI ================= */
    function getOrders() { return readJson(K.ORDERS, []); }
    function addOrder(order) { const list = getOrders(); list.unshift(order); writeJson(K.ORDERS, list); return order; }
    function updateOrder(id, patch) { writeJson(K.ORDERS, getOrders().map(o => o.id === id ? { ...o, ...patch } : o)); }
    function deleteOrder(id) { writeJson(K.ORDERS, getOrders().filter(o => o.id !== id)); }
    function getStageLabel(stage) {
        return ({ pending_pay: '待角色代付', placed: '商家已接单', preparing: '备餐制作中', delivering: '骑手配送中', delivered: '已送达' })[stage] || '进行中';
    }

    function getChars() {
        for (const k of ['chat_contacts', 'phone_chat_contacts', 'contacts', 'chat_chars']) {
            const arr = readJson(k, null);
            if (Array.isArray(arr) && arr.length) {
                return arr.map((c, i) => ({
                    id: String(c.id || c.charId || `c_${i}`),
                    name: c.remark || c.name || c.nickname || `角色${i + 1}`,
                    persona: c.persona || c.setting || c.prompt || '',
                    avatar: c.avatar || c.avatarUrl || '',
                    avatarKey: c.avatarKey || ''
                }));
            }
        }
        return [];
    }

    const DEFAULT_AVA = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="32" fill="#ECEEF2"/><circle cx="32" cy="26" r="11" fill="#BFC5D0"/><path d="M14 54 c3 -11 11 -16 18 -16 s15 5 18 16" fill="#BFC5D0"/></svg>`
    );

    function getSyncAvatar(ch) { return (ch && ch.avatar && /^(data:|https?:|blob:)/.test(ch.avatar)) ? ch.avatar : DEFAULT_AVA; }

    async function resolveAvatar(ch) {
        if (!ch) return DEFAULT_AVA;
        if (ch.avatar && /^(data:|https?:|blob:)/.test(ch.avatar)) return ch.avatar;
        if (window.PhoneDB && typeof window.PhoneDB.get === 'function') {
            for (const k of [ch.avatarKey, `avatar_${ch.id}`, `contact_avatar_${ch.id}`].filter(Boolean)) {
                const v = await window.PhoneDB.get(k);
                if (v) return v;
            }
        }
        return DEFAULT_AVA;
    }

    async function callCharAI(charObj, userPrompt, fallbackText) {
        try {
            if (window.ChatAI && typeof window.ChatAI.request === 'function') {
                const r = await window.ChatAI.request([
                    { role: 'system', content: `你是${charObj.name}。${charObj.persona || ''} 请用自然简短的一两句话回复，不要带多余格式。` },
                    { role: 'user', content: userPrompt }
                ]);
                if (r && String(r).trim()) return String(r).trim();
            }
        } catch (e) {}
        return fallbackText;
    }

    async function askCharPick(charObj, store) {
        const items = store.items || [];
        const picked = items.slice(0, Math.min(2, items.length));
        const reply = await callCharAI(
            charObj,
            `我们在「${store.name}」点外卖，菜单有：${items.map(x => x.name).join('、')}。请挑 1-2 道你想吃的，并简短说说理由。`,
            `这家我最想吃${picked.map(x => x.name).join('和')}，看着就很有食欲，就点它们吧！`
        );
        const matched = items.filter(it => reply.includes(it.name)).slice(0, 2);
        return { picked: matched.length ? matched : picked, reason: reply };
    }

    async function askCharPay(charObj, order) {
        const dishText = (order.items || []).map(x => x.name).join('、');
        return callCharAI(
            charObj,
            `对方在「${order.storeName}」点了${dishText}，共 ¥${order.total}，发来代付请求${order.giftNote ? `，附言：“${order.giftNote}”` : ''}。请回复并爽快答应代付。`,
            `好啦，已经帮你付完 ¥${Number(order.total).toFixed(2)} 了，乖乖等着吃热乎的吧。`
        );
    }

    async function askCharFeedback(charObj, order) {
        const dishText = (order.items || []).map(x => x.name).join('、');
        return callCharAI(
            charObj,
            `对方给你/和你一起点了「${order.storeName}」的${dishText}${order.giftNote ? `，留言：“${order.giftNote}”` : ''}。请简短回应收到外卖的开心感受。`,
            `刚拿到外卖，热乎乎的超香！${dishText}特别合我胃口，谢谢你这么惦记我。`
        );
    }

    function syncOrderToMemory(order) {
        if (!order || !order.charId) return false;
        try {
            const key = `memory_short_${order.charId}`;
            const list = readJson(key, []);
            const dishes = (order.items || []).map(x => `${x.name}×${x.qty}`).join('、');
            list.unshift({
                id: uid('mem'), time: Date.now(), source: '小团外卖',
                content: `在「${order.storeName}」点了${dishes}（实付 ¥${Number(order.total || 0).toFixed(2)}）${order.giftNote ? `，附言：${order.giftNote}` : ''}`
            });
            writeJson(key, list.slice(0, 80));
            return true;
        } catch (e) { return false; }
    }

    window._TakeoutData = {
        CATEGORIES, BANNER_GRADIENTS, REVIEW_TAGS,
        esc, uid, getCatName, getTimeSlot, getSpecGroups, calcPromo,
        getCouponsState, claimDailyCoupons, consumeCoupon,
        getFavorites, toggleFavorite,
        getAddresses, saveAddress, deleteAddress, setDefaultAddress,
        saveCustomStore, deleteCustomStore, addDishToStore,
        saveStoreCover, getStoreCoverUrl, getFallbackImage,
        loadAssetsOnce, ensureMealPhotos, buildStores,
        getOrders, addOrder, updateOrder, deleteOrder, getStageLabel,
        getChars, getSyncAvatar, resolveAvatar,
        askCharPick, askCharPay, askCharFeedback, syncOrderToMemory
    };
})();