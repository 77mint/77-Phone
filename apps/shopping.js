/* apps/shopping.js ?v=2 - 购物应用单文件逻辑（60 件大牌精选、AI 搜品、收藏排序、余额管理与三态适配） */
(function () {
  'use strict';

  const KEYS = { goods: 'shopping_goods_v1', cart: 'shopping_cart_v1', orders: 'shopping_orders_v1', wallet: 'chat_wallet_balance_v1', favs: 'shopping_favs_v1' };
  const CATEGORIES = ['包袋', '美妆护肤', '香水', '珠宝腕表', '鞋服配饰', '数码影音', '家居出行'];
  const TABS = ['browse', 'cart', 'orders'];

  // 60 件内置大牌精选：[id, 品牌, 商品名, 价格, 分类, 店铺, 简介]
  const PRESET_RAW = [
    ['lx_01', 'CHANEL', 'Classic Flap 经典口盖包（黑金小号）', 78800, '包袋', 'CHANEL 精品店', '颗粒压花小牛皮配经典皮穿链与双 C 扣饰，经典耐看。'],
    ['lx_02', 'CHANEL', '22 Bag 软质小牛皮手袋（小号）', 45600, '包袋', 'CHANEL 精品店', '轻盈抽绳廓形配金属品牌字母吊牌，日常通勤随性出片。'],
    ['lx_03', 'Hermès', 'Mini Kelly II 二代手袋（奶昔白金扣）', 168000, '包袋', 'Hermès 专柜', '挺括掌纹皮革搭配细腻手工缝线，迷你尺寸精致典雅。'],
    ['lx_04', 'Hermès', 'Birkin 25 铂金包（大象灰银扣）', 185000, '包袋', 'Hermès 专柜', '经典大象灰配色搭配柔韧荔枝纹皮革，质感温润高级。'],
    ['lx_05', 'Hermès', 'Picotin 18 锁头菜篮子（金棕色）', 28900, '包袋', 'Hermès 专柜', '极简水桶廓形配标志性金属锁扣，轻便随手拎出氛围感。'],
    ['lx_06', 'Louis Vuitton', 'Speedy Bandoulière 20 老花手袋', 16200, '包袋', 'Louis Vuitton 官方店', '经典帆布配可拆卸宽肩带，复古圆筒包型实用百搭。'],
    ['lx_07', 'Dior', 'Lady Dior 戴妃包（三格柔雾粉）', 44500, '包袋', 'Dior 精品店', '经典藤格纹缝线配浅金色字母挂饰，优雅法式代表作。'],
    ['lx_08', 'CELINE', 'Triomphe 凯旋门肩背包（光面黑金）', 31500, '包袋', 'CELINE 精品店', '细腻光滑小牛皮配雕塑感凯旋门金属扣，利落极简。'],
    ['lx_09', 'Miu Miu', 'Wander 褶皱纳帕皮新月包', 19800, '包袋', 'Miu Miu 精品店', '标志性立体褶皱工艺搭配弧形包身，甜酷轻巧。'],
    ['lx_10', 'Bottega Veneta', 'Andiamo 小号编织手提包', 32500, '包袋', 'Bottega Veneta 官方店', '柔软小羊皮手工编织配金属绳结装饰，低调显质感。'],
    ['lx_11', 'LOEWE', 'Puzzle 小号几何拼接手袋', 26900, '包袋', 'LOEWE 精品店', '建筑感折纸切面设计，一包多背兼具艺术与实用性。'],
    ['lx_12', 'Goyard', 'Saint Louis PM 轻便托特包', 14800, '包袋', 'Goyard 精品店', '经典手绘感人字纹帆布，超轻大容量附带可拆小内袋。'],
    ['lx_13', 'LA MER', '精华面霜 60ml（经典修护款）', 3150, '美妆护肤', 'LA MER 官方旗舰店', '丰润乳霜质地深层滋养修护，适合干敏肌日常维稳。'],
    ['lx_14', 'HR 赫莲娜', '活颜修护晚霜 黑绷带 50ml', 3680, '美妆护肤', 'HR 赫莲娜专柜', '绵密丝绒霜感温和修护肌肤屏障，夜间密集焕亮。'],
    ['lx_15', 'La Prairie', '鱼子精华琼贵丰盈面霜 50ml', 4950, '美妆护肤', 'La Prairie 专柜', '奢润紧致配方提升肌肤饱满度，细腻柔滑易吸收。'],
    ['lx_16', 'CPB 肌肤之钥', '晶致赋活精华露 50ml', 1980, '美妆护肤', 'CPB 官方旗舰店', '水润轻透质地打开后续吸收通道，令肤质透亮细腻。'],
    ['lx_17', 'SK-II', '护肤精华露 神仙水 230ml', 1690, '美妆护肤', 'SK-II 官方旗舰店', '清透水感配方帮助平衡水油，持续焕现通透光泽。'],
    ['lx_18', 'Estée Lauder', '特润修护肌活精华露 小棕瓶 50ml', 950, '美妆护肤', 'Estée Lauder 官方店', '经典夜间修护精华，改善熬夜暗沉与干燥细纹。'],
    ['lx_19', 'YSL', '细管纯口红 小金条 #21 复古正红', 390, '美妆护肤', 'YSL 美妆专柜', '高级哑光丝绒妆效，显白气场正红一抹饱和。'],
    ['lx_20', 'CHANEL', '炫亮魅力丝绒唇膏 #58 枫叶红棕', 400, '美妆护肤', 'CHANEL 美妆专柜', '柔雾丝绒质地顺滑不拔干，秋冬氛围红棕色。'],
    ['lx_21', 'Dior', '烈艳蓝金唇膏 #999 经典丝绒', 400, '美妆护肤', 'Dior 美妆专柜', '标志性正红丝绒色号，显色饱满且持妆优雅。'],
    ['lx_22', 'Tom Ford', '幻魅四色眼影盘 #04 Honeymoon', 750, '美妆护肤', 'Tom Ford 美妆专柜', '细腻湿粉微闪红棕大地配色，层次柔和不飞粉。'],
    ['lx_23', 'Jo Malone', '鼠尾草与海盐古龙水 100ml', 1380, '香水', 'Jo Malone 专柜', '清新海风矿物感混合木质鼠尾草，干净松弛伪体香。'],
    ['lx_24', 'BYREDO', '无人区玫瑰淡香精 100ml', 2250, '香水', 'BYREDO 精品店', '清冷粉红胡椒与干燥玫瑰交织，克制清冽不甜腻。'],
    ['lx_25', 'LE LABO', 'Santal 33 檀香木淡香精 100ml', 2380, '香水', 'LE LABO 香氛实验室', '烟熏雪松、皮革与檀香交融，极具辨识度的中性木质调。'],
    ['lx_26', 'Dior', '旷野淡香氛 100ml', 1180, '香水', 'Dior 香氛专柜', '佛手柑与龙涎香碰撞出爽朗木质气息，留香持久。'],
    ['lx_27', 'CHANEL', 'N°5 五号香水 100ml', 1650, '香水', 'CHANEL 香氛专柜', '经典乙醛花香调搭配五月玫瑰与茉莉，温润优雅。'],
    ['lx_28', 'Maison Margiela', '慵懒周末淡香水 100ml', 1120, '香水', 'Maison Margiela 专柜', '白麝香与铃兰还原阳光晒过的洁净棉被气息。'],
    ['lx_29', 'CREED', '银色山泉淡香精 100ml', 2650, '香水', 'CREED 香氛精品店', '冷冽茶香与黑加仑交织，宛若清澈雪山泉水。'],
    ['lx_30', 'Penhaligon\'s', '兽首系列 狐狸淡香精 75ml', 2480, '香水', 'Penhaligon\'s 专柜', '柑橘与木质玫瑰碰撞精致金属狐狸瓶盖，收藏感十足。'],
    ['lx_31', 'Cartier', 'LOVE 经典款手镯（18K 玫瑰金）', 54500, '珠宝腕表', 'Cartier 精品店', '标志性螺钉印记与椭圆形贴腕设计，附专属螺丝刀。'],
    ['lx_32', 'Cartier', 'Juste un Clou 钉子戒指（18K 黄金）', 20800, '珠宝腕表', 'Cartier 精品店', '极简钉子绕指廓形，摩登利落适合叠戴。'],
    ['lx_33', 'Van Cleef & Arpels', 'Alhambra 四叶幸运五花手链（白贝母）', 38800, '珠宝腕表', '梵克雅宝专柜', '18K 黄金滚珠边镶嵌天然白贝母，温润灵动。'],
    ['lx_34', 'Bulgari', 'B.zero1 经典三环项链（18K 玫瑰金）', 26900, '珠宝腕表', 'Bulgari 精品店', '螺旋建筑感吊坠搭配细链，中性大方显锁骨线条。'],
    ['lx_35', 'Bulgari', 'Serpenti Viper 灵蛇手镯（18K 玫瑰金）', 51200, '珠宝腕表', 'Bulgari 精品店', '立体鳞片几何环绕手腕，柔韧贴合且气场十足。'],
    ['lx_36', 'Tiffany & Co.', 'T1 窄式半铺镶钻手镯（18K 黄金）', 52000, '珠宝腕表', 'Tiffany 精品店', '利落斜切 T 字线条点缀细钻，日常佩戴精致闪耀。'],
    ['lx_37', 'GRAFF', 'Butterfly 蝴蝶镶钻耳钉（18K 白金）', 64000, '珠宝腕表', 'GRAFF 珠宝沙龙', '马眼形与梨形切工美钻勾勒轻盈蝶翼，火彩耀眼。'],
    ['lx_38', 'CHAUMET', 'Joséphine 约瑟芬冠冕钻戒', 46800, '珠宝腕表', 'CHAUMET 精品店', '优雅 V 形鹭羽冠冕造型，修饰指型自带法式浪漫。'],
    ['lx_39', 'Rolex', '日志型 36 毫米腕表（钢与玫瑰金）', 108500, '珠宝腕表', 'Rolex 授权专柜', '三角坑纹表圈搭配纪念型五珠表带，经典耐看保值。'],
    ['lx_40', 'Patek Philippe', 'Nautilus 鹦鹉螺精钢腕表', 328000, '珠宝腕表', 'Patek Philippe 沙龙', '圆润八角形表壳配水平横纹蓝盘，殿堂级运动正装表。'],
    ['lx_41', 'Max Mara', '101801 经典双排扣羊绒大衣（驼色）', 32900, '鞋服配饰', 'Max Mara 精品店', '宽松落肩剪裁搭配细腻羊毛羊绒混纺，经久不衰。'],
    ['lx_42', 'Burberry', '经典羊绒格纹围巾（复古米色）', 4600, '鞋服配饰', 'Burberry 精品店', '苏格兰精纺纯羊绒配经典格纹与流苏，轻暖柔软。'],
    ['lx_43', 'Gentle Monster', '极简板材黑框墨镜（UV400）', 1990, '鞋服配饰', 'Gentle Monster 旗舰店', '利落微猫眼廓形修饰脸型，镜腿点缀金属标志。'],
    ['lx_44', 'Roger Vivier', 'Belle Vivier 漆皮方扣平底鞋', 6800, '鞋服配饰', 'Roger Vivier 精品店', '标志性微弧金属方扣配小方头楦型，优雅好穿。'],
    ['lx_45', 'Jimmy Choo', 'Romy 85 渐变细闪尖头高跟鞋', 6200, '鞋服配饰', 'Jimmy Choo 精品店', '精致香槟银渐变亮片配流畅尖头线条，晚宴焦点。'],
    ['lx_46', 'Chrome Hearts', 'CH Plus 925 纯银十字架戒指', 6200, '鞋服配饰', 'Chrome Hearts 买手店', '手工做旧浮雕银饰工艺，厚重质感极具暗黑街头格调。'],
    ['lx_47', 'Canada Goose', '远征系列派克羽绒服（经典黑）', 14800, '鞋服配饰', 'Canada Goose 旗舰店', '防风防泼水面料搭配高蓬松度鹅绒，严寒出行无忧。'],
    ['lx_48', 'Loro Piana', 'Summer Walk 麂皮乐福鞋（米灰）', 7900, '鞋服配饰', 'Loro Piana 精品店', '防泼水柔软麂皮搭配轻量白底，静奢松弛脚感。'],
    ['lx_49', 'Apple', 'iPhone 17 Pro Max 512GB（原色钛金属）', 11999, '数码影音', 'Apple 官方旗舰店', '轻量化钛金属机身配超视网膜 XDR 屏与专业影像系统。'],
    ['lx_50', 'Apple', 'MacBook Pro 14 英寸（M4 芯片 24G+1TB）', 15999, '数码影音', 'Apple 官方旗舰店', 'Liquid 视网膜 XDR 显示屏与长效续航，创作办公利器。'],
    ['lx_51', 'Apple', 'AirPods Max 无线头戴式耳机（星光色）', 3999, '数码影音', 'Apple 官方旗舰店', '阳极氧化铝耳罩搭配主动降噪与空间音频，佩戴舒适。'],
    ['lx_52', 'Leica', 'Q3 全画幅便携数码相机', 50800, '数码影音', 'Leica 徕卡官方店', '定焦 28mm f/1.7 大光圈镜头与德味色彩，随拍即大片。'],
    ['lx_53', 'Dyson', 'Airwrap 多功能美发棒礼盒装', 3999, '数码影音', 'Dyson 官方旗舰店', '康达气流智能控温塑形，减少热损伤轻松打造蓬松造型。'],
    ['lx_54', 'Bang & Olufsen', 'Beosound A5 便携无线蓝牙音箱', 10980, '数码影音', 'B&O 官方旗舰店', '北欧编织纹理配橡木提手，全景声场兼具家居美学。'],
    ['lx_55', 'Diptyque', 'Baies 浆果香经典香氛蜡烛 190g', 560, '家居出行', 'Diptyque 精品店', '清新黑加仑叶与保加利亚玫瑰香气，点亮居家仪式感。'],
    ['lx_56', 'Aesop', '赋活芳香手部清洁露 500ml', 330, '家居出行', 'Aesop 伊索专柜', '柑橘、迷迭香与雪松草本清香，温和洁净不紧绷。'],
    ['lx_57', 'Hermès', 'Avalon 经典 H 标羊毛羊绒盖毯', 15200, '家居出行', 'Hermès 家居馆', '柔软美利奴羊毛与羊绒提花织就，提升客厅质感。'],
    ['lx_58', 'Baccarat', 'Harmonie 水晶威士忌对杯', 3600, '家居出行', 'Baccarat 精品店', '标志性细密竖纹手工切割水晶，光影折射剔透典雅。'],
    ['lx_59', 'Smeg', '50 年代复古意式半自动咖啡机', 4299, '家居出行', 'Smeg 官方旗舰店', '奶油白圆润复古机身配 15Bar 萃取压力，居家咖啡角。'],
    ['lx_60', 'RIMOWA', 'Classic Cabin 铝镁合金登机箱', 11200, '家居出行', 'RIMOWA 精品店', '标志性沟槽铝壳配手工皮革提手，陪伴每一程远行。']
  ];

  // Lucide 风格圆角线性 SVG（含底栏 shopping-bag / shopping-cart / receipt-text）
  const SVG = {
    back: '<svg viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg>',
    close: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>',
    plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
    spark: '<svg viewBox="0 0 24 24"><path d="M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2z"/></svg>',
    wallet: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="18" height="13" rx="3"/><path d="M16 12h2"/></svg>',
    search: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
    down: '<svg class="sp-sort-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 9l6 6 6-6"/></svg>',
    heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20.5s-7.5-4.8-9.2-9.2A5.3 5.3 0 0 1 12 6.6a5.3 5.3 0 0 1 9.2 4.7c-1.7 4.4-9.2 9.2-9.2 9.2z"/></svg>',
    heartFill: '<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.6"><path d="M12 20.5s-7.5-4.8-9.2-9.2A5.3 5.3 0 0 1 12 6.6a5.3 5.3 0 0 1 9.2 4.7c-1.7 4.4-9.2 9.2-9.2 9.2z"/></svg>',
    check: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    minus: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 12h12"/></svg>',
    plusSm: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 6v12M6 12h12"/></svg>',
    edit: '<svg viewBox="0 0 24 24"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>',
    trash: '<svg viewBox="0 0 24 24"><path d="M4 7h16"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/><path d="M6 7l1 13a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-13"/></svg>',
    tabBag: '<svg viewBox="0 0 24 24"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>',
    tabCart: '<svg viewBox="0 0 24 24"><circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/></svg>',
    tabOrder: '<svg viewBox="0 0 24 24"><path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M14 8H8"/><path d="M16 12H8"/><path d="M13 16H8"/></svg>'
  };

  const state = { tab: 'browse', cat: '全部', sort: 'default', query: '', orderFilter: '全部', goods: [], cart: [], orders: [], favs: [], detailId: null, editId: null, pendingPay: null, aiLoading: false };
  let appEl, els = {}, toastTimer = null, mounted = false;

  const buildPresets = () => PRESET_RAW.map(r => ({ id: r[0], brand: r[1], name: r[2], price: r[3], category: r[4], shop: r[5], desc: r[6], image: '' }));
  const readJSON = (k, fb) => { try { const v = JSON.parse(localStorage.getItem(k)); return Array.isArray(fb) ? (Array.isArray(v) ? v : fb) : (v ?? fb); } catch (_) { return fb; } };
  const writeJSON = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} };
  const getWallet = () => { const n = Number(localStorage.getItem(KEYS.wallet)); return Number.isFinite(n) && n >= 0 ? n : 8888; };
  const setWallet = n => { const s = Math.max(0, Number(n) || 0); try { localStorage.setItem(KEYS.wallet, s.toFixed(2)); } catch (_) {} return s; };
  const fmtMoney = n => { const v = Number(n) || 0; const i = Math.abs(v - Math.round(v)) < 0.005; return '¥' + v.toLocaleString('zh-CN', { minimumFractionDigits: i ? 0 : 2, maximumFractionDigits: 2 }); };
  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const toneOf = s => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h % 6; };
  const normGood = g => ({
    id: g.id || ('sp_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6)),
    brand: String(g.brand || g.shop || '精品严选').trim(),
    name: String(g.name || '未命名商品').trim(),
    price: Math.max(0.01, Number(g.price) || 99),
    category: CATEGORIES.includes(g.category) ? g.category : '包袋',
    shop: String(g.shop || g.brand || '官方旗舰店').trim(),
    desc: String(g.desc || '').trim(),
    image: String(g.image || '').trim()
  });

  function coverHTML(g) {
    if (g.image && /^https?:\/\/|^data:image\//i.test(g.image)) return `<img src="${esc(g.image)}" alt="" loading="lazy">`;
    const brand = g.brand || g.shop || 'LUXURY';
    return `<div class="sp-lux-cover" data-tone="${toneOf(brand + g.id)}"><div class="sp-lux-brand">${esc(brand)}</div><div class="sp-lux-cat">${esc(g.category || '精选')}</div></div>`;
  }

  function bindPress(root) {
    let activeEl = null, sx = 0, sy = 0, timer = null;
    const clear = () => { if (!activeEl) return; const el = activeEl; activeEl = null; clearTimeout(timer); timer = setTimeout(() => el.classList.remove('is-pressed'), 90); };
    root.addEventListener('touchstart', e => {
      const target = e.target.closest('button, .sp-card');
      if (!target || target.disabled) return;
      if (activeEl) activeEl.classList.remove('is-pressed');
      activeEl = target; sx = e.touches[0].clientX; sy = e.touches[0].clientY;
      target.classList.add('is-pressed');
    }, { passive: true });
    root.addEventListener('touchmove', e => {
      if (activeEl && (Math.abs(e.touches[0].clientX - sx) > 10 || Math.abs(e.touches[0].clientY - sy) > 10)) {
        activeEl.classList.remove('is-pressed'); activeEl = null;
      }
    }, { passive: true });
    root.addEventListener('touchend', clear, { passive: true });
    root.addEventListener('touchcancel', clear, { passive: true });
  }

  function loadAll() {
    const raw = readJSON(KEYS.goods, null);
    if (!raw || !raw.length) { state.goods = buildPresets(); writeJSON(KEYS.goods, state.goods); }
    else state.goods = raw.map(normGood);
    state.cart = readJSON(KEYS.cart, []);
    state.orders = readJSON(KEYS.orders, []);
    state.favs = readJSON(KEYS.favs, []);
  }

  function showToast(msg) {
    if (!els.toast) return;
    els.toast.textContent = msg;
    els.toast.classList.add('is-open');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.toast.classList.remove('is-open'), 2000);
  }

  function closeShopping() {
    if (typeof window.closeApp === 'function') return window.closeApp();
    if (typeof window.goHome === 'function') return window.goHome();
    if (appEl) appEl.className = 'app-screen';
    const home = document.getElementById('home');
    if (home) home.style.display = '';
  }

  function updateHeader() {
    const titles = { browse: '精品购物', cart: '购物车', orders: '我的订单' };
    els.title.textContent = titles[state.tab] || '精品购物';
    els.walletText.textContent = fmtMoney(getWallet());
    els.toolbar.classList.toggle('is-hidden', state.tab !== 'browse');
    els.tabInd.style.transform = `translateX(${Math.max(0, TABS.indexOf(state.tab)) * 100}%)`;
    els.tabBtns.forEach(b => b.classList.toggle('is-active', b.dataset.tab === state.tab));
    const count = state.cart.reduce((s, it) => s + (Number(it.qty) || 0), 0);
    els.cartBadge.textContent = count > 99 ? '99+' : String(count);
    els.cartBadge.classList.toggle('is-hidden', count <= 0);
  }

  function renderCats() {
    els.cats.innerHTML = ['全部', '收藏', ...CATEGORIES].map(c =>
      `<button type="button" class="sp-cat-pill${state.cat === c ? ' is-active' : ''}" data-cat="${esc(c)}">${esc(c)}</button>`
    ).join('');
  }

  function renderBrowse() {
    els.checkoutBar.classList.remove('is-open');
    els.scroll.classList.remove('has-cart-bar');
    const q = state.query.trim().toLowerCase();
    let list = state.goods.filter(g => {
      if (state.cat === '收藏' && !state.favs.includes(g.id)) return false;
      if (state.cat !== '全部' && state.cat !== '收藏' && g.category !== state.cat) return false;
      return !q || `${g.brand} ${g.name} ${g.shop} ${g.category} ${g.desc}`.toLowerCase().includes(q);
    });
    if (state.sort === 'asc') list = list.slice().sort((a, b) => a.price - b.price);
    if (state.sort === 'desc') list = list.slice().sort((a, b) => b.price - a.price);

    if (!list.length) {
      const fav = state.cat === '收藏';
      els.scroll.innerHTML = `<div class="sp-empty-card"><div class="sp-empty-icon">${fav ? SVG.heart : SVG.tabBag}</div><div class="sp-empty-title">${fav ? '暂无收藏商品' : '暂无匹配商品'}</div><div class="sp-empty-sub">${fav ? '点击商品卡片右上角即可加入心愿单' : '可更换关键词、点击 AI 搜品或补全内置大牌'}</div>${fav ? '' : '<button type="button" class="sp-empty-btn" data-act="restore-presets">补全内置精选</button>'}</div>`;
      return;
    }
    els.scroll.innerHTML = '<div class="sp-grid">' + list.map(g => {
      const isFav = state.favs.includes(g.id);
      return `<div class="sp-card" data-open-id="${esc(g.id)}"><div class="sp-card-cover">${coverHTML(g)}<button type="button" class="sp-card-fav${isFav ? ' is-fav' : ''}" data-fav-id="${esc(g.id)}" aria-label="收藏">${isFav ? SVG.heartFill : SVG.heart}</button></div><div class="sp-card-body"><div class="sp-card-brand">${esc(g.brand)}</div><div class="sp-card-title">${esc(g.name)}</div><div class="sp-card-price">${fmtMoney(g.price)}</div></div></div>`;
    }).join('') + '</div>';
  }

  function renderCart() {
    if (!state.cart.length) {
      els.checkoutBar.classList.remove('is-open');
      els.scroll.classList.remove('has-cart-bar');
      els.scroll.innerHTML = `<div class="sp-empty-card"><div class="sp-empty-icon">${SVG.tabCart}</div><div class="sp-empty-title">购物车为空</div><div class="sp-empty-sub">前往逛逛挑选心仪的大牌单品</div><button type="button" class="sp-empty-btn" data-act="go-browse">去逛逛</button></div>`;
      return;
    }
    const allCk = state.cart.every(it => it.checked !== false);
    const ckItems = state.cart.filter(it => it.checked !== false);
    const total = ckItems.reduce((s, it) => s + (Number(it.price) || 0) * (Number(it.qty) || 1), 0);
    const qtySum = ckItems.reduce((s, it) => s + (Number(it.qty) || 1), 0);

    els.scroll.classList.add('has-cart-bar');
    els.scroll.innerHTML = `<div class="sp-cart-head"><button type="button" class="sp-check-all" data-act="toggle-all"><span class="sp-checkbox${allCk ? ' is-checked' : ''}">${allCk ? SVG.check : ''}</span><span>全选（${state.cart.length}）</span></button>${ckItems.length ? '<button type="button" class="sp-text-danger" data-act="clear-checked">删除所选</button>' : ''}</div><div class="sp-cart-list">` +
      state.cart.map((it, i) => {
        const ck = it.checked !== false;
        return `<div class="sp-cart-item"><button type="button" class="sp-checkbox${ck ? ' is-checked' : ''}" data-cart-toggle="${i}" aria-label="勾选">${ck ? SVG.check : ''}</button><div class="sp-cart-info"><div class="sp-cart-name">${esc(it.name)}</div><div class="sp-cart-shop">${esc(it.shop || '精品严选')}</div><div class="sp-cart-bottom"><div class="sp-cart-price">${fmtMoney(it.price)}</div><div class="sp-stepper"><button type="button" class="sp-step-btn" data-cart-dec="${i}" aria-label="减少">${SVG.minus}</button><span class="sp-step-num">${Number(it.qty) || 1}</span><button type="button" class="sp-step-btn" data-cart-inc="${i}" aria-label="增加">${SVG.plusSm}</button></div></div></div></div>`;
      }).join('') + '</div>';

    els.checkoutTotal.textContent = fmtMoney(total);
    els.checkoutLabel.textContent = `已选 ${qtySum} 件 · 余额 ${fmtMoney(getWallet())}`;
    els.payBtn.disabled = ckItems.length === 0;
    els.checkoutBar.classList.add('is-open');
  }

  function renderOrders() {
    els.checkoutBar.classList.remove('is-open');
    els.scroll.classList.remove('has-cart-bar');
    const filterHtml = '<div class="sp-order-tabs">' + ['全部', '配送中', '已完成'].map(st =>
      `<button type="button" class="sp-cat-pill${state.orderFilter === st ? ' is-active' : ''}" data-order-filter="${st}">${st}</button>`
    ).join('') + '</div>';
    const list = state.orders.filter(o => state.orderFilter === '全部' || o.status === state.orderFilter);
    if (!list.length) {
      els.scroll.innerHTML = filterHtml + `<div class="sp-empty-card"><div class="sp-empty-icon">${SVG.tabOrder}</div><div class="sp-empty-title">暂无订单记录</div><div class="sp-empty-sub">结算后的商品订单将展示在此处</div></div>`;
      return;
    }
    els.scroll.innerHTML = filterHtml + '<div class="sp-order-list">' + list.map(o => {
      const done = o.status === '已完成';
      const rows = (o.items || []).map(it => `<div class="sp-order-row"><span class="sp-order-row-name">${esc(it.name)}</span><span class="sp-order-row-meta">${fmtMoney(it.price)} × ${it.qty || 1}</span></div>`).join('');
      return `<div class="sp-order-card"><div class="sp-order-top"><span class="sp-order-time">${esc(o.createdAt || '')}</span><span class="sp-order-status">${esc(o.status || '配送中')}</span></div>${o.note ? `<div class="sp-order-note">备注：${esc(o.note)}</div>` : ''}<div class="sp-order-items">${rows}</div><div class="sp-order-foot"><div class="sp-order-total">实付 ${fmtMoney(o.total)}</div><div class="sp-order-btns"><button type="button" class="sp-mini-btn" data-rebuy-id="${esc(o.id)}">再次购买</button>${done ? '' : `<button type="button" class="sp-mini-btn is-primary" data-confirm-id="${esc(o.id)}">确认收货</button>`}<button type="button" class="sp-mini-btn is-danger" data-del-order="${esc(o.id)}">删除</button></div></div></div>`;
    }).join('') + '</div>';
  }

  function renderMain() {
    updateHeader();
    if (state.tab === 'browse') renderBrowse();
    else if (state.tab === 'cart') renderCart();
    else renderOrders();
  }

  function addToCart(good) {
    const exist = state.cart.find(it => it.goodId === good.id);
    if (exist) { exist.qty = (Number(exist.qty) || 1) + 1; exist.checked = true; }
    else state.cart.unshift({ goodId: good.id, name: `${good.brand} ${good.name}`.trim(), shop: good.shop || good.brand, price: Number(good.price) || 0, qty: 1, checked: true });
    writeJSON(KEYS.cart, state.cart);
    updateHeader();
    showToast('已加入购物车');
  }

  function openDetail(id) {
    const g = state.goods.find(x => x.id === id);
    if (!g) return;
    state.detailId = g.id;
    const isFav = state.favs.includes(g.id);
    els.detailFav.innerHTML = isFav ? SVG.heartFill : SVG.heart;
    els.detailFav.style.color = isFav ? 'var(--sp-fav)' : '';
    els.detailBody.innerHTML = `<div class="sp-detail-cover">${coverHTML(g)}</div><div class="sp-detail-card"><div class="sp-detail-price-row"><div class="sp-detail-price">${fmtMoney(g.price)}</div><span class="sp-detail-cat">${esc(g.category)}</span></div><div class="sp-detail-name">${esc(g.brand)} · ${esc(g.name)}</div><div class="sp-detail-shop">${esc(g.shop)}</div><div class="sp-detail-desc">${esc(g.desc || '暂无商品详情介绍。')}</div></div>`;
    els.detailScroll.scrollTop = 0;
    els.detail.classList.add('is-open');
  }

  function openModal(title, body, foot) {
    els.modalTitle.textContent = title;
    els.modalBody.innerHTML = body;
    els.modalFoot.innerHTML = foot;
    els.modalMask.classList.add('is-open');
    els.modalMask.scrollTop = 0;
  }

  function closeModal() {
    els.modalMask.classList.remove('is-open', 'is-kbd-open');
    els.modalMask.style.height = '';
    state.editId = null;
    state.pendingPay = null;
  }

  function openGoodModal(good) {
    const isEdit = Boolean(good);
    state.editId = isEdit ? good.id : null;
    const curCat = isEdit ? good.category : (CATEGORIES.includes(state.cat) ? state.cat : CATEGORIES[0]);
    const opts = CATEGORIES.map(c => `<option value="${esc(c)}"${c === curCat ? ' selected' : ''}>${esc(c)}</option>`).join('');
    const attr = 'autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"';
    openModal(isEdit ? '编辑商品' : '上架商品',
      `<div class="sp-field"><label class="sp-label">商品名称</label><input id="spFName" class="sp-input" type="text" placeholder="请输入商品名称" value="${esc(isEdit ? good.name : '')}" ${attr}></div>` +
      `<div class="sp-field-row"><div class="sp-field"><label class="sp-label">品牌</label><input id="spFBrand" class="sp-input" type="text" placeholder="如 CHANEL" value="${esc(isEdit ? good.brand : '')}" ${attr}></div><div class="sp-field"><label class="sp-label">价格（元）</label><input id="spFPrice" class="sp-input" type="number" step="0.01" min="0.01" placeholder="0.00" value="${esc(isEdit ? good.price : '')}" autocomplete="off"></div></div>` +
      `<div class="sp-field-row"><div class="sp-field"><label class="sp-label">分类</label><select id="spFCat" class="sp-select">${opts}</select></div><div class="sp-field"><label class="sp-label">店铺名称</label><input id="spFShop" class="sp-input" type="text" placeholder="官方旗舰店" value="${esc(isEdit ? good.shop : '')}" ${attr}></div></div>` +
      `<div class="sp-field"><label class="sp-label">封面图片链接（选填）</label><input id="spFImg" class="sp-input" type="url" placeholder="https://..." value="${esc(isEdit ? good.image : '')}" ${attr}></div>` +
      `<div class="sp-field"><label class="sp-label">商品简介</label><textarea id="spFDesc" class="sp-textarea" placeholder="请输入材质、规格或亮点描述" ${attr}>${esc(isEdit ? good.desc : '')}</textarea></div>`,
      `<button type="button" class="sp-btn-sec" data-act="close-modal">取消</button><button type="button" class="sp-btn-pri" data-act="save-good">${isEdit ? '保存修改' : '确认上架'}</button>`
    );
  }

  function openWalletModal() {
    const cur = getWallet();
    openModal('钱包余额',
      `<div class="sp-summary-box"><div class="sp-summary-line"><span>当前可用余额</span><strong>${fmtMoney(cur)}</strong></div><div class="sp-summary-line"><span>同步状态</span><strong>与聊天钱包实时互通</strong></div></div>` +
      '<div class="sp-quick-row"><button type="button" class="sp-quick-chip" data-add-money="5000">+¥5,000</button><button type="button" class="sp-quick-chip" data-add-money="20000">+¥20,000</button><button type="button" class="sp-quick-chip" data-add-money="100000">+¥100,000</button></div>' +
      `<div class="sp-field"><label class="sp-label">自定义设置余额（元）</label><input id="spWInput" class="sp-input" type="number" step="0.01" min="0" value="${cur.toFixed(2)}" autocomplete="off"></div>`,
      '<button type="button" class="sp-btn-sec" data-act="close-modal">取消</button><button type="button" class="sp-btn-pri" data-act="save-wallet">确认更新</button>'
    );
  }

  function openPayModal(items, fromCart) {
    const total = items.reduce((s, it) => s + (Number(it.price) || 0) * (Number(it.qty) || 1), 0);
    const qty = items.reduce((s, i) => s + (i.qty || 1), 0);
    state.pendingPay = { items, total, fromCart };
    openModal('确认结算',
      `<div class="sp-summary-box"><div class="sp-summary-line"><span>商品数量</span><strong>${qty} 件</strong></div><div class="sp-summary-line"><span>应付金额</span><strong>${fmtMoney(total)}</strong></div><div class="sp-summary-line"><span>钱包余额</span><strong>${fmtMoney(getWallet())}</strong></div></div>` +
      '<div class="sp-field"><label class="sp-label">订单备注 / 赠礼对象（选填）</label><input id="spPayNote" class="sp-input" type="text" placeholder="例如：自用 / 生日礼盒包装" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"></div>',
      '<button type="button" class="sp-btn-sec" data-act="close-modal">取消</button><button type="button" class="sp-btn-pri" data-act="confirm-pay">确认支付</button>'
    );
  }

  function restorePresets() {
    const map = Object.create(null);
    state.goods.forEach(g => { map[g.id] = true; });
    const missing = buildPresets().filter(g => !map[g.id]);
    if (!missing.length) return showToast('内置精选已完整');
    state.goods = state.goods.concat(missing);
    writeJSON(KEYS.goods, state.goods);
    renderMain();
    showToast(`已补全 ${missing.length} 件内置精选`);
  }

  async function aiGenerateGoods() {
    if (state.aiLoading) return;
    if (!window.PhoneAPI || typeof window.PhoneAPI.getConfig !== 'function') return showToast('请先在 API 配置中设置语言模型');
    const llmCfg = window.PhoneAPI.getConfig('llm') || {};
    const slot = llmCfg.primary || llmCfg;
    const baseUrl = String(slot.url || slot.baseUrl || slot.endpoint || '').trim().replace(/\/+$/, '');
    const apiKey = String(slot.key || slot.apiKey || '').trim();
    const model = String(slot.model || '').trim();
    if (!baseUrl || !apiKey || !model) return showToast('请先完善 LLM 接口与密钥配置');

    const kw = state.query.trim();
    const targetCat = CATEGORIES.includes(state.cat) ? state.cat : '包袋';
    const userPrompt = kw ? `请围绕关键词「${kw}」推荐 4 件高品质知名品牌商品。` : `请围绕分类「${targetCat}」推荐 4 件知名大牌或设计师品牌新品。`;
    const endpoint = /\/chat\/completions$/i.test(baseUrl) ? baseUrl : (/\/v1$/i.test(baseUrl) ? baseUrl + '/chat/completions' : baseUrl + '/v1/chat/completions');

    state.aiLoading = true;
    els.aiBtn.classList.add('is-loading');
    els.aiBtn.textContent = '搜索中';
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + apiKey },
        body: JSON.stringify({
          model,
          temperature: Number.isFinite(Number(slot.temperature)) ? Number(slot.temperature) : 0.8,
          messages: [
            { role: 'system', content: `你是奢侈品与精品买手助手。仅返回纯 JSON 数组（不要 Markdown 代码块），含 4 个对象，字段为：brand, name, price(数字), category(仅限：${CATEGORIES.join('/')}), shop, desc(一句简介)。` },
            { role: 'user', content: userPrompt }
          ]
        })
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      const text = data.choices?.[0]?.message?.content || '';
      const arr = JSON.parse((text.match(/\[[\s\S]*\]/) || [text])[0]);
      if (!Array.isArray(arr) || !arr.length) throw new Error('返回结果为空');
      const created = arr.slice(0, 4).map(it => normGood({ brand: it.brand || it.shop, name: it.name, price: it.price, category: CATEGORIES.includes(it.category) ? it.category : targetCat, shop: it.shop || `${it.brand || '品牌'} 精品店`, desc: it.desc }));
      state.goods = created.concat(state.goods);
      writeJSON(KEYS.goods, state.goods);
      window.PhoneAPI.addLog?.({ module: 'SHOPPING', source: `AI 搜品（${model}）`, ok: true, rawError: '' });
      renderBrowse();
      els.scroll.scrollTop = 0;
      showToast(`已上新 ${created.length} 件精选商品`);
    } catch (err) {
      window.PhoneAPI.addLog?.({ module: 'SHOPPING', source: `AI 搜品（${model}）`, ok: false, rawError: String(err?.message || err) });
      showToast('AI 搜品失败，请检查接口配置');
    } finally {
      state.aiLoading = false;
      els.aiBtn.classList.remove('is-loading');
      els.aiBtn.textContent = 'AI 搜品';
    }
  }

  function handleClick(e) {
    if (e.target === els.modalMask) return closeModal();
    const btn = e.target.closest('button, .sp-card');
    if (!btn) return;
    const { id, dataset } = btn;
    const root = els.root;

    if (id === 'spBackBtn') return closeShopping();
    if (id === 'spWalletBtn') return openWalletModal();
    if (id === 'spRestoreBtn') return restorePresets();
    if (id === 'spAddBtn') return openGoodModal(null);
    if (id === 'spAiBtn') return aiGenerateGoods();
    if (id === 'spDetailBack') { state.detailId = null; els.detail.classList.remove('is-open'); return; }
    if (dataset.tab) { state.tab = dataset.tab; els.scroll.scrollTop = 0; return renderMain(); }
    if (dataset.cat) { state.cat = dataset.cat; renderCats(); els.scroll.scrollTop = 0; return renderBrowse(); }
    if (dataset.favId) {
      e.stopPropagation();
      const i = state.favs.indexOf(dataset.favId);
      if (i >= 0) { state.favs.splice(i, 1); showToast('已取消收藏'); } else { state.favs.unshift(dataset.favId); showToast('已加入收藏'); }
      writeJSON(KEYS.favs, state.favs);
      return renderBrowse();
    }
    if (dataset.openId) return openDetail(dataset.openId);

    if (id === 'spDetailFav' && state.detailId) {
      const i = state.favs.indexOf(state.detailId);
      if (i >= 0) { state.favs.splice(i, 1); showToast('已取消收藏'); } else { state.favs.unshift(state.detailId); showToast('已加入收藏'); }
      writeJSON(KEYS.favs, state.favs);
      openDetail(state.detailId);
      if (state.tab === 'browse') renderBrowse();
      return;
    }
    if (id === 'spDetailEdit' && state.detailId) { const g = state.goods.find(x => x.id === state.detailId); if (g) openGoodModal(g); return; }
    if (id === 'spDetailDel' && state.detailId) {
      state.goods = state.goods.filter(x => x.id !== state.detailId);
      state.favs = state.favs.filter(x => x !== state.detailId);
      writeJSON(KEYS.goods, state.goods); writeJSON(KEYS.favs, state.favs);
      state.detailId = null; els.detail.classList.remove('is-open');
      renderMain(); return showToast('已删除商品');
    }
    if (id === 'spDetailCart' && state.detailId) { const g = state.goods.find(x => x.id === state.detailId); if (g) addToCart(g); return; }
    if (id === 'spDetailBuy' && state.detailId) { const g = state.goods.find(x => x.id === state.detailId); if (g) openPayModal([{ name: `${g.brand} ${g.name}`, price: g.price, qty: 1 }], false); return; }

    if (dataset.cartToggle != null) { const it = state.cart[+dataset.cartToggle]; if (it) { it.checked = it.checked === false; writeJSON(KEYS.cart, state.cart); renderCart(); } return; }
    if (dataset.cartInc != null) { const it = state.cart[+dataset.cartInc]; if (it) { it.qty = (Number(it.qty) || 1) + 1; writeJSON(KEYS.cart, state.cart); updateHeader(); renderCart(); } return; }
    if (dataset.cartDec != null) {
      const i = +dataset.cartDec, it = state.cart[i];
      if (!it) return;
      if ((Number(it.qty) || 1) <= 1) { state.cart.splice(i, 1); showToast('已移出购物车'); } else it.qty = Number(it.qty) - 1;
      writeJSON(KEYS.cart, state.cart); updateHeader(); return renderCart();
    }
    if (id === 'spPayBtn') { const items = state.cart.filter(it => it.checked !== false); if (items.length) openPayModal(items, true); return; }
    if (dataset.orderFilter) { state.orderFilter = dataset.orderFilter; return renderOrders(); }
    if (dataset.confirmId) { const o = state.orders.find(x => x.id === dataset.confirmId); if (o) { o.status = '已完成'; writeJSON(KEYS.orders, state.orders); renderOrders(); showToast('已确认收货'); } return; }
    if (dataset.delOrder) { state.orders = state.orders.filter(x => x.id !== dataset.delOrder); writeJSON(KEYS.orders, state.orders); renderOrders(); return showToast('已删除订单'); }
    if (dataset.rebuyId) {
      const o = state.orders.find(x => x.id === dataset.rebuyId);
      if (o && Array.isArray(o.items)) {
        o.items.forEach(it => state.cart.unshift({ goodId: 'rb_' + Date.now() + Math.random().toString(36).slice(2, 5), name: it.name, shop: '精品严选', price: it.price, qty: it.qty || 1, checked: true }));
        writeJSON(KEYS.cart, state.cart); updateHeader(); showToast('已重新加入购物车');
      }
      return;
    }
    if (dataset.addMoney) { const inp = root.querySelector('#spWInput'); if (inp) inp.value = (Math.max(0, Number(inp.value) || 0) + Number(dataset.addMoney)).toFixed(2); return; }

    const act = dataset.act;
    if (act === 'close-modal') return closeModal();
    if (act === 'restore-presets') return restorePresets();
    if (act === 'go-browse') { state.tab = 'browse'; return renderMain(); }
    if (act === 'toggle-all') { const all = state.cart.every(it => it.checked !== false); state.cart.forEach(it => { it.checked = !all; }); writeJSON(KEYS.cart, state.cart); return renderCart(); }
    if (act === 'clear-checked') { state.cart = state.cart.filter(it => it.checked === false); writeJSON(KEYS.cart, state.cart); updateHeader(); renderCart(); return showToast('已清除所选商品'); }
    if (act === 'save-wallet') {
      const val = Number(root.querySelector('#spWInput')?.value);
      if (!Number.isFinite(val) || val < 0) return showToast('请输入有效金额');
      setWallet(val); closeModal(); renderMain(); return showToast('余额已更新');
    }
    if (act === 'save-good') {
      const name = (root.querySelector('#spFName').value || '').trim();
      const brand = (root.querySelector('#spFBrand').value || '').trim() || '精品严选';
      const price = Number(root.querySelector('#spFPrice').value);
      const category = root.querySelector('#spFCat').value || '包袋';
      const shop = (root.querySelector('#spFShop').value || '').trim() || `${brand} 精品店`;
      const image = (root.querySelector('#spFImg').value || '').trim();
      const desc = (root.querySelector('#spFDesc').value || '').trim();
      if (!name) return showToast('请填写商品名称');
      if (!Number.isFinite(price) || price <= 0) return showToast('请填写有效价格');
      if (state.editId) {
        const g = state.goods.find(x => x.id === state.editId);
        if (g) Object.assign(g, { name, brand, price, category, shop, image, desc });
        writeJSON(KEYS.goods, state.goods);
        const curId = state.editId; closeModal();
        if (state.detailId === curId) openDetail(curId);
        renderMain(); return showToast('商品已更新');
      }
      state.goods.unshift(normGood({ name, brand, price, category, shop, image, desc }));
      writeJSON(KEYS.goods, state.goods); closeModal(); state.tab = 'browse'; renderMain(); els.scroll.scrollTop = 0;
      return showToast('商品已上架');
    }
    if (act === 'confirm-pay' && state.pendingPay) {
      const pay = state.pendingPay, bal = getWallet();
      if (bal < pay.total) return showToast('余额不足，请先点击顶部余额充值');
      const note = (root.querySelector('#spPayNote').value || '').trim();
      setWallet(bal - pay.total);
      const d = new Date(), p = n => String(n).padStart(2, '0');
      state.orders.unshift({ id: 'ord_' + Date.now(), createdAt: `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`, total: Number(pay.total.toFixed(2)), status: '配送中', note, items: pay.items.map(it => ({ name: it.name, price: Number(it.price) || 0, qty: Number(it.qty) || 1 })) });
      writeJSON(KEYS.orders, state.orders);
      if (pay.fromCart) { state.cart = state.cart.filter(it => it.checked === false); writeJSON(KEYS.cart, state.cart); }
      closeModal(); state.detailId = null; els.detail.classList.remove('is-open'); state.tab = 'orders'; renderMain(); els.scroll.scrollTop = 0;
      return showToast('支付成功，订单已生成');
    }
  }

  function mount() {
    appEl = document.getElementById('app-shopping');
    if (!appEl || mounted) return;
    mounted = true;
    appEl.innerHTML =
      `<div class="sp-app">` +
        `<header class="sp-header"><div class="sp-header-left"><button type="button" class="mu-back-sm" id="spBackBtn" data-close-app aria-label="返回">${SVG.back}</button><h1 class="sp-title" id="spTitle">精品购物</h1></div><div class="sp-header-actions"><button type="button" class="sp-wallet-pill" id="spWalletBtn" aria-label="钱包余额">${SVG.wallet}<span id="spWalletText">¥0</span></button><button type="button" class="sp-icon-btn" id="spRestoreBtn" aria-label="补全精选" title="补全精选">${SVG.spark}</button><button type="button" class="sp-icon-btn" id="spAddBtn" aria-label="上架商品" title="上架商品">${SVG.plus}</button></div></header>` +
        `<div class="sp-toolbar" id="spToolbar"><div class="sp-search-row"><div class="sp-search-box"><span class="sp-search-icon">${SVG.search}</span><input id="spSearchInput" class="sp-search-input" type="search" placeholder="搜索品牌或商品" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"><button type="button" class="sp-ai-btn" id="spAiBtn">AI 搜品</button></div><div class="sp-sort-wrap"><select id="spSortSelect" class="sp-sort-select" aria-label="排序"><option value="default">综合</option><option value="asc">低价</option><option value="desc">高价</option></select>${SVG.down}</div></div><div class="sp-cats" id="spCats"></div></div>` +
        `<main class="sp-scroll" id="spScroll"></main>` +
        `<div class="sp-checkout-bar" id="spCheckoutBar"><div class="sp-checkout-meta"><div class="sp-checkout-label" id="spCheckoutLabel"></div><div class="sp-checkout-total" id="spCheckoutTotal">¥0</div></div><button type="button" class="sp-pay-btn" id="spPayBtn">结算</button></div>` +
        `<nav class="sp-tabbar lg-bottom-bar" id="spTabbar"><div class="sp-tab-ind" id="spTabInd"></div><button type="button" class="sp-tab-btn is-active" data-tab="browse">${SVG.tabBag}<span>逛逛</span></button><button type="button" class="sp-tab-btn" data-tab="cart">${SVG.tabCart}<span>购物车</span><em class="sp-badge is-hidden" id="spCartBadge">0</em></button><button type="button" class="sp-tab-btn" data-tab="orders">${SVG.tabOrder}<span>订单</span></button></nav>` +
        `<section class="sp-detail" id="spDetail"><header class="sp-header"><div class="sp-header-left"><button type="button" class="mu-back-sm" id="spDetailBack" aria-label="返回">${SVG.back}</button><h2 class="sp-title">商品详情</h2></div><div class="sp-header-actions"><button type="button" class="sp-icon-btn" id="spDetailFav" aria-label="收藏">${SVG.heart}</button><button type="button" class="sp-icon-btn" id="spDetailEdit" aria-label="编辑">${SVG.edit}</button><button type="button" class="sp-icon-btn" id="spDetailDel" aria-label="删除">${SVG.trash}</button></div></header><div class="sp-detail-scroll" id="spDetailScroll"><div id="spDetailBody"></div></div><div class="sp-detail-foot"><button type="button" class="sp-btn-sec" id="spDetailCart">加入购物车</button><button type="button" class="sp-btn-pri" id="spDetailBuy">立即购买</button></div></section>` +
        `<div class="sp-modal-mask" id="spModalMask"><div class="sp-modal" id="spModal"><div class="sp-modal-head"><h3 class="sp-modal-title" id="spModalTitle"></h3><button type="button" class="sp-close-btn" data-act="close-modal" aria-label="关闭">${SVG.close}</button></div><div id="spModalBody"></div><div class="sp-modal-foot" id="spModalFoot"></div></div></div>` +
        `<div class="sp-toast" id="spToast"></div>` +
      `</div>`;

    const root = appEl.querySelector('.sp-app');
    const $ = id => root.querySelector('#' + id);
    els = { root, title: $('spTitle'), walletText: $('spWalletText'), toolbar: $('spToolbar'), searchInput: $('spSearchInput'), aiBtn: $('spAiBtn'), sortSelect: $('spSortSelect'), cats: $('spCats'), scroll: $('spScroll'), checkoutBar: $('spCheckoutBar'), checkoutLabel: $('spCheckoutLabel'), checkoutTotal: $('spCheckoutTotal'), payBtn: $('spPayBtn'), tabInd: $('spTabInd'), tabBtns: Array.from(root.querySelectorAll('.sp-tab-btn')), cartBadge: $('spCartBadge'), detail: $('spDetail'), detailScroll: $('spDetailScroll'), detailBody: $('spDetailBody'), detailFav: $('spDetailFav'), modalMask: $('spModalMask'), modalTitle: $('spModalTitle'), modalBody: $('spModalBody'), modalFoot: $('spModalFoot'), toast: $('spToast') };

    bindPress(root);
    if (window.visualViewport) {
      const syncKbd = () => {
        const open = (window.innerHeight - window.visualViewport.height) > 120;
        if (els.modalMask.classList.contains('is-open')) {
          els.modalMask.classList.toggle('is-kbd-open', open);
          els.modalMask.style.height = open ? `${window.visualViewport.height}px` : '';
        }
      };
      window.visualViewport.addEventListener('resize', syncKbd);
      window.visualViewport.addEventListener('scroll', syncKbd);
    }

    els.searchInput.addEventListener('input', () => { state.query = els.searchInput.value; if (state.tab === 'browse') renderBrowse(); });
    els.searchInput.addEventListener('keydown', e => { if (e.key === 'Enter') els.searchInput.blur(); });
    els.sortSelect.addEventListener('change', () => { state.sort = els.sortSelect.value; if (state.tab === 'browse') renderBrowse(); });
    root.addEventListener('click', handleClick);

    new MutationObserver(() => {
      if (appEl.classList.contains('open') || appEl.className !== 'app-screen') refresh();
    }).observe(appEl, { attributes: true, attributeFilter: ['class'] });
    refresh();
  }

  function refresh() { if (!mounted) return mount(); loadAll(); renderCats(); renderMain(); }

  window.PhoneShopping = { getOrders: () => state.orders.slice(), getGoods: () => state.goods.slice(), refresh };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();