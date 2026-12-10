/* =========================================================
   音乐 App (apps/music.js)
   - 液态玻璃 4-Tab 分体底栏 + 同色阶默认人像/满铺头像
   - 首页本地缓存池秒开随机刷新 + 极简音乐榜单 + 最近常听
   - 全文件统一 UI：居中弹窗 + 滑动分段胶囊 + 圆润图标 + 一起听动态缠绕耳机
   ========================================================= */
(function () {
  var root = document.getElementById('app-music');
  if (!root) return;

  var DEFAULT_API_BASE = 'https://api-enhanced-ashen-one-33.vercel.app';
  var KEY_RECENT = 'music_recent_v1', KEY_LIKED = 'music_liked_v1', KEY_NETEASE_AVATAR = 'music_netease_avatar';
  var KEY_HOME_CACHE = 'music_home_cache_v1', KEY_TG_STATS = 'music_listen_stats_v1';
  var KEY_TG_CHAT_PREFIX = 'music_together_chat_v1_', KEY_THREADS = 'chat_threads_v1', KEY_MSGS_PREFIX = 'chat_msgs_v1_';

  var CHARTS = [
    { pid: '19723756', tag: 'TOP 01', name: '飙升榜', sub: '每日急速上升', dark: true },
    { pid: '3779629', tag: 'TOP 02', name: '新歌榜', sub: '近期热门新作', dark: false },
    { pid: '2884035', tag: 'TOP 03', name: '原创榜', sub: '独立音乐人精选', dark: false },
    { pid: '2809513713', tag: 'TOP 04', name: '欧美热歌', sub: '全球流行趋势', dark: true }
  ];

  function getApiBase() { return (localStorage.getItem('music_api_base') || DEFAULT_API_BASE).replace(/\/+$/, ''); }
  function loadJSON(k, fb) { try { var r = localStorage.getItem(k); return r ? JSON.parse(r) : fb; } catch (e) { return fb; } }
  function saveJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function esc(s) { return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function httpsPic(url) { return url ? String(url).replace(/^http:\/\//, 'https://') + '?param=500y500' : ''; }

  function fetchJSON(url, timeoutMs) {
    var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, timeoutMs || 8500) : null;
    return fetch(url, ctrl ? { signal: ctrl.signal } : undefined).then(function (r) {
      if (timer) clearTimeout(timer);
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).catch(function (err) {
      if (timer) clearTimeout(timer);
      throw err;
    });
  }

  /* 全站圆润 SVG 图标 */
  var SVG_BACK = '<svg viewBox="0 0 24 24"><polyline points="15 18 9 12 15 6"></polyline></svg>';
  var SVG_CLOSE = '<svg viewBox="0 0 24 24"><line x1="6" y1="6" x2="18" y2="18"></line><line x1="18" y1="6" x2="6" y2="18"></line></svg>';
  var SVG_NOTE = '<svg viewBox="0 0 24 24"><path d="M9 18V5l12-2v13"></path><circle cx="6" cy="18" r="3"></circle><circle cx="18" cy="16" r="3"></circle></svg>';
  var SVG_PLAY = '<svg viewBox="0 0 24 24"><path d="M7.6 5.6c0-1.15 1.25-1.85 2.22-1.24l9.6 6.1a1.48 1.48 0 0 1 0 2.5l-9.6 6.1c-.97.62-2.22-.09-2.22-1.24V5.6z"></path></svg>';
  var SVG_PAUSE = '<svg viewBox="0 0 24 24"><rect x="6.5" y="4.5" width="4.2" height="15" rx="2.1"></rect><rect x="13.3" y="4.5" width="4.2" height="15" rx="2.1"></rect></svg>';
  var SVG_NEXT = '<svg viewBox="0 0 24 24"><path d="M5.5 6.1c0-1.05 1.15-1.7 2.04-1.13l7.9 5.1c.82.53.82 1.73 0 2.26l-7.9 5.1c-.89.57-2.04-.08-2.04-1.13V6.1z"></path><rect x="17" y="5" width="2.8" height="14" rx="1.4"></rect></svg>';
  var SVG_PREV = '<svg viewBox="0 0 24 24"><path d="M18.5 6.1c0-1.05-1.15-1.7-2.04-1.13l-7.9 5.1c-.82.53-.82 1.73 0 2.26l7.9 5.1c.89.57 2.04-.08 2.04-1.13V6.1z"></path><rect x="4.2" y="5" width="2.8" height="14" rx="1.4"></rect></svg>';
  var SVG_HOME = '<svg viewBox="0 0 24 24"><path d="M3 10.5L12 3l9 7.5"></path><path d="M5 9.8V19a1.8 1.8 0 0 0 1.8 1.8h10.4A1.8 1.8 0 0 0 19 19V9.8"></path></svg>';
  var SVG_LIB = '<svg viewBox="0 0 24 24"><line x1="4" y1="6" x2="13" y2="6"></line><line x1="4" y1="10" x2="11" y2="10"></line><line x1="4" y1="14" x2="9" y2="14"></line><path d="M15 17V6l5-1.2V15"></path><circle cx="13" cy="17" r="2.2"></circle><circle cx="18" cy="15.5" r="2.2"></circle></svg>';
  var SVG_LISTEN = '<svg viewBox="0 0 24 24"><path d="M4 17v-5a8 8 0 0 1 16 0v5"></path><rect x="3" y="14" width="4" height="6" rx="1.8"></rect><rect x="17" y="14" width="4" height="6" rx="1.8"></rect></svg>';
  var SVG_SEARCH = '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>';
  var SVG_USER = '<svg viewBox="0 0 24 24"><circle cx="12" cy="8.5" r="4"></circle><path d="M5 20c0-3.6 3.1-6 7-6s7 2.4 7 6"></path></svg>';
  var SVG_CAL = '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="3"></rect><line x1="8" y1="3" x2="8" y2="7"></line><line x1="16" y1="3" x2="16" y2="7"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>';
  var SVG_FLAME = '<svg viewBox="0 0 24 24"><path d="M12 3c2.5 3.2 6 6.2 6 10.2a6 6 0 1 1-12 0c0-2.5 1.3-4.7 2.8-6.4.4 1.6 1.5 2.4 2.4 2.4 0-2.4.2-4.4.8-6.2z"></path></svg>';
  var SVG_REFRESH = '<svg viewBox="0 0 24 24"><polyline points="23 4 23 10 17 10"></polyline><path d="M20.5 15a8.5 8.5 0 1 1-2.2-9.3L23 10"></path></svg>';
  var SVG_HEART = '<svg viewBox="0 0 24 24"><path d="M12 20.5s-7.5-4.8-9.2-9.2A5.3 5.3 0 0 1 12 6.5a5.3 5.3 0 0 1 9.2 4.8c-1.7 4.4-9.2 9.2-9.2 9.2z"></path></svg>';
  var SVG_CHAT = '<svg viewBox="0 0 24 24"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path><circle cx="9.2" cy="11.5" r="0.9" fill="currentColor" stroke="none"></circle><circle cx="12.5" cy="11.5" r="0.9" fill="currentColor" stroke="none"></circle><circle cx="15.8" cy="11.5" r="0.9" fill="currentColor" stroke="none"></circle></svg>';
  var SVG_QUEUE = '<svg viewBox="0 0 24 24"><line x1="8" y1="6" x2="21" y2="6"></line><line x1="8" y1="12" x2="21" y2="12"></line><line x1="8" y1="18" x2="21" y2="18"></line><circle cx="4" cy="6" r="1"></circle><circle cx="4" cy="12" r="1"></circle><circle cx="4" cy="18" r="1"></circle></svg>';
  var SVG_LRC = '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="4"></rect><path d="M8.5 9.5h7M8.5 13h5M8.5 16.2h3.5"></path></svg>';
  var SVG_ARROW = '<svg class="mu-arrow" viewBox="0 0 24 24"><polyline points="9 18 15 12 9 6"></polyline></svg>';
  var SVG_MODE_LOOP = '<svg viewBox="0 0 24 24"><path d="M17 4l3 3-3 3"></path><path d="M4 12V10a3 3 0 0 1 3-3h13"></path><path d="M7 20l-3-3 3-3"></path><path d="M20 12v2a3 3 0 0 1-3 3H4"></path></svg>';
  var SVG_MODE_ONE = '<svg viewBox="0 0 24 24"><path d="M17 4l3 3-3 3"></path><path d="M4 12V10a3 3 0 0 1 3-3h13"></path><path d="M7 20l-3-3 3-3"></path><path d="M20 12v2a3 3 0 0 1-3 3H4"></path><path d="M11 10.4l1.3-0.9v5"></path></svg>';
  var SVG_MODE_SHUFFLE = '<svg viewBox="0 0 24 24"><path d="M3 7h3.5c2.4 0 4.2 10 7 10H20"></path><path d="M3 17h3.5c2.4 0 4.2-10 7-10H20"></path><path d="M17 4l3 3-3 3"></path><path d="M17 14l3 3-3 3"></path></svg>';
  var SVG_EARPHONES =
    '<svg class="mu-tg-ear-svg" viewBox="0 0 196 118" aria-hidden="true">' +
      '<defs>' +
        '<linearGradient id="muCordGrad" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0%" stop-color="#c9c9ce" stop-opacity="0.92"/>' +
          '<stop offset="72%" stop-color="#aeaeb4" stop-opacity="0.58"/>' +
          '<stop offset="100%" stop-color="#aeaeb4" stop-opacity="0"/>' +
        '</linearGradient>' +
      '</defs>' +
      '<g class="mu-tg-cord-group">' +
        '<path class="mu-tg-cord-base" stroke="url(#muCordGrad)" d="M35.5 49 C24 62, 34 80, 68 86 C92 90, 108 98, 102 114"/>' +
        '<path class="mu-tg-cord-base" stroke="url(#muCordGrad)" d="M160.5 49 C172 62, 162 80, 128 86 C104 90, 88 98, 94 114"/>' +
        '<path class="mu-tg-cord-glow" d="M35.5 49 C24 62, 34 80, 68 86 C92 90, 108 98, 102 114"/>' +
        '<path class="mu-tg-cord-glow" d="M160.5 49 C172 62, 162 80, 128 86 C104 90, 88 98, 94 114"/>' +
      '</g>' +
      '<circle class="mu-tg-nub" cx="35.5" cy="48.5" r="2.6"/>' +
      '<circle class="mu-tg-nub" cx="160.5" cy="48.5" r="2.6"/>' +
    '</svg>';

  var queueSongs = [], randomPool = [], allPlaylists = [], allArtists = [], sheetSongsCache = [];
  var currentIdx = -1, isPlaying = false, playMode = 0, parsedLyrics = [], lastLyricIdx = -1, manualScrollUntil = 0;
  var activeTab = 'home', homeSeg = 'rec', tempLocalAvatar = '', neteaseAvatar = localStorage.getItem(KEY_NETEASE_AVATAR) || '', chatMeAvatar = '';
  var tgPeer = null, tgTimer = null, tgSending = false, wasVisible = false, lastHomeFetchAt = 0;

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
      var hasArt = item.pic ? ' has-art' : '', bg = item.pic ? ' style="background-image:url(\'' + esc(item.pic) + '\')"' : '';
      return '<div class="mu-rect-card" data-song-id="' + esc(item.id) + '" data-song-title="' + esc(item.title) + '" data-song-sub="' + esc(item.sub) + '" data-song-pic="' + esc(item.pic) + '">' +
        '<div class="mu-rect-cover' + hasArt + '"' + bg + '>' + SVG_NOTE + '</div>' +
        '<div class="mu-rect-info"><div class="mu-rect-title">' + esc(item.title) + '</div><div class="mu-rect-sub">' + esc(item.sub) + '</div></div>' +
        '<div class="mu-rect-play">' + SVG_PLAY + '</div></div>';
    }).join('');
  }

  function buildPlaylistCards(list) {
    if (!list || !list.length) return '<div class="mu-empty-tip" data-retry-home="1">加载中</div>';
    return list.map(function (item) {
      var hasArt = item.pic ? ' has-art' : '', bg = item.pic ? ' style="background-image:url(\'' + esc(item.pic) + '\')"' : '';
      return '<div class="mu-card" data-playlist-id="' + esc(item.pid) + '" data-playlist-name="' + esc(item.title) + '">' +
        '<div class="mu-cover' + hasArt + '"' + bg + '>' + esc(item.title) + '</div>' +
        '<div class="mu-card-title">' + esc(item.title) + '</div><div class="mu-card-sub">' + esc(item.sub) + '</div></div>';
    }).join('');
  }

  function buildArtistCards(list) {
    if (!list || !list.length) return '<div class="mu-empty-tip" data-retry-home="1">加载中</div>';
    return list.map(function (a) {
      var hasArt = a.pic ? ' has-art' : '', bg = a.pic ? ' style="background-image:url(\'' + esc(a.pic) + '\')"' : '';
      return '<div class="mu-artist" data-artist-id="' + esc(a.aid) + '" data-artist-name="' + esc(a.name) + '">' +
        '<div class="mu-artist-pic' + hasArt + '"' + bg + '>' + esc(a.tag) + '</div>' +
        '<div class="mu-artist-name">' + esc(a.name) + '</div></div>';
    }).join('');
  }

  function buildChartCards() {
    return CHARTS.map(function (c) {
      return '<div class="mu-chart-card' + (c.dark ? ' is-dark' : '') + '" data-playlist-id="' + esc(c.pid) + '" data-playlist-name="' + esc(c.name) + '">' +
        '<div class="mu-chart-kicker">' + esc(c.tag) + '</div>' +
        '<div><div class="mu-chart-name">' + esc(c.name) + '</div><div class="mu-chart-sub">' + esc(c.sub) + '</div></div></div>';
    }).join('');
  }

  function buildQueueRows(list, activeIdx, markPlaying) {
    if (!list || !list.length) return '<div class="mu-empty-tip">列表为空</div>';
    return list.map(function (item, idx) {
      var hasArt = item.pic ? ' has-art' : '', bg = item.pic ? ' style="background-image:url(\'' + esc(item.pic) + '\')"' : '';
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
        '<div class="mu-seg-bar seg-0" id="muHomeSeg"><div class="mu-seg-indicator"></div><div class="mu-seg-btn active" data-hseg="rec" data-sidx="0">推荐</div><div class="mu-seg-btn" data-hseg="pl" data-sidx="1">歌单</div><div class="mu-seg-btn" data-hseg="ar" data-sidx="2">艺人</div></div>' +
        '<div id="muHomeRecView">' +
          '<div class="mu-quick-grid">' +
            '<div class="mu-quick-card is-dark-card" id="muQuickDaily"><div class="mu-quick-ico">' + SVG_CAL + '</div><div><div class="mu-quick-title">每日推荐</div><div class="mu-quick-sub">为你定制的歌曲</div></div></div>' +
            '<div class="mu-quick-card" id="muQuickHot"><div class="mu-quick-ico">' + SVG_FLAME + '</div><div><div class="mu-quick-title">热歌榜</div><div class="mu-quick-sub">大家都在听</div></div></div>' +
          '</div>' +
          '<div class="mu-sec-head"><div class="mu-sec-title">开始收听</div></div>' +
          '<div class="mu-card-group-wrap"><div class="mu-card-group" id="muStartList"><div class="mu-empty-tip">加载中</div></div></div>' +
          '<div class="mu-sec-head"><div class="mu-sec-title">精选推荐歌单</div></div><div class="mu-shelf" id="muPlaylistShelf"><div class="mu-empty-tip">加载中</div></div>' +
          '<div class="mu-sec-head"><div class="mu-sec-title">推荐艺人</div></div><div class="mu-shelf" id="muArtistShelf"><div class="mu-empty-tip">加载中</div></div>' +
          '<div class="mu-sec-head"><div class="mu-sec-title">音乐榜单</div></div><div class="mu-shelf" id="muChartShelf">' + buildChartCards() + '</div>' +
          '<div id="muHomeRecentSec" style="display:none;"><div class="mu-sec-head"><div class="mu-sec-title">最近常听</div></div><div class="mu-card-group-wrap"><div class="mu-card-group" id="muHomeRecentList"></div></div></div>' +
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
        '<div class="mu-grid-2" id="muUserPlaylists"><div class="mu-empty-tip" style="grid-column:1/-1;">登录后即可同步网易云歌单</div></div>' +
      '</div>' +

      '<div class="mu-panel" id="mu-panel-together">' +
        '<div id="muTgPickWrap">' +
          '<div class="mu-header"><div class="mu-back-sm" data-close-app>' + SVG_BACK + '</div><div class="mu-header-title">一起听</div></div>' +
          '<div class="mu-card-group-wrap"><div class="mu-card-group" id="muTgCharList"></div></div>' +
        '</div>' +
        '<div id="muTgRoomWrap" style="display:none;">' +
          '<div class="mu-tg-room-head">' +
            '<div class="mu-back-sm" data-close-app>' + SVG_BACK + '</div>' +
            '<div class="mu-tg-song-head"><div class="mu-tg-song-title" id="muTgSongTitle">未选择歌曲</div><div class="mu-tg-song-artist" id="muTgSongArtist">点击下方换歌开始播放</div></div>' +
            '<div class="mu-head-pill" id="muTgSwitchBtn">切换</div>' +
          '</div>' +
          '<div class="mu-tg-immersive">' +
            '<div class="mu-tg-pair-wrap" id="muTgPairWrap">' +
              SVG_EARPHONES +
              '<div class="mu-tg-av-pair"><div class="mu-tg-av" id="muTgMyAv">' + SVG_USER + '</div><div class="mu-tg-av is-peer" id="muTgPeerAv"></div></div>' +
            '</div>' +
            '<div class="mu-tg-duration" id="muTgDuration">一起听了 0 分钟</div>' +
            '<div class="mu-tg-stage" id="muTgStage"><div class="mu-tg-vinyl" id="muTgVinyl"><div class="mu-tg-vinyl-art" id="muTgVinylArt">' + SVG_NOTE + '</div></div><div class="mu-tg-lyrics" id="muTgLyrics"><div class="mu-lyric-line">点击黑胶查看歌词</div></div></div>' +
            '<div class="mu-tg-whisper" id="muTgWhisper"></div>' +
            '<div class="mu-tg-actions">' +
              '<div class="mu-tg-act-btn" id="muTgLikeBtn" aria-label="收藏">' + SVG_HEART + '</div>' +
              '<div class="mu-tg-act-btn" id="muTgModeBtn" aria-label="模式">' + SVG_MODE_LOOP + '</div>' +
              '<div class="mu-tg-chat-btn" id="muTgChatBtn" aria-label="对话">' + SVG_CHAT + '</div>' +
              '<div class="mu-tg-act-btn" id="muTgPickSongBtn" aria-label="换歌">' + SVG_REFRESH + '</div>' +
              '<div class="mu-tg-act-btn" id="muTgQueueBtn" aria-label="列表">' + SVG_QUEUE + '</div>' +
            '</div>' +
            '<div class="mu-tg-prog-box"><div class="mu-ps-bar" id="muTgBar"><div class="mu-ps-bar-fill" id="muTgProgFill"></div></div><div class="mu-ps-times"><span id="muTgCur">00:00</span><span id="muTgDur">00:00</span></div></div>' +
            '<div class="mu-tg-ctrls"><div class="mu-ps-fbtn" id="muTgLrcBtn" aria-label="歌词">' + SVG_LRC + '</div><div class="mu-ps-btn" id="muTgPrev">' + SVG_PREV + '</div><div class="mu-ps-btn main" id="muTgPlay">' + SVG_PLAY + '</div><div class="mu-ps-btn" id="muTgNext">' + SVG_NEXT + '</div><div class="mu-ps-fbtn" id="muTgQuitBtn" aria-label="退出">' + SVG_CLOSE + '</div></div>' +
          '</div>' +
        '</div>' +
      '</div>' +

      '<div class="mu-panel" id="mu-panel-search">' +
        '<div class="mu-header"><div class="mu-back-sm" data-close-app>' + SVG_BACK + '</div><div class="mu-header-title">搜索</div></div>' +
        '<div class="mu-search-wrap"><div class="mu-search-box">' + SVG_SEARCH + '<input type="text" class="mu-search-input" id="muSearchInput"' + inpAttrs + ' placeholder="艺人、歌曲、歌词"><div class="mu-search-clear" id="muSearchClear">' + SVG_CLOSE + '</div></div><div class="mu-search-results" id="muSearchResults"></div></div>' +
      '</div>' +

      '<div class="mu-panel" id="mu-panel-mine">' +
        '<div class="mu-header"><div class="mu-back-sm" data-close-app>' + SVG_BACK + '</div><div class="mu-header-title">我的</div></div>' +
        '<div class="mu-mine-wrap">' +
          '<div class="mu-mine-card" id="muCardProfile"><div class="mu-profile-row"><div class="mu-avatar" id="muAvatar">' + SVG_USER + '</div><div class="mu-profile-info"><div class="mu-profile-name" id="muUserName">点击设置昵称</div><div class="mu-profile-sub">编辑头像与资料</div></div>' + SVG_ARROW + '</div></div>' +
          '<div class="mu-mine-card" id="muCardLogin"><div class="mu-login-row"><div class="mu-profile-info"><div class="mu-profile-name">登录网易云音乐</div><div class="mu-profile-sub" id="muLoginSub">未登录</div></div>' + SVG_ARROW + '</div></div>' +
        '</div>' +
      '</div>' +
    '</div>' +

    '<div class="mu-mini-player" id="muMiniBar"><div class="mu-mini-cover" id="muMiniCover">' + SVG_NOTE + '</div><div class="mu-mini-info" id="muMiniTitle">未在播放</div><div class="mu-mini-actions"><div class="mu-mini-ctrl" id="muMiniPlay">' + SVG_PLAY + '</div><div class="mu-mini-ctrl" id="muMiniNext">' + SVG_NEXT + '</div></div></div>' +

    '<div class="mu-dock-wrap">' +
      '<div class="mu-bottom-bar tab-0" id="muBottomBar">' +
        '<div class="mu-tab-indicator"></div>' +
        '<div class="mu-tab active" data-mu-tab="home" data-idx="0">' + SVG_HOME + '<span>首页</span></div>' +
        '<div class="mu-tab" data-mu-tab="library" data-idx="1">' + SVG_LIB + '<span>音乐库</span></div>' +
        '<div class="mu-tab" data-mu-tab="together" data-idx="2">' + SVG_LISTEN + '<span>一起听</span></div>' +
        '<div class="mu-tab" data-mu-tab="search" data-idx="3">' + SVG_SEARCH + '<span>搜索</span></div>' +
      '</div>' +
      '<div class="mu-dock-avatar-btn" id="muDockAvatarBtn" aria-label="我的"><div class="mu-dock-avatar-inner" id="muDockAvatar">' + SVG_USER + '</div></div>' +
    '</div>' +

    '<div class="mu-player-sheet" id="muPlayerSheet">' +
      '<div class="mu-ps-grab-wrap" id="muPsClose"><div class="mu-ps-grab"></div></div>' +
      '<div class="mu-ps-stage" id="muPsStage"><div class="mu-ps-art" id="muPsArt">' + SVG_NOTE + '</div><div class="mu-ps-lyrics" id="muPsLyrics"><div class="mu-lyric-line">点击封面查看歌词</div></div><div class="mu-back-cover-btn" id="muBackCoverBtn">封面</div></div>' +
      '<div><div class="mu-ps-meta-row"><div class="mu-ps-meta"><div class="mu-ps-title" id="muPsTitle">未在播放</div><div class="mu-ps-sub" id="muPsSub">点击歌曲开始播放</div></div><div class="mu-ps-like" id="muPsLikeBtn">' + SVG_HEART + '</div></div><div class="mu-ps-prog"><div class="mu-ps-bar" id="muPsBar"><div class="mu-ps-bar-fill" id="muPsProgFill"></div></div><div class="mu-ps-times"><span id="muPsCur">--:--</span><span id="muPsDur">--:--</span></div></div></div>' +
      '<div class="mu-ps-ctrls"><div class="mu-ps-btn" id="muPsPrev">' + SVG_PREV + '</div><div class="mu-ps-btn main" id="muPsPlay">' + SVG_PLAY + '</div><div class="mu-ps-btn" id="muPsNext">' + SVG_NEXT + '</div></div>' +
      '<div><div class="mu-ps-vol"><svg viewBox="0 0 24 24"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon></svg><input type="range" class="mu-vol-range" id="muVolRange" min="0" max="1" step="0.01" value="0.8"><svg viewBox="0 0 24 24"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.5 8.5a5 5 0 0 1 0 7"></path></svg></div><div class="mu-ps-footer"><div class="mu-ps-fbtn" id="muPsModeBtn">' + SVG_MODE_LOOP + '</div><div class="mu-ps-fbtn" id="muPsQueueBtn">' + SVG_QUEUE + '</div></div></div>' +
    '</div>' +

    '<div class="mu-modal" id="muTgChatModal"><div class="mu-tg-chat-sheet" id="muTgChatSheet"><div class="mu-tg-chat-head"><div class="mu-sheet-title" id="muTgChatTitle">一起听对话</div><div class="mu-sheet-btn" id="muTgChatClose">关闭</div></div><div class="mu-tg-chat-msgs" id="muTgChatMsgs"></div><div class="mu-tg-chat-bar"><input type="text" class="mu-tg-chat-inp" id="muTgChatInp"' + inpAttrs + ' placeholder="聊聊这首歌…"><div class="mu-tg-chat-send" id="muTgChatSend">发送</div></div></div></div>' +
    '<div class="mu-modal" id="muQueueModal"><div class="mu-sheet"><div class="mu-sheet-head"><div class="mu-sheet-title" id="muSheetTitle">播放列表</div><div class="mu-sheet-btn" id="muSheetPlayAll" style="display:none;">播放全部</div><div class="mu-sheet-btn" id="muCloseQueue">关闭</div></div><div class="mu-queue-list" id="muQueueList"></div></div></div>' +
    '<div class="mu-modal center-dialog" id="muProfileModal"><div class="mu-dialog"><div class="mu-dialog-close" id="muCancelProfile" aria-label="关闭">' + SVG_CLOSE + '</div><div class="mu-dialog-title">编辑资料</div><div class="mu-sheet-avatar-wrap"><div class="mu-sheet-avatar" id="muSheetAvatar">' + SVG_USER + '</div><div class="mu-profile-sub">点击头像上传</div></div><div class="mu-input-card"><input type="text" class="mu-text-input" id="muNameInput"' + inpAttrs + ' placeholder="输入昵称"></div><div class="mu-primary-btn" id="muSaveProfile">保存</div></div></div>' +
    '<div class="mu-modal center-dialog" id="muLoginModal"><div class="mu-dialog"><div class="mu-dialog-close" id="muCloseLogin" aria-label="关闭">' + SVG_CLOSE + '</div><div class="mu-dialog-title">登录网易云音乐</div><div class="mu-seg-4 ltab-0" id="muLoginTabs"><div class="mu-seg-4-ind"></div><div class="mu-seg-tab active" data-ltab="sms" data-lidx="0">验证码</div><div class="mu-seg-tab" data-ltab="pwd" data-lidx="1">密码</div><div class="mu-seg-tab" data-ltab="cookie" data-lidx="2">Cookie</div><div class="mu-seg-tab" data-ltab="qr" data-lidx="3">扫码</div></div>' +
      '<div class="mu-login-panel active" id="ltab-sms"><div class="mu-input-card"><input type="tel" class="mu-text-input" id="muSmsPhone"' + inpAttrs + ' placeholder="手机号"></div><div class="mu-input-card"><input type="text" class="mu-text-input" id="muSmsCode"' + inpAttrs + ' placeholder="短信验证码"><div class="mu-code-btn" id="muSendCodeBtn">获取验证码</div></div><div class="mu-primary-btn" id="muSmsLoginBtn">登录</div></div>' +
      '<div class="mu-login-panel" id="ltab-pwd"><div class="mu-input-card"><input type="tel" class="mu-text-input" id="muPwdPhone"' + inpAttrs + ' placeholder="手机号"></div><div class="mu-input-card"><input type="password" class="mu-text-input" id="muPwdPass"' + inpAttrs + ' placeholder="密码"></div><div class="mu-primary-btn" id="muPwdLoginBtn">登录</div></div>' +
      '<div class="mu-login-panel" id="ltab-cookie"><div class="mu-input-card"><input type="text" class="mu-text-input" id="muCookieInput"' + inpAttrs + ' placeholder="粘贴网易云 Cookie"></div><div class="mu-primary-btn" id="muCookieLoginBtn">保存登录</div></div>' +
      '<div class="mu-login-panel" id="ltab-qr"><div class="mu-qr-box"><img class="mu-qr-img" id="muQrImg" alt=""><div class="mu-primary-btn" id="muGetQrBtn">获取二维码</div></div></div>' +
      '<div class="mu-dialog-tip" id="muLoginTip">未注册手机号将自动创建账号</div><div class="mu-dialog-tip" id="muLogoutBtn" style="display:none;font-weight:600;cursor:pointer;">退出登录</div>' +
    '</div></div>' +
    '<input type="file" id="muAvatarInput" accept="image/*" style="display:none;"><audio id="muAudio" preload="none"></audio>';

  /* 触控按压反馈（轻点最小留滞 90ms + 滑动 >10px 立即取消） */
  (function bindPress() {
    var sel = '.mu-back-sm,.mu-head-pill,.mu-seg-btn,.mu-seg-tab,.mu-quick-card,.mu-chart-card,.mu-sec-act,.mu-rect-card,.mu-card,.mu-artist,.mu-tg-pick-row,.mu-tg-act-btn,.mu-tg-chat-btn,.mu-tg-chat-send,.mu-mine-card,.mu-mini-player,.mu-mini-ctrl,.mu-tab,.mu-dock-avatar-btn,.mu-primary-btn,.mu-code-btn,.mu-dialog-close,.mu-search-clear,.mu-sheet-btn,.mu-q-row,.mu-ps-btn,.mu-ps-fbtn,.mu-ps-like';
    var act = null, sx = 0, sy = 0, downAt = 0, releaseTimer = null;
    function clrImmediate() {
      clearTimeout(releaseTimer);
      if (act) { act.classList.remove('is-pressed'); act = null; }
    }
    root.addEventListener('touchstart', function (e) {
      var el = e.target.closest(sel), t = e.touches && e.touches[0];
      clrImmediate();
      if (el && t) { act = el; sx = t.clientX; sy = t.clientY; downAt = Date.now(); el.classList.add('is-pressed'); }
    }, { passive: true });
    root.addEventListener('touchmove', function (e) {
      if (!act) return;
      var t = e.touches && e.touches[0];
      if (t && (Math.abs(t.clientX - sx) > 10 || Math.abs(t.clientY - sy) > 10)) clrImmediate();
    }, { passive: true });
    root.addEventListener('touchend', function () {
      if (!act) return;
      var target = act, wait = Math.max(0, 90 - (Date.now() - downAt));
      act = null;
      if (wait > 0) releaseTimer = setTimeout(function () { target.classList.remove('is-pressed'); }, wait);
      else target.classList.remove('is-pressed');
    }, { passive: true });
    root.addEventListener('touchcancel', clrImmediate, { passive: true });
  })();

  /* iOS visualViewport 键盘适配 */
  if (window.visualViewport) {
    var syncKb = function () {
      var kbH = window.innerHeight - window.visualViewport.height;
      var open = kbH > 110;
      root.classList.toggle('mu-kb-open', open);
      var chatSheet = document.getElementById('muTgChatSheet');
      if (chatSheet) chatSheet.style.marginBottom = open ? Math.max(0, kbH - 8) + 'px' : '0px';
    };
    window.visualViewport.addEventListener('resize', syncKb);
    window.visualViewport.addEventListener('scroll', syncKb);
  }

  /* 底栏切换 */
  var bottomBar = document.getElementById('muBottomBar'), dockAvatarBtn = document.getElementById('muDockAvatarBtn'), tabs = root.querySelectorAll('.mu-tab');
  function syncMiniVisibility() {
    var inTgRoom = (activeTab === 'together' && !!tgPeer);
    root.classList.toggle('mu-hide-mini', inTgRoom);
    root.classList.toggle('mu-in-tg-room', inTgRoom);
    root.classList.toggle('mu-has-mini', !inTgRoom && miniBar.classList.contains('has-song'));
  }
  function switchTab(target, idx) {
    activeTab = target;
    var isMine = target === 'mine';
    tabs.forEach(function (t) { t.classList.toggle('active', !isMine && t.getAttribute('data-mu-tab') === target); });
    bottomBar.classList.remove('tab-0', 'tab-1', 'tab-2', 'tab-3', 'is-mine');
    if (isMine) bottomBar.classList.add('is-mine');
    else bottomBar.classList.add('tab-' + idx);
    root.querySelectorAll('.mu-panel').forEach(function (p) { p.classList.toggle('active', p.id === 'mu-panel-' + target); });
    if (target === 'library') renderLibraryStats();
    if (target === 'together') renderTogetherView();
    syncMiniVisibility();
    document.getElementById('muBody').scrollTop = 0;
  }
  tabs.forEach(function (tab) { tab.addEventListener('click', function () { switchTab(tab.getAttribute('data-mu-tab'), tab.getAttribute('data-idx')); }); });
  dockAvatarBtn.addEventListener('click', function () { switchTab('mine', -1); });

  /* 首页滑动胶囊分段切换 */
  var homeSegBar = document.getElementById('muHomeSeg');
  homeSegBar.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-hseg]'); if (!btn) return;
    homeSeg = btn.getAttribute('data-hseg');
    var sidx = btn.getAttribute('data-sidx') || '0';
    homeSegBar.classList.remove('seg-0', 'seg-1', 'seg-2');
    homeSegBar.classList.add('seg-' + sidx);
    homeSegBar.querySelectorAll('.mu-seg-btn').forEach(function (b) { b.classList.toggle('active', b === btn); });
    document.getElementById('muHomeRecView').style.display = homeSeg === 'rec' ? '' : 'none';
    document.getElementById('muHomePlView').style.display = homeSeg === 'pl' ? '' : 'none';
    document.getElementById('muHomeArView').style.display = homeSeg === 'ar' ? '' : 'none';
  });

  /* 播放器核心 */
  var audio = document.getElementById('muAudio');
  var miniBar = document.getElementById('muMiniBar'), miniTitle = document.getElementById('muMiniTitle'), miniCover = document.getElementById('muMiniCover'), miniPlay = document.getElementById('muMiniPlay');
  var psStage = document.getElementById('muPsStage'), psArt = document.getElementById('muPsArt'), psLyrics = document.getElementById('muPsLyrics'), backCoverBtn = document.getElementById('muBackCoverBtn');
  var psTitle = document.getElementById('muPsTitle'), psSub = document.getElementById('muPsSub'), psPlay = document.getElementById('muPsPlay'), psLikeBtn = document.getElementById('muPsLikeBtn');
  var psProgFill = document.getElementById('muPsProgFill'), psCur = document.getElementById('muPsCur'), psDur = document.getElementById('muPsDur');
  var playerSheet = document.getElementById('muPlayerSheet'), volRange = document.getElementById('muVolRange'), modeBtn = document.getElementById('muPsModeBtn');
  var tgStage = document.getElementById('muTgStage'), tgVinyl = document.getElementById('muTgVinyl'), tgVinylArt = document.getElementById('muTgVinylArt'), tgLyrics = document.getElementById('muTgLyrics');
  var tgPairWrap = document.getElementById('muTgPairWrap'), tgPlay = document.getElementById('muTgPlay'), tgModeBtn = document.getElementById('muTgModeBtn'), tgLikeBtn = document.getElementById('muTgLikeBtn');
  var tgProgFill = document.getElementById('muTgProgFill'), tgCur = document.getElementById('muTgCur'), tgDur = document.getElementById('muTgDur');

  function renderModeBtn() {
    var ico = playMode === 0 ? SVG_MODE_LOOP : (playMode === 1 ? SVG_MODE_ONE : SVG_MODE_SHUFFLE);
    modeBtn.innerHTML = ico; tgModeBtn.innerHTML = ico;
  }
  function cycleMode() { playMode = (playMode + 1) % 3; renderModeBtn(); }
  modeBtn.addEventListener('click', cycleMode); tgModeBtn.addEventListener('click', cycleMode);

  function applyVolume(v) {
    var num = Math.max(0, Math.min(1, parseFloat(v)));
    audio.volume = num; audio.muted = (num === 0);
    volRange.style.background = 'linear-gradient(90deg, currentColor ' + Math.round(num * 100) + '%, rgba(128,128,128,0.22) ' + Math.round(num * 100) + '%)';
  }
  var savedVol = localStorage.getItem('music_volume'); if (savedVol !== null) volRange.value = savedVol;
  applyVolume(volRange.value);
  volRange.addEventListener('input', function () { localStorage.setItem('music_volume', this.value); applyVolume(this.value); });

  function setLyricsVisible(show) { psStage.classList.toggle('lyrics-on', show); backCoverBtn.style.display = show ? 'block' : 'none'; }

  function loadLyrics(songId) {
    parsedLyrics = []; lastLyricIdx = -1;
    var emptyHtml = '<div class="mu-lyric-line">暂无歌词</div>';
    if (!songId) { psLyrics.innerHTML = emptyHtml; tgLyrics.innerHTML = emptyHtml; return; }
    psLyrics.innerHTML = '<div class="mu-lyric-line">加载中</div>'; tgLyrics.innerHTML = '<div class="mu-lyric-line">加载中</div>';
    fetchJSON(getApiBase() + '/lyric?id=' + songId, 7500)
      .then(function (res) {
        var raw = res.lrc && res.lrc.lyric;
        if (!raw) { psLyrics.innerHTML = emptyHtml; tgLyrics.innerHTML = emptyHtml; return; }
        var lines = [];
        raw.split('\n').forEach(function (line) {
          var m = line.match(/\[(\d+):(\d+(?:\.\d+)?)\](.*)/);
          if (m && m[3].trim()) lines.push({ time: parseInt(m[1], 10) * 60 + parseFloat(m[2]), text: m[3].trim() });
        });
        parsedLyrics = lines;
        var html = lines.length ? lines.map(function (l, i) { return '<div class="mu-lyric-line" data-lrc-idx="' + i + '" data-lrc-time="' + l.time + '">' + esc(l.text) + '</div>'; }).join('') : '<div class="mu-lyric-line">纯音乐</div>';
        psLyrics.innerHTML = html; tgLyrics.innerHTML = html;
      }).catch(function () { psLyrics.innerHTML = emptyHtml; tgLyrics.innerHTML = emptyHtml; });
  }

  psArt.addEventListener('click', function () { setLyricsVisible(true); });
  backCoverBtn.addEventListener('click', function (e) { e.stopPropagation(); setLyricsVisible(false); });
  document.getElementById('muTgLrcBtn').addEventListener('click', function () { tgStage.classList.toggle('lyrics-on'); });
  tgStage.addEventListener('click', function (e) {
    var line = e.target.closest('.mu-lyric-line[data-lrc-time]');
    if (line && tgStage.classList.contains('lyrics-on')) {
      var t = parseFloat(line.getAttribute('data-lrc-time'));
      if (!isNaN(t)) { audio.currentTime = t; manualScrollUntil = 0; if (audio.paused && audio.src) { isPlaying = true; audio.play().catch(function () {}); syncPlayIcons(); } }
      return;
    }
    tgStage.classList.toggle('lyrics-on');
  });
  [psLyrics, tgLyrics].forEach(function (box) {
    box.addEventListener('touchstart', function () { manualScrollUntil = Date.now() + 4500; }, { passive: true });
    box.addEventListener('scroll', function () { manualScrollUntil = Date.now() + 4500; }, { passive: true });
  });
  psLyrics.addEventListener('click', function (e) {
    var line = e.target.closest('.mu-lyric-line[data-lrc-time]');
    if (line) {
      e.stopPropagation();
      var t = parseFloat(line.getAttribute('data-lrc-time'));
      if (!isNaN(t)) { audio.currentTime = t; manualScrollUntil = 0; if (audio.paused && audio.src) { isPlaying = true; audio.play().catch(function () {}); syncPlayIcons(); } }
      return;
    }
    setLyricsVisible(false);
  });

  function syncPlayIcons() {
    var icon = isPlaying ? SVG_PAUSE : SVG_PLAY;
    miniPlay.innerHTML = icon; psPlay.innerHTML = icon; tgPlay.innerHTML = icon;
    tgVinyl.classList.toggle('playing', isPlaying);
    tgPairWrap.classList.toggle('playing', isPlaying);
  }
  function applyArt(el, baseCls, pic) {
    if (pic) { el.className = baseCls + ' has-art'; el.style.backgroundImage = 'url("' + pic + '")'; }
    else { el.className = baseCls; el.style.backgroundImage = ''; }
  }
  function renderHomeRecent() {
    var list = loadJSON(KEY_RECENT, []).slice(0, 3);
    var sec = document.getElementById('muHomeRecentSec'), box = document.getElementById('muHomeRecentList');
    if (!sec || !box) return;
    if (!list.length) { sec.style.display = 'none'; return; }
    sec.style.display = '';
    box.innerHTML = buildRectCards(list);
  }
  function recordRecent(item) {
    if (!item || !item.title) return;
    var list = loadJSON(KEY_RECENT, []).filter(function (x) { return String(x.id || x.title) !== String(item.id || item.title); });
    list.unshift({ id: item.id || '', title: item.title, sub: item.sub || '', pic: item.pic || '' });
    saveJSON(KEY_RECENT, list.slice(0, 30));
    renderLibraryStats(); renderHomeRecent();
  }
  function isSongLiked(item) {
    if (!item) return false;
    var key = String(item.id || item.title);
    return loadJSON(KEY_LIKED, []).some(function (x) { return String(x.id || x.title) === key; });
  }
  function syncLikeUI(item) {
    var liked = isSongLiked(item);
    psLikeBtn.classList.toggle('liked', liked); tgLikeBtn.classList.toggle('liked', liked);
  }
  function toggleLikeCurrent() {
    var cur = queueSongs[currentIdx]; if (!cur) return;
    var key = String(cur.id || cur.title), list = loadJSON(KEY_LIKED, []), idx = list.findIndex(function (x) { return String(x.id || x.title) === key; });
    if (idx !== -1) list.splice(idx, 1);
    else list.unshift({ id: cur.id || '', title: cur.title, sub: cur.sub || '', pic: cur.pic || '' });
    saveJSON(KEY_LIKED, list); syncLikeUI(cur); renderLibraryStats();
  }
  psLikeBtn.addEventListener('click', toggleLikeCurrent); tgLikeBtn.addEventListener('click', toggleLikeCurrent);

  function playSongObj(item) {
    if (!item) return;
    miniBar.classList.add('has-song');
    syncMiniVisibility();
    miniTitle.textContent = item.title + (item.sub ? ' - ' + item.sub : '');
    psTitle.textContent = item.title; psSub.textContent = item.sub || '';
    document.getElementById('muTgSongTitle').textContent = item.title;
    document.getElementById('muTgSongArtist').textContent = item.sub || '';
    applyArt(miniCover, 'mu-mini-cover', item.pic);
    applyArt(psArt, 'mu-ps-art', item.pic);
    applyArt(tgVinylArt, 'mu-tg-vinyl-art', item.pic);
    isPlaying = true; syncPlayIcons(); syncLikeUI(item); recordRecent(item); loadLyrics(item.id);
    if (item.id) {
      var cookie = localStorage.getItem('music_netease_cookie') || '';
      fetchJSON(getApiBase() + '/song/url/v1?id=' + item.id + '&level=standard' + (cookie ? '&cookie=' + encodeURIComponent(cookie) : ''), 8500)
        .then(function (u) {
          var mp3 = u.data && u.data[0] && u.data[0].url;
          if (mp3) {
            audio.src = mp3.replace(/^http:\/\//, 'https://');
            audio.play().catch(function () { isPlaying = false; syncPlayIcons(); });
          } else {
            isPlaying = false; syncPlayIcons();
          }
        }).catch(function () { isPlaying = false; syncPlayIcons(); });
    }
  }
  function playByIndex(idx) {
    if (!queueSongs.length) return;
    if (idx < 0) idx = queueSongs.length - 1;
    if (idx >= queueSongs.length) idx = 0;
    currentIdx = idx; playSongObj(queueSongs[idx]);
  }
  function playNextAuto() {
    if (!queueSongs.length) return;
    if (playMode === 1) { audio.currentTime = 0; audio.play().catch(function () {}); }
    else if (playMode === 2 && queueSongs.length > 1) { var r = Math.floor(Math.random() * queueSongs.length); if (r === currentIdx) r = (r + 1) % queueSongs.length; playByIndex(r); }
    else playByIndex(currentIdx + 1);
  }
  function togglePlay() {
    if (currentIdx === -1 && queueSongs.length) { playByIndex(0); return; }
    if (currentIdx === -1) return;
    isPlaying = !isPlaying;
    if (audio.src) { if (isPlaying) audio.play().catch(function () { isPlaying = false; syncPlayIcons(); }); else audio.pause(); }
    syncPlayIcons();
  }
  audio.addEventListener('ended', playNextAuto);
  audio.addEventListener('play', function () { isPlaying = true; syncPlayIcons(); });
  audio.addEventListener('pause', function () { if (!audio.ended) { isPlaying = false; syncPlayIcons(); } });
  audio.addEventListener('error', function () { isPlaying = false; syncPlayIcons(); });

  /* 全屏播放页下拉关闭手势 */
  (function bindSheetDrag() {
    var sy = 0, dy = 0;
    playerSheet.addEventListener('touchstart', function (e) {
      if (e.target.closest('#muVolRange') || e.target.closest('#muPsLyrics')) return;
      sy = e.touches[0].clientY; dy = 0; playerSheet.style.transition = 'none';
    }, { passive: true });
    playerSheet.addEventListener('touchmove', function (e) {
      if (!sy) return;
      dy = e.touches[0].clientY - sy;
      if (dy > 0) playerSheet.style.transform = 'translateY(' + dy + 'px)';
    }, { passive: true });
    playerSheet.addEventListener('touchend', function () {
      if (!sy) return;
      playerSheet.style.transition = 'transform 0.28s cubic-bezier(0.32, 0.72, 0, 1)';
      if (dy > 75) playerSheet.classList.remove('open');
      playerSheet.style.transform = ''; sy = 0;
    });
  })();

  /* 通用曲目抽屉 */
  var muQueueModal = document.getElementById('muQueueModal'), muQueueList = document.getElementById('muQueueList'), muSheetTitle = document.getElementById('muSheetTitle'), muSheetPlayAll = document.getElementById('muSheetPlayAll');
  function openSongSheet(title, list, isCurrentQueue) {
    muSheetTitle.textContent = title || '播放列表'; sheetSongsCache = list || [];
    muSheetPlayAll.style.display = (!isCurrentQueue && sheetSongsCache.length) ? '' : 'none';
    muQueueList.innerHTML = buildQueueRows(sheetSongsCache, isCurrentQueue ? currentIdx : -1, isCurrentQueue);
    muQueueModal.classList.add('open');
  }
  muSheetPlayAll.addEventListener('click', function () { if (!sheetSongsCache.length) return; queueSongs = sheetSongsCache.slice(); muQueueModal.classList.remove('open'); playByIndex(0); });
  document.getElementById('muCloseQueue').addEventListener('click', function () { muQueueModal.classList.remove('open'); });
  muQueueModal.addEventListener('click', function (e) { if (e.target === this) this.classList.remove('open'); });
  document.getElementById('muPsQueueBtn').addEventListener('click', function () { openSongSheet('播放列表', queueSongs, true); });
  document.getElementById('muTgQueueBtn').addEventListener('click', function () { openSongSheet('播放列表', queueSongs, true); });
  document.getElementById('muTgPickSongBtn').addEventListener('click', function () { openSongSheet('随机挑歌', shuffleArr(randomPool).slice(0, 15), false); });

  function mapTrack(t) {
    var al = t.al || t.album || {}, ar = t.ar || t.artists || [];
    return { id: t.id, title: t.name || '未知歌曲', sub: ar.map(function (a) { return a.name; }).join('/') || '未知艺人', pic: httpsPic(al.picUrl || (t.song && t.song.album && t.song.album.picUrl) || t.picUrl || '') };
  }

  function fetchPlaylistTracks(pid, name) {
    if (!pid) return;
    var cookie = localStorage.getItem('music_netease_cookie') || '';
    openSongSheet(name || '歌单', [], false); muQueueList.innerHTML = '<div class="mu-empty-tip">加载中</div>';
    fetchJSON(getApiBase() + '/playlist/track/all?id=' + pid + '&limit=30' + (cookie ? '&cookie=' + encodeURIComponent(cookie) : ''), 9000)
      .then(function (res) {
        var list = (res.songs || []).map(mapTrack);
        if (!list.length) muQueueList.innerHTML = '<div class="mu-empty-tip">暂无曲目</div>';
        else openSongSheet(name || '歌单', list, false);
      }).catch(function () { muQueueList.innerHTML = '<div class="mu-empty-tip">加载失败，请重试</div>'; });
  }

  document.getElementById('muQuickDaily').addEventListener('click', function () {
    var cookie = localStorage.getItem('music_netease_cookie') || '';
    openSongSheet('每日推荐', [], false); muQueueList.innerHTML = '<div class="mu-empty-tip">加载中</div>';
    if (cookie) {
      fetchJSON(getApiBase() + '/recommend/songs?cookie=' + encodeURIComponent(cookie), 8500)
        .then(function (res) {
          var songs = (res.data && res.data.dailySongs) || [];
          openSongSheet('每日推荐', songs.length ? songs.map(mapTrack) : shuffleArr(randomPool).slice(0, 15), false);
        }).catch(function () { openSongSheet('每日推荐', shuffleArr(randomPool).slice(0, 15), false); });
    } else openSongSheet('每日推荐', shuffleArr(randomPool).slice(0, 15), false);
  });
  document.getElementById('muQuickHot').addEventListener('click', function () { fetchPlaylistTracks('3778678', '热歌榜'); });

  root.addEventListener('click', function (e) {
    if (e.target.closest('[data-retry-home]')) { hydrateHomeFromApi(false); return; }
    var songEl = e.target.closest('[data-song-title]');
    if (songEl) {
      var item = { id: songEl.getAttribute('data-song-id') || '', title: songEl.getAttribute('data-song-title'), sub: songEl.getAttribute('data-song-sub') || '', pic: songEl.getAttribute('data-song-pic') || '' };
      var sIdx = songEl.getAttribute('data-sheet-idx');
      if (sIdx !== null && sheetSongsCache.length && muQueueModal.classList.contains('open')) { queueSongs = sheetSongsCache.slice(); currentIdx = parseInt(sIdx, 10) || 0; playSongObj(queueSongs[currentIdx]); }
      else {
        var found = queueSongs.findIndex(function (x) { return String(x.id || x.title) === String(item.id || item.title); });
        if (found !== -1) currentIdx = found; else { queueSongs.unshift(item); currentIdx = 0; }
        playSongObj(item);
      }
      muQueueModal.classList.remove('open'); return;
    }
    var plEl = e.target.closest('[data-playlist-id]');
    if (plEl) { fetchPlaylistTracks(plEl.getAttribute('data-playlist-id'), plEl.getAttribute('data-playlist-name')); return; }
    var arEl = e.target.closest('[data-artist-id]');
    if (arEl) {
      var aid = arEl.getAttribute('data-artist-id'), aname = arEl.getAttribute('data-artist-name'); if (!aid) return;
      openSongSheet(aname + ' · 热门歌曲', [], false); muQueueList.innerHTML = '<div class="mu-empty-tip">加载中</div>';
      fetchJSON(getApiBase() + '/artist/top/song?id=' + aid, 8500)
        .then(function (res) { openSongSheet(aname + ' · 热门歌曲', (res.songs || []).slice(0, 25).map(mapTrack), false); })
        .catch(function () { muQueueList.innerHTML = '<div class="mu-empty-tip">加载失败，请重试</div>'; });
    }
  });

  function bindBarSeek(bar) {
    bar.addEventListener('click', function (e) {
      if (!audio.duration) return;
      var rect = this.getBoundingClientRect();
      audio.currentTime = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)) * audio.duration;
    });
  }
  bindBarSeek(document.getElementById('muPsBar')); bindBarSeek(document.getElementById('muTgBar'));
  miniPlay.addEventListener('click', function (e) { e.stopPropagation(); togglePlay(); });
  document.getElementById('muMiniNext').addEventListener('click', function (e) { e.stopPropagation(); playNextAuto(); });
  psPlay.addEventListener('click', togglePlay); tgPlay.addEventListener('click', togglePlay);
  document.getElementById('muPsNext').addEventListener('click', playNextAuto); document.getElementById('muTgNext').addEventListener('click', playNextAuto);
  document.getElementById('muPsPrev').addEventListener('click', function () { playByIndex(currentIdx - 1); });
  document.getElementById('muTgPrev').addEventListener('click', function () { playByIndex(currentIdx - 1); });
  miniBar.addEventListener('click', function () { playerSheet.classList.add('open'); });
  document.getElementById('muPsClose').addEventListener('click', function () { playerSheet.classList.remove('open'); });

  function fmtTime(sec) { if (!sec || isNaN(sec)) return '--:--'; var m = Math.floor(sec / 60), s = Math.floor(sec % 60); return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s; }

  audio.addEventListener('timeupdate', function () {
    if (!audio.duration) return;
    var pct = (audio.currentTime / audio.duration * 100) + '%', curStr = fmtTime(audio.currentTime), durStr = fmtTime(audio.duration);
    psProgFill.style.width = pct; psCur.textContent = curStr; psDur.textContent = durStr;
    tgProgFill.style.width = pct; tgCur.textContent = curStr; tgDur.textContent = durStr;
    if (parsedLyrics.length) {
      var curT = audio.currentTime, activeIdx = 0;
      for (var i = 0; i < parsedLyrics.length; i++) if (curT >= parsedLyrics[i].time) activeIdx = i;
      if (activeIdx !== lastLyricIdx) {
        lastLyricIdx = activeIdx;
        [
          { box: psLyrics, on: psStage.classList.contains('lyrics-on') },
          { box: tgLyrics, on: tgStage.classList.contains('lyrics-on') }
        ].forEach(function (pair) {
          pair.box.querySelectorAll('.mu-lyric-line').forEach(function (el, idx) {
            var hit = idx === activeIdx; el.classList.toggle('active', hit);
            if (hit && pair.on && Date.now() > manualScrollUntil) {
              var top = Math.max(0, el.offsetTop - pair.box.clientHeight / 2 + el.clientHeight / 2);
              if (typeof pair.box.scrollTo === 'function') pair.box.scrollTo({ top: top, behavior: 'smooth' });
              else pair.box.scrollTop = top;
            }
          });
        });
      }
    }
  });

  /* ===== 一起听（选人 + 累计时长 + 展示隔离 / 记忆打通 / 单向同步 Chat） ===== */
  function fmtDurationText(sec) {
    var mins = Math.floor((sec || 0) / 60), h = Math.floor(mins / 60), m = mins % 60;
    return h > 0 ? ('一起听了 ' + h + ' 小时 ' + m + ' 分钟') : ('一起听了 ' + m + ' 分钟');
  }

  function getTogetherChars() {
    var list = [], seen = {};
    if (window.PhoneArchive && typeof window.PhoneArchive.getChars === 'function') {
      (window.PhoneArchive.getChars() || []).forEach(function (c) {
        if (!c || !c.id || seen[c.id]) return;
        seen[c.id] = true;
        var av = (typeof window.PhoneArchive.getCharAvatar === 'function' ? window.PhoneArchive.getCharAvatar(c.id) : '') || c.avatar || '';
        list.push({ id: c.id, name: c.name || c.nickname || '未命名', avatar: av, persona: c.persona || c.desc || '' });
      });
    }
    if (!seen['assistant-shuixiaojiu']) {
      list.unshift({ id: 'assistant-shuixiaojiu', name: '水小九', avatar: 'icons/IMG_0288.jpeg', persona: '贴心自然的小手机 AI 伙伴水小九' });
    }
    return list;
  }

  function resolveCharThreadId(charId) {
    var threads = loadJSON(KEY_THREADS, []);
    var hit = threads.find(function (t) { return t.charId === charId || t.id === charId; });
    return hit ? hit.id : charId;
  }

  function applyTgMyAvatar() {
    var myAv = chatMeAvatar || tempLocalAvatar || neteaseAvatar || '';
    var myEl = document.getElementById('muTgMyAv');
    if (!myEl) return;
    if (myAv) { myEl.style.backgroundImage = 'url("' + myAv + '")'; myEl.classList.add('has-img'); }
    else { myEl.style.backgroundImage = ''; myEl.classList.remove('has-img'); }
  }

  function refreshChatMeAvatar() {
    if (window.PhoneChatMe && typeof window.PhoneChatMe.getActiveAvatarDataUrl === 'function') {
      Promise.resolve(window.PhoneChatMe.getActiveAvatarDataUrl()).then(function (u) {
        if (u) { chatMeAvatar = u; applyTgMyAvatar(); }
      }).catch(function () {});
    }
  }

  function updateTogetherDurationUI() {
    if (!tgPeer) return;
    var stats = loadJSON(KEY_TG_STATS, {});
    var sec = Number(stats[tgPeer.id] || 0);
    document.getElementById('muTgDuration').textContent = '与 ' + tgPeer.name + ' ' + fmtDurationText(sec);
  }

  function startTogetherTimer() {
    clearInterval(tgTimer);
    tgTimer = setInterval(function () {
      if (!tgPeer || !isPlaying) return;
      var stats = loadJSON(KEY_TG_STATS, {});
      stats[tgPeer.id] = Number(stats[tgPeer.id] || 0) + 1;
      saveJSON(KEY_TG_STATS, stats);
      if (stats[tgPeer.id] % 60 === 0) updateTogetherDurationUI();
    }, 1000);
  }

  function renderTogetherView() {
    var pickWrap = document.getElementById('muTgPickWrap'), roomWrap = document.getElementById('muTgRoomWrap');
    if (!tgPeer) {
      pickWrap.style.display = ''; roomWrap.style.display = 'none';
      var stats = loadJSON(KEY_TG_STATS, {}), chars = getTogetherChars(), box = document.getElementById('muTgCharList');
      box.innerHTML = chars.map(function (c) {
        var sec = Number(stats[c.id] || 0), sub = sec >= 60 ? fmtDurationText(sec) : '尚未一起听';
        var avCls = c.avatar ? ' has-img' : '', bg = c.avatar ? ' style="background-image:url(\'' + esc(c.avatar) + '\')"' : '';
        return '<div class="mu-tg-pick-row" data-tg-char="' + esc(c.id) + '"><div class="mu-tg-pick-av' + avCls + '"' + bg + '>' + esc(c.name.slice(0, 1)) + '</div><div class="mu-rect-info"><div class="mu-rect-title">' + esc(c.name) + '</div><div class="mu-rect-sub">' + esc(sub) + '</div></div><div class="mu-tg-pick-pill">一起听</div></div>';
      }).join('');
      syncMiniVisibility(); return;
    }
    pickWrap.style.display = 'none'; roomWrap.style.display = '';
    applyTgMyAvatar();
    if (!chatMeAvatar) refreshChatMeAvatar();
    var peerEl = document.getElementById('muTgPeerAv');
    if (tgPeer.avatar) { peerEl.style.backgroundImage = 'url("' + tgPeer.avatar + '")'; peerEl.classList.add('has-img'); peerEl.textContent = ''; }
    else { peerEl.style.backgroundImage = ''; peerEl.classList.remove('has-img'); peerEl.textContent = tgPeer.name.slice(0, 1); }
    var cur = queueSongs[currentIdx];
    if (cur) {
      document.getElementById('muTgSongTitle').textContent = cur.title;
      document.getElementById('muTgSongArtist').textContent = cur.sub || '';
      applyArt(tgVinylArt, 'mu-tg-vinyl-art', cur.pic);
      syncLikeUI(cur);
    } else if (randomPool.length) {
      queueSongs = shuffleArr(randomPool).slice(0, 10); playByIndex(0);
    }
    updateTogetherDurationUI(); syncPlayIcons(); syncMiniVisibility();
  }

  document.getElementById('muTgCharList').addEventListener('click', function (e) {
    var row = e.target.closest('[data-tg-char]'); if (!row) return;
    var cid = row.getAttribute('data-tg-char'), hit = getTogetherChars().find(function (c) { return c.id === cid; });
    if (!hit) return;
    tgPeer = hit; startTogetherTimer(); renderTogetherView();
  });
  document.getElementById('muTgSwitchBtn').addEventListener('click', function () { tgPeer = null; renderTogetherView(); });
  document.getElementById('muTgQuitBtn').addEventListener('click', function () {
    tgPeer = null; clearInterval(tgTimer); tgTimer = null;
    document.getElementById('muTgWhisper').classList.remove('show');
    renderTogetherView();
  });

  var tgChatModal = document.getElementById('muTgChatModal'), tgChatMsgs = document.getElementById('muTgChatMsgs'), tgChatInp = document.getElementById('muTgChatInp'), tgWhisper = document.getElementById('muTgWhisper');

  function renderTgChatMessages() {
    if (!tgPeer) return;
    var tid = resolveCharThreadId(tgPeer.id), msgs = loadJSON(KEY_TG_CHAT_PREFIX + tid, []).slice(-40);
    document.getElementById('muTgChatTitle').textContent = '与 ' + tgPeer.name + ' 一起听';
    tgChatMsgs.innerHTML = msgs.length ? msgs.map(function (m) {
      var cls = m.sender === 'me' ? 'me' : 'peer', txt = m.text || '';
      return txt ? '<div class="mu-tg-msg ' + cls + '">' + esc(txt) + '</div>' : '';
    }).join('') : '<div class="mu-empty-tip">聊聊正在听的这首歌</div>';
    tgChatMsgs.scrollTop = tgChatMsgs.scrollHeight;
  }

  function openTgChat() { if (!tgPeer) return; renderTgChatMessages(); tgChatModal.classList.add('open'); }
  document.getElementById('muTgChatBtn').addEventListener('click', openTgChat);
  tgWhisper.addEventListener('click', openTgChat);
  document.getElementById('muTgChatClose').addEventListener('click', function () { tgChatInp.blur(); tgChatModal.classList.remove('open'); });
  tgChatModal.addEventListener('click', function (e) { if (e.target === this) { tgChatInp.blur(); this.classList.remove('open'); } });

  async function callTogetherLLM(peer, tid) {
    if (!window.PhoneAPI || typeof window.PhoneAPI.getConfig !== 'function') throw new Error('请先配置 API');
    var cfg = window.PhoneAPI.getConfig('llm'), slot = cfg && cfg.primary;
    if (!slot || !slot.url || !slot.key || !slot.model) throw new Error('请先在「API」中配置语言模型');
    var curSong = queueSongs[currentIdx], lrcLine = (parsedLyrics[lastLyricIdx] && parsedLyrics[lastLyricIdx].text) || '';
    var songCtx = curSong ? ('你们现在正在一起听《' + curSong.title + ' - ' + curSong.sub + '》' + (lrcLine ? ('，当前歌词唱到：「' + lrcLine + '」') : '') + '。') : '你们正在一起听音乐。';
    var sysPrompt = '你是 ' + peer.name + '。' + (peer.persona ? ('人设：' + peer.persona + '。') : '') + songCtx + '请延续你们之前的聊天记忆，用自然简短的日常口语回复对方，像戴着同一副耳机边听歌边聊天一样。';
    var fullChat = loadJSON(KEY_MSGS_PREFIX + tid, []);
    var srcList = fullChat.length ? fullChat : loadJSON(KEY_TG_CHAT_PREFIX + tid, []);
    var history = srcList.slice(-16).map(function (m) {
      return { role: m.sender === 'me' ? 'user' : 'assistant', content: m.text || m.transcript || '' };
    }).filter(function (x) { return x.content; });
    var base = String(slot.url || '').trim().replace(/\/+$/, '');
    if (slot.type === 'google') {
      var contents = history.map(function (h) { return { role: h.role === 'user' ? 'user' : 'model', parts: [{ text: h.content }] }; });
      var gRes = await fetch(base + '/v1beta/models/' + encodeURIComponent(slot.model) + ':generateContent?key=' + encodeURIComponent(slot.key), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ systemInstruction: { parts: [{ text: sysPrompt }] }, contents: contents }) });
      if (!gRes.ok) throw new Error('HTTP ' + gRes.status);
      var gData = await gRes.json();
      return ((gData.candidates && gData.candidates[0] && gData.candidates[0].content && gData.candidates[0].content.parts) || []).filter(function (p) { return !p.thought; }).map(function (p) { return p.text || ''; }).join('').trim();
    }
    if (slot.type === 'anthropic') {
      var aRes = await fetch(base + '/v1/messages', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-api-key': slot.key, 'anthropic-version': '2023-06-01' }, body: JSON.stringify({ model: slot.model, max_tokens: 600, system: sysPrompt, messages: history }) });
      if (!aRes.ok) throw new Error('HTTP ' + aRes.status);
      var aData = await aRes.json();
      return (aData.content || []).filter(function (b) { return b.type === 'text'; }).map(function (b) { return b.text || ''; }).join('').trim();
    }
    if ((slot.type === 'openai' || slot.type === 'custom') && !/\/v\d+$/i.test(base) && base.indexOf('/v1/') === -1) base += '/v1';
    var oRes = await fetch(base + '/chat/completions', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + slot.key }, body: JSON.stringify({ model: slot.model, messages: [{ role: 'system', content: sysPrompt }].concat(history) }) });
    if (!oRes.ok) throw new Error('HTTP ' + oRes.status);
    var oData = await oRes.json();
    return String((oData.choices && oData.choices[0] && oData.choices[0].message && oData.choices[0].message.content) || '').trim();
  }

  function appendTogetherAndSyncChat(tid, sender, text) {
    var nowTime = new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
    var entry = { id: 'm-' + Date.now() + '-' + Math.floor(Math.random() * 1000), sender: sender, text: text, time: nowTime };
    var tgMsgs = loadJSON(KEY_TG_CHAT_PREFIX + tid, []);
    tgMsgs.push(entry);
    saveJSON(KEY_TG_CHAT_PREFIX + tid, tgMsgs.slice(-120));
    var chatMsgs = loadJSON(KEY_MSGS_PREFIX + tid, []);
    chatMsgs.push(entry);
    saveJSON(KEY_MSGS_PREFIX + tid, chatMsgs);
    var threads = loadJSON(KEY_THREADS, []), idx = threads.findIndex(function (t) { return t.id === tid; });
    if (idx !== -1) { threads[idx].lastMsg = text; threads[idx].lastTime = nowTime; saveJSON(KEY_THREADS, threads); }
    if (window.PhoneChat && typeof window.PhoneChat.refreshHome === 'function') window.PhoneChat.refreshHome();
  }

  async function sendTgChat() {
    if (!tgPeer || tgSending) return;
    var text = tgChatInp.value.trim(); if (!text) return;
    var reqPeer = tgPeer, reqTid = resolveCharThreadId(reqPeer.id);
    tgChatInp.value = ''; tgSending = true;
    appendTogetherAndSyncChat(reqTid, 'me', text);
    if (tgPeer && tgPeer.id === reqPeer.id) renderTgChatMessages();
    try {
      var reply = await callTogetherLLM(reqPeer, reqTid);
      if (reply) {
        appendTogetherAndSyncChat(reqTid, 'peer', reply);
        if (tgPeer && tgPeer.id === reqPeer.id) {
          if (tgChatModal.classList.contains('open')) renderTgChatMessages();
          else { tgWhisper.textContent = reqPeer.name + '：' + reply; tgWhisper.classList.add('show'); }
        }
      }
    } catch (err) {
      if (tgPeer && tgPeer.id === reqPeer.id && tgChatModal.classList.contains('open')) {
        var tip = document.createElement('div'); tip.className = 'mu-tg-msg peer'; tip.textContent = err.message || '发送失败';
        tgChatMsgs.appendChild(tip); tgChatMsgs.scrollTop = tgChatMsgs.scrollHeight;
      }
    } finally { tgSending = false; }
  }
  document.getElementById('muTgChatSend').addEventListener('click', sendTgChat);
  tgChatInp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); sendTgChat(); } });

  /* 首页本地缓存池（秒开随机刷新 + 后台静默更新 + 超时重试） */
  function saveHomeCache() {
    saveJSON(KEY_HOME_CACHE, { ts: Date.now(), songs: randomPool, playlists: allPlaylists, artists: allArtists });
  }

  function renderRandomHome() {
    if (randomPool.length) {
      var picks = shuffleArr(randomPool).slice(0, 3);
      document.getElementById('muStartList').innerHTML = buildRectCards(picks);
      if (!queueSongs.length) queueSongs = picks.slice();
    }
    if (allPlaylists.length) {
      var pls = shuffleArr(allPlaylists);
      document.getElementById('muPlaylistShelf').innerHTML = buildPlaylistCards(pls.slice(0, 8));
      document.getElementById('muPlGrid').innerHTML = buildPlaylistCards(pls.slice(0, 14));
    }
    if (allArtists.length) {
      var ars = shuffleArr(allArtists);
      document.getElementById('muArtistShelf').innerHTML = buildArtistCards(ars.slice(0, 8));
      document.getElementById('muArGrid').innerHTML = buildArtistCards(ars.slice(0, 15));
    }
    renderHomeRecent();
  }

  function hydrateHomeFromApi(silent) {
    lastHomeFetchAt = Date.now();
    var base = getApiBase();
    if (!silent) {
      if (!randomPool.length) document.getElementById('muStartList').innerHTML = '<div class="mu-empty-tip">加载中</div>';
      if (!allPlaylists.length) document.getElementById('muPlaylistShelf').innerHTML = '<div class="mu-empty-tip">加载中</div>';
      if (!allArtists.length) document.getElementById('muArtistShelf').innerHTML = '<div class="mu-empty-tip">加载中</div>';
    }
    fetchJSON(base + '/personalized/newsong?limit=24', 8500)
      .then(function (res) {
        var list = (res.result || []).map(function (item) {
          var s = item.song || {};
          return { id: item.id || s.id, title: item.name || s.name || '未知歌曲', sub: (s.artists || []).map(function (a) { return a.name; }).join('/') || '推荐新歌', pic: httpsPic(item.picUrl || (s.album && s.album.picUrl) || '') };
        });
        if (list.length) { randomPool = list; saveHomeCache(); if (!silent || !document.getElementById('muStartList').querySelector('.mu-rect-card')) renderRandomHome(); }
        else if (!randomPool.length) document.getElementById('muStartList').innerHTML = '<div class="mu-empty-tip" data-retry-home="1">暂无推荐，点击重试</div>';
      }).catch(function () {
        if (!randomPool.length) document.getElementById('muStartList').innerHTML = '<div class="mu-empty-tip" data-retry-home="1">加载超时，点击重试</div>';
      });

    fetchJSON(base + '/personalized?limit=24', 8500)
      .then(function (res) {
        var list = res.result || [];
        if (list.length) {
          allPlaylists = list.map(function (p) { return { pid: p.id, title: p.name, sub: Math.round((p.playCount || 10000) / 10000) + '万播放', pic: httpsPic(p.picUrl) }; });
          saveHomeCache();
          if (!silent || !document.getElementById('muPlaylistShelf').querySelector('.mu-card')) renderRandomHome();
        } else if (!allPlaylists.length) document.getElementById('muPlaylistShelf').innerHTML = '<div class="mu-empty-tip" data-retry-home="1">暂无歌单，点击重试</div>';
      }).catch(function () {
        if (!allPlaylists.length) document.getElementById('muPlaylistShelf').innerHTML = '<div class="mu-empty-tip" data-retry-home="1">加载超时，点击重试</div>';
      });

    fetchJSON(base + '/top/artists?offset=0&limit=30', 8500)
      .then(function (res) {
        var list = res.artists || [];
        if (list.length) {
          allArtists = list.map(function (a) { return { aid: a.id, name: a.name, tag: a.name.slice(0, 1), pic: httpsPic(a.img1v1Url || a.picUrl) }; });
          saveHomeCache();
          if (!silent || !document.getElementById('muArtistShelf').querySelector('.mu-artist')) renderRandomHome();
        } else if (!allArtists.length) document.getElementById('muArtistShelf').innerHTML = '<div class="mu-empty-tip" data-retry-home="1">暂无艺人，点击重试</div>';
      }).catch(function () {
        if (!allArtists.length) document.getElementById('muArtistShelf').innerHTML = '<div class="mu-empty-tip" data-retry-home="1">加载超时，点击重试</div>';
      });
  }

  (function bootHome() {
    var cache = loadJSON(KEY_HOME_CACHE, null);
    if (cache) {
      if (Array.isArray(cache.songs)) randomPool = cache.songs;
      if (Array.isArray(cache.playlists)) allPlaylists = cache.playlists;
      if (Array.isArray(cache.artists)) allArtists = cache.artists;
      if (randomPool.length || allPlaylists.length || allArtists.length) renderRandomHome();
    }
    renderHomeRecent();
    hydrateHomeFromApi(!!(randomPool.length && allPlaylists.length && allArtists.length));
  })();

  /* 监听 App 每次从桌面打开 -> 0 延迟随机刷新首页 */
  new MutationObserver(function () {
    var nowVis = root.classList.contains('active') || root.classList.contains('open') || (root.offsetParent !== null);
    if (nowVis && !wasVisible) {
      if (randomPool.length) renderRandomHome();
      if (!randomPool.length || Date.now() - lastHomeFetchAt > 300000) hydrateHomeFromApi(!!randomPool.length);
      refreshChatMeAvatar();
    }
    wasVisible = nowVis;
  }).observe(root, { attributes: true, attributeFilter: ['class', 'style'] });

  /* 音乐库与搜索 */
  function renderLibraryStats() {
    document.getElementById('muLibLikedSub').textContent = loadJSON(KEY_LIKED, []).length + ' 首红心歌曲';
    document.getElementById('muLibRecentSub').textContent = loadJSON(KEY_RECENT, []).length + ' 首播放记录';
  }
  renderLibraryStats();
  document.getElementById('muLibLiked').addEventListener('click', function () { openSongSheet('我喜欢的音乐', loadJSON(KEY_LIKED, []), false); });
  document.getElementById('muLibRecent').addEventListener('click', function () { openSongSheet('最近播放', loadJSON(KEY_RECENT, []), false); });

  function loadNeteaseUserPlaylists(uid) {
    var box = document.getElementById('muUserPlaylists');
    if (!uid) { box.innerHTML = '<div class="mu-empty-tip" style="grid-column:1/-1;">登录后即可同步网易云歌单</div>'; return; }
    box.innerHTML = '<div class="mu-empty-tip" style="grid-column:1/-1;">加载中</div>';
    var cookie = localStorage.getItem('music_netease_cookie') || '';
    fetchJSON(getApiBase() + '/user/playlist?uid=' + uid + '&limit=20' + (cookie ? '&cookie=' + encodeURIComponent(cookie) : ''), 8500)
      .then(function (res) {
        var pls = (res.playlist || []).map(function (p) { return { pid: p.id, title: p.name, sub: (p.trackCount || 0) + ' 首歌曲', pic: httpsPic(p.coverImgUrl) }; });
        box.innerHTML = pls.length ? buildPlaylistCards(pls) : '<div class="mu-empty-tip" style="grid-column:1/-1;">暂无歌单</div>';
      }).catch(function () { box.innerHTML = '<div class="mu-empty-tip" style="grid-column:1/-1;">加载失败，请重试</div>'; });
  }

  var muSearchInput = document.getElementById('muSearchInput'), muSearchResults = document.getElementById('muSearchResults'), muSearchClear = document.getElementById('muSearchClear'), searchTimer = null;
  muSearchClear.addEventListener('click', function () { muSearchInput.value = ''; muSearchClear.classList.remove('show'); muSearchResults.innerHTML = ''; muSearchInput.focus(); });
  muSearchInput.addEventListener('input', function () {
    var kw = this.value.trim(); muSearchClear.classList.toggle('show', !!kw); clearTimeout(searchTimer);
    if (!kw) { muSearchResults.innerHTML = ''; return; }
    searchTimer = setTimeout(function () {
      fetchJSON(getApiBase() + '/cloudsearch?keywords=' + encodeURIComponent(kw) + '&limit=20', 8500)
        .then(function (res) {
          var songs = (res.result && res.result.songs) || [];
          muSearchResults.innerHTML = songs.length ? buildRectCards(songs.map(mapTrack)) : '<div class="mu-empty-tip">暂无搜索结果</div>';
        }).catch(function () { muSearchResults.innerHTML = '<div class="mu-empty-tip">搜索失败，请重试</div>'; });
    }, 350);
  });

  /* 个人资料 & 底栏圆头像同步 */
  var muAvatar = document.getElementById('muAvatar'), muDockAvatar = document.getElementById('muDockAvatar'), muUserName = document.getElementById('muUserName');
  var muProfileModal = document.getElementById('muProfileModal'), muSheetAvatar = document.getElementById('muSheetAvatar'), muNameInput = document.getElementById('muNameInput'), muAvatarInput = document.getElementById('muAvatarInput');

  function syncProfileUI() {
    var name = localStorage.getItem('music_user_name') || '', finalAvatar = tempLocalAvatar || neteaseAvatar || '';
    muUserName.textContent = name || '点击设置昵称';
    [muAvatar, muDockAvatar].forEach(function (el) {
      if (finalAvatar) { el.style.backgroundImage = 'url("' + finalAvatar + '")'; el.classList.add('has-img'); }
      else { el.style.backgroundImage = ''; el.classList.remove('has-img'); }
    });
    applyTgMyAvatar();
  }
  if (window.PhoneDB && typeof PhoneDB.get === 'function') PhoneDB.get('music_user_avatar').then(function (url) { tempLocalAvatar = url || ''; syncProfileUI(); }).catch(syncProfileUI);
  else syncProfileUI();
  refreshChatMeAvatar();

  document.getElementById('muCardProfile').addEventListener('click', function () {
    muNameInput.value = localStorage.getItem('music_user_name') || '';
    var showAv = tempLocalAvatar || neteaseAvatar || '';
    if (showAv) { muSheetAvatar.style.backgroundImage = 'url("' + showAv + '")'; muSheetAvatar.classList.add('has-img'); }
    else { muSheetAvatar.style.backgroundImage = ''; muSheetAvatar.classList.remove('has-img'); }
    muProfileModal.classList.add('open');
  });
  muSheetAvatar.addEventListener('click', function () { muAvatarInput.click(); });
  muAvatarInput.addEventListener('change', function () {
    var file = this.files && this.files[0]; this.value = ''; if (!file) return;
    var objUrl = URL.createObjectURL(file), img = new Image();
    img.onload = function () {
      URL.revokeObjectURL(objUrl);
      var max = 360, w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
      if (w > max || h > max) { if (w >= h) { h = Math.round(h * max / w); w = max; } else { w = Math.round(w * max / h); h = max; } }
      var c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(img, 0, 0, w, h);
      tempLocalAvatar = c.toDataURL('image/jpeg', 0.82);
      muSheetAvatar.style.backgroundImage = 'url("' + tempLocalAvatar + '")'; muSheetAvatar.classList.add('has-img');
    };
    img.onerror = function () { URL.revokeObjectURL(objUrl); }; img.src = objUrl;
  });
  document.getElementById('muCancelProfile').addEventListener('click', function () { muProfileModal.classList.remove('open'); });
  muProfileModal.addEventListener('click', function (e) { if (e.target === this) this.classList.remove('open'); });
  document.getElementById('muSaveProfile').addEventListener('click', function () {
    localStorage.setItem('music_user_name', muNameInput.value.trim());
    if (tempLocalAvatar && window.PhoneDB && typeof PhoneDB.set === 'function') PhoneDB.set('music_user_avatar', tempLocalAvatar);
    syncProfileUI(); muProfileModal.classList.remove('open');
  });

  /* 网易云登录（滑动 4 格胶囊 + 居中弹窗） */
  var muLoginModal = document.getElementById('muLoginModal'), muLoginTabs = document.getElementById('muLoginTabs');
  var muLoginTip = document.getElementById('muLoginTip'), muLoginSub = document.getElementById('muLoginSub'), muLogoutBtn = document.getElementById('muLogoutBtn'), muQrImg = document.getElementById('muQrImg'), qrTimer = null;

  function fetchLoginProfile(ck) {
    if (!ck) { loadNeteaseUserPlaylists(''); return; }
    fetchJSON(getApiBase() + '/login/status?cookie=' + encodeURIComponent(ck), 8500)
      .then(function (st) {
        var prof = st.data && st.data.profile; if (!prof) return;
        if (!localStorage.getItem('music_user_name') && prof.nickname) localStorage.setItem('music_user_name', prof.nickname);
        if (prof.avatarUrl) { neteaseAvatar = httpsPic(prof.avatarUrl); localStorage.setItem(KEY_NETEASE_AVATAR, neteaseAvatar); }
        syncProfileUI(); if (prof.userId) loadNeteaseUserPlaylists(prof.userId);
      }).catch(function () {});
  }
  function syncLoginStatus() {
    var ck = localStorage.getItem('music_netease_cookie');
    muLoginSub.textContent = ck ? '已登录网易云音乐' : '未登录';
    muLogoutBtn.style.display = ck ? 'block' : 'none';
    if (ck) fetchLoginProfile(ck); else loadNeteaseUserPlaylists('');
  }
  syncLoginStatus();

  document.getElementById('muLibSyncBtn').addEventListener('click', function () { var ck = localStorage.getItem('music_netease_cookie'); if (ck) fetchLoginProfile(ck); else muLoginModal.classList.add('open'); });
  function finishLogin(ck) { localStorage.setItem('music_netease_cookie', ck); muLoginTip.textContent = '登录成功'; syncLoginStatus(); setTimeout(function () { muLoginModal.classList.remove('open'); }, 700); }
  muLoginTabs.addEventListener('click', function (e) {
    var t = e.target.closest('.mu-seg-tab'); if (!t) return;
    var lidx = t.getAttribute('data-lidx') || '0', target = t.getAttribute('data-ltab');
    muLoginTabs.classList.remove('ltab-0', 'ltab-1', 'ltab-2', 'ltab-3');
    muLoginTabs.classList.add('ltab-' + lidx);
    muLoginTabs.querySelectorAll('.mu-seg-tab').forEach(function (x) { x.classList.toggle('active', x === t); });
    root.querySelectorAll('.mu-login-panel').forEach(function (p) { p.classList.toggle('active', p.id === 'ltab-' + target); });
  });
  document.getElementById('muCardLogin').addEventListener('click', function () { muLoginTip.textContent = '未注册手机号将自动创建账号'; muLoginModal.classList.add('open'); });
  document.getElementById('muCloseLogin').addEventListener('click', function () { clearInterval(qrTimer); muLoginModal.classList.remove('open'); });
  muLoginModal.addEventListener('click', function (e) { if (e.target === this) { clearInterval(qrTimer); this.classList.remove('open'); } });
  muLogoutBtn.addEventListener('click', function () { clearInterval(qrTimer); localStorage.removeItem('music_netease_cookie'); localStorage.removeItem(KEY_NETEASE_AVATAR); neteaseAvatar = ''; muQrImg.style.display = 'none'; muLoginTip.textContent = '已退出登录'; syncProfileUI(); syncLoginStatus(); });

  document.getElementById('muSendCodeBtn').addEventListener('click', function () {
    var phoneNum = document.getElementById('muSmsPhone').value.trim(); if (!phoneNum) { muLoginTip.textContent = '请输入手机号'; return; }
    muLoginTip.textContent = '发送中';
    fetchJSON(getApiBase() + '/captcha/sent?phone=' + encodeURIComponent(phoneNum), 8500).then(function (res) { muLoginTip.textContent = res.code === 200 ? '验证码已发送' : (res.message || '发送失败'); }).catch(function () { muLoginTip.textContent = '发送失败'; });
  });
  document.getElementById('muSmsLoginBtn').addEventListener('click', function () {
    var phoneNum = document.getElementById('muSmsPhone').value.trim(), code = document.getElementById('muSmsCode').value.trim();
    if (!phoneNum || !code) { muLoginTip.textContent = '请输入手机号和验证码'; return; }
    muLoginTip.textContent = '登录中';
    fetchJSON(getApiBase() + '/login/cellphone?phone=' + encodeURIComponent(phoneNum) + '&captcha=' + encodeURIComponent(code), 8500).then(function (res) { if (res.code === 200 && res.cookie) finishLogin(res.cookie); else muLoginTip.textContent = res.message || '登录失败'; }).catch(function () { muLoginTip.textContent = '登录失败'; });
  });
  document.getElementById('muPwdLoginBtn').addEventListener('click', function () {
    var phoneNum = document.getElementById('muPwdPhone').value.trim(), pass = document.getElementById('muPwdPass').value;
    if (!phoneNum || !pass) { muLoginTip.textContent = '请输入手机号和密码'; return; }
    muLoginTip.textContent = '登录中';
    fetchJSON(getApiBase() + '/login/cellphone?phone=' + encodeURIComponent(phoneNum) + '&password=' + encodeURIComponent(pass), 8500).then(function (res) { if (res.code === 200 && res.cookie) finishLogin(res.cookie); else muLoginTip.textContent = res.message || '登录失败'; }).catch(function () { muLoginTip.textContent = '登录失败'; });
  });
  document.getElementById('muCookieLoginBtn').addEventListener('click', function () { var ck = document.getElementById('muCookieInput').value.trim(); if (!ck) { muLoginTip.textContent = '请粘贴 Cookie'; return; } finishLogin(ck); });
  document.getElementById('muGetQrBtn').addEventListener('click', function () {
    var base = getApiBase(); clearInterval(qrTimer); muLoginTip.textContent = '获取二维码中';
    fetchJSON(base + '/login/qr/key?timestamp=' + Date.now(), 8500).then(function (res) {
      var key = res.data && res.data.unikey; if (!key) throw new Error('no key');
      return fetchJSON(base + '/login/qr/create?key=' + key + '&qrimg=true&timestamp=' + Date.now(), 8500).then(function (qrRes) {
        muQrImg.src = qrRes.data.qrimg; muQrImg.style.display = 'block'; muLoginTip.textContent = '请使用网易云音乐扫码';
        qrTimer = setInterval(function () {
          fetchJSON(base + '/login/qr/check?key=' + key + '&timestamp=' + Date.now(), 8000).then(function (chk) {
            if (chk.code === 800) { clearInterval(qrTimer); muLoginTip.textContent = '二维码已过期'; }
            else if (chk.code === 802) muLoginTip.textContent = '已扫码，请确认';
            else if (chk.code === 803) { clearInterval(qrTimer); finishLogin(chk.cookie || '1'); }
          }).catch(function () {});
        }, 2500);
      });
    }).catch(function () { muLoginTip.textContent = '二维码获取失败'; });
  });
})();