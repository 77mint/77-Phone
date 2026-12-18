<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="小手机">
<title>小手机</title>
<link rel="apple-touch-icon" href="icons/2AFEB7A1-6243-47EA-8A30-18F69AEB801B.png?v=1">
<link rel="stylesheet" href="style.css?v=3">
<link rel="stylesheet" href="reverse/takeover.css?v=6">
<link rel="stylesheet" href="apps/settings.css?v=1">
<link rel="stylesheet" href="apps/appearance.css?v=2">
<link rel="stylesheet" href="apps/api.css?v=8">
<link rel="stylesheet" href="apps/music.css?v=2">
<link rel="stylesheet" href="apps/book/books.css?v=3">
<link rel="stylesheet" href="apps/archive.css?v=5">
<link rel="stylesheet" href="apps/lorebook.css?v=2">
<link rel="stylesheet" href="apps/presets.css?v=4">
<link rel="stylesheet" href="apps/converter/converter.css?v=4">
<link rel="stylesheet" href="apps/memory/memory.css?v=6">
<link rel="stylesheet" href="apps/takeout/takeout.css?v=2">
<link rel="stylesheet" href="apps/chat/chat.css?v=6">
<link rel="stylesheet" href="apps/chat/contacts.css?v=3">
<link rel="stylesheet" href="apps/chat/moments.css?v=3">
<link rel="stylesheet" href="apps/chat/me.css?v=1">
<link rel="stylesheet" href="apps/chat/menu.css?v=1">
<link rel="stylesheet" href="apps/chat/panels.css?v=1">
<link rel="stylesheet" href="apps/chat/emoji.css?v=2">
<link rel="stylesheet" href="apps/chat/listen.css?v=3">
<link rel="stylesheet" href="apps/chat/details.css?v=3">
<link rel="stylesheet" href="apps/offline.css">
<link rel="stylesheet" href="apps/shopping.css?v=2">
<link rel="stylesheet" href="apps/mask.css?v=3">
<link rel="stylesheet" href="apps/call.css?v=1">
<link rel="stylesheet" href="apps/facetime.css?v=1">
<link rel="stylesheet" href="dark.css?v=3">
</head>
<body>
<div class="phone" id="phone">
  <div class="wallpaper" id="wallpaper"></div>
  <div class="home" id="home">
    <div class="home-pages" id="homePages">
      <!-- 第一页 -->
      <div class="home-page">
        <div class="grid">
          <div class="app" data-app="api">
            <div class="app-icon">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="m16 6-8.414 8.586a2 2 0 0 0 2.829 2.829l8.414-8.586a4 4 0 1 0-5.657-5.657l-8.379 8.551a6 6 0 1 0 8.485 8.485l8.379-8.551"/></svg>
            </div>
            <div class="app-name">API</div>
          </div>
          <div class="app" data-app="presets">
            <div class="app-icon">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="m10 20-1.25-2.5L6 18"/><path d="M10 4 8.75 6.5 6 6"/><path d="m14 20 1.25-2.5L18 18"/><path d="m14 4 1.25 2.5L18 6"/><path d="m17 21-3-6h-4"/><path d="m17 3-3 6 1.5 3"/><path d="M2 12h6.5L10 9"/><path d="m20 10-1.5 2 1.5 2"/><path d="M22 12h-6.5L14 15"/><path d="m4 10 1.5 2L4 14"/><path d="m7 21 3-6-1.5-3"/><path d="m7 3 3 6h4"/></svg>
            </div>
            <div class="app-name">预设</div>
          </div>
          <div class="app" data-app="lorebook">
            <div class="app-icon">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M8.62 13.8A2.25 2.25 0 1 1 12 10.836a2.25 2.25 0 1 1 3.38 2.966l-2.626 2.856a.998.998 0 0 1-1.507 0z"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>
            </div>
            <div class="app-name">世界书</div>
          </div>
          <div class="app" data-app="memory">
            <div class="app-icon">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/></svg>
            </div>
            <div class="app-name">记忆</div>
          </div>
          <div class="app" data-app="books">
            <div class="app-icon">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><rect width="8" height="18" x="3" y="3" rx="1"/><path d="M7 3v18"/><path d="M20.4 18.9c.2.5-.1 1.1-.6 1.3l-1.9.7c-.5.2-1.1-.1-1.3-.6L11.1 5.1c-.2-.5.1-1.1.6-1.3l1.9-.7c.5-.2 1.1.1 1.3.6Z"/></svg>
            </div>
            <div class="app-name">图书</div>
          </div>
          <div class="app" data-app="music">
            <div class="app-icon">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M16 5H3"/><path d="M11 12H3"/><path d="M11 19H3"/><path d="M21 16V5"/><circle cx="18" cy="16" r="3"/></svg>
            </div>
            <div class="app-name">音乐</div>
          </div>
          <div class="app" data-app="shopping">
            <div class="app-icon">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M16 5h6"/><path d="M19 2v6"/><path d="m2.05 2.05 1.099-.028a1 1 0 0 1 1.008.815l2.69 14.347A1 1 0 0 0 7.83 18H18"/><path d="M4.564 5H12"/><path d="M6.25 14h12.712a2 2 0 0 0 1.991-1.57l.172-1.041"/><circle cx="18" cy="20" r="2"/><circle cx="8" cy="20" r="2"/></svg>
            </div>
            <div class="app-name">购物</div>
          </div>
          <div class="app" data-app="takeout">
            <div class="app-icon">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M11.25 17.25h1.5L12 18z"/><path d="m15 12 2 2"/><path d="M17.902 6.599a8 8 0 0 0-.5-.5"/><path d="M2 14.5C2 19.47 6.48 22 12 22s10-2.53 10-7.5a10 10 0 0 0-1.3-4.83 4.5 4.5 0 1 0-7.05-5.5 8 8 0 0 0-3.3 0 4.5 4.5 0 1 0-7.04 5.5A10 10 0 0 0 2 14.5"/><path d="M6.099 6.599a8 8 0 0 1 .5-.5"/><path d="m9 12-2 2"/></svg>
            </div>
            <div class="app-name">小团外卖</div>
          </div>
          <div class="app" data-app="mask">
            <div class="app-icon">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M17.925 20.056a6 6 0 0 0-11.851.001"/><circle cx="12" cy="11" r="4"/><circle cx="12" cy="12" r="10"/></svg>
            </div>
            <div class="app-name">面具</div>
          </div>
          <div class="app" data-app="archive">
            <div class="app-icon">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><path d="M16 3.128a4 4 0 0 1 0 7.744"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><circle cx="9" cy="7" r="4"/></svg>
            </div>
            <div class="app-name">档案</div>
          </div>
          <div class="app" data-app="converter">
            <div class="app-icon">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M10 3H8"/><path d="m15.007 5.008 3.987 3.986"/><path d="M20 15v4"/><path d="M21.174 6.813a2.82 2.82 0 0 0-3.986-3.987L3.842 16.175a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/><path d="M22 17h-4"/><path d="M4 5v4"/><path d="M6 7H2"/><path d="M9 2v2"/></svg>
            </div>
            <div class="app-name">转换器</div>
          </div>
          <div class="app" data-app="offline">
            <div class="app-icon">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M11 15H7"/><path d="M15.41 2.49a.6.6 0 0 1 1.18 0l.63 3.334a1.2 1.2 0 0 0 .956.955l3.334.631a.6.6 0 0 1 0 1.18l-3.334.63a1.2 1.2 0 0 0-.955.956l-.631 3.334a.6.6 0 0 1-1.18 0l-.63-3.334a1.2 1.2 0 0 0-.956-.955L10.49 8.59a.6.6 0 0 1 0-1.18l3.334-.63a1.2 1.2 0 0 0 .955-.956z"/><path d="M21 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h6"/><path d="M9 13v4"/></svg>
            </div>
            <div class="app-name">线下</div>
          </div>
        </div>
      </div>

      <!-- 第二页 -->
      <div class="home-page">
        <div class="grid">
          <div class="app" data-app="appstore">
            <div class="app-icon">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="m8 16 3.453-7.648a.6.6 0 0 1 1.094 0L16 16"/><path d="M15 14H9"/><rect width="18" height="18" x="3" y="3" rx="2"/></svg>
            </div>
            <div class="app-name">App Store</div>
          </div>
          <div class="app" data-app="beautify">
            <div class="app-icon">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z"/><path d="M20 2v4"/><path d="M22 4h-4"/><circle cx="4" cy="20" r="2"/></svg>
            </div>
            <div class="app-name">美化</div>
          </div>
          <div class="app" data-app="files">
            <div class="app-icon">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/></svg>
            </div>
            <div class="app-name">文件</div>
          </div>
          <div class="app" data-app="photos">
            <div class="app-icon">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="m22 11-1.296-1.296a2.4 2.4 0 0 0-3.408 0L11 16"/><path d="M4 8a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2"/><circle cx="13" cy="7" r="1" fill="currentColor"/><rect x="8" y="2" width="14" height="14" rx="2"/></svg>
            </div>
            <div class="app-name">照片</div>
          </div>
          <div class="app" data-app="call">
            <div class="app-icon">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2a9 9 0 0 1 9 9"/><path d="M13 6a5 5 0 0 1 5 5"/><path d="M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384"/></svg>
            </div>
            <div class="app-name">通话</div>
          </div>
          <div class="app" data-app="facetime">
            <div class="app-icon">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5"/><rect x="2" y="6" width="14" height="12" rx="2"/></svg>
            </div>
            <div class="app-name">FaceTime</div>
          </div>
          <div class="app" data-app="couple">
            <div class="app-icon">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5"/><path d="M3.22 13H9.5l.5-1 2 4.5 2-7 1.5 3.5h5.27"/></svg>
            </div>
            <div class="app-name">情侣空间</div>
          </div>
          <div class="app" data-app="checkphone">
            <div class="app-icon">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M10 18h.01"/><path d="M21 22a4 4 0 0 0-8 0"/><path d="M9 22H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v4"/><circle cx="17" cy="15" r="3"/></svg>
            </div>
            <div class="app-name">查手机</div>
          </div>
          <div class="app" data-app="schedule">
            <div class="app-icon">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M13 5h8"/><path d="M13 12h8"/><path d="M13 19h8"/><path d="m3 17 2 2 4-4"/><rect x="3" y="4" width="6" height="6" rx="1"/></svg>
            </div>
            <div class="app-name">日程</div>
          </div>
          <div class="app" data-app="x">
            <div class="app-icon">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
            </div>
            <div class="app-name">X</div>
          </div>
          <div class="app" data-app="icity">
            <div class="app-icon">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M13.4 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7.4"/><path d="M2 6h4"/><path d="M2 10h4"/><path d="M2 14h4"/><path d="M2 18h4"/><path d="M21.378 5.626a1 1 0 1 0-3.004-3.004l-5.01 5.012a2 2 0 0 0-.506.854l-.837 2.87a.5.5 0 0 0 .62.62l2.87-.837a2 2 0 0 0 .854-.506z"/></svg>
            </div>
            <div class="app-name">iCity</div>
          </div>
          <div class="app" data-app="notes">
            <div class="app-icon">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M7 8h8"/><path d="M7 12h10"/><path d="M7 16h6"/></svg>
            </div>
            <div class="app-name">备忘录</div>
          </div>
        </div>
      </div>

      <!-- 第三页 -->
      <div class="home-page">
        <div class="grid">
          <div class="app" data-app="games">
            <div class="app-icon">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><line x1="6" x2="10" y1="11" y2="11"/><line x1="8" x2="8" y1="9" y2="13"/><line x1="15" x2="15.01" y1="12" y2="12"/><line x1="18" x2="18.01" y1="10" y2="10"/><path d="M17.32 5H6.68a4 4 0 0 0-3.978 3.59l-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258q-.01-.075-.017-.151A4 4 0 0 0 17.32 5"/></svg>
            </div>
            <div class="app-name">游戏</div>
          </div>
          <div class="app" data-app="netflix">
            <div class="app-icon">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 9.003a1 1 0 0 1 1.517-.859l4.997 2.997a1 1 0 0 1 0 1.718l-4.997 2.997A1 1 0 0 1 9 14.996z"/></svg>
            </div>
            <div class="app-name">Netflix</div>
          </div>
          <div class="app" data-app="mail">
            <div class="app-icon">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M22 17a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9.5C2 7 4 5 6.5 5H18c2.2 0 4 1.8 4 4z"/><polyline points="15,9 18,9 18,11"/><path d="M6.5 5C9 5 11 7 11 9.5V17a2 2 0 0 1-2 2"/><line x1="6" x2="7" y1="10" y2="10"/></svg>
            </div>
            <div class="app-name">邮件</div>
          </div>
          <div class="app" data-app="wallet">
            <div class="app-icon">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" x2="22" y1="10" y2="10"/><path d="M6 14h2"/></svg>
            </div>
            <div class="app-name">钱包</div>
          </div>
          <div class="app" data-app="focus">
            <div class="app-icon">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M5 22h14"/><path d="M5 2h14"/><path d="M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22"/><path d="M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2"/></svg>
            </div>
            <div class="app-name">专注</div>
          </div>
          <div class="app" data-app="health">
            <div class="app-icon">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M7.828 13.07A3 3 0 0 1 12 8.764a3 3 0 0 1 4.172 4.306l-3.447 3.62a1 1 0 0 1-1.449 0z"/></svg>
            </div>
            <div class="app-name">健康</div>
          </div>
          <div class="app" data-app="lingo">
            <div class="app-icon">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="m5 8 6 6"/><path d="m4 14 6-6 2-3"/><path d="M2 5h12"/><path d="M7 2h1"/><path d="m22 22-5-10-5 10"/><path d="M14 18h6"/></svg>
            </div>
            <div class="app-name">少邻国</div>
          </div>
          <div class="app" data-app="pet">
            <div class="app-icon">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="4" r="2"/><circle cx="18" cy="8" r="2"/><circle cx="20" cy="16" r="2"/><path d="M9 10a5 5 0 0 1 5 5v3.5a3.5 3.5 0 0 1-6.84 1.045q-.64-2.065-2.7-2.705A3.5 3.5 0 0 1 5.5 10Z"/></svg>
            </div>
            <div class="app-name">宠物</div>
          </div>
          <div class="app" data-app="camera">
            <div class="app-icon">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4z"/><circle cx="12" cy="13" r="3"/></svg>
            </div>
            <div class="app-name">相机</div>
          </div>
          <div class="app" data-app="radio">
            <div class="app-icon">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M16.247 7.761a6 6 0 0 1 0 8.478"/><path d="M19.075 4.933a10 10 0 0 1 0 14.134"/><path d="M4.925 19.067a10 10 0 0 1 0-14.134"/><path d="M7.753 16.239a6 6 0 0 1 0-8.478"/><circle cx="12" cy="12" r="2"/></svg>
            </div>
            <div class="app-name">电台</div>
          </div>
          <div class="app" data-app="tarot">
            <div class="app-icon">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v2"/><path d="M14.837 16.385a6 6 0 1 1-7.223-7.222c.624-.147.97.66.715 1.248a4 4 0 0 0 5.26 5.259c.589-.255 1.396.09 1.248.715"/><path d="M16 12a4 4 0 0 0-4-4"/><path d="m19 5-1.256 1.256"/><path d="M20 12h2"/></svg>
            </div>
            <div class="app-name">占卜</div>
          </div>
          <div class="app" data-app="parcel">
            <div class="app-icon">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"/><path d="M12 22V12"/><polyline points="3.29 7 12 12 20.71 7"/><path d="m7.5 4.27 9 5.15"/></svg>
            </div>
            <div class="app-name">包裹</div>
          </div>
        </div>
      </div>
    </div>

    <div class="page-dots" id="pageDots">
      <span class="page-dot active" data-page="0"></span>
      <span class="page-dot" data-page="1"></span>
      <span class="page-dot" data-page="2"></span>
    </div>

    <div class="dock glass">
      <div class="app" data-app="settings">
        <div class="app-icon">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915"/><circle cx="12" cy="12" r="3"/></svg>
        </div>
      </div>
      <div class="app" data-app="appearance">
        <div class="app-icon">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/></svg>
        </div>
      </div>
      <div class="app" data-app="chat">
        <div class="app-icon">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719"/></svg>
        </div>
      </div>
      <div class="app" data-app="imessage">
        <div class="app-icon">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M19.95 10.05a7 7 0 0 1 1.412 7.872 1 1 0 0 0-.058.787l.675 2.089a1 1 0 0 1-1.236 1.168l-2.155-.631a1 1 0 0 0-.745.06 7 7 0 0 1-7.793-1.445"/><path d="M2.696 12.708a1 1 0 0 0-.058-.785 7 7 0 1 1 3.518 3.473 1 1 0 0 0-.744-.061l-2.155.63a1 1 0 0 1-1.236-1.167z"/></svg>
        </div>
      </div>
    </div>
  </div>
  <div class="app-screen" id="app-settings"></div>
  <div class="app-screen" id="app-appearance"></div>
  <div class="app-screen" id="app-api"></div>
  <div class="app-screen" id="app-music"></div>
  <div class="app-screen" id="app-books"></div>
  <div class="app-screen" id="app-archive"></div>
  <div class="app-screen" id="app-lorebook"></div>
  <div class="app-screen" id="app-presets"></div>
  <div class="app-screen" id="app-converter"></div>
  <div class="app-screen" id="app-memory"></div>
  <div class="app-screen" id="app-takeout"></div>
  <div class="app-screen" id="app-chat"></div>
  <div class="app-screen" id="app-offline"></div>
  <div class="app-screen" id="app-shopping"></div>
  <div class="app-screen" id="app-mask"></div>
  <div class="app-screen" id="app-call"></div>
  <div class="app-screen" id="app-facetime"></div>
  <div class="lock-screen" id="lockScreen">
    <div class="lock-wallpaper" id="lockWallpaper"></div>
    <div class="lock-clock">
      <div class="lock-date" id="lockDate"></div>
      <div class="lock-time" id="lockTime"></div>
    </div>
    <div class="lock-bottom">
      <div class="lock-hint">向上轻扫解锁</div>
      <div class="lock-bar"></div>
    </div>
  </div>
</div>
<script src="app.js?v=9"></script>
<script src="splash.js"></script>
<script src="reverse/takeover.js?v=6"></script>
<script src="apps/settings.js?v=1"></script>
<script src="apps/appearance.js?v=7"></script>
<script src="apps/api.js?v=8"></script>
<script src="apps/music.js?v=2"></script>
<script src="apps/book/books.js?v=5"></script>
<script src="apps/book/books-reader.js?v=3"></script>
<script src="apps/archive.js?v=5"></script>
<script src="apps/lorebook.js?v=2"></script>
<script src="apps/presets.js?v=4"></script>
<script src="apps/converter/converter-tavern.js?v=1"></script>
<script src="apps/converter/converter.js?v=4"></script>
<script src="apps/memory/memory-core.js?v=1"></script>
<script src="apps/memory/memory-detail.js?v=4"></script>
<script src="apps/memory/memory.js?v=3"></script>
<script src="apps/takeout/takeout-data.js?v=1"></script>
<script src="apps/takeout/takeout-orders.js?v=1"></script>
<script src="apps/takeout/takeout.js?v=2"></script>
<script src="apps/chat/chat.js?v=7"></script>
<script src="chat-ai.js?v=4"></script>
<script src="apps/chat/contacts.js?v=3"></script>
<script src="apps/chat/moments.js?v=3"></script>
<script src="apps/chat/me.js?v=4"></script>
<script src="apps/chat/menu.js?v=1"></script>
<script src="apps/chat/panels.js?v=1"></script>
<script src="apps/chat/emoji.js?v=2"></script>
<script src="apps/chat/listen.js?v=1"></script>
<script src="apps/chat/details.js?v=3"></script>
<script src="apps/chat/skin-default.js?v=2"></script>
<script src="apps/offline.js"></script>
<script src="apps/shopping.js?v=2"></script>
<script src="apps/mask.js?v=3"></script>
<script src="apps/call.js?v=1"></script>
<script src="apps/facetime.js?v=1"></script>
</body>
</html>