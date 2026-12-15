/* =========================================================
   小团外卖 · 数据与业务引擎 (apps/takeout-data.js ?v=1)
   - 内置 45 家店铺 + 自建店铺/菜品 + 收藏 + 地址簿 + 每日神券
   - 多规格加料计价 + 阶梯满减 + 双路防破图 + PhoneDB 压缩封面
   - 订单动态配送时间线 + AI 角色拼单/代付/吃后感 + 记忆联动
   ========================================================= */
(function () {
  const K_ORDERS = 'takeout_orders_v2';
  const K_ORDERS_OLD = 'takeout_orders_v1';
  const K_COVERS_OLD = 'takeout_store_covers_v1';
  const K_PHOTOS = 'takeout_meal_photo_cache_v2';
  const K_AMBIENT = 'takeout_openverse_thumb_v2';
  const K_CUSTOM_STORES = 'takeout_custom_stores_v1';
  const K_CUSTOM_DISHES = 'takeout_custom_dishes_v1';
  const K_FAVS = 'takeout_fav_stores_v1';
  const K_ADDRS = 'takeout_addresses_v1';
  const K_COUPONS = 'takeout_daily_coupons_v1';
  const K_API = 'phone_api_config_v2';

  const CATEGORIES = [
    { id: 'all', name: '全部', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></svg>' },
    { id: 'breakfast', name: '早餐', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M17 8h1a4 4 0 1 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/><line x1="6" y1="2" x2="6" y2="4"/><line x1="10" y1="2" x2="10" y2="4"/><line x1="14" y1="2" x2="14" y2="4"/></svg>' },
    { id: 'lunch', name: '午餐', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h18"/><path d="M4 12a8 8 0 0 0 16 0"/><path d="M9 20h6"/></svg>' },
    { id: 'dinner', name: '晚餐', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.8"/></svg>' },
    { id: 'supper', name: '夜宵', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2c1.5 3 4 4.5 4 8a4 4 0 1 1-8 0c0-2 1.5-3.5 2-5 .5 1.5 1.5 2 2 2 0-2 0-3.5 0-5z"/></svg>' },
    { id: 'milktea', name: '奶茶', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M7 8h10l-1 13H8L7 8z"/><path d="M5 8h14"/><path d="M12 8l2-5"/></svg>' },
    { id: 'dessert', name: '甜点', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6 13h12a2 2 0 0 1 2 2v5H4v-5a2 2 0 0 1 2-2z"/><path d="M8 13v-2a4 4 0 0 1 8 0v2"/><circle cx="12" cy="5" r="1.4"/></svg>' },
    { id: 'japanese', name: '日料', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="12" rx="9" ry="5.5"/><circle cx="12" cy="12" r="2"/></svg>' },
    { id: 'korean', name: '韩料', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11h16a8 8 0 0 1-16 0Z"/><path d="M8 19h8"/><path d="M6 7h12"/></svg>' },
    { id: 'western', name: '西餐', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M5 3v7a2 2 0 0 0 2 2v9"/><path d="M9 3v7a2 2 0 0 1-2 2"/><path d="M7 3v4"/><path d="M16 3v18"/><path d="M16 3c2.5 0 3.5 2 3.5 5s-1 5-3.5 5"/></svg>' }
  ];

  const BANNER_GRADIENTS = {
    breakfast: 'linear-gradient(135deg, #efe4d2 0%, #d8c0a0 100%)',
    lunch: 'linear-gradient(135deg, #dae1e8 0%, #b4c0ce 100%)',
    dinner: 'linear-gradient(135deg, #d8d3cd 0%, #9f9890 100%)',
    supper: 'linear-gradient(135deg, #3c4250 0%, #22262f 100%)',
    milktea: 'linear-gradient(135deg, #e7ded7 0%, #c8b8ac 100%)',
    dessert: 'linear-gradient(135deg, #f0e0e2 0%, #d9bbc0 100%)',
    japanese: 'linear-gradient(135deg, #dce3de 0%, #b3c1b7 100%)',
    korean: 'linear-gradient(135deg, #e6ddda 0%, #c6b6b1 100%)',
    western: 'linear-gradient(135deg, #dbd5cb 0%, #aba296 100%)'
  };

  const STORE_BLUEPRINTS = [
    { id: 'bf-1', category: 'breakfast', name: '晨光豆浆手作铺', rating: 4.9, eta: 20, fee: 0, mealCat: 'Breakfast', dishes: ['现磨热豆浆', '流心蛋煎饼', '黄金酥脆油条', '鲜肉小笼包', '黑芝麻糊'] },
    { id: 'bf-2', category: 'breakfast', name: '早安可颂烘焙坊', rating: 4.8, eta: 22, fee: 3, mealCat: 'Breakfast', dishes: ['黄油牛角可颂', '培根芝士贝果', '海盐卷面包', '燕麦拿铁', '法式蛋挞'] },
    { id: 'bf-3', category: 'breakfast', name: '老街热粥铺', rating: 4.7, eta: 25, fee: 0, mealCat: 'Breakfast', dishes: ['皮蛋瘦肉粥', '瑶柱鲜虾粥', '酱香肉末肠粉', '蒸玉米饺', '茶叶蛋两枚'] },
    { id: 'bf-4', category: 'breakfast', name: '三明治研究所', rating: 4.8, eta: 18, fee: 2, mealCat: 'Breakfast', dishes: ['滑蛋厚吐司', '牛油果鸡胸三明治', '金枪鱼全麦帕尼尼', '美式冰咖啡', '蓝莓酸奶杯'] },
    { id: 'bf-5', category: 'breakfast', name: '阿婆饭团专卖', rating: 4.9, eta: 20, fee: 0, mealCat: 'Breakfast', dishes: ['咸蛋黄肉松饭团', '黑米脆油条饭团', '紫菜包饭卷', '热红豆薏米水', '卤香豆腐干'] },
    { id: 'ln-1', category: 'lunch', name: '一碗热饭 · 简餐', rating: 4.9, eta: 25, fee: 3, mealCat: 'Beef', dishes: ['黑椒牛肉饭', '照烧鸡腿饭', '番茄滑蛋盖饭', '卤肉溏心蛋饭', '酸辣土豆丝配饭'] },
    { id: 'ln-2', category: 'lunch', name: '慢炖红烧牛肉面', rating: 4.8, eta: 24, fee: 2, mealCat: 'Beef', dishes: ['招牌牛腩宽面', '酸菜肥牛米线', '红油抄手', '卤牛腱拼盘', '冰镇酸梅汤'] },
    { id: 'ln-3', category: 'lunch', name: '轻食能量碗实验室', rating: 4.8, eta: 22, fee: 4, mealCat: 'Chicken', dishes: ['烤鸡胸藜麦碗', '烟熏三文鱼波奇饭', '牛油果温泉蛋沙拉', '黑椒牛肉荞麦面', '羽衣甘蓝果蔬汁'] },
    { id: 'ln-4', category: 'lunch', name: '川味小炒快线', rating: 4.7, eta: 28, fee: 3, mealCat: 'Pork', dishes: ['鱼香肉丝盖饭', '宫保鸡丁套餐', '麻婆豆腐拌饭', '回锅肉小炒', '冰粉一碗'] },
    { id: 'ln-5', category: 'lunch', name: '港式烧腊茶餐厅', rating: 4.9, eta: 26, fee: 4, mealCat: 'Pork', dishes: ['蜜汁叉烧双拼饭', '脆皮烧鸭饭', '干炒牛河', 'XO酱海鲜炒饭', '港式冻柠茶'] },
    { id: 'dn-1', category: 'dinner', name: '烟火家常菜馆', rating: 4.9, eta: 30, fee: 4, mealCat: 'Seafood', dishes: ['糖醋排骨', '清蒸鲈鱼', '蒜蓉西兰花', '番茄牛腩煲', '老鸭粉丝汤'] },
    { id: 'dn-2', category: 'dinner', name: '老北京铜锅小份菜', rating: 4.8, eta: 32, fee: 5, mealCat: 'Lamb', dishes: ['麻酱肥牛锅', '手切鲜羊肉单人锅', '脆炸响铃卷', '老北京糖蒜', '桂花酸梅饮'] },
    { id: 'dn-3', category: 'dinner', name: '云贵酸汤鱼锅', rating: 4.8, eta: 29, fee: 4, mealCat: 'Seafood', dishes: ['红酸汤乌鱼片', '香茅烤罗非鱼', '折耳根拌脆笋', '菠萝紫米饭', '玫瑰冰凉糕'] },
    { id: 'dn-4', category: 'dinner', name: '江南小馆 · 本帮菜', rating: 4.9, eta: 30, fee: 5, mealCat: 'Pork', dishes: ['外婆红烧肉', '响油鳝丝', '蟹粉豆腐煲', '清炒虾仁', '桂花糖藕'] },
    { id: 'dn-5', category: 'dinner', name: '椰子鸡原味炖锅', rating: 4.7, eta: 28, fee: 4, mealCat: 'Chicken', dishes: ['原味椰青鸡锅', '竹荪鲜鸡单人煲', '腊味煲仔饭', '手打马蹄丸', '鲜榨椰汁'] },
    { id: 'sp-1', category: 'supper', name: '深夜碳水烤串铺', rating: 4.9, eta: 28, fee: 4, mealCat: 'Lamb', dishes: ['炭烤羊肉串 6 串', '蜜汁烤鸡翅', '蒜蓉烤生蚝 4 只', '锡纸酸辣金针菇', '烤面筋 3 串'] },
    { id: 'sp-2', category: 'supper', name: '十三香小龙虾专门店', rating: 4.8, eta: 32, fee: 5, mealCat: 'Seafood', dishes: ['蒜蓉小龙虾', '麻辣小龙虾尾', '冰镇毛豆', '葱油拌面', '柠檬气泡水'] },
    { id: 'sp-3', category: 'supper', name: '夜猫子炸鸡屋', rating: 4.8, eta: 24, fee: 3, mealCat: 'Chicken', dishes: ['脆皮整只炸鸡', '蜂蜜芥末无骨鸡块', '芝士年糕球', '黄金粗薯条', '冰可乐'] },
    { id: 'sp-4', category: 'supper', name: '巷口麻辣烫砂锅', rating: 4.7, eta: 25, fee: 2, mealCat: 'Miscellaneous', dishes: ['牛骨浓汤麻辣烫', '麻酱干拌麻辣拌', '鲜鸭血宽粉', '炸响铃配肥牛', '冰红茶'] },
    { id: 'sp-5', category: 'supper', name: '潮汕砂锅粥夜档', rating: 4.9, eta: 30, fee: 3, mealCat: 'Seafood', dishes: ['干贝鲜虾砂锅粥', '膏蟹海鲜粥', '普宁炸豆腐', '卤水鹅肉拼盘', '橄榄菜四季豆'] },
    { id: 'mt-1', category: 'milktea', name: '云朵茶事局', rating: 4.9, eta: 18, fee: 0, mealCat: 'Dessert', dishes: ['白桃乌龙鲜奶茶', '黑糖波波厚乳', '芝士茉莉奶绿', '杨枝甘露', '芋泥麻薯波波'] },
    { id: 'mt-2', category: 'milktea', name: '山野冷泡茶铺', rating: 4.8, eta: 20, fee: 2, mealCat: 'Dessert', dishes: ['鸭屎香手打柠檬茶', '桂花龙井轻乳茶', '青提冻冻茶', '多肉葡萄冰沙', '栀子绿茶冰萃'] },
    { id: 'mt-3', category: 'milktea', name: '京都宇治抹茶社', rating: 4.9, eta: 22, fee: 3, mealCat: 'Dessert', dishes: ['浓醇宇治抹茶拿铁', '海盐芝士焙茶', '黑糖豆乳抹茶', '红豆白玉抹茶冰', '玄米鲜奶茶'] },
    { id: 'mt-4', category: 'milktea', name: '鲜果茶水铺', rating: 4.7, eta: 19, fee: 1, mealCat: 'Dessert', dishes: ['满杯百香果双响炮', '西瓜椰椰冻', '超厚芒芒甘露', '草莓芝士奶盖', '金桔柠檬水'] },
    { id: 'mt-5', category: 'milktea', name: '手炒黑糖牛乳社', rating: 4.8, eta: 20, fee: 2, mealCat: 'Dessert', dishes: ['招牌黑糖珍珠牛乳', '奥利奥奶盖可可', '焦糖布丁烤奶', '双拼芋圆奶茶', '厚芋泥鲜奶'] },
    { id: 'ds-1', category: 'dessert', name: '糖霜兔子蛋糕房', rating: 4.9, eta: 25, fee: 4, mealCat: 'Dessert', dishes: ['草莓奶油切件', '海盐巴斯克芝士', '焦糖布丁', '法式千层酥', '开心果泡芙'] },
    { id: 'ds-2', category: 'dessert', name: 'Gelato 意式冰淇淋', rating: 4.9, eta: 22, fee: 3, mealCat: 'Dessert', dishes: ['开心果海盐双球', '黑巧榛子意式雪糕', '白桃雪芭', '提拉米苏杯', '华夫脆筒'] },
    { id: 'ds-3', category: 'dessert', name: '舒芙蕾松饼小屋', rating: 4.8, eta: 26, fee: 4, mealCat: 'Dessert', dishes: ['经典枫糖舒芙蕾', '草莓卡仕达松饼', '抹茶红豆舒芙蕾', '焦糖香蕉华夫', '香草冰拿铁'] },
    { id: 'ds-4', category: 'dessert', name: '港式糖水铺', rating: 4.8, eta: 24, fee: 2, mealCat: 'Dessert', dishes: ['姜撞奶热碗', '芒果白雪黑糯米', '双皮奶红豆', '芝麻核桃糊', '椰汁芋头西米露'] },
    { id: 'ds-5', category: 'dessert', name: '法式可丽露烘焙', rating: 4.7, eta: 25, fee: 3, mealCat: 'Dessert', dishes: ['香草朗姆可丽露', '柠檬蛋白霜塔', '树莓马卡龙礼盒', '榛子巧克力慕斯', '伯爵红茶玛德琳'] },
    { id: 'jp-1', category: 'japanese', name: '月见拉面屋', rating: 4.9, eta: 27, fee: 4, mealCat: 'Seafood', dishes: ['豚骨叉烧拉面', '炙烤三文鱼丼', '炸猪排滑蛋饭', '日式煎饺 6 只', '玉子烧'] },
    { id: 'jp-2', category: 'japanese', name: '筑地刺身手握馆', rating: 4.9, eta: 30, fee: 5, mealCat: 'Seafood', dishes: ['厚切三文鱼刺身', '炙烤鹅肝手握', '鳗鱼牛油果卷', '北极贝甜虾拼盘', '味增海鲜汤'] },
    { id: 'jp-3', category: 'japanese', name: '咖喱与炸物食堂', rating: 4.8, eta: 24, fee: 3, mealCat: 'Chicken', dishes: ['黄金猪排咖喱饭', '唐扬炸鸡块', '滑蛋牛肉乌冬面', '章鱼小丸子', '可尔必思'] },
    { id: 'jp-4', category: 'japanese', name: '寿喜烧一人食', rating: 4.8, eta: 28, fee: 4, mealCat: 'Beef', dishes: ['和牛寿喜烧单人锅', '照烧肥牛饭', '无菌蛋蘸料套组', '蟹籽土豆沙拉', '抹茶大福'] },
    { id: 'jp-5', category: 'japanese', name: '炭火烧鸟小酒馆', rating: 4.7, eta: 29, fee: 4, mealCat: 'Chicken', dishes: ['京葱鸡腿肉串', '明太子鸡翅', '盐烤青花鱼', '烤饭团茶泡饭', '梅子苏打'] },
    { id: 'kr-1', category: 'korean', name: '首尔路口小食堂', rating: 4.8, eta: 26, fee: 3, mealCat: 'Pork', dishes: ['泡菜五花肉锅', '芝士火鸡面', '甜辣脆皮炸鸡', '金枪鱼海苔拌饭', '芝士玉米粒'] },
    { id: 'kr-2', category: 'korean', name: '釜山部队火锅', rating: 4.9, eta: 29, fee: 4, mealCat: 'Beef', dishes: ['经典芝士部队锅', '肥牛辣白菜汤饭', '韩式大酱汤套餐', '泡菜海鲜饼', '米酒气泡饮'] },
    { id: 'kr-3', category: 'korean', name: '梨泰院烤肉拌饭', rating: 4.8, eta: 25, fee: 3, mealCat: 'Beef', dishes: ['石锅黑椒牛肉拌饭', '炭烤猪五花盖饭', '蜂蜜蒜香炸鸡', '辣炒年糕鱼饼', '冷面'] },
    { id: 'kr-4', category: 'korean', name: '明洞紫菜包饭屋', rating: 4.7, eta: 22, fee: 2, mealCat: 'Miscellaneous', dishes: ['芝士猪排紫菜卷', '辛拉面加溏心蛋', '甜辣鱼饼串', '炸酱面', '水蜜桃汁'] },
    { id: 'kr-5', category: 'korean', name: '弘大参鸡汤专门店', rating: 4.9, eta: 30, fee: 4, mealCat: 'Chicken', dishes: ['原味人参童子鸡汤', '黑蒜养生鸡煲', '韩式烤鸡爪', '萝卜泡菜拼盘', '柚子蜂蜜茶'] },
    { id: 'ws-1', category: 'western', name: '小巷牛排馆 · Bistro', rating: 4.9, eta: 28, fee: 0, mealCat: 'Beef', dishes: ['炭烤澳洲西冷牛排', '黑松露菌菇意面', '慢炖红酒牛腩', '法式洋葱浓汤', '烤蒜香黄油法棍'] },
    { id: 'ws-2', category: 'western', name: '圣马可手工意面屋', rating: 4.8, eta: 24, fee: 4, mealCat: 'Pasta', dishes: ['经典肉酱千层面', '培根蛋奶宽意面', '海鲜墨鱼汁意面', '玛格丽特窑烤披萨', '凯撒鸡胸沙拉'] },
    { id: 'ws-3', category: 'western', name: '橡木桶汉堡实验室', rating: 4.8, eta: 22, fee: 3, mealCat: 'Beef', dishes: ['双层安格斯芝士堡', '焦糖洋葱和牛堡', '酥脆酪乳炸鸡堡', '黑松露帕玛森薯条', '奶油玉米浓汤'] },
    { id: 'ws-4', category: 'western', name: '海岸线海鲜餐吧', rating: 4.9, eta: 30, fee: 5, mealCat: 'Seafood', dishes: ['黄油蒜香烤大虾', '英式炸鱼薯条', '白酒煮青口贝', '香烤海鲈鱼排', '龙虾浓汤配面包'] },
    { id: 'ws-5', category: 'western', name: '日曜早午餐 · Brunch', rating: 4.7, eta: 20, fee: 0, mealCat: 'Breakfast', dishes: ['经典班尼迪克蛋', '牛油果水波蛋酸面包', '烟熏三文鱼贝果', '烤鸡肉凯撒能量碗', '番茄罗勒意面'] }
  ];

  const MEAL_CAT_MAP = {
    breakfast: 'Breakfast', lunch: 'Beef', dinner: 'Seafood', supper: 'Lamb',
    milktea: 'Dessert', dessert: 'Dessert', japanese: 'Seafood', korean: 'Pork', western: 'Pasta'
  };

  const RIDERS = ['陈师傅', '林师傅', '周师傅', '许师傅', '赵师傅'];
  const REVIEW_TAGS = ['味道出众', '包装严实', '分量充足', '配送迅速', '温度适宜', '甜度适中'];

  let mealPhotoCache = readJSON(K_PHOTOS, {});
  let ambientUrls = readJSON(K_AMBIENT, []);
  const customCoverMem = Object.create(null);
  const avatarCache = Object.create(null);
  const pendingMealFetch = Object.create(null);
  let pendingAmbient = null;
  let assetsLoaded = false;

  function readJSON(key, fb) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fb;
    } catch (e) {
      return fb;
    }
  }

  function writeJSON(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
      return true;
    } catch (e) {
      return false;
    }
  }

  function uid(prefix) {
    return (prefix || 'tk') + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
  }

  function todayStr() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function esc(str) {
    return String(str == null ? '' : str).replace(/[&<>"']/g, ch => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
  }

  function getCatName(catId) {
    const f = CATEGORIES.find(c => c.id === catId);
    return f ? f.name : '美食';
  }

  function getTimeSlot() {
    const h = new Date().getHours();
    if (h >= 5 && h < 10) return { label: '早安时段 · 精选早餐', cats: ['breakfast', 'milktea'] };
    if (h >= 10 && h < 14) return { label: '午间食光 · 热食简餐', cats: ['lunch', 'japanese', 'western'] };
    if (h >= 14 && h < 17) return { label: '午后茶歇 · 奶茶甜点', cats: ['milktea', 'dessert'] };
    if (h >= 17 && h < 21) return { label: '晚间烟火 · 暖心正餐', cats: ['dinner', 'korean', 'western'] };
    return { label: '深夜食堂 · 温暖夜宵', cats: ['supper', 'milktea', 'korean'] };
  }

  /* 规格模板（支持加料真实加价） */
  function getSpecGroups(catId) {
    if (catId === 'milktea') {
      return [
        { key: 'ice', label: '冰度', multi: false, options: [{ name: '标准冰', add: 0 }, { name: '少冰', add: 0 }, { name: '去冰', add: 0 }, { name: '热饮', add: 0 }] },
        { key: 'sugar', label: '甜度', multi: false, options: [{ name: '七分糖', add: 0 }, { name: '五分糖', add: 0 }, { name: '三分糖', add: 0 }, { name: '不另外加糖', add: 0 }] },
        { key: 'addon', label: '加料（可多选）', multi: true, options: [{ name: '黑糖珍珠', add: 2 }, { name: '厚芋泥', add: 3 }, { name: '芝士奶盖', add: 4 }, { name: '脆波波', add: 2 }] }
      ];
    }
    if (catId === 'dessert') {
      return [
        { key: 'sugar', label: '甜度', multi: false, options: [{ name: '标准甜度', add: 0 }, { name: '微甜减糖', add: 0 }] },
        { key: 'addon', label: '加料（可多选）', multi: true, options: [{ name: '动物奶油加量', add: 3 }, { name: '新鲜草莓粒', add: 5 }, { name: '保温冰袋', add: 1 }] }
      ];
    }
    return [
      { key: 'spicy', label: '口味', multi: false, options: [{ name: '原味不辣', add: 0 }, { name: '微辣', add: 0 }, { name: '中辣', add: 0 }, { name: '特辣', add: 0 }] },
      { key: 'size', label: '分量', multi: false, options: [{ name: '标准份', add: 0 }, { name: '大份加量', add: 5 }] },
      { key: 'addon', label: '加料（可多选）', multi: true, options: [{ name: '溏心蛋', add: 3 }, { name: '加肉一份', add: 6 }, { name: '配米饭/主食', add: 3 }] }
    ];
  }

  function getStorePromos(seed) {
    const base = seed % 3;
    if (base === 0) return [{ min: 25, off: 3 }, { min: 45, off: 7 }, { min: 70, off: 12 }];
    if (base === 1) return [{ min: 30, off: 5 }, { min: 55, off: 9 }, { min: 80, off: 14 }];
    return [{ min: 20, off: 2 }, { min: 40, off: 6 }, { min: 65, off: 11 }];
  }

  function calcPromo(promos, subtotal) {
    const list = Array.isArray(promos) ? promos : [];
    let best = null;
    let next = null;
    for (let i = 0; i < list.length; i++) {
      if (subtotal >= list[i].min) best = list[i];
      else if (!next) next = list[i];
    }
    return {
      off: best ? best.off : 0,
      hit: best,
      next: next,
      gap: next ? Math.max(0, next.min - subtotal) : 0
    };
  }

  /* 每日神券 */
  function getCouponsState() {
    const today = todayStr();
    const saved = readJSON(K_COUPONS, null);
    if (saved && saved.date === today && Array.isArray(saved.list)) return saved;
    return { date: today, claimed: false, list: [] };
  }

  function claimDailyCoupons() {
    const cur = getCouponsState();
    if (cur.claimed) return { ok: false, list: cur.list };
    const next = {
      date: todayStr(),
      claimed: true,
      list: [
        { id: 'cp_20_4', title: '小团满减神券', min: 20, off: 4, type: 'discount', used: false },
        { id: 'cp_40_9', title: '大额满减神券', min: 40, off: 9, type: 'discount', used: false },
        { id: 'cp_free', title: '免配送费券', min: 0, off: 0, type: 'freeFee', used: false }
      ]
    };
    writeJSON(K_COUPONS, next);
    return { ok: true, list: next.list };
  }

  function consumeCoupon(couponId) {
    if (!couponId) return;
    const cur = getCouponsState();
    cur.list = cur.list.map(c => (c.id === couponId ? Object.assign({}, c, { used: true }) : c));
    writeJSON(K_COUPONS, cur);
  }

  /* 收藏与地址簿（新列表默认空数组） */
  function getFavorites() {
    const arr = readJSON(K_FAVS, []);
    return Array.isArray(arr) ? arr : [];
  }

  function toggleFavorite(storeId) {
    const favs = getFavorites();
    const idx = favs.indexOf(storeId);
    if (idx >= 0) favs.splice(idx, 1);
    else favs.unshift(storeId);
    writeJSON(K_FAVS, favs);
    return idx < 0;
  }

  function getAddresses() {
    const arr = readJSON(K_ADDRS, []);
    return Array.isArray(arr) ? arr : [];
  }

  function saveAddress(addr) {
    const list = getAddresses();
    const item = {
      id: addr.id || uid('addr'),
      tag: String(addr.tag || '家').trim(),
      detail: String(addr.detail || '').trim(),
      contact: String(addr.contact || '').trim(),
      phone: String(addr.phone || '').trim(),
      isDefault: !!addr.isDefault || list.length === 0
    };
    if (!item.detail) return null;
    if (item.isDefault) list.forEach(a => { a.isDefault = false; });
    const idx = list.findIndex(a => a.id === item.id);
    if (idx >= 0) list[idx] = item;
    else list.unshift(item);
    writeJSON(K_ADDRS, list);
    return item;
  }

  function deleteAddress(id) {
    const list = getAddresses().filter(a => a.id !== id);
    if (list.length && !list.some(a => a.isDefault)) list[0].isDefault = true;
    writeJSON(K_ADDRS, list);
  }

  function setDefaultAddress(id) {
    const list = getAddresses().map(a => Object.assign({}, a, { isDefault: a.id === id }));
    writeJSON(K_ADDRS, list);
  }

  /* 自建店铺与自建菜品 */
  function getCustomStores() {
    const arr = readJSON(K_CUSTOM_STORES, []);
    return Array.isArray(arr) ? arr : [];
  }

  function saveCustomStore(payload) {
    const list = getCustomStores();
    const cat = CATEGORIES.some(c => c.id === payload.category && c.id !== 'all') ? payload.category : 'lunch';
    const dishes = Array.isArray(payload.dishes) && payload.dishes.length
      ? payload.dishes
      : [{ name: '招牌推荐', price: 22, desc: '门店招牌 · 现点现做' }];
    const item = {
      id: payload.id || uid('cs'),
      isCustom: true,
      category: cat,
      name: String(payload.name || '').trim(),
      rating: Number(payload.rating) || 4.9,
      eta: Math.max(10, Math.min(90, Number(payload.eta) || 25)),
      fee: Math.max(0, Number(payload.fee) || 0),
      mealCat: MEAL_CAT_MAP[cat] || 'Beef',
      customDishes: dishes
    };
    if (!item.name) return null;
    const idx = list.findIndex(s => s.id === item.id);
    if (idx >= 0) list[idx] = item;
    else list.unshift(item);
    writeJSON(K_CUSTOM_STORES, list);
    return item;
  }

  function deleteCustomStore(id) {
    writeJSON(K_CUSTOM_STORES, getCustomStores().filter(s => s.id !== id));
    const map = readJSON(K_CUSTOM_DISHES, {});
    if (map[id]) {
      delete map[id];
      writeJSON(K_CUSTOM_DISHES, map);
    }
  }

  function addDishToStore(storeId, dish) {
    const name = String(dish && dish.name || '').trim();
    const price = Math.max(1, Number(dish && dish.price) || 18);
    if (!name) return null;
    const entry = { id: uid('cd'), name, price, desc: String(dish.desc || '自定义菜品 · 新鲜现做').trim() };
    const map = readJSON(K_CUSTOM_DISHES, {});
    const arr = Array.isArray(map[storeId]) ? map[storeId] : [];
    arr.unshift(entry);
    map[storeId] = arr;
    writeJSON(K_CUSTOM_DISHES, map);
    return entry;
  }

  /* 封面压缩存 PhoneDB（兼容旧 localStorage 封面） */
  function compressImageFile(file, maxW, quality) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => resolve(reader.result);
        img.onload = () => {
          const scale = Math.min(1, (maxW || 720) / Math.max(img.width, img.height, 1));
          const w = Math.max(1, Math.round(img.width * scale));
          const h = Math.max(1, Math.round(img.height * scale));
          const cv = document.createElement('canvas');
          cv.width = w;
          cv.height = h;
          const ctx = cv.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          try {
            resolve(cv.toDataURL('image/jpeg', quality || 0.78));
          } catch (e) {
            resolve(reader.result);
          }
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  async function saveStoreCover(storeId, file) {
    const dataUrl = await compressImageFile(file, 720, 0.78);
    customCoverMem[storeId] = dataUrl;
    if (window.PhoneDB && typeof window.PhoneDB.set === 'function') {
      try {
        await window.PhoneDB.set('takeout_cover_' + storeId, dataUrl);
        return dataUrl;
      } catch (e) {}
    }
    const old = readJSON(K_COVERS_OLD, {});
    old[storeId] = dataUrl;
    writeJSON(K_COVERS_OLD, old);
    return dataUrl;
  }

  async function hydrateCustomCovers(storeIds, onUpdate) {
    if (!window.PhoneDB || typeof window.PhoneDB.get !== 'function') return;
    let changed = false;
    for (let i = 0; i < storeIds.length; i++) {
      const id = storeIds[i];
      if (customCoverMem[id]) continue;
      try {
        const val = await window.PhoneDB.get('takeout_cover_' + id);
        if (typeof val === 'string' && val) {
          customCoverMem[id] = val;
          changed = true;
        }
      } catch (e) {}
    }
    if (changed && typeof onUpdate === 'function') onUpdate();
  }

  /* 双路防破图引擎：优先缩略图 + TheMealDB 高清美食图兜底 */
  function getAllCachedMealPhotos() {
    const out = [];
    Object.keys(mealPhotoCache).forEach(k => {
      if (Array.isArray(mealPhotoCache[k])) {
        mealPhotoCache[k].forEach(u => { if (u) out.push(u); });
      }
    });
    return out;
  }

  function getFallbackImage(mealCat, excludeUrl) {
    const catList = Array.isArray(mealPhotoCache[mealCat]) ? mealPhotoCache[mealCat] : [];
    const hit = catList.find(u => u && u !== excludeUrl);
    if (hit) return hit;
    const all = getAllCachedMealPhotos();
    return all.find(u => u && u !== excludeUrl) || '';
  }

  function getStoreCoverUrl(store) {
    if (customCoverMem[store.id]) return customCoverMem[store.id];
    const old = readJSON(K_COVERS_OLD, {});
    if (old[store.id]) {
      customCoverMem[store.id] = old[store.id];
      return old[store.id];
    }
    const mealPhotos = mealPhotoCache[store.mealCat] || [];
    const seed = store.id.split('').reduce((a, ch) => a + ch.charCodeAt(0), 0);
    if (Array.isArray(ambientUrls) && ambientUrls.length > 0 && seed % 2 === 0) {
      return ambientUrls[seed % ambientUrls.length];
    }
    if (mealPhotos.length > 0) return mealPhotos[seed % mealPhotos.length];
    if (Array.isArray(ambientUrls) && ambientUrls.length > 0) return ambientUrls[seed % ambientUrls.length];
    return '';
  }

  async function ensureMealPhotos(mealCat, onReady) {
    if (mealPhotoCache[mealCat] && mealPhotoCache[mealCat].length > 0) return;
    if (pendingMealFetch[mealCat]) return pendingMealFetch[mealCat];
    pendingMealFetch[mealCat] = (async () => {
      try {
        const res = await fetch('https://www.themealdb.com/api/json/v1/1/filter.php?c=' + encodeURIComponent(mealCat));
        if (!res.ok) return;
        const data = await res.json();
        const urls = (Array.isArray(data.meals) ? data.meals : []).map(m => m.strMealThumb).filter(Boolean).slice(0, 24);
        if (urls.length) {
          mealPhotoCache[mealCat] = urls;
          writeJSON(K_PHOTOS, mealPhotoCache);
          if (typeof onReady === 'function') onReady();
        }
      } catch (e) {}
    })();
    return pendingMealFetch[mealCat];
  }

  async function ensureAmbientList(onReady) {
    if (Array.isArray(ambientUrls) && ambientUrls.length >= 16) return;
    if (pendingAmbient) return pendingAmbient;
    pendingAmbient = (async () => {
      try {
        const res = await fetch('https://api.openverse.org/v1/images/?q=restaurant+food+cafe&page_size=40&mature=false&filter_dead=true');
        if (!res.ok) return;
        const data = await res.json();
        const urls = (Array.isArray(data.results) ? data.results : [])
          .map(r => r && (r.thumbnail || r.url))
          .filter(Boolean)
          .slice(0, 40);
        if (urls.length) {
          ambientUrls = urls;
          writeJSON(K_AMBIENT, ambientUrls);
          if (typeof onReady === 'function') onReady();
        }
      } catch (e) {}
    })();
    return pendingAmbient;
  }

  function loadAssetsOnce(onReady) {
    const allIds = STORE_BLUEPRINTS.concat(getCustomStores()).map(s => s.id);
    hydrateCustomCovers(allIds, onReady);
    if (assetsLoaded) return;
    assetsLoaded = true;
    ensureAmbientList(onReady);
    const cats = Array.from(new Set(STORE_BLUEPRINTS.map(b => b.mealCat)));
    cats.forEach(c => ensureMealPhotos(c, onReady));
  }

  function buildStores() {
    const extraDishMap = readJSON(K_CUSTOM_DISHES, {});
    const favSet = new Set(getFavorites());
    const allBlueprints = getCustomStores().concat(STORE_BLUEPRINTS);

    return allBlueprints.map(bp => {
      const photos = mealPhotoCache[bp.mealCat] || [];
      const seed = bp.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
      const baseDishes = bp.isCustom
        ? (bp.customDishes || []).map((d, idx) => ({
            id: d.id || (bp.id + '-cd' + idx),
            name: d.name,
            desc: d.desc || '自建招牌 · 新鲜现做',
            price: Number(d.price) || 20,
            sales: 120 + ((seed + idx * 31) % 480),
            img: photos.length ? photos[(seed + idx) % photos.length] : ''
          }))
        : (bp.dishes || []).map((name, idx) => ({
            id: bp.id + '-d' + idx,
            name,
            desc: '门店招牌 · 现点现做',
            price: 15 + ((seed + idx * 7) % 28),
            sales: 160 + ((seed + idx * 53) % 720),
            img: photos.length ? photos[(seed + idx) % photos.length] : ''
          }));

      const appended = (Array.isArray(extraDishMap[bp.id]) ? extraDishMap[bp.id] : []).map((d, idx) => ({
        id: d.id,
        name: d.name,
        desc: d.desc || '自定义菜品',
        price: Number(d.price) || 18,
        sales: 90 + idx * 17,
        img: photos.length ? photos[(seed + idx + 5) % photos.length] : ''
      }));

      return {
        id: bp.id,
        isCustom: !!bp.isCustom,
        category: bp.category,
        name: bp.name,
        rating: bp.rating,
        eta: bp.eta,
        fee: bp.fee,
        packFee: bp.fee === 0 ? 1 : 2,
        mealCat: bp.mealCat,
        promos: getStorePromos(seed),
        monthlySales: 380 + (seed % 1600),
        isFav: favSet.has(bp.id),
        items: appended.concat(baseDishes)
      };
    });
  }

  /* 订单存储与动态进度推进 */
  function getOrders() {
    let list = readJSON(K_ORDERS, null);
    if (!Array.isArray(list)) {
      const legacy = readJSON(K_ORDERS_OLD, []);
      list = Array.isArray(legacy) ? legacy.map(o => Object.assign({
        createdAt: Date.now() - 1800000,
        stage: 'delivered',
        rider: RIDERS[0],
        mode: 'self'
      }, o)) : [];
      if (list.length) writeJSON(K_ORDERS, list);
    }
    let changed = false;
    const now = Date.now();
    list.forEach(o => {
      if (o.stage === 'pending_pay' || o.stage === 'delivered') return;
      const mins = (now - (Number(o.createdAt) || now)) / 60000;
      const nextStage = mins >= 12 ? 'delivered' : (mins >= 3 ? 'delivering' : (mins >= 0.8 ? 'preparing' : 'placed'));
      if (nextStage !== o.stage) {
        o.stage = nextStage;
        changed = true;
      }
    });
    if (changed) writeJSON(K_ORDERS, list);
    return list;
  }

  function saveOrders(list) {
    writeJSON(K_ORDERS, Array.isArray(list) ? list : []);
  }

  function addOrder(order) {
    const list = getOrders();
    const full = Object.assign({
      id: uid('ord'),
      createdAt: Date.now(),
      time: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }),
      rider: RIDERS[Math.floor(Math.random() * RIDERS.length)],
      urged: false,
      review: null,
      charReply: '',
      charFeedback: '',
      syncedMemory: false
    }, order);
    list.unshift(full);
    saveOrders(list);
    return full;
  }

  function updateOrder(id, patch) {
    const list = getOrders();
    const idx = list.findIndex(o => o.id === id);
    if (idx < 0) return null;
    list[idx] = Object.assign({}, list[idx], patch || {});
    saveOrders(list);
    return list[idx];
  }

  function deleteOrder(id) {
    saveOrders(getOrders().filter(o => o.id !== id));
  }

  function getStageLabel(stage) {
    const map = { pending_pay: '待角色代付', placed: '等待商家接单', preparing: '商家备餐中', delivering: '骑手配送中', delivered: '已送达' };
    return map[stage] || '配送中';
  }

  /* 角色列表与多源头像解析 */
  function getChars() {
    try {
      if (window.PhoneArchive && typeof window.PhoneArchive.getChars === 'function') {
        const arr = window.PhoneArchive.getChars();
        if (Array.isArray(arr)) return arr;
      }
    } catch (e) {}
    const raw = readJSON('phone_archive_chars', []);
    return Array.isArray(raw) ? raw : [];
  }

  function isImgUrl(v) {
    return typeof v === 'string' && /^(data:image\/|https?:\/\/|blob:|\/|\.\/)/i.test(v.trim());
  }

  function getSyncAvatar(ch) {
    if (!ch) return '';
    if (ch.id && avatarCache[ch.id]) return avatarCache[ch.id];
    const fields = [ch.avatar, ch.avatarUrl, ch.img, ch.photo];
    for (let i = 0; i < fields.length; i++) {
      if (isImgUrl(fields[i])) {
        if (ch.id) avatarCache[ch.id] = fields[i].trim();
        return fields[i].trim();
      }
    }
    return '';
  }

  async function resolveAvatar(ch) {
    const sync = getSyncAvatar(ch);
    if (sync) return sync;
    if (!ch || !ch.id || !window.PhoneDB || typeof window.PhoneDB.get !== 'function') return '';
    const keys = ['archive_avatar_' + ch.id, 'char_avatar_' + ch.id, 'avatar_' + ch.id];
    for (let i = 0; i < keys.length; i++) {
      try {
        const val = await window.PhoneDB.get(keys[i]);
        if (isImgUrl(val)) {
          avatarCache[ch.id] = val.trim();
          return val.trim();
        }
      } catch (e) {}
    }
    return '';
  }

  /* 复用 API 模型完成角色拼单挑菜 / 代付回复 / 吃后感 */
  function resolveLlm() {
    let llm = null;
    if (window.PhoneAPI && typeof window.PhoneAPI.getConfig === 'function') {
      llm = window.PhoneAPI.getConfig('llm');
    }
    if (!llm) llm = (readJSON(K_API, {}) || {}).llm || {};
    const useSub = llm.useSub && llm.subUrl && llm.subKey && llm.subModel;
    const url = String(useSub ? llm.subUrl : (llm.url || '')).trim().replace(/\/+$/, '');
    const key = String(useSub ? llm.subKey : (llm.key || '')).trim();
    const model = String(useSub ? llm.subModel : (llm.model || '')).trim();
    const provider = useSub ? (llm.subProvider || 'openai') : (llm.provider || 'openai');
    if (!url || !key || !model) return null;
    return { url: /^https?:\/\//i.test(url) ? url : ('https://' + url), key, model, provider };
  }

  async function callCharLLM(systemPrompt, userPrompt) {
    const ep = resolveLlm();
    if (!ep) return '';
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 16000);
    try {
      if (ep.provider === 'anthropic') {
        const res = await fetch(/\/messages$/i.test(ep.url) ? ep.url : (ep.url + '/messages'), {
          method: 'POST', signal: ctrl.signal,
          headers: { 'Content-Type': 'application/json', 'x-api-key': ep.key, 'anthropic-version': '2023-06-01' },
          body: JSON.stringify({ model: ep.model, max_tokens: 180, system: systemPrompt, messages: [{ role: 'user', content: userPrompt }] })
        });
        if (!res.ok) return '';
        const d = await res.json();
        return String((d && d.content && d.content[0] && d.content[0].text) || '').trim();
      }
      const res = await fetch(/\/chat\/completions$/i.test(ep.url) ? ep.url : (ep.url + '/chat/completions'), {
        method: 'POST', signal: ctrl.signal,
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + ep.key },
        body: JSON.stringify({
          model: ep.model, temperature: 0.7, max_tokens: 180,
          messages: [{ role: 'system', content: systemPrompt }, { role: 'user', content: userPrompt }]
        })
      });
      if (!res.ok) return '';
      const d = await res.json();
      return String((d && d.choices && d.choices[0] && d.choices[0].message && d.choices[0].message.content) || '').trim();
    } catch (e) {
      return '';
    } finally {
      clearTimeout(t);
    }
  }

  async function askCharPick(charObj, store) {
    const names = store.items.map(i => i.name).join('、');
    const persona = String((charObj && (charObj.persona || charObj.desc || charObj.bio)) || '').slice(0, 180);
    const reply = await callCharLLM(
      '你是角色「' + (charObj ? charObj.name : '搭档') + '」。' + (persona ? ('人设：' + persona + '。') : '') + '请从给定菜单中挑选 1 到 2 道菜拼单，第一行只写菜名（用顿号分隔），第二行用一句符合人设的话说明理由。',
      '店铺：' + store.name + '\n菜单：' + names
    );
    let picked = [];
    let reason = '';
    if (reply) {
      const lines = reply.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
      const first = lines[0] || '';
      store.items.forEach(it => { if (first.includes(it.name) && picked.length < 2) picked.push(it); });
      reason = lines.slice(1).join(' ') || reply;
    }
    if (!picked.length) {
      picked = store.items.slice(0, Math.min(2, store.items.length));
      reason = '「' + picked.map(p => p.name).join('」和「') + '」看着不错，一起拼这份吧。';
    }
    return { picked, reason };
  }

  async function askCharPay(charObj, order) {
    const dishStr = order.items.map(i => i.name + (i.specText ? '(' + i.specText + ')' : '') + '×' + i.qty).join('、');
    const persona = String((charObj && (charObj.persona || charObj.desc || charObj.bio)) || '').slice(0, 180);
    const reply = await callCharLLM(
      '你是角色「' + (charObj ? charObj.name : '搭档') + '」。' + (persona ? ('人设：' + persona + '。') : '') + '对方找你代付一笔外卖，请用 1 至 2 句符合人设的口吻答应买单。',
      '店铺：' + order.storeName + '，菜品：' + dishStr + '，实付：¥' + order.total + (order.giftNote ? ('，纸条：' + order.giftNote) : '')
    );
    return reply || '已代为付款，记得趁热吃，别放凉了。';
  }

  async function askCharFeedback(charObj, order) {
    const dishStr = order.items.map(i => i.name).join('、');
    const persona = String((charObj && (charObj.persona || charObj.desc || charObj.bio)) || '').slice(0, 180);
    const reply = await callCharLLM(
      '你是角色「' + (charObj ? charObj.name : '搭档') + '」。' + (persona ? ('人设：' + persona + '。') : '') + '你刚收到对方点的外卖，请用 1 至 2 句符合人设的话反馈收到的感受。',
      '店铺：' + order.storeName + '，菜品：' + dishStr + (order.giftNote ? ('，附带纸条：' + order.giftNote) : '')
    );
    return reply || '外卖收到了，味道很合胃口，谢谢你的投喂。';
  }

  function syncOrderToMemory(order) {
    if (!order || !order.charId || !window.PhoneMemory || typeof window.PhoneMemory.addMemory !== 'function') {
      return false;
    }
    const dishes = order.items.map(i => i.name).join('、');
    const text = '在小团外卖「' + order.storeName + '」为' + (order.charName || '角色') +
      (order.mode === 'pay' ? '发起了代付' : (order.mode === 'group' ? '一起拼单' : '投喂了外卖')) +
      '：' + dishes + '（实付 ¥' + order.total + '）' + (order.giftNote ? '，附纸条「' + order.giftNote + '」' : '') + '。';
    window.PhoneMemory.addMemory({
      charId: order.charId,
      layer: 'short',
      channel: 'online',
      content: text,
      keywords: ['外卖', order.storeName].concat(order.items.slice(0, 2).map(i => i.name))
    });
    updateOrder(order.id, { syncedMemory: true });
    return true;
  }

  window._TakeoutData = {
    CATEGORIES,
    BANNER_GRADIENTS,
    REVIEW_TAGS,
    esc,
    uid,
    getCatName,
    getTimeSlot,
    getSpecGroups,
    calcPromo,
    getCouponsState,
    claimDailyCoupons,
    consumeCoupon,
    getFavorites,
    toggleFavorite,
    getAddresses,
    saveAddress,
    deleteAddress,
    setDefaultAddress,
    saveCustomStore,
    deleteCustomStore,
    addDishToStore,
    saveStoreCover,
    getStoreCoverUrl,
    getFallbackImage,
    loadAssetsOnce,
    ensureMealPhotos,
    buildStores,
    getOrders,
    addOrder,
    updateOrder,
    deleteOrder,
    getStageLabel,
    getChars,
    getSyncAvatar,
    resolveAvatar,
    askCharPick,
    askCharPay,
    askCharFeedback,
    syncOrderToMemory
  };
})();
