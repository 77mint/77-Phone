/* =========================================================
   小团外卖 - 数据、手账水彩插画、存储与角色互动 (apps/takeout/takeout-data.js)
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

    const CATEGORIES = [
        { id: 'all', name: '全部', icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>' },
        { id: 'breakfast', name: '早餐', icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 8h1a4 4 0 1 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/><line x1="6" y1="2" x2="6" y2="4"/><line x1="10" y1="2" x2="10" y2="4"/><line x1="14" y1="2" x2="14" y2="4"/></svg>' },
        { id: 'lunch', name: '午餐', icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h18"/><path d="M4 12a8 8 0 0 0 16 0"/><path d="M9 20h6"/></svg>' },
        { id: 'dinner', name: '晚餐', icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/></svg>' },
        { id: 'supper', name: '夜宵', icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2c1.5 3 4 4.5 4 8a4 4 0 1 1-8 0c0-2 1.5-3.5 2-5 .5 1.5 1.5 2 2 2 0-2 0-3.5 0-5z"/></svg>' },
        { id: 'milktea', name: '奶茶', icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 8h10l-1 13H8L7 8z"/><path d="M5 8h14"/><path d="M12 8l2-5"/></svg>' },
        { id: 'dessert', name: '甜点', icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 13h12a2 2 0 0 1 2 2v5H4v-5a2 2 0 0 1 2-2z"/><path d="M8 13v-2a4 4 0 0 1 8 0v2"/><circle cx="12" cy="5" r="1.5"/></svg>' },
        { id: 'japanese', name: '日料', icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="12" rx="9" ry="5.5"/><circle cx="12" cy="12" r="2"/></svg>' },
        { id: 'korean', name: '韩料', icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11h16a8 8 0 0 1-16 0Z"/><path d="M8 19h8"/><path d="M6 7h12"/></svg>' },
        { id: 'western', name: '西餐', icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 3v7a2 2 0 0 0 2 2v9"/><path d="M9 3v7a2 2 0 0 1-2 2"/><path d="M7 3v4"/><path d="M16 3v18"/><path d="M16 3c2.5 0 3.5 2 3.5 5s-1 5-3.5 5"/></svg>' }
    ];

    const BANNER_GRADIENTS = {
        breakfast: 'linear-gradient(135deg,#FBF7EF,#F3E6D3)',
        lunch: 'linear-gradient(135deg,#FAF5EC,#EFE0CA)',
        dinner: 'linear-gradient(135deg,#FBF4EE,#EEDAD0)',
        supper: 'linear-gradient(135deg,#F6EFE9,#E8D7CA)',
        milktea: 'linear-gradient(135deg,#FBF5EE,#EFE0D1)',
        dessert: 'linear-gradient(135deg,#FCF4F5,#F5DDE2)',
        japanese: 'linear-gradient(135deg,#F5F8F4,#E2ECE3)',
        korean: 'linear-gradient(135deg,#FCF4F0,#F5DDD4)',
        western: 'linear-gradient(135deg,#F9F5EE,#EBE0CE)'
    };

    const REVIEW_TAGS = ['口味很赞', '分量充足', '包装精致', '配送准时', '食材新鲜', '还会再点'];

    /* ================= 手账水彩手绘插画库（21 款） ================= */
    const INK = '#4A3C35';
    const ART_THEMES = {
        coffee: {
            wash: '#E9D6C3', dots: ['#C99770', '#E2B892', '#8C5E42'],
            body: `
                <path d="M26 112 L116 94 L132 122 L42 134 Z" fill="#EFE4D2" opacity=".75" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round"/>
                <path d="M40 109 L102 98 M46 117 L96 108" stroke="#C5B29A" stroke-width="1.1" stroke-dasharray="6 4"/>
                <ellipse cx="80" cy="108" rx="34" ry="12" fill="#FBF8F1" stroke="${INK}" stroke-width="1.6"/>
                <ellipse cx="80" cy="107" rx="22" ry="7" fill="#E6D9C7" opacity=".7"/>
                <path d="M54 68 C54 94, 62 105, 80 105 C98 105, 106 94, 106 68 Z" fill="#F9F4EB" stroke="${INK}" stroke-width="1.7" stroke-linejoin="round"/>
                <path d="M105 74 C117 72, 118 89, 103 91" fill="none" stroke="${INK}" stroke-width="1.7" stroke-linecap="round"/>
                <ellipse cx="80" cy="68" rx="26" ry="8" fill="#8C583B" opacity=".82" stroke="${INK}" stroke-width="1.5"/>
                <ellipse cx="78" cy="68" rx="14" ry="4" fill="#C98F63" opacity=".75"/>
                <path d="M72 48 c-3 -8 4 -11 1 -18 M86 46 c-2 -7 4 -10 1 -17" fill="none" stroke="#B4937A" stroke-width="1.4" stroke-linecap="round"/>`
        },
        croissant: {
            wash: '#F7DFC2', dots: ['#E39E5B', '#F3C58A', '#B8743B'],
            body: `
                <ellipse cx="80" cy="118" rx="46" ry="10" fill="#E4C8A6" opacity=".45"/>
                <path d="M35 97 C37 72, 60 55, 81 56 C104 57, 123 75, 124 96 C125 107, 113 111, 102 107 C94 104, 91 96, 80 96 C69 96, 65 104, 57 107 C45 111, 34 107, 35 97 Z" fill="#ECA85E" opacity=".78" stroke="${INK}" stroke-width="1.7" stroke-linejoin="round"/>
                <path d="M46 92 C52 72, 68 62, 81 62 C95 62, 108 74, 114 91" fill="#F8CE8C" opacity=".65"/>
                <path d="M58 62 C54 78, 55 92, 60 104 M81 56 C78 72, 78 86, 80 96 M103 63 C104 78, 101 92, 97 104" fill="none" stroke="${INK}" stroke-width="1.5" stroke-linecap="round"/>
                <path d="M52 74 C60 68, 69 65, 76 66" fill="none" stroke="#FFF6E5" stroke-width="2.2" stroke-linecap="round"/>`
        },
        toast: {
            wash: '#FBE4C8', dots: ['#F2B544', '#D99457', '#79B473'],
            body: `
                <ellipse cx="80" cy="122" rx="45" ry="9" fill="#E2C7A6" opacity=".45"/>
                <path d="M40 62 C36 45, 53 38, 80 38 C107 38, 124 45, 120 62 L117 112 C117 118, 112 121, 106 121 L54 121 C48 121, 43 118, 43 112 Z" fill="#DF9E5E" opacity=".78" stroke="${INK}" stroke-width="1.7" stroke-linejoin="round"/>
                <path d="M47 64 C44 51, 57 46, 80 46 C103 46, 116 51, 113 64 L110 112 L50 112 Z" fill="#FAF0DE" opacity=".92" stroke="${INK}" stroke-width="1.1"/>
                <path d="M54 84 C52 71, 66 64, 80 68 C94 64, 108 74, 104 88 C106 100, 92 108, 78 104 C62 107, 50 97, 54 84 Z" fill="#FFFFFF" opacity=".92" stroke="${INK}" stroke-width="1.5"/>
                <circle cx="80" cy="85" r="11" fill="#F5B238" opacity=".88" stroke="${INK}" stroke-width="1.5"/>
                <path d="M75 81 c2 -2 5 -2 7 0" fill="none" stroke="#FFF7DC" stroke-width="1.8" stroke-linecap="round"/>`
        },
        boba: {
            wash: '#F1DCC8', dots: ['#C78F64', '#4A3C35', '#E8B388'],
            body: `
                <ellipse cx="80" cy="128" rx="34" ry="8" fill="#D5B89E" opacity=".45"/>
                <path d="M77 20 L85 20 L81 116 L74 116 Z" fill="#E99778" opacity=".82" stroke="${INK}" stroke-width="1.5"/>
                <path d="M51 52 L109 52 L100 120 C99 125, 95 127, 90 127 L70 127 C65 127, 61 125, 60 120 Z" fill="#E3BC96" opacity=".76" stroke="${INK}" stroke-width="1.7" stroke-linejoin="round"/>
                <path d="M52 52 L108 52 L106 69 C96 75, 86 66, 78 72 C68 78, 60 67, 53 71 Z" fill="#FAF5ED" opacity=".92"/>
                <path d="M47 52 C47 39, 113 39, 113 52 Z" fill="#FFFFFF" opacity=".68" stroke="${INK}" stroke-width="1.5"/>
                <circle cx="67" cy="115" r="4" fill="${INK}" opacity=".82"/><circle cx="79" cy="118" r="4" fill="${INK}" opacity=".82"/><circle cx="91" cy="114" r="4" fill="${INK}" opacity=".82"/><circle cx="74" cy="106" r="3.6" fill="${INK}" opacity=".78"/><circle cx="87" cy="105" r="3.6" fill="${INK}" opacity=".78"/>`
        },
        fruitTea: {
            wash: '#FBDED0', dots: ['#F28B6B', '#F7BC6B', '#84BA7D'],
            body: `
                <ellipse cx="80" cy="128" rx="34" ry="8" fill="#DEB7A8" opacity=".45"/>
                <path d="M84 22 L91 24 L80 114 L73 112 Z" fill="#88BC84" opacity=".85" stroke="${INK}" stroke-width="1.5"/>
                <path d="M51 52 L109 52 L100 120 C99 125, 95 127, 90 127 L70 127 C65 127, 61 125, 60 120 Z" fill="#F8C587" opacity=".72" stroke="${INK}" stroke-width="1.7" stroke-linejoin="round"/>
                <path d="M52 52 L108 52 L106 67 C96 71, 86 63, 76 68 C67 72, 58 64, 53 67 Z" fill="#FFFDF7" opacity=".9"/>
                <circle cx="72" cy="94" r="11.5" fill="#F28552" opacity=".75" stroke="${INK}" stroke-width="1.5"/>
                <circle cx="72" cy="94" r="6.5" fill="#FCE0B6" opacity=".85"/>
                <circle cx="92" cy="105" r="7.5" fill="#EA6A7A" opacity=".78" stroke="${INK}" stroke-width="1.5"/>
                <rect x="84" y="74" width="11" height="11" rx="2.5" transform="rotate(14 89 79)" fill="#FFFFFF" opacity=".68" stroke="${INK}" stroke-width="1.3"/>`
        },
        cake: {
            wash: '#FADCE3', dots: ['#EA6375', '#F4B4C2', '#73B26F'],
            body: `
                <ellipse cx="80" cy="118" rx="46" ry="11" fill="#F9F6F0" stroke="${INK}" stroke-width="1.6"/>
                <path d="M45 74 L112 64 L112 108 L45 108 Z" fill="#F8EBD4" opacity=".88" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>
                <path d="M45 88 L112 84 L112 93 L45 96 Z" fill="#F2A4B5" opacity=".72"/>
                <path d="M43 74 C52 56, 74 52, 114 64 L112 72 C102 79, 92 70, 82 77 C72 82, 60 72, 45 79 Z" fill="#FFFFFF" opacity=".92" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>
                <path d="M74 56 C70 43, 82 33, 91 42 C97 48, 91 60, 82 60 C77 60, 75 58, 74 56 Z" fill="#EA5A6E" opacity=".82" stroke="${INK}" stroke-width="1.5"/>
                <path d="M80 39 L86 35 L88 41" fill="none" stroke="#6EB46C" stroke-width="1.6" stroke-linecap="round"/>`
        },
        pancake: {
            wash: '#F9E4C6', dots: ['#DF8947', '#F5CA7B', '#C4773B'],
            body: `
                <ellipse cx="80" cy="116" rx="46" ry="11" fill="#FBF8F1" stroke="${INK}" stroke-width="1.6"/>
                <ellipse cx="80" cy="100" rx="34" ry="12" fill="#EAB16D" opacity=".82" stroke="${INK}" stroke-width="1.6"/>
                <ellipse cx="80" cy="85" rx="31" ry="11" fill="#F1C082" opacity=".84" stroke="${INK}" stroke-width="1.6"/>
                <ellipse cx="80" cy="70" rx="28" ry="10.5" fill="#F6CE97" opacity=".86" stroke="${INK}" stroke-width="1.6"/>
                <path d="M62 68 C68 63, 92 63, 98 68 C94 75, 93 84, 88 84 C83 84, 82 75, 76 76 C70 77, 68 85, 64 81 Z" fill="#C97338" opacity=".76" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>
                <rect x="73" y="55" width="14" height="9" rx="2.5" fill="#F8DF7B" stroke="${INK}" stroke-width="1.4"/>`
        },
        sushi: {
            wash: '#DCECE0', dots: ['#EE8061', '#F4C95D', '#5F8D6B'],
            body: `
                <rect x="34" y="96" width="92" height="15" rx="4" fill="#D4AC82" opacity=".82" stroke="${INK}" stroke-width="1.6"/>
                <rect x="44" y="111" width="11" height="7" rx="2" fill="#BE9266" stroke="${INK}" stroke-width="1.4"/>
                <rect x="105" y="111" width="11" height="7" rx="2" fill="#BE9266" stroke="${INK}" stroke-width="1.4"/>
                <rect x="42" y="75" width="34" height="21" rx="8" fill="#FAF8F3" stroke="${INK}" stroke-width="1.6"/>
                <path d="M39 79 C43 61, 74 61, 79 79 C72 83, 46 83, 39 79 Z" fill="#F28566" opacity=".82" stroke="${INK}" stroke-width="1.6"/>
                <path d="M49 70 L55 77 M59 68 L65 77 M69 70 L73 75" stroke="#FCE0D2" stroke-width="1.5" stroke-linecap="round"/>
                <rect x="84" y="75" width="34" height="21" rx="8" fill="#FAF8F3" stroke="${INK}" stroke-width="1.6"/>
                <rect x="82" y="66" width="38" height="14" rx="5" fill="#F6CE5B" opacity=".84" stroke="${INK}" stroke-width="1.6"/>
                <rect x="97" y="65" width="8" height="31" rx="1.5" fill="#46524A" opacity=".88" stroke="${INK}" stroke-width="1.3"/>`
        },
        ramen: {
            wash: '#F2DFC6', dots: ['#E8A958', '#E98796', '#8C5D3C'],
            body: `
                <path d="M36 74 L124 74 C122 105, 106 118, 80 118 C54 118, 38 105, 36 74 Z" fill="#F7F3EA" stroke="${INK}" stroke-width="1.7" stroke-linejoin="round"/>
                <path d="M58 117 L102 117 L98 124 L62 124 Z" fill="#E3D7C7" stroke="${INK}" stroke-width="1.5"/>
                <ellipse cx="80" cy="74" rx="44" ry="12" fill="#EEBC72" opacity=".82" stroke="${INK}" stroke-width="1.6"/>
                <path d="M52 74 C60 69, 68 78, 76 73 C84 68, 94 78, 104 73" fill="none" stroke="#FFF4D8" stroke-width="2.2" stroke-linecap="round"/>
                <circle cx="62" cy="69" r="10.5" fill="#FFFFFF" stroke="${INK}" stroke-width="1.5"/>
                <circle cx="62" cy="69" r="5" fill="#F4AA38"/>
                <circle cx="96" cy="68" r="9.5" fill="#FFF8F0" stroke="${INK}" stroke-width="1.5"/>
                <path d="M92 68 c2 -4 7 -3 6 1 c-1 3 -5 3 -6 0" fill="none" stroke="#E88496" stroke-width="1.6" stroke-linecap="round"/>
                <line x1="76" y1="45" x2="122" y2="35" stroke="#8C5D3C" stroke-width="2" stroke-linecap="round"/>
                <line x1="78" y1="51" x2="124" y2="44" stroke="#8C5D3C" stroke-width="2" stroke-linecap="round"/>`
        },
        tteok: {
            wash: '#FADAD0', dots: ['#E36450', '#F5D46B', '#6A5B56'],
            body: `
                <path d="M38 74 L122 74 C120 105, 105 117, 80 117 C55 117, 40 105, 38 74 Z" fill="#635D5B" opacity=".86" stroke="${INK}" stroke-width="1.7"/>
                <path d="M29 74 H39 M121 74 H131" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>
                <ellipse cx="80" cy="74" rx="42" ry="11" fill="#E76852" opacity=".82" stroke="${INK}" stroke-width="1.6"/>
                <rect x="52" y="65" width="18" height="8" rx="4" transform="rotate(-14 61 69)" fill="#FAF3E6" stroke="${INK}" stroke-width="1.4"/>
                <rect x="74" y="67" width="19" height="8" rx="4" transform="rotate(12 83 71)" fill="#FAF3E6" stroke="${INK}" stroke-width="1.4"/>
                <rect x="92" y="64" width="17" height="8" rx="4" transform="rotate(-8 100 68)" fill="#F9DB79" stroke="${INK}" stroke-width="1.4"/>
                <path d="M64 47 c-2 -6 4 -9 2 -14 M82 45 c-2 -6 4 -9 2 -14 M98 48 c-2 -6 4 -9 2 -14" fill="none" stroke="#DC9488" stroke-width="1.6" stroke-linecap="round"/>`
        },
        chicken: {
            wash: '#FBE2BE', dots: ['#E29444', '#EC8568', '#F6CF79'],
            body: `
                <path d="M46 72 L114 72 L106 118 L54 118 Z" fill="#FAF7F0" stroke="${INK}" stroke-width="1.7" stroke-linejoin="round"/>
                <path d="M51 90 L109 90 M53 101 L107 101" stroke="#E9886B" stroke-width="2.4" opacity=".8"/>
                <path d="M52 72 C46 56, 62 46, 74 56 C80 44, 98 46, 102 58 C114 58, 114 72, 104 74 Z" fill="#E39445" opacity=".82" stroke="${INK}" stroke-width="1.7" stroke-linejoin="round"/>
                <circle cx="66" cy="62" r="2.6" fill="#FFF3D4"/><circle cx="86" cy="58" r="3" fill="#FFF3D4"/><circle cx="99" cy="65" r="2.4" fill="#FFF3D4"/>`
        },
        steak: {
            wash: '#EADBC8', dots: ['#A45B43', '#7BB472', '#EC6462'],
            body: `
                <ellipse cx="80" cy="112" rx="50" ry="18" fill="#FBF8F2" stroke="${INK}" stroke-width="1.6"/>
                <path d="M46 82 C44 64, 68 56, 92 60 C112 63, 120 78, 112 94 C104 106, 74 108, 56 102 C46 98, 46 90, 46 82 Z" fill="#A65E46" opacity=".82" stroke="${INK}" stroke-width="1.7" stroke-linejoin="round"/>
                <path d="M58 70 L78 96 M74 66 L96 94 M90 66 L106 86" stroke="#6E3B2B" stroke-width="1.8" stroke-linecap="round"/>
                <path d="M72 78 C78 72, 88 74, 92 78" fill="none" stroke="#7EB874" stroke-width="2.4" stroke-linecap="round"/>
                <circle cx="54" cy="99" r="5.5" fill="#EA5F5E" opacity=".85" stroke="${INK}" stroke-width="1.4"/>
                <circle cx="65" cy="104" r="5" fill="#F4C55B" opacity=".85" stroke="${INK}" stroke-width="1.4"/>`
        },
        pasta: {
            wash: '#FAE0C8', dots: ['#E35B4E', '#F3CA6E', '#6FB26E'],
            body: `
                <ellipse cx="80" cy="112" rx="48" ry="16" fill="#FBF8F2" stroke="${INK}" stroke-width="1.6"/>
                <path d="M44 96 C46 68, 66 58, 82 60 C102 62, 114 74, 116 96 C102 106, 58 106, 44 96 Z" fill="#F5CC6E" opacity=".82" stroke="${INK}" stroke-width="1.6"/>
                <path d="M52 84 C64 74, 94 74, 108 86 M56 93 C70 84, 90 84, 104 94" fill="none" stroke="#D19A39" stroke-width="1.7" stroke-linecap="round"/>
                <path d="M62 76 C68 62, 92 62, 98 76 C92 84, 68 84, 62 76 Z" fill="#E35D50" opacity=".82" stroke="${INK}" stroke-width="1.5"/>
                <path d="M78 60 C72 52, 80 46, 84 54 C88 48, 95 53, 88 61 Z" fill="#6BB56B" stroke="${INK}" stroke-width="1.4"/>`
        },
        burger: {
            wash: '#FBE4C0', dots: ['#E8A85F', '#F8CC54', '#74B86B'],
            body: `
                <path d="M44 102 L116 102 C116 112, 108 117, 98 117 L62 117 C52 117, 44 112, 44 102 Z" fill="#E6A962" opacity=".82" stroke="${INK}" stroke-width="1.6"/>
                <rect x="42" y="90" width="76" height="12" rx="5.5" fill="#8C4E38" opacity=".86" stroke="${INK}" stroke-width="1.6"/>
                <path d="M43 90 L117 90 L104 98 L90 90 L76 99 L62 90 Z" fill="#FAD058" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>
                <path d="M42 82 C48 76, 56 86, 64 80 C72 74, 80 86, 88 80 C96 74, 106 86, 118 82" fill="none" stroke="#76BA6B" stroke-width="4" stroke-linecap="round"/>
                <path d="M44 80 C44 54, 116 54, 116 80 Z" fill="#EBB069" opacity=".84" stroke="${INK}" stroke-width="1.7" stroke-linejoin="round"/>
                <circle cx="66" cy="65" r="2" fill="#FFF7DF"/><circle cx="80" cy="61" r="2" fill="#FFF7DF"/><circle cx="94" cy="66" r="2" fill="#FFF7DF"/>`
        },
        ricebowl: {
            wash: '#F3DFC8', dots: ['#C9794A', '#8BB2D6', '#F8DC64'],
            body: `
                <path d="M38 78 L122 78 C120 107, 104 118, 80 118 C56 118, 40 107, 38 78 Z" fill="#FAF7F0" stroke="${INK}" stroke-width="1.7"/>
                <path d="M46 92 C64 98, 96 98, 114 92" fill="none" stroke="#89B0D4" stroke-width="2" stroke-linecap="round"/>
                <path d="M44 78 C46 56, 114 56, 116 78 Z" fill="#FFFDF8" stroke="${INK}" stroke-width="1.6"/>
                <path d="M52 76 C56 62, 82 60, 92 76 Z" fill="#C77849" opacity=".82" stroke="${INK}" stroke-width="1.5"/>
                <circle cx="96" cy="68" r="8.5" fill="#F8D860" stroke="${INK}" stroke-width="1.4"/>`
        },
        skewer: {
            wash: '#EAD9CD', dots: ['#D67146', '#E59652', '#C75C40'],
            body: `
                <line x1="42" y1="112" x2="108" y2="46" stroke="#9C714B" stroke-width="2.2" stroke-linecap="round"/>
                <line x1="56" y1="118" x2="120" y2="56" stroke="#9C714B" stroke-width="2.2" stroke-linecap="round"/>
                <rect x="64" y="64" width="16" height="16" rx="4.5" transform="rotate(-45 72 72)" fill="#D67146" opacity=".84" stroke="${INK}" stroke-width="1.6"/>
                <rect x="82" y="46" width="16" height="16" rx="4.5" transform="rotate(-45 90 54)" fill="#E59652" opacity=".84" stroke="${INK}" stroke-width="1.6"/>
                <rect x="78" y="76" width="16" height="16" rx="4.5" transform="rotate(-45 86 84)" fill="#C75C40" opacity=".84" stroke="${INK}" stroke-width="1.6"/>
                <rect x="96" y="58" width="16" height="16" rx="4.5" transform="rotate(-45 104 66)" fill="#F0B55E" opacity=".84" stroke="${INK}" stroke-width="1.6"/>`
        },
        braised: {
            wash: '#F1D9CA', dots: ['#B85938', '#D97B48', '#78B26B'],
            body: `
                <ellipse cx="80" cy="116" rx="44" ry="12" fill="#8C5942" opacity=".8" stroke="${INK}" stroke-width="1.6"/>
                <path d="M40 82 L120 82 C118 106, 102 115, 80 115 C58 115, 42 106, 40 82 Z" fill="#9E654C" opacity=".86" stroke="${INK}" stroke-width="1.7"/>
                <ellipse cx="80" cy="82" rx="40" ry="11" fill="#C46A42" opacity=".82" stroke="${INK}" stroke-width="1.6"/>
                <rect x="52" y="72" width="16" height="12" rx="4" fill="#A84A2D" opacity=".9" stroke="${INK}" stroke-width="1.4"/>
                <rect x="72" y="70" width="17" height="13" rx="4" fill="#B85334" opacity=".9" stroke="${INK}" stroke-width="1.4"/>
                <rect x="91" y="73" width="15" height="11" rx="4" fill="#9E4227" opacity=".9" stroke="${INK}" stroke-width="1.4"/>
                <circle cx="70" cy="67" r="4" fill="#77B46A" stroke="${INK}" stroke-width="1.2"/>
                <circle cx="88" cy="66" r="3.5" fill="#77B46A" stroke="${INK}" stroke-width="1.2"/>`
        },
        seafood: {
            wash: '#FBE0D4', dots: ['#EC7A5C', '#F2AE64', '#79B370'],
            body: `
                <ellipse cx="80" cy="112" rx="48" ry="16" fill="#FBF8F2" stroke="${INK}" stroke-width="1.6"/>
                <path d="M48 86 C48 64, 72 58, 86 68 C94 74, 90 88, 76 88 C68 88, 66 80, 72 76" fill="#F28564" opacity=".82" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>
                <path d="M74 96 C78 76, 102 70, 114 82 C120 88, 114 102, 100 100 C92 98, 92 90, 98 88" fill="#ED7455" opacity=".82" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>
                <circle cx="58" cy="96" r="7" fill="#F6D162" opacity=".85" stroke="${INK}" stroke-width="1.4"/>
                <path d="M88 64 L96 58 M92 68 L100 64" stroke="${INK}" stroke-width="1.3" stroke-linecap="round"/>`
        },
        fish: {
            wash: '#F8DFCE', dots: ['#E36C4B', '#F4B85B', '#73B16E'],
            body: `
                <ellipse cx="80" cy="110" rx="52" ry="17" fill="#FBF8F2" stroke="${INK}" stroke-width="1.6"/>
                <path d="M40 86 C54 64, 92 64, 110 86 C92 104, 54 104, 40 86 Z" fill="#E9915A" opacity=".82" stroke="${INK}" stroke-width="1.7" stroke-linejoin="round"/>
                <path d="M108 86 L124 73 L121 98 Z" fill="#E9915A" opacity=".8" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>
                <path d="M62 76 L72 94 M74 74 L84 94 M86 76 L94 92" stroke="#C9593B" stroke-width="1.6" stroke-linecap="round"/>
                <circle cx="52" cy="83" r="2.2" fill="${INK}"/>
                <circle cx="76" cy="98" r="4" fill="#77B56C" stroke="${INK}" stroke-width="1.2"/>`
        },
        sweetSoup: {
            wash: '#F7E5EC', dots: ['#F2B6C6', '#F4CA68', '#89B4D4'],
            body: `
                <path d="M40 76 L120 76 C118 105, 102 117, 80 117 C58 117, 42 105, 40 76 Z" fill="#FAF7F1" stroke="${INK}" stroke-width="1.7"/>
                <ellipse cx="80" cy="76" rx="40" ry="10" fill="#F7EBD8" opacity=".9" stroke="${INK}" stroke-width="1.5"/>
                <circle cx="65" cy="76" r="7" fill="#FFFFFF" stroke="${INK}" stroke-width="1.4"/>
                <circle cx="80" cy="74" r="7.5" fill="#FCE0E6" stroke="${INK}" stroke-width="1.4"/>
                <circle cx="95" cy="77" r="6.8" fill="#FFFFFF" stroke="${INK}" stroke-width="1.4"/>
                <circle cx="73" cy="82" r="2" fill="#E5A93B"/><circle cx="88" cy="81" r="2" fill="#E5A93B"/>
                <path d="M104 68 L118 52" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>`
        },
        dumpling: {
            wash: '#F5EAD8', dots: ['#D9A672', '#82B474', '#E58E6B'],
            body: `
                <ellipse cx="80" cy="108" rx="46" ry="15" fill="#DFBA8D" opacity=".82" stroke="${INK}" stroke-width="1.7"/>
                <ellipse cx="80" cy="105" rx="40" ry="12" fill="#F6E9D4" stroke="${INK}" stroke-width="1.4"/>
                <path d="M48 94 C48 76, 74 74, 76 94 C68 98, 56 98, 48 94 Z" fill="#FFFDF8" stroke="${INK}" stroke-width="1.6"/>
                <path d="M84 94 C84 76, 110 74, 112 94 C104 98, 92 98, 84 94 Z" fill="#FFFDF8" stroke="${INK}" stroke-width="1.6"/>
                <path d="M64 86 C64 66, 94 66, 96 86 C86 90, 74 90, 64 86 Z" fill="#FFFFFF" stroke="${INK}" stroke-width="1.6"/>
                <path d="M76 70 L80 76 M84 70 L80 76" stroke="${INK}" stroke-width="1.2" stroke-linecap="round"/>`
        },
        salad: {
            wash: '#E2EFE1', dots: ['#78B56E', '#EC6D62', '#F3C75E'],
            body: `
                <path d="M38 78 L122 78 C119 107, 102 118, 80 118 C58 118, 41 107, 38 78 Z" fill="#FAF7F0" stroke="${INK}" stroke-width="1.7"/>
                <path d="M46 78 C50 60, 70 58, 78 72 C86 58, 108 60, 114 78 Z" fill="#82BC74" opacity=".8" stroke="${INK}" stroke-width="1.6"/>
                <circle cx="64" cy="70" r="6" fill="#EB6960" opacity=".85" stroke="${INK}" stroke-width="1.4"/>
                <circle cx="94" cy="69" r="6.5" fill="#F4CC5E" opacity=".85" stroke="${INK}" stroke-width="1.4"/>
                <ellipse cx="80" cy="74" rx="10" ry="6" fill="#C4E096" stroke="${INK}" stroke-width="1.4"/>`
        }
    };

    const artCache = {};
    function makeArt(key, wide) {
        const ck = `${key}_${wide ? 'w' : 's'}`;
        if (artCache[ck]) return artCache[ck];
        const t = ART_THEMES[key] || ART_THEMES.ricebowl;
        const w = wide ? 360 : 160;
        const h = wide ? 170 : 160;
        const inner = wide
            ? `<circle cx="256" cy="88" r="62" fill="${t.wash}" opacity=".55"/>
               <circle cx="292" cy="54" r="32" fill="${t.wash}" opacity=".42"/>
               <circle cx="192" cy="46" r="4" fill="${t.dots[0]}" opacity=".6"/>
               <circle cx="322" cy="126" r="3" fill="${t.dots[1]}" opacity=".65"/>
               <circle cx="206" cy="130" r="2.5" fill="${t.dots[2]}" opacity=".5"/>
               <g transform="translate(174,6)">${t.body}</g>`
            : `<circle cx="80" cy="82" r="52" fill="${t.wash}" opacity=".55"/>
               <circle cx="102" cy="60" r="28" fill="${t.wash}" opacity=".38"/>
               <circle cx="28" cy="34" r="3.5" fill="${t.dots[0]}" opacity=".6"/>
               <circle cx="130" cy="40" r="2.8" fill="${t.dots[1]}" opacity=".65"/>
               <circle cx="126" cy="126" r="2.5" fill="${t.dots[2]}" opacity=".5"/>
               ${t.body}`;
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">
            <defs><linearGradient id="p" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#FCF9F2"/><stop offset="100%" stop-color="#F4ECE0"/></linearGradient></defs>
            <rect width="${w}" height="${h}" fill="url(#p)"/>${inner}</svg>`;
        const uri = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace(/\s+/g, ' ').trim());
        artCache[ck] = uri;
        return uri;
    }

    function pickArtKey(name, cat) {
        const n = String(name || '');
        if (/咖啡|美式|拿铁|摩卡|卡布奇诺/.test(n)) return 'coffee';
        if (/奶茶|波霸|珍珠|牛乳|乌龙|黑糖|奶盖|豆乳/.test(n)) return 'boba';
        if (/果茶|柠檬|杨枝甘露|草莓|葡萄|芒|百香果|西柚|气泡|酸梅汤|可尔必思|米露|梨汁/.test(n)) return 'fruitTea';
        if (/可颂|牛角|贝果|法棍|发糕/.test(n)) return 'croissant';
        if (/吐司|三明治|煎蛋|豆浆|油条|蛋饼|手抓饼|煎饼/.test(n)) return 'toast';
        if (/蛋糕|慕斯|巴斯克|提拉米苏|泡芙|千层|布蕾|布朗尼/.test(n)) return 'cake';
        if (/松饼|舒芙蕾|华夫|雪冰|布丁|大福|菠萝油|蕨饼/.test(n)) return 'pancake';
        if (/寿司|刺身|三文鱼|手卷|鳗鱼|海胆/.test(n)) return 'sushi';
        if (/拉面|乌冬|米线|拌面|牛肉面|小面|河粉|焖面|炸酱面|冷面|螺蛳粉/.test(n)) return 'ramen';
        if (/年糕|部队锅|酸汤|火锅|豆腐汤|参鸡汤/.test(n)) return 'tteok';
        if (/炸鸡|鸡排|鸡翅|薯条|小酥肉|甜不辣|盐酥鸡|章鱼/.test(n)) return 'chicken';
        if (/牛排|羊排|猪肋排|鸭腿/.test(n)) return 'steak';
        if (/意面|披萨|千层面/.test(n)) return 'pasta';
        if (/汉堡|蛋堡|热狗/.test(n)) return 'burger';
        if (/烤串|烧烤|串串|烤冷面/.test(n)) return 'skewer';
        if (/鱼|松鼠桂鱼|酸菜鱼|青口/.test(n)) return 'fish';
        if (/虾|蟹|小龙虾|生蚝|海鲜/.test(n)) return 'seafood';
        if (/红烧肉|排骨|煲仔|叉烧|毛血旺|水煮|宫保|葱爆|烤肉/.test(n)) return 'braised';
        if (/汤|粥|圆子|双皮奶|糖水|冰粉|烧仙草|芋圆|糍粑|奶昔|豆奶/.test(n)) return 'sweetSoup';
        if (/小笼|汤包|烧卖|抄手|云吞|青团|包饭|饭团|豆腐|玉子烧/.test(n)) return 'dumpling';
        if (/沙拉|时蔬|四季豆|黄瓜|毛豆|藜麦/.test(n)) return 'salad';
        const fallback = {
            breakfast: 'croissant', lunch: 'ricebowl', dinner: 'braised',
            supper: 'skewer', milktea: 'boba', dessert: 'cake',
            japanese: 'sushi', korean: 'tteok', western: 'steak'
        };
        return fallback[cat] || 'ricebowl';
    }

    function pickUniqueArtKey(name, cat, used) {
        const primary = pickArtKey(name, cat);
        if (!used || !used.has(primary)) {
            if (used) used.add(primary);
            return primary;
        }
        const poolMap = {
            breakfast: ['croissant', 'toast', 'coffee', 'dumpling', 'sweetSoup'],
            lunch: ['ricebowl', 'braised', 'ramen', 'salad', 'fish'],
            dinner: ['braised', 'seafood', 'fish', 'sweetSoup', 'dumpling'],
            supper: ['skewer', 'seafood', 'chicken', 'ramen', 'sweetSoup'],
            milktea: ['boba', 'fruitTea', 'coffee', 'sweetSoup', 'pancake'],
            dessert: ['cake', 'pancake', 'sweetSoup', 'fruitTea', 'coffee'],
            japanese: ['sushi', 'ramen', 'ricebowl', 'fish', 'chicken'],
            korean: ['tteok', 'chicken', 'ricebowl', 'ramen', 'dumpling'],
            western: ['steak', 'pasta', 'burger', 'salad', 'cake']
        };
        const pool = poolMap[cat] || Object.keys(ART_THEMES);
        const alt = pool.find(k => !used.has(k)) || Object.keys(ART_THEMES).find(k => !used.has(k)) || primary;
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
            date: t,
            claimed: true,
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
        const firstDish = store.items && store.items[0] ? store.items[0].name : store.name;
        return makeArt(pickArtKey(firstDish + store.name, store.category), true);
    }

    function getFallbackImage(mealCat) { return makeArt(pickArtKey('', mealCat), false); }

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
                items: (s.items || []).map(it => ({ ...it, img: makeArt(pickUniqueArtKey(it.name, s.category, used), false) }))
            };
        });

        const builtins = [];
        Object.keys(RAW_STORES).forEach(cat => {
            RAW_STORES[cat].forEach((row, idx) => {
                const id = `st_${cat}_${idx + 1}`;
                const used = new Set();
                const extras = (extraMap[id] || []).map(d => ({
                    ...d, sales: 30, img: makeArt(pickUniqueArtKey(d.name, cat, used), false)
                }));
                const baseItems = row[5].map((d, di) => ({
                    id: `${id}_d${di + 1}`, name: d[0], desc: d[1], price: d[2],
                    sales: 120 + (5 - di) * 37,
                    img: makeArt(pickUniqueArtKey(d[0], cat, used), false)
                }));
                builtins.push({
                    id, isCustom: false, category: cat, mealCat: cat, name: row[0], rating: row[1],
                    eta: row[2], fee: row[3], packFee: cat === 'milktea' ? 1 : 2,
                    promos: row[4].map(p => ({ min: p[0], off: p[1] })),
                    monthlySales: 480 + idx * 173, isFav: favs.has(id),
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