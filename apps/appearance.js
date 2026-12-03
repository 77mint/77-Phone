(function () {
  var root = document.getElementById('app-appearance');
  if (!root) return;

  var APPS_LIST = [
    { id: 'appearance', name: '外观', emoji: '🎨', bg: 'bg-3' },
    { id: 'api', name: 'API', emoji: '🔌', bg: 'bg-3' },
    { id: 'books', name: '图书', emoji: '📖', bg: 'bg-3' },
    { id: 'music', name: '音乐', emoji: '🎵', bg: 'bg-3' },
    { id: 'archive', name: '档案', emoji: '🗂️', bg: 'bg-3' },
    { id: 'presets', name: '预设', emoji: '📁', bg: 'bg-3' },
    { id: 'lorebook', name: '世界书', emoji: '📘', bg: 'bg-3' },
    { id: 'memory', name: '记忆', emoji: '🧠', bg: 'bg-3' },
    { id: 'takeout', name: '小团外卖', emoji: '🛍️', bg: 'bg-3' },
    { id: 'converter', name: '转换器', emoji: '🔄', bg: 'bg-3' },
    { id: 'mask', name: '面具', emoji: '🎭', bg: 'bg-3' },
    { id: 'offline', name: '线下', emoji: '📍', bg: 'bg-3' },
    { id: 'beautify', name: '美化', emoji: '✨', bg: 'bg-3' },
    { id: 'photos', name: '照片', emoji: '🖼️', bg: 'bg-3' },
    { id: 'settings', name: '设置', emoji: '⚙️', bg: 'bg-3' },
    { id: 'appstore', name: 'App Store', emoji: '🅰️', bg: 'bg-3' },
    { id: 'games', name: '游戏', emoji: '🎮', bg: 'bg-3' },
    { id: 'shopping', name: '购物', emoji: '🛒', bg: 'bg-3' },
    { id: 'chat', name: 'Chat', emoji: '💬', bg: 'bg-3' },
    { id: 'netflix', name: 'Netflix', emoji: '🎬', bg: 'bg-3' },
    { id: 'imessage', name: 'iMessage', emoji: '💭', bg: 'bg-3' }
  ];

  root.innerHTML =
    '<div class="app-header">' +
      '<div class="app-back" data-close-app>' +
        '<svg viewBox="0 0 24 24"><polyline points="15 18 9 12 15 6"></polyline></svg>' +
      '</div>' +
    '</div>' +
    '<div class="app-body">' +
      '<div class="tab-panel active" id="panel-theme">' +
        '<div class="lg-card">' +
          '<div class="lg-row">' +
            '<div class="lg-row-main">' +
              '<div class="lg-label">外观模式</div>' +
              '<div class="lg-sub" id="themeModeSub">跟随系统</div>' +
            '</div>' +
            '<div class="lg-row-right">' +
              '<select id="selectThemeMode" class="lg-select" aria-label="外观模式" style="border:none;background:transparent;color:#8e8e93;font-family:inherit;font-size:var(--app-font-size, 15px);text-align:right;outline:none;padding:4px 2px;">' +
                '<option value="auto">跟随系统</option>' +
                '<option value="light">浅色模式</option>' +
                '<option value="dark">深色模式</option>' +
              '</select>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="lg-card">' +
          '<div class="lg-row">' +
            '<div class="lg-row-main">' +
              '<div class="lg-label">开屏动画</div>' +
              '<div class="lg-sub" id="splashStatusSub">已开启</div>' +
            '</div>' +
            '<div class="lg-row-right">' +
              '<div class="mini-btn" id="btnPreviewSplash">预览</div>' +
              '<div class="lg-switch" id="switchSplash"><div class="lg-switch-thumb"></div></div>' +
            '</div>' +
          '</div>' +
          '<div class="lg-row">' +
            '<div class="lg-row-main">' +
              '<div class="lg-label">开启锁屏</div>' +
              '<div class="lg-sub" id="lockStatusSub">已关闭</div>' +
            '</div>' +
            '<div class="lg-row-right">' +
              '<div class="mini-btn" id="btnPreviewLock" style="display:none;">预览</div>' +
              '<div class="lg-switch" id="switchLock"><div class="lg-switch-thumb"></div></div>' +
            '</div>' +
          '</div>' +
          '<div class="lg-row hidden" id="rowLockWall">' +
            '<div class="lg-row-main">' +
              '<div class="lg-label">锁屏壁纸</div>' +
              '<div class="lg-sub" id="lockWallSub">默认纯白（点击上传）</div>' +
            '</div>' +
            '<div class="lg-row-right">' +
              '<div class="mini-btn" id="resetLockWall" style="display:none;">恢复默认</div>' +
              '<div class="wall-thumb" id="thumbLockWall"></div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="lg-card">' +
          '<div class="lg-row" id="rowHomeWall">' +
            '<div class="lg-row-main">' +
              '<div class="lg-label">桌面壁纸</div>' +
              '<div class="lg-sub" id="homeWallSub">默认纯白（点击上传）</div>' +
            '</div>' +
            '<div class="lg-row-right">' +
              '<div class="mini-btn" id="resetHomeWall" style="display:none;">恢复默认</div>' +
              '<div class="wall-thumb" id="thumbHomeWall"></div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="lg-card">' +
          '<div class="lg-row lg-row-col">' +
            '<div class="lg-label">字体大小</div>' +
            '<div class="ios-size-row">' +
              '<span class="ios-size-a-sm">小</span>' +
              '<div class="ios-slider-box">' +
                '<div class="ios-slider-dots"><span></span><span></span><span></span><span></span><span></span><span></span><span></span></div>' +
                '<input type="range" class="ios-range" id="fontSizeRange" min="12" max="18" step="1" value="15">' +
              '</div>' +
              '<span class="ios-size-a-lg">大</span>' +
            '</div>' +
          '</div>' +
          '<div class="lg-row" id="rowFontToggle">' +
            '<div class="lg-row-main">' +
              '<div class="lg-label">字体</div>' +
              '<div class="lg-sub" id="fontActiveSub">系统默认</div>' +
            '</div>' +
            '<div class="lg-row-right">' +
              '<svg class="chevron" id="fontChevron" viewBox="0 0 24 24"><polyline points="6 9 12 15 18 9"></polyline></svg>' +
            '</div>' +
          '</div>' +
          '<div class="font-accordion" id="fontAccordion"></div>' +
        '</div>' +
      '</div>' +
      '<div class="tab-panel" id="panel-icons">' +
        '<div class="lg-card home-icon-card">' +
          '<div class="home-icon-head">' +
            '<div class="home-icon-title">主屏图标</div>' +
          '</div>' +
          '<div class="home-icon-desc">更换「添加到主屏幕」时显示的图标。</div>' +
          '<div class="home-icon-boxes">' +
            '<div class="home-icon-slot">' +
              '<div class="icon-upload-box" id="btnUploadHomeIcon">+</div>' +
              '<div class="home-icon-slot-label">上传</div>' +
            '</div>' +
            '<div class="home-icon-slot">' +
              '<div class="icon-default-box" id="boxDefaultHomeIcon">小手机<span class="icon-reset-badge" id="resetHomeIcon">×</span></div>' +
              '<div class="home-icon-slot-label" id="labelHomeIcon">默认</div>' +
            '</div>' +
          '</div>' +
          '<div class="home-icon-note">换完需要重新「添加到主屏幕」才会在桌面生效。</div>' +
        '</div>' +
        '<div class="icon-sec-row">' +
          '<div class="icon-sec-title" id="iconSecTitle">应用图标</div>' +
          '<div class="icon-sec-actions">' +
            '<div class="icon-pack-btn" id="btnImportIconPack">导入 PNG</div>' +
            '<div class="icon-pack-btn" id="btnExportIconPack">导出 PNG</div>' +
          '</div>' +
        '</div>' +
        '<div class="lg-card">' +
          '<div class="icon-grid" id="iconGrid"></div>' +
        '</div>' +
        '<div class="icon-sec-row">' +
          '<div class="icon-sec-title" id="iconPacksTitle">图标包</div>' +
          '<div class="icon-sec-actions">' +
            '<div class="icon-pack-btn" id="btnSaveCurrentPack">保存当前</div>' +
            '<div class="icon-pack-btn" id="btnAddPackFile">+ 上传</div>' +
          '</div>' +
        '</div>' +
        '<div class="lg-card" id="iconPacksCard"></div>' +
        '<div class="lg-card">' +
          '<div class="icon-clear-btn" id="btnClearAllIcons">一键清空图标</div>' +
        '</div>' +
      '</div>' +
    '</div>' +
    '<div class="lg-bottom-bar" id="lgBottomBar">' +
      '<div class="lg-tab-indicator"></div>' +
      '<div class="lg-tab active" data-tab="theme">主题</div>' +
      '<div class="lg-tab" data-tab="icons">图标</div>' +
    '</div>' +
    '<div class="icon-pack-modal" id="iconPackModal">' +
      '<div class="icon-pack-sheet">' +
        '<div class="icon-pack-sheet-title">图标包已生成（PNG）</div>' +
        '<div class="icon-pack-sheet-tip">全部应用图标已隐藏写入这张图里。长按保存或点「保存 / 分享」发送，发给别人时记得选「原图」哦～</div>' +
        '<div class="icon-pack-preview-wrap">' +
          '<img class="icon-pack-preview-img" id="iconPackPreviewImg" alt="图标包">' +
        '</div>' +
        '<div id="packMetaEditor" style="display:none;flex-direction:column;gap:8px;margin-bottom:10px;">' +
          '<input type="text" id="inputPackAuthor" placeholder="作者署名（第 3 行 By 后面）" style="width:100%;box-sizing:border-box;border:none;border-radius:10px;padding:8px 10px;background:rgba(120,120,128,0.12);color:inherit;font-family:inherit;font-size:max(16px, var(--app-font-size, 15px));outline:none;">' +
          '<div style="display:flex;gap:8px;align-items:center;">' +
            '<input type="text" id="inputPackNote" placeholder="备注（第 4 行）" style="flex:1;min-width:0;box-sizing:border-box;border:none;border-radius:10px;padding:8px 10px;background:rgba(120,120,128,0.12);color:inherit;font-family:inherit;font-size:max(16px, var(--app-font-size, 15px));outline:none;">' +
            '<div class="icon-pack-action primary" id="btnApplyPackMeta" style="flex:0 0 auto;padding:8px 14px;">更新</div>' +
          '</div>' +
        '</div>' +
        '<div class="icon-pack-sheet-btns">' +
          '<div class="icon-pack-action" id="btnCloseIconPack">关闭</div>' +
          '<div class="icon-pack-action" id="btnEditPackMeta">改信息</div>' +
          '<div class="icon-pack-action primary" id="btnSaveIconPack">保存 / 分享</div>' +
        '</div>' +
      '</div>' +
    '</div>' +
    '<input type="file" id="inputLockWall" accept="image/*" style="display:none;">' +
    '<input type="file" id="inputHomeWall" accept="image/*" style="display:none;">' +
    '<input type="file" id="inputFont" accept=".ttf,.otf,.woff,.woff2,font/*" multiple style="display:none;">' +
    '<input type="file" id="inputHomeScreenIcon" accept="image/*" style="display:none;">' +
    '<input type="file" id="inputAppIcon" accept="image/*" style="display:none;">' +
    '<input type="file" id="inputIconPack" accept="image/*" style="display:none;">' +
    '<input type="file" id="inputAddPackFile" accept="image/*" style="display:none;">';

  var PRESS_SELECTOR = '.app-back, .mini-btn, .lg-switch, .lg-tab, .icon-pack-btn, .icon-upload-box, .icon-grid-box, .icon-pack-thumb, .icon-clear-btn, .icon-pack-action, .font-del, .font-add-btn';
  var pressedEl = null;

  function clearPressed() {
    if (pressedEl) {
      pressedEl.classList.remove('is-pressed');
      pressedEl = null;
    }
  }

  root.addEventListener('touchstart', function (e) {
    var el = e.target && e.target.closest ? e.target.closest(PRESS_SELECTOR) : null;
    if (el) {
      clearPressed();
      pressedEl = el;
      pressedEl.classList.add('is-pressed');
    }
  }, { passive: true });
  root.addEventListener('touchmove', clearPressed, { passive: true });
  root.addEventListener('touchend', clearPressed, { passive: true });
  root.addEventListener('touchcancel', clearPressed, { passive: true });

  var selectThemeMode = document.getElementById('selectThemeMode');
  var themeModeSub = document.getElementById('themeModeSub');

  function syncThemeModeUI() {
    var mode = window.PhoneTheme ? window.PhoneTheme.getMode() : (localStorage.getItem('phone_theme_mode') || 'auto');
    var dark = window.PhoneTheme ? window.PhoneTheme.isDark() : false;
    if (selectThemeMode) selectThemeMode.value = mode;
    if (themeModeSub) {
      if (mode === 'light') themeModeSub.textContent = '始终浅色';
      else if (mode === 'dark') themeModeSub.textContent = '始终深色';
      else themeModeSub.textContent = '跟随系统（当前' + (dark ? '深色' : '浅色') + '）';
    }
  }

  syncThemeModeUI();

  if (selectThemeMode) {
    selectThemeMode.addEventListener('change', function () {
      if (window.PhoneTheme && typeof window.PhoneTheme.setMode === 'function') {
        window.PhoneTheme.setMode(this.value);
      } else {
        localStorage.setItem('phone_theme_mode', this.value);
      }
      syncThemeModeUI();
    });
  }

  window.addEventListener('phone:theme-changed', syncThemeModeUI);

  var bottomBar = document.getElementById('lgBottomBar');
  var backBtn = root.querySelector('.app-back');
  var tabs = root.querySelectorAll('.lg-tab');
  var iconTabLoaded = false;

  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      tabs.forEach(function (t) { t.classList.remove('active'); });
      tab.classList.add('active');
      var target = tab.getAttribute('data-tab');
      bottomBar.classList.toggle('is-icons', target === 'icons');
      if (backBtn) backBtn.style.display = target === 'icons' ? 'none' : '';
      root.querySelectorAll('.tab-panel').forEach(function (p) {
        p.classList.toggle('active', p.id === 'panel-' + target);
      });
      if (target === 'icons' && !iconTabLoaded) {
        iconTabLoaded = true;
        PhoneDB.get('home_screen_icon').then(syncHomeScreenIconUI);
        renderIconGrid();
        renderIconPacks();
      }
    });
  });

  var switchSplash = document.getElementById('switchSplash');
  var splashStatusSub = document.getElementById('splashStatusSub');
  var btnPreviewSplash = document.getElementById('btnPreviewSplash');

  function getSplashEnabled() {
    if (window.PhoneSplash && typeof window.PhoneSplash.isEnabled === 'function') {
      return window.PhoneSplash.isEnabled();
    }
    var val = localStorage.getItem('phone_splash_enabled');
    return val !== '0' && val !== 'false';
  }

  function setSplashEnabled(enabled) {
    if (window.PhoneSplash && typeof window.PhoneSplash.setEnabled === 'function') {
      window.PhoneSplash.setEnabled(enabled);
    } else {
      localStorage.setItem('phone_splash_enabled', enabled ? '1' : '0');
    }
  }

  function syncSplashUI(enabled) {
    switchSplash.classList.toggle('on', enabled);
    splashStatusSub.textContent = enabled ? '已开启' : '已关闭';
  }

  var splashOn = getSplashEnabled();
  syncSplashUI(splashOn);

  switchSplash.addEventListener('click', function () {
    splashOn = !splashOn;
    setSplashEnabled(splashOn);
    syncSplashUI(splashOn);
  });

  btnPreviewSplash.addEventListener('click', function (e) {
    e.stopPropagation();
    if (window.PhoneSplash && typeof window.PhoneSplash.play === 'function') {
      window.PhoneSplash.play();
    }
  });

  var switchLock = document.getElementById('switchLock');
  var rowLockWall = document.getElementById('rowLockWall');
  var lockStatusSub = document.getElementById('lockStatusSub');
  var btnPreviewLock = document.getElementById('btnPreviewLock');

  function syncLockUI(enabled) {
    switchLock.classList.toggle('on', enabled);
    rowLockWall.classList.toggle('hidden', !enabled);
    btnPreviewLock.style.display = enabled ? 'inline-block' : 'none';
    lockStatusSub.textContent = enabled ? '已开启' : '已关闭';
  }

  var lockOn = localStorage.getItem('phone_lock_enabled') === '1';
  syncLockUI(lockOn);

  switchLock.addEventListener('click', function () {
    lockOn = !lockOn;
    localStorage.setItem('phone_lock_enabled', lockOn ? '1' : '0');
    syncLockUI(lockOn);
  });

  btnPreviewLock.addEventListener('click', function (e) {
    e.stopPropagation();
    if (window.showLockScreen) window.showLockScreen();
  });

  var thumbLockWall = document.getElementById('thumbLockWall');
  var resetLockWall = document.getElementById('resetLockWall');
  var lockWallSub = document.getElementById('lockWallSub');
  var inputLockWall = document.getElementById('inputLockWall');
  var thumbHomeWall = document.getElementById('thumbHomeWall');
  var resetHomeWall = document.getElementById('resetHomeWall');
  var homeWallSub = document.getElementById('homeWallSub');
  var inputHomeWall = document.getElementById('inputHomeWall');

  function updateWallThumb(thumb, resetBtn, subEl, dataUrl) {
    if (dataUrl) {
      thumb.style.backgroundImage = 'url("' + dataUrl + '")';
      resetBtn.style.display = 'inline-block';
      subEl.textContent = '已设置自定义壁纸';
    } else {
      thumb.style.backgroundImage = '';
      resetBtn.style.display = 'none';
      subEl.textContent = '默认纯白（点击上传）';
    }
  }

  PhoneDB.get('lock_wallpaper').then(function (val) {
    updateWallThumb(thumbLockWall, resetLockWall, lockWallSub, val);
  });
  PhoneDB.get('home_wallpaper').then(function (val) {
    updateWallThumb(thumbHomeWall, resetHomeWall, homeWallSub, val);
  });

  rowLockWall.addEventListener('click', function (e) {
    if (e.target === resetLockWall) return;
    inputLockWall.click();
  });
  document.getElementById('rowHomeWall').addEventListener('click', function (e) {
    if (e.target === resetHomeWall) return;
    inputHomeWall.click();
  });

  function readImageAsDataUrl(file, cb) {
    var reader = new FileReader();
    reader.onload = function () { cb(reader.result); };
    reader.readAsDataURL(file);
  }

  inputLockWall.addEventListener('change', function () {
    var file = this.files && this.files[0];
    if (!file) return;
    readImageAsDataUrl(file, function (url) {
      PhoneDB.set('lock_wallpaper', url);
      if (window.applyLockWallpaper) window.applyLockWallpaper(url);
      updateWallThumb(thumbLockWall, resetLockWall, lockWallSub, url);
    });
    this.value = '';
  });

  resetLockWall.addEventListener('click', function (e) {
    e.stopPropagation();
    PhoneDB.del('lock_wallpaper');
    if (window.applyLockWallpaper) window.applyLockWallpaper('');
    updateWallThumb(thumbLockWall, resetLockWall, lockWallSub, '');
  });

  inputHomeWall.addEventListener('change', function () {
    var file = this.files && this.files[0];
    if (!file) return;
    readImageAsDataUrl(file, function (url) {
      PhoneDB.set('home_wallpaper', url);
      if (window.applyHomeWallpaper) window.applyHomeWallpaper(url);
      updateWallThumb(thumbHomeWall, resetHomeWall, homeWallSub, url);
    });
    this.value = '';
  });

  resetHomeWall.addEventListener('click', function (e) {
    e.stopPropagation();
    PhoneDB.del('home_wallpaper');
    if (window.applyHomeWallpaper) window.applyHomeWallpaper('');
    updateWallThumb(thumbHomeWall, resetHomeWall, homeWallSub, '');
  });

  var fontSizeRange = document.getElementById('fontSizeRange');
  var savedSize = localStorage.getItem('phone_font_size') || '15';
  fontSizeRange.value = savedSize;
  document.documentElement.style.setProperty('--app-font-size', savedSize + 'px');

  fontSizeRange.addEventListener('input', function () {
    var v = this.value;
    localStorage.setItem('phone_font_size', v);
    document.documentElement.style.setProperty('--app-font-size', v + 'px');
  });

  var rowFontToggle = document.getElementById('rowFontToggle');
  var fontChevron = document.getElementById('fontChevron');
  var fontAccordion = document.getElementById('fontAccordion');
  var fontActiveSub = document.getElementById('fontActiveSub');
  var inputFont = document.getElementById('inputFont');

  function getFontsList() {
    try { return JSON.parse(localStorage.getItem('phone_fonts_list') || '[]'); }
    catch (e) { return []; }
  }
  function saveFontsList(list) {
    localStorage.setItem('phone_fonts_list', JSON.stringify(list));
  }

  function renderFontList() {
    var list = getFontsList();
    var activeId = localStorage.getItem('phone_active_font_id') || '';
    var activeItem = list.find(function (f) { return f.id === activeId; });
    fontActiveSub.textContent = activeItem ? activeItem.name : '系统默认';

    var html =
      '<div class="font-item ' + (!activeId ? 'active' : '') + '" data-font-id="">' +
        '<div class="font-item-name">系统默认</div>' +
        '<div class="font-item-actions"><span class="font-check">✓</span></div>' +
      '</div>';

    list.forEach(function (f) {
      html +=
        '<div class="font-item ' + (activeId === f.id ? 'active' : '') + '" data-font-id="' + f.id + '">' +
          '<div class="font-item-name">' + f.name + '</div>' +
          '<div class="font-item-actions">' +
            '<span class="font-del" data-del-font="' + f.id + '">删除</span>' +
            '<span class="font-check">✓</span>' +
          '</div>' +
        '</div>';
    });

    html += '<div class="font-add-btn" id="btnAddFont">+ 上传字体（ttf / otf / woff）</div>';
    fontAccordion.innerHTML = html;
  }

  renderFontList();

  rowFontToggle.addEventListener('click', function () {
    var isOpen = fontAccordion.classList.toggle('open');
    fontChevron.classList.toggle('open', isOpen);
  });

  fontAccordion.addEventListener('click', function (e) {
    if (e.target.id === 'btnAddFont') {
      inputFont.click();
      return;
    }
    var delId = e.target.getAttribute('data-del-font');
    if (delId) {
      e.stopPropagation();
      var list = getFontsList().filter(function (f) { return f.id !== delId; });
      saveFontsList(list);
      PhoneDB.del('font_' + delId);
      if (localStorage.getItem('phone_active_font_id') === delId) {
        localStorage.removeItem('phone_active_font_id');
        if (window.applyCustomFont) window.applyCustomFont('');
      }
      renderFontList();
      return;
    }
    var item = e.target.closest('.font-item');
    if (item) {
      var fid = item.getAttribute('data-font-id');
      if (!fid) {
        localStorage.removeItem('phone_active_font_id');
        if (window.applyCustomFont) window.applyCustomFont('');
        renderFontList();
      } else {
        localStorage.setItem('phone_active_font_id', fid);
        PhoneDB.get('font_' + fid).then(function (buf) {
          if (buf && window.applyCustomFont) window.applyCustomFont(buf, fid);
          renderFontList();
        });
      }
    }
  });

  inputFont.addEventListener('change', function () {
    var files = Array.prototype.slice.call(this.files || []);
    if (!files.length) return;
    var list = getFontsList();
    var chain = Promise.resolve();
    files.forEach(function (file, idx) {
      chain = chain.then(function () {
        return file.arrayBuffer().then(function (buf) {
          var id = 'f_' + Date.now() + '_' + idx;
          list.push({ id: id, name: file.name });
          PhoneDB.set('font_' + id, buf);
          localStorage.setItem('phone_active_font_id', id);
          if (window.applyCustomFont) window.applyCustomFont(buf, id);
        });
      });
    });
    chain.then(function () {
      saveFontsList(list);
      renderFontList();
    });
    this.value = '';
  });

  var boxDefaultHomeIcon = document.getElementById('boxDefaultHomeIcon');
  var labelHomeIcon = document.getElementById('labelHomeIcon');
  var resetHomeIcon = document.getElementById('resetHomeIcon');
  var inputHomeScreenIcon = document.getElementById('inputHomeScreenIcon');

  function syncHomeScreenIconUI(url) {
    if (url) {
      boxDefaultHomeIcon.style.backgroundImage = 'url("' + url + '")';
      boxDefaultHomeIcon.classList.add('has-img');
      labelHomeIcon.textContent = '已设置';
    } else {
      boxDefaultHomeIcon.style.backgroundImage = '';
      boxDefaultHomeIcon.classList.remove('has-img');
      labelHomeIcon.textContent = '默认';
    }
  }

  document.getElementById('btnUploadHomeIcon').addEventListener('click', function () {
    inputHomeScreenIcon.click();
  });

  inputHomeScreenIcon.addEventListener('change', function () {
    var file = this.files && this.files[0];
    if (!file) return;
    var objUrl = URL.createObjectURL(file);
    compressIconDataUrl(objUrl, 192).then(function (compressed) {
      URL.revokeObjectURL(objUrl);
      if (!compressed) return;
      PhoneDB.set('home_screen_icon', compressed);
      if (window.applyHomeScreenIcon) window.applyHomeScreenIcon(compressed);
      syncHomeScreenIconUI(compressed);
    });
    this.value = '';
  });

  resetHomeIcon.addEventListener('click', function (e) {
    e.stopPropagation();
    PhoneDB.del('home_screen_icon');
    if (window.applyHomeScreenIcon) window.applyHomeScreenIcon('');
    syncHomeScreenIconUI('');
  });

  var iconGrid = document.getElementById('iconGrid');
  var inputAppIcon = document.getElementById('inputAppIcon');
  var editingAppId = '';

  function setGridBoxPreview(box, app, url) {
    if (url) {
      box.style.backgroundImage = 'url("' + url + '")';
      box.style.fontSize = '0';
      box.classList.add('has-img');
    } else {
      box.style.backgroundImage = '';
      box.style.fontSize = '';
      box.classList.remove('has-img');
    }
  }

  function renderIconGrid() {
    var html = '';
    APPS_LIST.forEach(function (app) {
      html +=
        '<div class="icon-grid-item" data-icon-app="' + app.id + '">' +
          '<div class="icon-grid-box ' + app.bg + '" id="gridIcon-' + app.id + '">' +
            app.emoji +
            '<span class="icon-reset-badge" data-reset-icon="' + app.id + '">×</span>' +
          '</div>' +
          '<div class="icon-grid-name">' + app.name + '</div>' +
        '</div>';
    });
    iconGrid.innerHTML = html;

    APPS_LIST.forEach(function (app) {
      PhoneDB.get('icon_' + app.id).then(function (url) {
        var box = document.getElementById('gridIcon-' + app.id);
        if (box) setGridBoxPreview(box, app, url);
      });
    });
  }

  iconGrid.addEventListener('click', function (e) {
    var resetId = e.target.getAttribute('data-reset-icon');
    if (resetId) {
      e.stopPropagation();
      PhoneDB.del('icon_' + resetId);
      if (window.applyAppIcon) window.applyAppIcon(resetId, '');
      var box = document.getElementById('gridIcon-' + resetId);
      var appObj = APPS_LIST.find(function (a) { return a.id === resetId; });
      if (box) setGridBoxPreview(box, appObj, '');
      return;
    }
    var item = e.target.closest('.icon-grid-item');
    if (item) {
      editingAppId = item.getAttribute('data-icon-app');
      inputAppIcon.click();
    }
  });

  inputAppIcon.addEventListener('change', function () {
    var file = this.files && this.files[0];
    if (!file || !editingAppId) return;
    var targetId = editingAppId;
    var objUrl = URL.createObjectURL(file);
    compressIconDataUrl(objUrl, 192).then(function (compressed) {
      URL.revokeObjectURL(objUrl);
      if (!compressed) return;
      PhoneDB.set('icon_' + targetId, compressed);
      if (window.applyAppIcon) window.applyAppIcon(targetId, compressed);
      var box = document.getElementById('gridIcon-' + targetId);
      var appObj = APPS_LIST.find(function (a) { return a.id === targetId; });
      if (box) setGridBoxPreview(box, appObj, compressed);
    });
    this.value = '';
  });

  /* ===== 隐写极简卡片 PNG 图标包导出 / 导入 ===== */
  var STEGO_W = 1080;
  var STEGO_H = 1920;
  var STEGO_MAGIC = [0x37, 0x37, 0x50, 0x4B];
  var PACK_COLS = 4;
  var PACK_ROWS = 5;
  var IMPORT_CELL = 192;

  var btnExportIconPack = document.getElementById('btnExportIconPack');
  var btnImportIconPack = document.getElementById('btnImportIconPack');
  var inputIconPack = document.getElementById('inputIconPack');
  var iconSecTitle = document.getElementById('iconSecTitle');
  var iconPackModal = document.getElementById('iconPackModal');
  var iconPackPreviewImg = document.getElementById('iconPackPreviewImg');
  var packMetaEditor = document.getElementById('packMetaEditor');
  var inputPackAuthor = document.getElementById('inputPackAuthor');
  var inputPackNote = document.getElementById('inputPackNote');
  var btnApplyPackMeta = document.getElementById('btnApplyPackMeta');
  var btnCloseIconPack = document.getElementById('btnCloseIconPack');
  var btnEditPackMeta = document.getElementById('btnEditPackMeta');
  var btnSaveIconPack = document.getElementById('btnSaveIconPack');
  var lastExportDataUrl = '';
  var lastExportBlob = null;

  function getPackMeta() {
    return {
      author: localStorage.getItem('phone_icon_pack_author') || '77',
      note: localStorage.getItem('phone_icon_pack_note') || 'Keep Original Image'
    };
  }

  function loadImage(src) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { reject(new Error('load failed')); };
      img.src = src;
    });
  }

  function compressIconDataUrl(url, size) {
    return loadImage(url).then(function (img) {
      var c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      var ctx = c.getContext('2d');
      var iw = img.naturalWidth || img.width;
      var ih = img.naturalHeight || img.height;
      var scale = Math.max(size / iw, size / ih);
      var sw = size / scale;
      var sh = size / scale;
      var sx = (iw - sw) / 2;
      var sy = (ih - sh) / 2;
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, size, size);
      var webp = c.toDataURL('image/webp', 0.86);
      if (webp.indexOf('data:image/webp') === 0) return webp;
      return c.toDataURL('image/png');
    }).catch(function () { return ''; });
  }

  function makePackThumb(src) {
    return loadImage(src).then(function (img) {
      var c = document.createElement('canvas');
      c.width = 180;
      c.height = 320;
      c.getContext('2d').drawImage(img, 0, 0, 180, 320);
      var webp = c.toDataURL('image/webp', 0.8);
      return webp.indexOf('data:image/webp') === 0 ? webp : c.toDataURL('image/jpeg', 0.8);
    }).catch(function () { return ''; });
  }

  function encodeStegoIntoImageData(imgData, payloadBytes) {
    var data = imgData.data;
    var totalLen = payloadBytes.length;
    var header = [
      STEGO_MAGIC[0], STEGO_MAGIC[1], STEGO_MAGIC[2], STEGO_MAGIC[3],
      (totalLen >>> 24) & 255, (totalLen >>> 16) & 255, (totalLen >>> 8) & 255, totalLen & 255
    ];
    var all = new Uint8Array(8 + totalLen);
    all.set(header, 0);
    all.set(payloadBytes, 8);
    if (all.length > Math.floor(((data.length / 4) * 3) / 4)) throw new Error('pack_too_large');
    var chanIdx = 0;
    for (var i = 0; i < all.length; i++) {
      var b = all[i];
      for (var shift = 6; shift >= 0; shift -= 2) {
        if ((chanIdx & 3) === 3) chanIdx++;
        data[chanIdx] = (data[chanIdx] & 0xFC) | ((b >> shift) & 3);
        chanIdx++;
      }
    }
    return imgData;
  }

  function decodeStegoFromImageData(imgData) {
    var data = imgData.data;
    var maxBytes = Math.floor(((data.length / 4) * 3) / 4);
    if (maxBytes < 16) return null;
    var chanIdx = 0;
    function readByte() {
      var val = 0;
      for (var k = 0; k < 4; k++) {
        if ((chanIdx & 3) === 3) chanIdx++;
        val = (val << 2) | (data[chanIdx] & 3);
        chanIdx++;
      }
      return val;
    }
    for (var m = 0; m < 4; m++) {
      if (readByte() !== STEGO_MAGIC[m]) return null;
    }
    var len = ((readByte() << 24) | (readByte() << 16) | (readByte() << 8) | readByte()) >>> 0;
    if (!len || len > maxBytes - 8) return null;
    var out = new Uint8Array(len);
    for (var i = 0; i < len; i++) out[i] = readByte();
    return JSON.parse(new TextDecoder().decode(out));
  }

  function buildStegoPayloadBytes(iconSize) {
    return Promise.all(APPS_LIST.map(function (app) {
      return PhoneDB.get('icon_' + app.id).then(function (url) {
        return url ? compressIconDataUrl(url, iconSize) : '';
      });
    })).then(function (compressed) {
      var iconsMap = {};
      APPS_LIST.forEach(function (app, idx) { iconsMap[app.id] = compressed[idx] || ''; });
      return new TextEncoder().encode(JSON.stringify({ v: 1, icons: iconsMap }));
    });
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function fitText(ctx, text, maxW) {
    var s = String(text || '');
    if (ctx.measureText(s).width <= maxW) return s;
    while (s.length > 1 && ctx.measureText(s + '...').width > maxW) s = s.slice(0, -1);
    return s + '...';
  }

  function drawP2Face(ctx, cx, cy) {
    ctx.fillStyle = '#0d0d0d';
    [-124, 124].forEach(function (dx) {
      var ex = cx + dx;
      var topY = cy - 64;
      var botY = cy + 36;
      ctx.beginPath();
      ctx.moveTo(ex - 45, topY);
      ctx.lineTo(ex + 45, topY);
      ctx.bezierCurveTo(ex + 50, topY + 62, ex + 30, botY, ex, botY);
      ctx.bezierCurveTo(ex - 30, botY, ex - 50, topY + 62, ex - 45, topY);
      ctx.closePath();
      ctx.fill();
    });
    roundRectPath(ctx, cx - 39, cy + 58, 78, 13, 3);
    ctx.fill();
  }

  function buildCurrentPackCanvas(opts) {
    var meta = Object.assign(getPackMeta(), opts || {});
    var canvas = document.createElement('canvas');
    canvas.width = STEGO_W;
    canvas.height = STEGO_H;
    var ctx = canvas.getContext('2d');

    var bgGrad = ctx.createLinearGradient(0, 0, STEGO_W, STEGO_H);
    bgGrad.addColorStop(0, '#f4f4f6');
    bgGrad.addColorStop(1, '#eaeaef');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, STEGO_W, STEGO_H);

    var cardX = 96, cardY = 170, cardW = 888, cardH = 1580;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.06)';
    ctx.shadowBlur = 44;
    ctx.shadowOffsetY = 16;
    roundRectPath(ctx, cardX, cardY, cardW, cardH, 68);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.restore();

    var boxX = cardX + 64, boxY = cardY + 64, boxW = cardW - 128, boxH = 440;
    roundRectPath(ctx, boxX, boxY, boxW, boxH, 38);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#ebebef';
    ctx.stroke();

    drawP2Face(ctx, boxX + boxW / 2, boxY + boxH / 2);

    var fontStack = '-apple-system, BlinkMacSystemFont, "PingFang SC", "Helvetica Neue", sans-serif';
    ctx.fillStyle = '#111111';
    ctx.font = '700 46px ' + fontStack;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('ᗜ - ᗜ.PNG', boxX, boxY + boxH + 104);

    var now = new Date();
    var dateStr = now.getFullYear() + '.' + String(now.getMonth() + 1).padStart(2, '0') + '.' + String(now.getDate()).padStart(2, '0');
    var rows = [
      'Icon Pack',
      dateStr,
      'By ' + (meta.author || '77'),
      meta.note || 'Keep Original Image',
      'From 77 Phone'
    ];

    rows.forEach(function (txt, i) {
      var ry = boxY + boxH + 206 + i * 106;
      roundRectPath(ctx, boxX, ry - 24, 48, 48, 12);
      ctx.fillStyle = '#111111';
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.font = '700 25px ' + fontStack;
      ctx.textAlign = 'center';
      ctx.fillText(String(i + 1), boxX + 24, ry + 1);

      ctx.fillStyle = '#1c1c1e';
      ctx.font = '400 34px ' + fontStack;
      ctx.textAlign = 'left';
      ctx.fillText(fitText(ctx, txt, boxW - 116), boxX + 76, ry + 1);

      ctx.fillStyle = '#d1d1d6';
      ctx.beginPath();
      var tx = boxX + boxW - 10;
      ctx.moveTo(tx - 15, ry - 9);
      ctx.lineTo(tx, ry);
      ctx.lineTo(tx - 15, ry + 9);
      ctx.closePath();
      ctx.fill();
    });

    var btnY = cardY + cardH - 64 - 116;
    roundRectPath(ctx, boxX, btnY, boxW, 116, 58);
    ctx.fillStyle = '#111111';
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 35px ' + fontStack;
    ctx.textAlign = 'center';
    ctx.fillText('IMPORT', boxX + boxW / 2, btnY + 59);

    var maxBytes = Math.floor((STEGO_W * STEGO_H * 3) / 4) - 8;
    return buildStegoPayloadBytes(144).then(function (bytes) {
      return bytes.length <= maxBytes ? bytes : buildStegoPayloadBytes(112);
    }).then(function (bytes) {
      return bytes.length <= maxBytes ? bytes : buildStegoPayloadBytes(88);
    }).then(function (bytes) {
      var imgData = ctx.getImageData(0, 0, STEGO_W, STEGO_H);
      encodeStegoIntoImageData(imgData, bytes);
      ctx.putImageData(imgData, 0, 0);
      return canvas;
    });
  }

  function detectLegacyLayout(img) {
    var iw = img.naturalWidth || img.width;
    var ih = img.naturalHeight || img.height;
    var ratio = iw / ih;
    if (Math.abs(ratio - (1080 / 2340)) < 0.03) {
      return { padX: iw * (80 / 1080), padY: ih * (590 / 2340), gapX: iw * (40 / 1080), gapY: ih * (40 / 2340), cellW: iw * (200 / 1080), cellH: ih * (200 / 2340) };
    }
    if (Math.abs(ratio - (1004 / 1240)) < 0.008) {
      return { padX: iw * (48 / 1004), padY: ih * (48 / 1240), gapX: iw * (36 / 1004), gapY: ih * (36 / 1240), cellW: iw * (200 / 1004), cellH: ih * (200 / 1240) };
    }
    return { padX: 0, padY: 0, gapX: 0, gapY: 0, cellW: iw / PACK_COLS, cellH: ih / PACK_ROWS };
  }

  function applyPackFromImageSrc(src) {
    return loadImage(src).then(function (img) {
      var iw = img.naturalWidth || img.width;
      var ih = img.naturalHeight || img.height;
      var fullCanvas = document.createElement('canvas');
      fullCanvas.width = iw;
      fullCanvas.height = ih;
      var fullCtx = fullCanvas.getContext('2d');
      fullCtx.drawImage(img, 0, 0);

      var decoded = null;
      try { decoded = decodeStegoFromImageData(fullCtx.getImageData(0, 0, iw, ih)); } catch (e) {}

      var chain = Promise.resolve();
      if (decoded && decoded.icons) {
        APPS_LIST.forEach(function (app) {
          var iconUrl = decoded.icons[app.id] || '';
          if (window.applyAppIcon) window.applyAppIcon(app.id, iconUrl);
          var box = document.getElementById('gridIcon-' + app.id);
          if (box) setGridBoxPreview(box, app, iconUrl);
          chain = chain.then(function () {
            return iconUrl ? PhoneDB.set('icon_' + app.id, iconUrl) : PhoneDB.del('icon_' + app.id);
          });
        });
        return chain;
      }

      var layout = detectLegacyLayout(img);
      var tileCanvas = document.createElement('canvas');
      tileCanvas.width = IMPORT_CELL;
      tileCanvas.height = IMPORT_CELL;
      var tileCtx = tileCanvas.getContext('2d');

      APPS_LIST.forEach(function (app, idx) {
        if (idx >= PACK_COLS * PACK_ROWS) return;
        var col = idx % PACK_COLS;
        var row = Math.floor(idx / PACK_COLS);
        var sx = layout.padX + col * (layout.cellW + layout.gapX);
        var sy = layout.padY + row * (layout.cellH + layout.gapY);
        tileCtx.clearRect(0, 0, IMPORT_CELL, IMPORT_CELL);
        tileCtx.drawImage(img, sx, sy, layout.cellW, layout.cellH, 0, 0, IMPORT_CELL, IMPORT_CELL);
        var tileUrl = tileCanvas.toDataURL('image/png');
        if (window.applyAppIcon) window.applyAppIcon(app.id, tileUrl);
        var box = document.getElementById('gridIcon-' + app.id);
        if (box) setGridBoxPreview(box, app, tileUrl);
        chain = chain.then(function () { return PhoneDB.set('icon_' + app.id, tileUrl); });
      });
      return chain;
    });
  }

  function renderExportModal(opts) {
    btnExportIconPack.textContent = '生成中...';
    return buildCurrentPackCanvas(opts).then(function (canvas) {
      lastExportDataUrl = canvas.toDataURL('image/png');
      iconPackPreviewImg.src = lastExportDataUrl;
      iconPackModal.classList.add('open');
      btnExportIconPack.textContent = '导出 PNG';
      if (canvas.toBlob) {
        canvas.toBlob(function (blob) { lastExportBlob = blob; }, 'image/png');
      } else {
        lastExportBlob = null;
      }
    }).catch(function () {
      btnExportIconPack.textContent = '导出 PNG';
    });
  }

  function closeExportModal() {
    iconPackModal.classList.remove('open');
    packMetaEditor.style.display = 'none';
  }

  btnExportIconPack.addEventListener('click', function () {
    packMetaEditor.style.display = 'none';
    renderExportModal();
  });

  btnEditPackMeta.addEventListener('click', function () {
    var show = packMetaEditor.style.display !== 'flex';
    if (show) {
      var meta = getPackMeta();
      inputPackAuthor.value = meta.author;
      inputPackNote.value = meta.note;
      packMetaEditor.style.display = 'flex';
    } else {
      packMetaEditor.style.display = 'none';
    }
  });

  btnApplyPackMeta.addEventListener('click', function () {
    localStorage.setItem('phone_icon_pack_author', inputPackAuthor.value.trim() || '77');
    localStorage.setItem('phone_icon_pack_note', inputPackNote.value.trim() || 'Keep Original Image');
    packMetaEditor.style.display = 'none';
    renderExportModal();
  });

  btnCloseIconPack.addEventListener('click', closeExportModal);

  iconPackModal.addEventListener('click', function (e) {
    if (e.target === iconPackModal) closeExportModal();
  });

  btnSaveIconPack.addEventListener('click', function () {
    if (!lastExportDataUrl) return;
    if (navigator.share && navigator.canShare && lastExportBlob) {
      var shareFile = new File([lastExportBlob], '77phone-icons.png', { type: 'image/png' });
      if (navigator.canShare({ files: [shareFile] })) {
        navigator.share({ files: [shareFile] }).catch(function () {});
        return;
      }
    }
    var a = document.createElement('a');
    a.href = lastExportDataUrl;
    a.download = '77phone-icons.png';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  });

  btnImportIconPack.addEventListener('click', function () {
    inputIconPack.click();
  });

  inputIconPack.addEventListener('change', function () {
    var file = this.files && this.files[0];
    if (!file) return;
    btnImportIconPack.textContent = '导入中...';
    var objUrl = URL.createObjectURL(file);
    applyPackFromImageSrc(objUrl).then(function () {
      URL.revokeObjectURL(objUrl);
      btnImportIconPack.textContent = '导入 PNG';
      iconSecTitle.textContent = '应用图标（已导入）';
      setTimeout(function () { iconSecTitle.textContent = '应用图标'; }, 2500);
    }).catch(function () {
      URL.revokeObjectURL(objUrl);
      btnImportIconPack.textContent = '导入 PNG';
    });
    this.value = '';
  });

  var iconPacksCard = document.getElementById('iconPacksCard');
  var iconPacksTitle = document.getElementById('iconPacksTitle');
  var btnSaveCurrentPack = document.getElementById('btnSaveCurrentPack');
  var btnAddPackFile = document.getElementById('btnAddPackFile');
  var inputAddPackFile = document.getElementById('inputAddPackFile');
  var btnClearAllIcons = document.getElementById('btnClearAllIcons');

  function getSavedPacks() {
    return PhoneDB.get('icon_packs_list').then(function (val) {
      return Array.isArray(val) ? val : [];
    });
  }

  function renderIconPacks() {
    getSavedPacks().then(function (packs) {
      if (!packs.length) {
        iconPacksCard.innerHTML = '<div class="icon-packs-empty">还没有存图标包，点右上角「保存当前」或「+ 上传」就能存进这里。</div>';
        return;
      }
      iconPacksCard.innerHTML = '<div class="icon-packs-grid">' + packs.map(function (p) {
        var preview = p.thumb || p.png;
        return (
          '<div class="icon-pack-card" data-pack-id="' + p.id + '">' +
            '<div class="icon-pack-thumb" style="background-image:url(\'' + preview + '\');">' +
              '<span class="icon-pack-del" data-del-pack="' + p.id + '">×</span>' +
            '</div>' +
            '<div class="icon-pack-name">' + p.name + '</div>' +
          '</div>'
        );
      }).join('') + '</div>';
    });
  }

  btnSaveCurrentPack.addEventListener('click', function () {
    getSavedPacks().then(function (packs) {
      var name = prompt('给这个图标包起个名字', '图标包 ' + (packs.length + 1));
      if (name === null) return;
      name = name.trim() || ('图标包 ' + (packs.length + 1));
      btnSaveCurrentPack.textContent = '保存中...';
      var fullPng = '';
      buildCurrentPackCanvas().then(function (canvas) {
        fullPng = canvas.toDataURL('image/png');
        return makePackThumb(fullPng);
      }).then(function (thumb) {
        packs.unshift({ id: 'pack_' + Date.now(), name: name, png: fullPng, thumb: thumb });
        return PhoneDB.set('icon_packs_list', packs);
      }).then(function () {
        btnSaveCurrentPack.textContent = '保存当前';
        renderIconPacks();
      }).catch(function () {
        btnSaveCurrentPack.textContent = '保存当前';
      });
    });
  });

  btnAddPackFile.addEventListener('click', function () {
    inputAddPackFile.click();
  });

  inputAddPackFile.addEventListener('change', function () {
    var file = this.files && this.files[0];
    if (!file) return;
    btnAddPackFile.textContent = '上传中...';
    readImageAsDataUrl(file, function (url) {
      getSavedPacks().then(function (packs) {
        var defaultName = file.name.replace(/\.[^.]+$/, '') || ('图标包 ' + (packs.length + 1));
        var name = prompt('给这个图标包起个名字', defaultName);
        if (name === null) { btnAddPackFile.textContent = '+ 上传'; return; }
        name = name.trim() || defaultName;
        return makePackThumb(url).then(function (thumb) {
          packs.unshift({ id: 'pack_' + Date.now(), name: name, png: url, thumb: thumb });
          return PhoneDB.set('icon_packs_list', packs);
        }).then(function () {
          btnAddPackFile.textContent = '+ 上传';
          renderIconPacks();
        });
      }).catch(function () { btnAddPackFile.textContent = '+ 上传'; });
    });
    this.value = '';
  });

  iconPacksCard.addEventListener('click', function (e) {
    var delId = e.target.getAttribute('data-del-pack');
    if (delId) {
      e.stopPropagation();
      getSavedPacks().then(function (packs) {
        return PhoneDB.set('icon_packs_list', packs.filter(function (p) { return p.id !== delId; }));
      }).then(renderIconPacks);
      return;
    }
    var card = e.target.closest('.icon-pack-card');
    if (!card) return;
    var pid = card.getAttribute('data-pack-id');
    getSavedPacks().then(function (packs) {
      var found = packs.find(function (p) { return p.id === pid; });
      if (!found) return;
      iconPacksTitle.textContent = '图标包（应用中...）';
      return applyPackFromImageSrc(found.png).then(function () {
        iconPacksTitle.textContent = '图标包（已应用：' + found.name + '）';
        setTimeout(function () { iconPacksTitle.textContent = '图标包'; }, 2500);
      });
    });
  });

  btnClearAllIcons.addEventListener('click', function () {
    if (!confirm('确定要清空所有应用图标，恢复成默认图标吗？\n（已保存的图标包不会被删掉）')) return;
    var chain = Promise.resolve();
    APPS_LIST.forEach(function (app) {
      if (window.applyAppIcon) window.applyAppIcon(app.id, '');
      var box = document.getElementById('gridIcon-' + app.id);
      if (box) setGridBoxPreview(box, app, '');
      chain = chain.then(function () { return PhoneDB.del('icon_' + app.id); });
    });
    chain.then(function () {
      iconSecTitle.textContent = '应用图标（已清空）';
      setTimeout(function () { iconSecTitle.textContent = '应用图标'; }, 2500);
    });
  });
})();