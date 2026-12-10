/* =========================================================
   音乐 App (apps/music.js)
   - 分体底栏：首页 / 音乐库 / 搜索 + 独立网易云圆形头像
   - 开始收听全随机拉歌（零内置）+ 每日推荐 / 热歌榜 + 歌单/艺人点播
   ========================================================= */
(function () {
  var root = document.getElementById('app-music');
  if (!root) return;

  var DEFAULT_API_BASE = 'https://api-enhanced-ashen-one-33.vercel.app';
  var KEY_RECENT = 'music_recent_v1';
  var KEY_LIKED = 'music_liked_v1';
  var KEY_NETEASE_AVATAR = 'music_netease_avatar';

  function getApiBase() {
    return (localStorage.getItem('music_api_base') || DEFAULT_API_BASE).replace(/\/+$/, '');
  }
  function loadJSON(k, fb) { try { var r = localStorage.getItem(k); return r ? JSON.parse(r) : fb; } catch (e) { return fb; } }
  function saveJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function esc(s) { return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function httpsPic(url) { return url ? String(url).replace(/^http:\/\//, 'https://') + '?param=500y500' : ''; }

  var SVG_BACK = '<svg viewBox="0 0 24 24"><polyline points="15 18 9 12 15 6"></polyline></svg>';
  var SVG_NOTE = '<svg viewBox="0 0 24 24"><path d="M9 18V5l12-2v13"></path><circle cx="6" cy="18" r="3"></circle><circle cx="18" cy="16" r="3"></circle></svg>';
  var SVG_PLAY = '<svg viewBox="0 0 24 24"><polygon points="6 4 20 12 6 20 6 4"></polygon></svg>';
  var SVG_PAUSE = '<svg viewBox="0 0 24 24"><rect x="6" y="4" width="4" height="16" rx="1"></rect><rect x="14" y="4" width="4" height="16" rx="1"></rect></svg>';
  var SVG_NEXT = '<svg viewBox="0 0 24 24"><polygon points="5 4 15 12 5 20 5 4"></polygon><rect x="17" y="4" width="2.5" height="16" rx="1"></rect></svg>';
  var SVG_PREV = '<svg viewBox="0 0 24 24"><polygon points="19 4 9 12 19 20 19 4"></polygon><rect x="4.5" y="4" width="2.5" height="16" rx="1"></rect></svg>';
  var SVG_HOME = '<svg viewBox="0 0 24 24"><path d="M3 10.5L12 3l9 7.5"></path><path d="M5 9.8V19a1.8 1.8 0 0 0 1.8 1.8h10.4A1.8 1.8 0 0 0 19 19V9.8"></path></svg>';
  var SVG_LIB = '<svg viewBox="0 0 24 24"><line x1="4" y1="6" x2="13" y2="6"></line><line x1="4" y1="10" x2="11" y2="10"></line><line x1="4" y1="14" x2="9" y2="14"></line><path d="M15 17V6l5-1.2V15"></path><circle cx="13" cy="17" r="2.2"></circle><circle cx="18" cy="15.5" r="2.2"></circle></svg>';
  var SVG_SEARCH = '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>';
  var SVG_USER = '<svg viewBox="0 0 24 24"><circle cx="12" cy="8.5" r="4"></circle><path d="M5 20c0-3.6 3.1-6 7-6s7 2.4 7 6"></path></svg>';
  var SVG_CAL = '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="3"></rect><line x1="8" y1="3" x2="8" y2="7"></line><line x1="16" y1="3" x2="16" y2="7"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>';
  var SVG_FLAME = '<svg viewBox="0 0 24 24"><path d="M12 3c2.5 3.2 6 6.2 6 10.2a6 6 0 1 1-12 0c0-2.5 1.3-4.7 2.8-6.4.4 1.6 1.5 2.4 2.4 2.4 0-2.4.2-4.4.8-6.2z"></path></svg>';
  var SVG_REFRESH = '<svg viewBox="0 0 24 24"><polyline points="23 4 23 10 17 10"></polyline><path d="M20.5 15a8.5 8.5 0 1 1-2.2-9.3L23 10"></path></svg>';
  var SVG_HEART = '<svg viewBox="0 0 24 24"><path d="M12 20.5s-7.5-4.8-9.2-9.2A5.3 5.3 0 0 1 12 6.5a5.3 5.3 0 0 1 9.2 4.8c-1.7 4.4-9.2 9.2-9.2 9.2z"></path></svg>';
  var SVG_ARROW = '<svg class="mu-arrow" viewBox="0 0 24 24"><polyline points="9 18 15 12 9 6"></polyline></svg>';
  var SVG_MODE_LOOP = '<svg viewBox="0 0 24 24"><path d="M17 4l3 3-3 3"></path><path d="M4 12V10a3 3 0 0 1 3-3h13"></path><path d="M7 20l-3-3 3-3"></path><path d="M20 12v2a3 3 0 0 1-3 3H4"></path></svg>';
  var SVG_MODE_ONE = '<svg viewBox="0 0 24 24"><path d="M17 4l3 3-3 3"></path><path d="M4 12V10a3 3 0 0 1 3-3h13"></path><path d="M7 20l-3-3 3-3"></path><path d="M20 12v2a3 3 0 0 1-3 3H4"></path><path d="M11 10.4l1.3-0.9v5"></path></svg>';
  var SVG_MODE_SHUFFLE = '<svg viewBox="0 0 24 24"><path d="M3 7h3.5c2.4 0 4.2 10 7 10H20"></path><path d="M3 17h3.5c2.4 0 4.2-10 7-10H20"></path><path d="M17 4l3 3-3 3"></path><path d="M17 14l3 3-3 3"></path></svg>';

  var queueSongs = [], randomPool = [], allPlaylists = [], allArtists = [];
  var currentIdx = -1, isPlaying = false, playMode = 0, parsedLyrics = [], lastLyricIdx = -1, manualScrollUntil = 0;
  var homeSeg = 'rec', tempLocalAvatar = '', neteaseAvatar = localStorage.getItem(KEY_NETEASE_AVATAR) || '';
  var sheetSongsCache = [];

  function shuffleArr(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function buildRectCards(list) {
    if (!list || !list.length) return '<div class="mu-empty-tip">暂无歌曲</div>';
    return list.map(function (item) {
      var hasArt = item.pic ? ' has-art' : '';
      var bg = item.pic ? ' style="background-image:url(\'' + esc(item.pic) + '\')"' : '';
      return '<div class="mu-rect-card" data-song-id="' + esc(item.id) + '" data-song-title="' + esc(item.title) + '" data-song-sub="' + esc(item.sub) + '" data-song-pic="' + esc(item.pic) + '">' +
        '<div class="mu-rect-cover' + hasArt + '"' + bg + '>' + SVG_NOTE + '</div>' +
        '<div class="mu-rect-info"><div class="mu-rect-title">' + esc(item.title) + '</div><div class="mu-rect-sub">' + esc(item.sub) + '</div></div>' +
        '<div class="mu-rect-play">' + SVG_PLAY + '</div></div>';
    }).join('');
  }

  function buildPlaylistCards(list) {
    if (!list || !list.length) return '<div class="mu-empty-tip">正在加载歌单...</div>';
    return list.map(function (item) {
      var hasArt = item.pic ? ' has-art' : '';
      var bg = item.pic ? ' style="background-image:url(\'' + esc(item.pic) + '\')"' : '';
      return '<div class="mu-card" data-playlist-id="' + esc(item.pid) + '" data-playlist-name="' + esc(item.title) + '">' +
        '<div class="mu-cover' + hasArt + '"' + bg + '>' + esc(item.title) + '</div>' +
        '<div class="mu-card-title">' + esc(item.title) + '</div><div class="mu-card-sub">' + esc(item.sub) + '</div></div>';
    }).join('');
  }

  function buildArtistCards(list) {
    if (!list || !list.length) return '<div class="mu-empty-tip">正在加载艺人...</div>';
    return list.map(function (a) {
      var hasArt = a.pic ? ' has-art' : '';
      var bg = a.pic ? ' style="background-image:url(\'' + esc(a.pic) + '\')"' : '';
      return '<div class="mu-artist" data-artist-id="' + esc(a.aid) + '" data-artist-name="' + esc(a.name) + '">' +
        '<div class="mu-artist-pic' + hasArt + '"' + bg + '>' + esc(a.tag) + '</div>' +
        '<div class="mu-artist-name">' + esc(a.name) + '</div></div>';
    }).join('');
  }

  function buildQueueRows(list, activeIdx, markPlaying) {
    if (!list || !list.length) return '<div class="mu-empty-tip">列表为空</div>';
    return list.map(function (item, idx) {
      var hasArt = item.pic ? ' has-art' : '';
      var bg = item.pic ? ' style="background-image:url(\'' + esc(item.pic) + '\')"' : '';
      var isCur = markPlaying && idx === activeIdx;
      return '<div class="mu-q-row' + (isCur ? ' playing' : '') + '" data-sheet-idx="' + idx + '" data-song-id="' + esc(item.id) + '" data-song-title="' + esc(item.title) + '" data-song-sub="' + esc(item.sub) + '" data-song-pic="' + esc(item.pic) + '">' +
        '<div class="mu-q-cover' + hasArt + '"' + bg + '>' + SVG_NOTE + '</div>' +
        '<div class="mu-q-info"><div class="mu-q-title">' + esc(item.title) + '</div><div class="mu-q-sub">' + esc(item.sub) + '</div></div>' +
        '<div class="mu-q-badge">' + (isCur ? '播放中' : '') + '</div></div>';
    }).join('');
  }

  var inpAttrs = ' autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"';
  root.innerHTML =
    '<div class="mu-body" id="muBody">' +
      '<div class="mu-panel active" id="mu-panel-home">' +
        '<div class="mu-header"><div class="mu-back-sm" data-close-app>' + SVG_BACK + '</div><div class="mu-header-title">首页</div></div>' +
        '<div class="mu-seg-bar" id="muHomeSeg">' +
          '<div class="mu-seg-btn active" data-hseg="rec">推荐</div>' +
          '<div class="mu-seg-btn" data-hseg="pl">歌单</div>' +
          '<div class="mu-seg-btn" data-hseg="ar">艺人</div>' +
        '</div>' +
        '<div id="muHomeRecView">' +
          '<div class="mu-quick-grid">' +
            '<div class="mu-quick-card is-dark-card" id="muQuickDaily"><div class="mu-quick-ico">' + SVG_CAL + '</div><div><div class="mu-quick-title">每日推荐</div><div class="mu-quick-sub">为你定制的歌曲</div></div></div>' +
            '<div class="mu-quick-card" id="muQuickHot"><div class="mu-quick-ico">' + SVG_FLAME + '</div><div><div class="mu-quick-title">热歌榜</div><div class="mu-quick-sub">大家都在听</div></div></div>' +
          '</div>' +
          '<div class="mu-sec-head"><div class="mu-sec-title">开始收听</div><div class="mu-sec-act" id="muRefreshRandom">' + SVG_REFRESH + '<span>换一批</span></div></div>' +
          '<div class="mu-listen-list" id="muStartList"><div class="mu-empty-tip">正在随机挑歌...</div></div>' +
          '<div class="mu-sec-head"><div class="mu-sec-title">精选推荐歌单</div></div>' +
          '<div class="mu-shelf" id="muPlaylistShelf"><div class="mu-empty-tip">正在加载歌单...</div></div>' +
          '<div class="mu-sec-head"><div class="mu-sec-title">推荐艺人</div></div>' +
          '<div class="mu-shelf" id="muArtistShelf"><div class="mu-empty-tip">正在加载艺人...</div></div>' +
        '</div>' +
        '<div id="muHomePlView" style="display:none;"><div class="mu-grid-2" id="muPlGrid"></div></div>' +
        '<div id="muHomeArView" style="display:none;"><div class="mu-artist-grid" id="muArGrid"></div></div>' +
      '</div>' +

      '<div class="mu-panel" id="mu-panel-library">' +
        '<div class="mu-header"><div class="mu-back-sm" data-close-app>' + SVG_BACK + '</div><div class="mu-header-title">音乐库</div></div>' +
        '<div class="mu-quick-grid">' +
          '<div class="mu-quick-card is-dark-card" id="muLibLiked"><div class="mu-quick-ico">' + SVG_HEART + '</div><div><div class="mu-quick-title">我喜欢的音乐</div><div class="mu-quick-sub" id="muLibLikedSub">0 首红心歌曲</div></div></div>' +
          '<div class="mu-quick-card" id="muLibRecent"><div class="mu-quick-ico">' + SVG_NOTE + '</div><div><div class="mu-quick-title">最近播放</div><div class="mu-quick-sub" id="muLibRecentSub">0 首播放记录</div></div></div>' +
        '</div>' +
        '<div class="mu-sec-head"><div class="mu-sec-title">网易云歌单</div><div class="mu-sec-act" id="muLibSyncBtn">' + SVG_REFRESH + '<span>刷新</span></div></div>' +
        '<div class="mu-grid-2" id="muUserPlaylists"><div class="mu-empty-tip" style="grid-column:1/-1;">点击右下角头像登录网易云，即可同步你的歌单</div></div>' +
      '</div>' +

      '<div class="mu-panel" id="mu-panel-search">' +
        '<div class="mu-header"><div class="mu-back-sm" data-close-app>' + SVG_BACK + '</div><div class="mu-header-title">搜索</div></div>' +
        '<div class="mu-search-wrap">' +
          '<div class="mu-search-box">' + SVG_SEARCH + '<input type="text" class="mu-search-input" id="muSearchInput"' + inpAttrs + ' placeholder="艺人、歌曲、歌词以及更多内容"><div class="mu-search-clear" id="muSearchClear">×</div></div>' +
          '<div class="mu-search-results" id="muSearchResults"></div>' +
        '</div>' +
      '</div>' +

      '<div class="mu-panel" id="mu-panel-mine">' +
        '<div class="mu-header"><div class="mu-back-sm" data-close-app>' + SVG_BACK + '</div><div class="mu-header-title">我的</div></div>' +
        '<div class="mu-mine-wrap">' +
          '<div class="mu-mine-card" id="muCardProfile"><div class="mu-profile-row"><div class="mu-avatar" id="muAvatar">' + SVG_USER + '</div><div class="mu-profile-info"><div class="mu-profile-name" id="muUserName">点击设置昵称</div><div class="mu-profile-sub">编辑头像与资料</div></div>' + SVG_ARROW + '</div></div>' +
          '<div class="mu-mine-card" id="muCardLogin"><div class="mu-login-row"><div class="mu-profile-info"><div class="mu-profile-name">登录网易云音乐</div><div class="mu-profile-sub" id="muLoginSub">未登录（点击登录）</div></div>' + SVG_ARROW + '</div></div>' +
        '</div>' +
      '</div>' +
    '</div>' +

    '<div class="mu-mini-player" id="muMiniBar">' +
      '<div class="mu-mini-cover" id="muMiniCover">' + SVG_NOTE + '</div>' +
      '<div class="mu-mini-info" id="muMiniTitle">未在播放</div>' +
      '<div class="mu-mini-actions"><div class="mu-mini-ctrl" id="muMiniPlay">' + SVG_PLAY + '</div><div class="mu-mini-ctrl" id="muMiniNext">' + SVG_NEXT + '</div></div>' +
    '</div>' +

    '<div class="mu-dock-wrap">' +
      '<div class="mu-bottom-bar tab-0" id="muBottomBar">' +
        '<div class="mu-tab-indicator"></div>' +
        '<div class="mu-tab active" data-mu-tab="home" data-idx="0">' + SVG_HOME + '<span>首页</span></div>' +
        '<div class="mu-tab" data-mu-tab="library" data-idx="1">' + SVG_LIB + '<span>音乐库</span></div>' +
        '<div class="mu-tab" data-mu-tab="search" data-idx="2">' + SVG_SEARCH + '<span>搜索</span></div>' +
      '</div>' +
      '<div class="mu-dock-avatar-btn" id="muDockAvatarBtn" aria-label="我的">' +
        '<div class="mu-dock-avatar-inner" id="muDockAvatar">' + SVG_USER + '</div>' +
      '</div>' +
    '</div>' +

    '<div class="mu-player-sheet" id="muPlayerSheet">' +
      '<div class="mu-ps-grab-wrap" id="muPsClose"><div class="mu-ps-grab"></div></div>' +
      '<div class="mu-ps-stage" id="muPsStage">' +
        '<div class="mu-ps-art" id="muPsArt">' + SVG_NOTE + '</div>' +
        '<div class="mu-ps-lyrics" id="muPsLyrics"><div class="mu-lyric-line">点击封面查看歌词</div></div>' +
        '<div class="mu-back-cover-btn" id="muBackCoverBtn">封面</div>' +
      '</div>' +
      '<div>' +
        '<div class="mu-ps-meta-row"><div class="mu-ps-meta"><div class="mu-ps-title" id="muPsTitle">未在播放</div><div class="mu-ps-sub" id="muPsSub">点击歌曲开始播放</div></div><div class="mu-ps-like" id="muPsLikeBtn">' + SVG_HEART + '</div></div>' +
        '<div class="mu-ps-prog"><div class="mu-ps-bar" id="muPsBar"><div class="mu-ps-bar-fill" id="muPsProgFill"></div></div><div class="mu-ps-times"><span id="muPsCur">--:--</span><span id="muPsDur">--:--</span></div></div>' +
      '</div>' +
      '<div class="mu-ps-ctrls"><div class="mu-ps-btn" id="muPsPrev">' + SVG_PREV + '</div><div class="mu-ps-btn main" id="muPsPlay">' + SVG_PLAY + '</div><div class="mu-ps-btn" id="muPsNext">' + SVG_NEXT + '</div></div>' +
      '<div>' +
        '<div class="mu-ps-vol"><svg viewBox="0 0 24 24"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon></svg><input type="range" class="mu-vol-range" id="muVolRange" min="0" max="1" step="0.01" value="0.8"><svg viewBox="0 0 24 24"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.5 8.5a5 5 0 0 1 0 7"></path></svg></div>' +
        '<div class="mu-ps-footer"><div class="mu-ps-fbtn" id="muPsModeBtn">' + SVG_MODE_LOOP + '</div><div class="mu-ps-fbtn" id="muPsQueueBtn"><svg viewBox="0 0 24 24"><line x1="8" y1="6" x2="21" y2="6"></line><line x1="8" y1="12" x2="21" y2="12"></line><line x1="8" y1="18" x2="21" y2="18"></line><circle cx="4" cy="6" r="1"></circle><circle cx="4" cy="12" r="1"></circle><circle cx="4" cy="18" r="1"></circle></svg></div></div>' +
      '</div>' +
    '</div>' +

    '<div class="mu-modal" id="muQueueModal"><div class="mu-sheet"><div class="mu-sheet-head"><div class="mu-sheet-title" id="muSheetTitle">播放列表</div><div class="mu-sheet-btn" id="muSheetPlayAll" style="display:none;">播放全部</div><div class="mu-sheet-btn" id="muCloseQueue">关闭</div></div><div class="mu-queue-list" id="muQueueList"></div></div></div>' +

    '<div class="mu-modal top-dialog" id="muProfileModal"><div class="mu-dialog"><div class="mu-dialog-close" id="muCancelProfile">×</div><div class="mu-dialog-title">编辑资料</div><div class="mu-sheet-avatar-wrap"><div class="mu-sheet-avatar" id="muSheetAvatar">' + SVG_USER + '</div><div class="mu-profile-sub">点击头像从相册上传</div></div><div class="mu-input-card"><input type="text" class="mu-text-input" id="muNameInput"' + inpAttrs + ' placeholder="输入你的名字"></div><div class="mu-primary-btn" id="muSaveProfile">保存</div></div></div>' +

    '<div class="mu-modal top-dialog" id="muLoginModal"><div class="mu-dialog"><div class="mu-dialog-close" id="muCloseLogin">×</div><div class="mu-dialog-title">登录网易云音乐</div><div class="mu-seg-4" id="muLoginTabs"><div class="mu-seg-tab active" data-ltab="sms">验证码</div><div class="mu-seg-tab" data-ltab="pwd">密码</div><div class="mu-seg-tab" data-ltab="cookie">Cookie</div><div class="mu-seg-tab" data-ltab="qr">扫码</div></div>' +
      '<div class="mu-login-panel active" id="ltab-sms"><div class="mu-input-card"><input type="tel" class="mu-text-input" id="muSmsPhone"' + inpAttrs + ' placeholder="手机号"></div><div class="mu-input-card"><input type="text" class="mu-text-input" id="muSmsCode"' + inpAttrs + ' placeholder="短信验证码"><div class="mu-code-btn" id="muSendCodeBtn">获取验证码</div></div><div class="mu-primary-btn" id="muSmsLoginBtn">登录</div></div>' +
      '<div class="mu-login-panel" id="ltab-pwd"><div class="mu-input-card"><input type="tel" class="mu-text-input" id="muPwdPhone"' + inpAttrs + ' placeholder="手机号"></div><div class="mu-input-card"><input type="password" class="mu-text-input" id="muPwdPass"' + inpAttrs + ' placeholder="密码"></div><div class="mu-primary-btn" id="muPwdLoginBtn">登录</div></div>' +
      '<div class="mu-login-panel" id="ltab-cookie"><div class="mu-input-card"><input type="text" class="mu-text-input" id="muCookieInput"' + inpAttrs + ' placeholder="粘贴网易云 Cookie"></div><div class="mu-primary-btn" id="muCookieLoginBtn">保存登录</div></div>' +
      '<div class="mu-login-panel" id="ltab-qr"><div class="mu-qr-box"><img class="mu-qr-img" id="muQrImg" alt=""><div class="mu-primary-btn" id="muGetQrBtn">获取登录二维码</div></div></div>' +
      '<div class="mu-dialog-tip" id="muLoginTip">未注册的手机号将自动创建账号</div><div class="mu-dialog-tip" id="muLogoutBtn" style="display:none;font-weight:600;cursor:pointer;">退出当前账号</div>' +
    '</div></div>' +
    '<input type="file" id="muAvatarInput" accept="image/*" style="display:none;"><audio id="muAudio" preload="none"></audio>';

  /* 统一触控按压反馈（滑动超 10px 自动取消） */
  (function bindPress() {
    var sel = '.mu-back-sm,.mu-seg-btn,.mu-quick-card,.mu-sec-act,.mu-rect-card,.mu-card,.mu-artist,.mu-mine-card,.mu-mini-player,.mu-mini-ctrl,.mu-tab,.mu-dock-avatar-btn,.mu-primary-btn,.mu-q-row,.mu-ps-btn,.mu-ps-fbtn,.mu-ps-like';
    var act = null, sx = 0, sy = 0;
    function clr() { if (act) { act.classList.remove('is-pressed'); act = null; } }
    root.addEventListener('touchstart', function (e) {
      var el = e.target.closest(sel), t = e.touches && e.touches[0];
      clr();
      if (el && t) { act = el; sx = t.clientX; sy = t.clientY; el.classList.add('is-pressed'); }
    }, { passive: true });
    root.addEventListener('touchmove', function (e) {
      if (!act) return;
      var t = e.touches && e.touches[0];
      if (t && (Math.abs(t.clientX - sx) > 10 || Math.abs(t.clientY - sy) > 10)) clr();
    }, { passive: true });
    root.addEventListener('touchend', clr, { passive: true });
    root.addEventListener('touchcancel', clr, { passive: true });
  })();

  /* 底栏切换 */
  var bottomBar = document.getElementById('muBottomBar');
  var dockAvatarBtn = document.getElementById('muDockAvatarBtn');
  var tabs = root.querySelectorAll('.mu-tab');

  function switchTab(target, idx) {
    var isMine = target === 'mine';
    tabs.forEach(function (t) { t.classList.toggle('active', !isMine && t.getAttribute('data-mu-tab') === target); });
    dockAvatarBtn.classList.toggle('active', isMine);
    if (isMine) {
      bottomBar.classList.add('is-mine');
    } else {
      bottomBar.className = 'mu-bottom-bar tab-' + idx;
    }
    root.querySelectorAll('.mu-panel').forEach(function (p) {
      p.classList.toggle('active', p.id === 'mu-panel-' + target);
    });
    if (target === 'library') renderLibraryStats();
    document.getElementById('muBody').scrollTop = 0;
  }

  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      switchTab(tab.getAttribute('data-mu-tab'), tab.getAttribute('data-idx'));
    });
  });
  dockAvatarBtn.addEventListener('click', function () { switchTab('mine', -1); });

  /* 首页分段切换 */
  document.getElementById('muHomeSeg').addEventListener('click', function (e) {
    var btn = e.target.closest('[data-hseg]');
    if (!btn) return;
    homeSeg = btn.getAttribute('data-hseg');
    root.querySelectorAll('#muHomeSeg .mu-seg-btn').forEach(function (b) { b.classList.toggle('active', b === btn); });
    document.getElementById('muHomeRecView').style.display = homeSeg === 'rec' ? '' : 'none';
    document.getElementById('muHomePlView').style.display = homeSeg === 'pl' ? '' : 'none';
    document.getElementById('muHomeArView').style.display = homeSeg === 'ar' ? '' : 'none';
  });

  /* 播放器核心 */
  var audio = document.getElementById('muAudio');
  var miniTitle = document.getElementById('muMiniTitle'), miniCover = document.getElementById('muMiniCover'), miniPlay = document.getElementById('muMiniPlay');
  var psStage = document.getElementById('muPsStage'), psArt = document.getElementById('muPsArt'), psLyrics = document.getElementById('muPsLyrics'), backCoverBtn = document.getElementById('muBackCoverBtn');
  var psTitle = document.getElementById('muPsTitle'), psSub = document.getElementById('muPsSub'), psPlay = document.getElementById('muPsPlay'), psLikeBtn = document.getElementById('muPsLikeBtn');
  var psProgFill = document.getElementById('muPsProgFill'), psCur = document.getElementById('muPsCur'), psDur = document.getElementById('muPsDur');
  var playerSheet = document.getElementById('muPlayerSheet'), volRange = document.getElementById('muVolRange'), modeBtn = document.getElementById('muPsModeBtn');

  function renderModeBtn() {
    modeBtn.innerHTML = playMode === 0 ? SVG_MODE_LOOP : (playMode === 1 ? SVG_MODE_ONE : SVG_MODE_SHUFFLE);
  }
  modeBtn.addEventListener('click', function () { playMode = (playMode + 1) % 3; renderModeBtn(); });

  function applyVolume(v) {
    var num = Math.max(0, Math.min(1, parseFloat(v)));
    audio.volume = num; audio.muted = (num === 0);
    var pct = Math.round(num * 100);
    volRange.style.background = 'linear-gradient(90deg, currentColor ' + pct + '%, rgba(128,128,128,0.22) ' + pct + '%)';
  }
  var savedVol = localStorage.getItem('music_volume');
  if (savedVol !== null) volRange.value = savedVol;
  applyVolume(volRange.value);
  volRange.addEventListener('input', function () { localStorage.setItem('music_volume', this.value); applyVolume(this.value); });

  function setLyricsVisible(show) {
    psStage.classList.toggle('lyrics-on', show);
    backCoverBtn.style.display = show ? 'block' : 'none';
  }

  function loadLyrics(songId) {
    parsedLyrics = []; lastLyricIdx = -1;
    if (!songId) { psLyrics.innerHTML = '<div class="mu-lyric-line">暂无歌词</div>'; return; }
    psLyrics.innerHTML = '<div class="mu-lyric-line">正在加载歌词...</div>';
    fetch(getApiBase() + '/lyric?id=' + songId)
      .then(function (r) { return r.json(); })
      .then(function (res) {
        var raw = res.lrc && res.lrc.lyric;
        if (!raw) { psLyrics.innerHTML = '<div class="mu-lyric-line">暂无歌词</div>'; return; }
        var lines = [];
        raw.split('\n').forEach(function (line) {
          var m = line.match(/\[(\d+):(\d+(?:\.\d+)?)\](.*)/);
          if (m && m[3].trim()) lines.push({ time: parseInt(m[1], 10) * 60 + parseFloat(m[2]), text: m[3].trim() });
        });
        parsedLyrics = lines;
        if (!lines.length) { psLyrics.innerHTML = '<div class="mu-lyric-line">纯音乐，请欣赏</div>'; return; }
        psLyrics.innerHTML = lines.map(function (l, i) { return '<div class="mu-lyric-line" data-lrc-idx="' + i + '" data-lrc-time="' + l.time + '">' + esc(l.text) + '</div>'; }).join('');
      }).catch(function () { psLyrics.innerHTML = '<div class="mu-lyric-line">歌词加载失败</div>'; });
  }

  psArt.addEventListener('click', function () { setLyricsVisible(true); });
  backCoverBtn.addEventListener('click', function (e) { e.stopPropagation(); setLyricsVisible(false); });
  psLyrics.addEventListener('touchstart', function () { manualScrollUntil = Date.now() + 4500; }, { passive: true });
  psLyrics.addEventListener('scroll', function () { manualScrollUntil = Date.now() + 4500; }, { passive: true });
  psLyrics.addEventListener('click', function (e) {
    var line = e.target.closest('.mu-lyric-line[data-lrc-time]');
    if (line) {
      e.stopPropagation();
      var t = parseFloat(line.getAttribute('data-lrc-time'));
      if (!isNaN(t)) {
        audio.currentTime = t; manualScrollUntil = 0;
        if (audio.paused && audio.src) { isPlaying = true; audio.play().catch(function () {}); syncPlayIcons(); }
      }
      return;
    }
    setLyricsVisible(false);
  });

  function syncPlayIcons() { var icon = isPlaying ? SVG_PAUSE : SVG_PLAY; miniPlay.innerHTML = icon; psPlay.innerHTML = icon; }
  function applyArt(el, baseCls, pic) {
    if (pic) { el.className = baseCls + ' has-art'; el.style.backgroundImage = 'url("' + pic + '")'; }
    else { el.className = baseCls; el.style.backgroundImage = ''; }
  }

  function recordRecent(item) {
    if (!item || !item.title) return;
    var list = loadJSON(KEY_RECENT, []).filter(function (x) { return String(x.id || x.title) !== String(item.id || item.title); });
    list.unshift({ id: item.id || '', title: item.title, sub: item.sub || '', pic: item.pic || '' });
    saveJSON(KEY_RECENT, list.slice(0, 30));
    renderLibraryStats();
  }

  function isSongLiked(item) {
    if (!item) return false;
    var key = String(item.id || item.title);
    return loadJSON(KEY_LIKED, []).some(function (x) { return String(x.id || x.title) === key; });
  }

  function syncLikeUI(item) { psLikeBtn.classList.toggle('liked', isSongLiked(item)); }

  psLikeBtn.addEventListener('click', function () {
    var cur = queueSongs[currentIdx];
    if (!cur) return;
    var key = String(cur.id || cur.title);
    var list = loadJSON(KEY_LIKED, []);
    var idx = list.findIndex(function (x) { return String(x.id || x.title) === key; });
    if (idx !== -1) list.splice(idx, 1);
    else list.unshift({ id: cur.id || '', title: cur.title, sub: cur.sub || '', pic: cur.pic || '' });
    saveJSON(KEY_LIKED, list);
    syncLikeUI(cur);
    renderLibraryStats();
  });

  function playSongObj(item) {
    if (!item) return;
    miniTitle.textContent = item.title + (item.sub ? ' - ' + item.sub : '');
    psTitle.textContent = item.title;
    psSub.textContent = item.sub || '';
    applyArt(miniCover, 'mu-mini-cover', item.pic);
    applyArt(psArt, 'mu-ps-art', item.pic);
    isPlaying = true;
    syncPlayIcons();
    syncLikeUI(item);
    recordRecent(item);
    loadLyrics(item.id);
    if (item.id) {
      var cookie = localStorage.getItem('music_netease_cookie') || '';
      fetch(getApiBase() + '/song/url/v1?id=' + item.id + '&level=standard' + (cookie ? '&cookie=' + encodeURIComponent(cookie) : ''))
        .then(function (r) { return r.json(); })
        .then(function (u) {
          var mp3 = u.data && u.data[0] && u.data[0].url;
          if (mp3) { audio.src = mp3.replace(/^http:\/\//, 'https://'); audio.play().catch(function () {}); }
        }).catch(function () {});
    }
  }

  function playByIndex(idx) {
    if (!queueSongs.length) return;
    if (idx < 0) idx = queueSongs.length - 1;
    if (idx >= queueSongs.length) idx = 0;
    currentIdx = idx;
    playSongObj(queueSongs[idx]);
  }

  function playNextAuto() {
    if (!queueSongs.length) return;
    if (playMode === 1) { audio.currentTime = 0; audio.play().catch(function () {}); }
    else if (playMode === 2 && queueSongs.length > 1) {
      var r = Math.floor(Math.random() * queueSongs.length);
      if (r === currentIdx) r = (r + 1) % queueSongs.length;
      playByIndex(r);
    } else { playByIndex(currentIdx + 1); }
  }

  function togglePlay() {
    if (currentIdx === -1 && queueSongs.length) { playByIndex(0); return; }
    if (currentIdx === -1) return;
    isPlaying = !isPlaying;
    if (audio.src) { if (isPlaying) audio.play().catch(function () {}); else audio.pause(); }
    syncPlayIcons();
  }

  audio.addEventListener('ended', playNextAuto);

  /* 通用曲目抽屉（播放列表 / 歌单详情 / 艺人热门 / 收藏 / 最近） */
  var muQueueModal = document.getElementById('muQueueModal');
  var muQueueList = document.getElementById('muQueueList');
  var muSheetTitle = document.getElementById('muSheetTitle');
  var muSheetPlayAll = document.getElementById('muSheetPlayAll');

  function openSongSheet(title, list, isCurrentQueue) {
    muSheetTitle.textContent = title || '播放列表';
    sheetSongsCache = list || [];
    muSheetPlayAll.style.display = (!isCurrentQueue && sheetSongsCache.length) ? '' : 'none';
    muQueueList.innerHTML = buildQueueRows(sheetSongsCache, isCurrentQueue ? currentIdx : -1, isCurrentQueue);
    muQueueModal.classList.add('open');
  }

  muSheetPlayAll.addEventListener('click', function () {
    if (!sheetSongsCache.length) return;
    queueSongs = sheetSongsCache.slice();
    muQueueModal.classList.remove('open');
    playByIndex(0);
  });
  document.getElementById('muCloseQueue').addEventListener('click', function () { muQueueModal.classList.remove('open'); });
  muQueueModal.addEventListener('click', function (e) { if (e.target === this) this.classList.remove('open'); });
  document.getElementById('muPsQueueBtn').addEventListener('click', function () { openSongSheet('播放列表', queueSongs, true); });

  function mapTrack(t) {
    var al = t.al || t.album || {};
    var ar = t.ar || t.artists || [];
    return {
      id: t.id,
      title: t.name || '未知歌曲',
      sub: ar.map(function (a) { return a.name; }).join('/') || '未知艺人',
      pic: httpsPic(al.picUrl || (t.song && t.song.album && t.song.album.picUrl) || t.picUrl || '')
    };
  }

  function fetchPlaylistTracks(pid, name, autoPlay) {
    if (!pid) return;
    var cookie = localStorage.getItem('music_netease_cookie') || '';
    if (!autoPlay) openSongSheet(name || '歌单', [], false);
    muQueueList.innerHTML = '<div class="mu-empty-tip">正在加载曲目...</div>';
    fetch(getApiBase() + '/playlist/track/all?id=' + pid + '&limit=30' + (cookie ? '&cookie=' + encodeURIComponent(cookie) : ''))
      .then(function (r) { return r.json(); })
      .then(function (res) {
        var list = (res.songs || []).map(mapTrack);
        if (!list.length) { muQueueList.innerHTML = '<div class="mu-empty-tip">暂无可播曲目</div>'; return; }
        if (autoPlay) { queueSongs = list; playByIndex(0); }
        else openSongSheet(name || '歌单', list, false);
      }).catch(function () { muQueueList.innerHTML = '<div class="mu-empty-tip">歌单加载失败</div>'; });
  }

  /* 每日推荐 & 热歌榜 */
  document.getElementById('muQuickDaily').addEventListener('click', function () {
    var cookie = localStorage.getItem('music_netease_cookie') || '';
    openSongSheet('每日推荐', [], false);
    muQueueList.innerHTML = '<div class="mu-empty-tip">正在生成每日推荐...</div>';
    if (cookie) {
      fetch(getApiBase() + '/recommend/songs?cookie=' + encodeURIComponent(cookie))
        .then(function (r) { return r.json(); })
        .then(function (res) {
          var songs = (res.data && res.data.dailySongs) || [];
          if (songs.length) openSongSheet('每日推荐', songs.map(mapTrack), false);
          else openSongSheet('每日推荐', shuffleArr(randomPool).slice(0, 15), false);
        }).catch(function () { openSongSheet('每日推荐', shuffleArr(randomPool).slice(0, 15), false); });
    } else {
      openSongSheet('每日推荐', shuffleArr(randomPool).slice(0, 15), false);
    }
  });

  document.getElementById('muQuickHot').addEventListener('click', function () {
    fetchPlaylistTracks('3778678', '热歌榜', false);
  });

  /* 点击歌曲 / 歌单 / 艺人 */
  root.addEventListener('click', function (e) {
    var songEl = e.target.closest('[data-song-title]');
    if (songEl) {
      var item = {
        id: songEl.getAttribute('data-song-id') || '',
        title: songEl.getAttribute('data-song-title'),
        sub: songEl.getAttribute('data-song-sub') || '',
        pic: songEl.getAttribute('data-song-pic') || ''
      };
      var sIdx = songEl.getAttribute('data-sheet-idx');
      if (sIdx !== null && sheetSongsCache.length && muQueueModal.classList.contains('open')) {
        queueSongs = sheetSongsCache.slice();
        currentIdx = parseInt(sIdx, 10) || 0;
        playSongObj(queueSongs[currentIdx]);
      } else {
        var found = queueSongs.findIndex(function (x) { return String(x.id || x.title) === String(item.id || item.title); });
        if (found !== -1) currentIdx = found;
        else { queueSongs.unshift(item); currentIdx = 0; }
        playSongObj(item);
      }
      muQueueModal.classList.remove('open');
      return;
    }

    var plEl = e.target.closest('[data-playlist-id]');
    if (plEl) {
      fetchPlaylistTracks(plEl.getAttribute('data-playlist-id'), plEl.getAttribute('data-playlist-name'), false);
      return;
    }

    var arEl = e.target.closest('[data-artist-id]');
    if (arEl) {
      var aid = arEl.getAttribute('data-artist-id'), aname = arEl.getAttribute('data-artist-name');
      if (!aid) return;
      openSongSheet(aname + ' · 热门歌曲', [], false);
      muQueueList.innerHTML = '<div class="mu-empty-tip">正在加载热门歌曲...</div>';
      fetch(getApiBase() + '/artist/top/song?id=' + aid)
        .then(function (r) { return r.json(); })
        .then(function (res) {
          var list = (res.songs || []).slice(0, 25).map(mapTrack);
          openSongSheet(aname + ' · 热门歌曲', list, false);
        }).catch(function () { muQueueList.innerHTML = '<div class="mu-empty-tip">加载失败</div>'; });
    }
  });

  miniPlay.addEventListener('click', function (e) { e.stopPropagation(); togglePlay(); });
  document.getElementById('muMiniNext').addEventListener('click', function (e) { e.stopPropagation(); playNextAuto(); });
  psPlay.addEventListener('click', togglePlay);
  document.getElementById('muPsNext').addEventListener('click', playNextAuto);
  document.getElementById('muPsPrev').addEventListener('click', function () { playByIndex(currentIdx - 1); });
  document.getElementById('muPsBar').addEventListener('click', function (e) {
    if (!audio.duration) return;
    var rect = this.getBoundingClientRect();
    audio.currentTime = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)) * audio.duration;
  });
  document.getElementById('muMiniBar').addEventListener('click', function () { playerSheet.classList.add('open'); });
  document.getElementById('muPsClose').addEventListener('click', function () { playerSheet.classList.remove('open'); });

  function fmtTime(sec) {
    if (!sec || isNaN(sec)) return '--:--';
    var m = Math.floor(sec / 60), s = Math.floor(sec % 60);
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }

  /* 歌词平滑居中滚动（用 scrollTop 替代 scrollIntoView） */
  audio.addEventListener('timeupdate', function () {
    if (!audio.duration) return;
    psProgFill.style.width = (audio.currentTime / audio.duration * 100) + '%';
    psCur.textContent = fmtTime(audio.currentTime);
    psDur.textContent = fmtTime(audio.duration);
    if (parsedLyrics.length) {
      var curT = audio.currentTime, activeIdx = 0;
      for (var i = 0; i < parsedLyrics.length; i++) if (curT >= parsedLyrics[i].time) activeIdx = i;
      if (activeIdx !== lastLyricIdx) {
        lastLyricIdx = activeIdx;
        var lrcEls = psLyrics.querySelectorAll('.mu-lyric-line');
        lrcEls.forEach(function (el, idx) {
          var on = idx === activeIdx;
          el.classList.toggle('active', on);
          if (on && psStage.classList.contains('lyrics-on') && Date.now() > manualScrollUntil) {
            var targetTop = Math.max(0, el.offsetTop - psLyrics.clientHeight / 2 + el.clientHeight / 2);
            if (typeof psLyrics.scrollTo === 'function') psLyrics.scrollTo({ top: targetTop, behavior: 'smooth' });
            else psLyrics.scrollTop = targetTop;
          }
        });
      }
    }
  });

  /* 首页随机拉歌 & 歌单 & 艺人 */
  function renderRandomStart() {
    if (!randomPool.length) return;
    var picks = shuffleArr(randomPool).slice(0, 3);
    document.getElementById('muStartList').innerHTML = buildRectCards(picks);
    if (!queueSongs.length) queueSongs = picks.slice();
  }

  document.getElementById('muRefreshRandom').addEventListener('click', function () {
    if (randomPool.length > 3) renderRandomStart();
    else hydrateHomeFromApi();
  });

  function hydrateHomeFromApi() {
    var base = getApiBase();
    fetch(base + '/personalized/newsong?limit=24')
      .then(function (r) { return r.json(); })
      .then(function (res) {
        var list = (res.result || []).map(function (item) {
          var s = item.song || {};
          return {
            id: item.id || s.id,
            title: item.name || s.name || '未知歌曲',
            sub: (s.artists || []).map(function (a) { return a.name; }).join('/') || '推荐新歌',
            pic: httpsPic(item.picUrl || (s.album && s.album.picUrl) || '')
          };
        });
        if (list.length) { randomPool = list; renderRandomStart(); }
        else document.getElementById('muStartList').innerHTML = '<div class="mu-empty-tip">暂时没拉到推荐歌曲，点右上角重试</div>';
      }).catch(function () { document.getElementById('muStartList').innerHTML = '<div class="mu-empty-tip">网络开小差了，点右上角换一批重试</div>'; });

    fetch(base + '/personalized?limit=24')
      .then(function (r) { return r.json(); })
      .then(function (res) {
        var list = shuffleArr(res.result || []);
        if (!list.length) return;
        allPlaylists = list.map(function (p) {
          return { pid: p.id, title: p.name, sub: Math.round((p.playCount || 10000) / 10000) + '万播放', pic: httpsPic(p.picUrl) };
        });
        document.getElementById('muPlaylistShelf').innerHTML = buildPlaylistCards(allPlaylists.slice(0, 8));
        document.getElementById('muPlGrid').innerHTML = buildPlaylistCards(allPlaylists.slice(0, 14));
      }).catch(function () {});

    fetch(base + '/top/artists?offset=0&limit=30')
      .then(function (r) { return r.json(); })
      .then(function (res) {
        var list = shuffleArr(res.artists || []);
        if (!list.length) return;
        allArtists = list.map(function (a) {
          return { aid: a.id, name: a.name, tag: a.name.slice(0, 1), pic: httpsPic(a.img1v1Url || a.picUrl) };
        });
        document.getElementById('muArtistShelf').innerHTML = buildArtistCards(allArtists.slice(0, 8));
        document.getElementById('muArGrid').innerHTML = buildArtistCards(allArtists.slice(0, 15));
      }).catch(function () {});
  }
  hydrateHomeFromApi();

  /* 音乐库数据 */
  function renderLibraryStats() {
    var liked = loadJSON(KEY_LIKED, []), recent = loadJSON(KEY_RECENT, []);
    document.getElementById('muLibLikedSub').textContent = liked.length + ' 首红心歌曲';
    document.getElementById('muLibRecentSub').textContent = recent.length + ' 首播放记录';
  }
  renderLibraryStats();

  document.getElementById('muLibLiked').addEventListener('click', function () {
    openSongSheet('我喜欢的音乐', loadJSON(KEY_LIKED, []), false);
  });
  document.getElementById('muLibRecent').addEventListener('click', function () {
    openSongSheet('最近播放', loadJSON(KEY_RECENT, []), false);
  });

  function loadNeteaseUserPlaylists(uid) {
    var box = document.getElementById('muUserPlaylists');
    if (!uid) { box.innerHTML = '<div class="mu-empty-tip" style="grid-column:1/-1;">点击右下角头像登录网易云，即可同步你的歌单</div>'; return; }
    box.innerHTML = '<div class="mu-empty-tip" style="grid-column:1/-1;">正在同步网易云歌单...</div>';
    var cookie = localStorage.getItem('music_netease_cookie') || '';
    fetch(getApiBase() + '/user/playlist?uid=' + uid + '&limit=20' + (cookie ? '&cookie=' + encodeURIComponent(cookie) : ''))
      .then(function (r) { return r.json(); })
      .then(function (res) {
        var pls = (res.playlist || []).map(function (p) {
          return { pid: p.id, title: p.name, sub: (p.trackCount || 0) + ' 首歌曲', pic: httpsPic(p.coverImgUrl) };
        });
        box.innerHTML = pls.length ? buildPlaylistCards(pls) : '<div class="mu-empty-tip" style="grid-column:1/-1;">暂未找到公开歌单</div>';
      }).catch(function () { box.innerHTML = '<div class="mu-empty-tip" style="grid-column:1/-1;">歌单同步失败，请稍后刷新</div>'; });
  }

  /* 搜索 */
  var muSearchInput = document.getElementById('muSearchInput'), muSearchResults = document.getElementById('muSearchResults'), muSearchClear = document.getElementById('muSearchClear');
  var searchTimer = null;
  muSearchClear.addEventListener('click', function () {
    muSearchInput.value = ''; muSearchClear.classList.remove('show'); muSearchResults.innerHTML = ''; muSearchInput.focus();
  });
  muSearchInput.addEventListener('input', function () {
    var kw = this.value.trim();
    muSearchClear.classList.toggle('show', !!kw);
    clearTimeout(searchTimer);
    if (!kw) { muSearchResults.innerHTML = ''; return; }
    searchTimer = setTimeout(function () {
      fetch(getApiBase() + '/cloudsearch?keywords=' + encodeURIComponent(kw) + '&limit=20')
        .then(function (r) { return r.json(); })
        .then(function (res) {
          var songs = (res.result && res.result.songs) || [];
          muSearchResults.innerHTML = songs.length ? buildRectCards(songs.map(mapTrack)) : '<div class="mu-empty-tip">没有搜到相关歌曲</div>';
        }).catch(function () { muSearchResults.innerHTML = '<div class="mu-empty-tip">搜索失败，请重试</div>'; });
    }, 350);
  });

  /* 个人资料 & 独立圆形底栏头像联动 */
  var muAvatar = document.getElementById('muAvatar'), muDockAvatar = document.getElementById('muDockAvatar'), muUserName = document.getElementById('muUserName');
  var muProfileModal = document.getElementById('muProfileModal'), muSheetAvatar = document.getElementById('muSheetAvatar'), muNameInput = document.getElementById('muNameInput'), muAvatarInput = document.getElementById('muAvatarInput');

  function syncProfileUI() {
    var name = localStorage.getItem('music_user_name') || '';
    var finalAvatar = tempLocalAvatar || neteaseAvatar || '';
    muUserName.textContent = name || '点击设置昵称';
    [muAvatar, muDockAvatar].forEach(function (el) {
      if (finalAvatar) { el.style.backgroundImage = 'url("' + finalAvatar + '")'; el.classList.add('has-img'); }
      else { el.style.backgroundImage = ''; el.classList.remove('has-img'); }
    });
  }

  if (window.PhoneDB && typeof PhoneDB.get === 'function') {
    PhoneDB.get('music_user_avatar').then(function (url) { tempLocalAvatar = url || ''; syncProfileUI(); }).catch(syncProfileUI);
  } else syncProfileUI();

  document.getElementById('muCardProfile').addEventListener('click', function () {
    muNameInput.value = localStorage.getItem('music_user_name') || '';
    var showAv = tempLocalAvatar || neteaseAvatar || '';
    if (showAv) { muSheetAvatar.style.backgroundImage = 'url("' + showAv + '")'; muSheetAvatar.classList.add('has-img'); }
    else { muSheetAvatar.style.backgroundImage = ''; muSheetAvatar.classList.remove('has-img'); }
    muProfileModal.classList.add('open');
  });

  muSheetAvatar.addEventListener('click', function () { muAvatarInput.click(); });
  muAvatarInput.addEventListener('change', function () {
    var file = this.files && this.files[0]; this.value = '';
    if (!file) return;
    var objUrl = URL.createObjectURL(file), img = new Image();
    img.onload = function () {
      URL.revokeObjectURL(objUrl);
      var max = 360, w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
      if (w > max || h > max) { if (w >= h) { h = Math.round(h * max / w); w = max; } else { w = Math.round(w * max / h); h = max; } }
      var c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(img, 0, 0, w, h);
      tempLocalAvatar = c.toDataURL('image/jpeg', 0.82);
      muSheetAvatar.style.backgroundImage = 'url("' + tempLocalAvatar + '")';
      muSheetAvatar.classList.add('has-img');
    };
    img.onerror = function () { URL.revokeObjectURL(objUrl); };
    img.src = objUrl;
  });

  document.getElementById('muCancelProfile').addEventListener('click', function () { muProfileModal.classList.remove('open'); });
  muProfileModal.addEventListener('click', function (e) { if (e.target === this) this.classList.remove('open'); });
  document.getElementById('muSaveProfile').addEventListener('click', function () {
    localStorage.setItem('music_user_name', muNameInput.value.trim());
    if (tempLocalAvatar && window.PhoneDB && typeof PhoneDB.set === 'function') PhoneDB.set('music_user_avatar', tempLocalAvatar);
    syncProfileUI();
    muProfileModal.classList.remove('open');
  });

  /* 网易云登录与状态同步 */
  var muLoginModal = document.getElementById('muLoginModal'), muLoginTip = document.getElementById('muLoginTip'), muLoginSub = document.getElementById('muLoginSub'), muLogoutBtn = document.getElementById('muLogoutBtn'), muQrImg = document.getElementById('muQrImg');
  var qrTimer = null;

  function fetchLoginProfile(ck) {
    if (!ck) { loadNeteaseUserPlaylists(''); return; }
    fetch(getApiBase() + '/login/status?cookie=' + encodeURIComponent(ck))
      .then(function (r) { return r.json(); })
      .then(function (st) {
        var prof = st.data && st.data.profile;
        if (!prof) return;
        if (!localStorage.getItem('music_user_name') && prof.nickname) localStorage.setItem('music_user_name', prof.nickname);
        if (prof.avatarUrl) {
          neteaseAvatar = httpsPic(prof.avatarUrl);
          localStorage.setItem(KEY_NETEASE_AVATAR, neteaseAvatar);
        }
        syncProfileUI();
        if (prof.userId) loadNeteaseUserPlaylists(prof.userId);
      }).catch(function () {});
  }

  function syncLoginStatus() {
    var ck = localStorage.getItem('music_netease_cookie');
    muLoginSub.textContent = ck ? '已登录网易云音乐' : '未登录（点击登录）';
    muLogoutBtn.style.display = ck ? 'block' : 'none';
    if (ck) fetchLoginProfile(ck);
    else loadNeteaseUserPlaylists('');
  }
  syncLoginStatus();

  document.getElementById('muLibSyncBtn').addEventListener('click', function () {
    var ck = localStorage.getItem('music_netease_cookie');
    if (ck) fetchLoginProfile(ck);
    else muLoginModal.classList.add('open');
  });

  function finishLogin(ck) {
    localStorage.setItem('music_netease_cookie', ck);
    muLoginTip.textContent = '登录成功！';
    syncLoginStatus();
    setTimeout(function () { muLoginModal.classList.remove('open'); }, 700);
  }

  root.querySelectorAll('.mu-seg-tab').forEach(function (t) {
    t.addEventListener('click', function () {
      root.querySelectorAll('.mu-seg-tab').forEach(function (x) { x.classList.remove('active'); });
      t.classList.add('active');
      var target = t.getAttribute('data-ltab');
      root.querySelectorAll('.mu-login-panel').forEach(function (p) { p.classList.toggle('active', p.id === 'ltab-' + target); });
    });
  });

  document.getElementById('muCardLogin').addEventListener('click', function () {
    muLoginTip.textContent = '未注册的手机号将自动创建账号';
    muLoginModal.classList.add('open');
  });
  document.getElementById('muCloseLogin').addEventListener('click', function () { clearInterval(qrTimer); muLoginModal.classList.remove('open'); });
  muLoginModal.addEventListener('click', function (e) { if (e.target === this) { clearInterval(qrTimer); this.classList.remove('open'); } });

  muLogoutBtn.addEventListener('click', function () {
    clearInterval(qrTimer);
    localStorage.removeItem('music_netease_cookie');
    localStorage.removeItem(KEY_NETEASE_AVATAR);
    neteaseAvatar = '';
    muQrImg.style.display = 'none';
    muLoginTip.textContent = '已退出登录';
    syncProfileUI();
    syncLoginStatus();
  });

  document.getElementById('muSendCodeBtn').addEventListener('click', function () {
    var phoneNum = document.getElementById('muSmsPhone').value.trim();
    if (!phoneNum) { muLoginTip.textContent = '请先输入手机号'; return; }
    muLoginTip.textContent = '正在发送验证码...';
    fetch(getApiBase() + '/captcha/sent?phone=' + encodeURIComponent(phoneNum))
      .then(function (r) { return r.json(); })
      .then(function (res) { muLoginTip.textContent = res.code === 200 ? '验证码已发送' : (res.message || '发送失败，可改用扫码或Cookie'); })
      .catch(function () { muLoginTip.textContent = '发送失败'; });
  });

  document.getElementById('muSmsLoginBtn').addEventListener('click', function () {
    var phoneNum = document.getElementById('muSmsPhone').value.trim(), code = document.getElementById('muSmsCode').value.trim();
    if (!phoneNum || !code) { muLoginTip.textContent = '请输入手机号和验证码'; return; }
    muLoginTip.textContent = '正在登录...';
    fetch(getApiBase() + '/login/cellphone?phone=' + encodeURIComponent(phoneNum) + '&captcha=' + encodeURIComponent(code))
      .then(function (r) { return r.json(); })
      .then(function (res) { if (res.code === 200 && res.cookie) finishLogin(res.cookie); else muLoginTip.textContent = res.message || '登录失败'; })
      .catch(function () { muLoginTip.textContent = '登录请求失败'; });
  });

  document.getElementById('muPwdLoginBtn').addEventListener('click', function () {
    var phoneNum = document.getElementById('muPwdPhone').value.trim(), pass = document.getElementById('muPwdPass').value;
    if (!phoneNum || !pass) { muLoginTip.textContent = '请输入手机号和密码'; return; }
    muLoginTip.textContent = '正在登录...';
    fetch(getApiBase() + '/login/cellphone?phone=' + encodeURIComponent(phoneNum) + '&password=' + encodeURIComponent(pass))
      .then(function (r) { return r.json(); })
      .then(function (res) { if (res.code === 200 && res.cookie) finishLogin(res.cookie); else muLoginTip.textContent = res.message || '登录失败'; })
      .catch(function () { muLoginTip.textContent = '登录请求失败'; });
  });

  document.getElementById('muCookieLoginBtn').addEventListener('click', function () {
    var ck = document.getElementById('muCookieInput').value.trim();
    if (!ck) { muLoginTip.textContent = '请粘贴 Cookie'; return; }
    finishLogin(ck);
  });

  document.getElementById('muGetQrBtn').addEventListener('click', function () {
    var base = getApiBase();
    clearInterval(qrTimer);
    muLoginTip.textContent = '正在获取二维码...';
    fetch(base + '/login/qr/key?timestamp=' + Date.now())
      .then(function (r) { return r.json(); })
      .then(function (res) {
        var key = res.data && res.data.unikey;
        if (!key) throw new Error('no key');
        return fetch(base + '/login/qr/create?key=' + key + '&qrimg=true&timestamp=' + Date.now())
          .then(function (r) { return r.json(); })
          .then(function (qrRes) {
            muQrImg.src = qrRes.data.qrimg; muQrImg.style.display = 'block';
            muLoginTip.textContent = '请用网易云音乐 App 扫码确认';
            qrTimer = setInterval(function () {
              fetch(base + '/login/qr/check?key=' + key + '&timestamp=' + Date.now())
                .then(function (r) { return r.json(); })
                .then(function (chk) {
                  if (chk.code === 800) { clearInterval(qrTimer); muLoginTip.textContent = '二维码已过期，请重新获取'; }
                  else if (chk.code === 802) { muLoginTip.textContent = '已扫码，请在手机上点击确认'; }
                  else if (chk.code === 803) { clearInterval(qrTimer); finishLogin(chk.cookie || '1'); }
                }).catch(function () {});
            }, 2500);
          });
      }).catch(function () { muLoginTip.textContent = '二维码获取失败'; });
  });
})();