/* =========================================================
   设置 App (apps/settings.js)
   - 全自动双保险检查更新（index.html 全文 + 全站 JS/CSS 服务器指纹）
   - 发现新版本居中弹窗（一左一右饱满按钮），原地无损更新
   - 后台保活（静音音频循环 + 前台防熄屏 Wake Lock）开关
   - 整机配置一键备份 / 恢复 (JSON) + 本地存储占用查看
   ========================================================= */
(function () {
  var root = document.getElementById('app-settings');
  if (!root) return;

  var KEY_VER_SIG = 'phone_app_ver_sig_v1';
  var KEY_SNAP = 'phone_app_asset_snap_v2';
  var KEY_LAST_CHECK = 'phone_app_last_check_v1';
  var KEY_AUTO_CHECK = 'phone_app_auto_check_v1';
  var KEY_KEEP_ALIVE = 'phone_app_keep_alive_v1';

  var remoteSnap = null;
  var changedUrls = [];
  var hasUpdate = false;
  var checking = false;
  var updating = false;
  var pendingRestoreObj = null;

  /* ---------------- 后台保活（1 秒纯静音 WAV + 前台 Wake Lock） ---------------- */
  var keepAliveAudio = null;
  var keepAliveBlobUrl = '';
  var wakeLockSentinel = null;
  var keepAliveGestureArmed = false;

  function isKeepAliveOn() { return localStorage.getItem(KEY_KEEP_ALIVE) === '1'; }

  function createSilentWavUrl() {
    if (keepAliveBlobUrl) return keepAliveBlobUrl;
    var sampleRate = 8000;
    var numSamples = sampleRate;
    var buffer = new ArrayBuffer(44 + numSamples);
    var view = new DataView(buffer);
    function writeStr(off, s) {
      for (var i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i));
    }
    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + numSamples, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate, true);
    view.setUint16(32, 1, true);
    view.setUint16(34, 8, true);
    writeStr(36, 'data');
    view.setUint32(40, numSamples, true);
    new Uint8Array(buffer, 44).fill(128);
    keepAliveBlobUrl = URL.createObjectURL(new Blob([buffer], { type: 'audio/wav' }));
    return keepAliveBlobUrl;
  }

  function requestWakeLock() {
    if (!isKeepAliveOn() || document.hidden) return;
    if (navigator.wakeLock && typeof navigator.wakeLock.request === 'function') {
      navigator.wakeLock.request('screen').then(function (sentinel) {
        wakeLockSentinel = sentinel;
        sentinel.addEventListener('release', function () { wakeLockSentinel = null; });
      }).catch(function () {});
    }
  }

  function releaseWakeLock() {
    if (wakeLockSentinel) {
      try { wakeLockSentinel.release(); } catch (e) {}
      wakeLockSentinel = null;
    }
  }

  function startKeepAlive(fromGesture) {
    try {
      if (!keepAliveAudio) {
        keepAliveAudio = document.createElement('audio');
        keepAliveAudio.src = createSilentWavUrl();
        keepAliveAudio.loop = true;
        keepAliveAudio.playsInline = true;
        keepAliveAudio.setAttribute('playsinline', '');
        keepAliveAudio.setAttribute('webkit-playsinline', '');
        keepAliveAudio.volume = 0.01;
      }
      var p = keepAliveAudio.play();
      if (p && typeof p.catch === 'function') {
        p.catch(function () {
          if (!fromGesture) armKeepAliveOnFirstTouch();
        });
      }
    } catch (e) {}
    requestWakeLock();
  }

  function stopKeepAlive() {
    if (keepAliveAudio) {
      try { keepAliveAudio.pause(); } catch (e) {}
    }
    releaseWakeLock();
  }

  function armKeepAliveOnFirstTouch() {
    if (keepAliveGestureArmed) return;
    keepAliveGestureArmed = true;
    var resume = function () {
      keepAliveGestureArmed = false;
      document.removeEventListener('touchstart', resume, true);
      document.removeEventListener('click', resume, true);
      if (isKeepAliveOn()) startKeepAlive(true);
    };
    document.addEventListener('touchstart', resume, { capture: true, passive: true });
    document.addEventListener('click', resume, { capture: true, passive: true });
  }

  document.addEventListener('visibilitychange', function () {
    if (!isKeepAliveOn()) return;
    if (!document.hidden) {
      requestWakeLock();
      if (keepAliveAudio && keepAliveAudio.paused) startKeepAlive(false);
    }
  });

  /* ---------------- 版本检测与原地更新 ---------------- */
  function hashStr(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(36).toUpperCase();
  }

  function isLocalAsset(u) {
    if (!u) return false;
    var s = String(u).trim();
    if (!s || s.charAt(0) === '#') return false;
    if (/^(?:https?:|\/\/|data:|blob:|mailto:)/i.test(s)) return false;
    return true;
  }

  function extractAssetsFromHtml(html) {
    var seen = {}, list = [];
    var re = /<(?:link|script)\b[^>]*(?:href|src)=["']([^"']+)["'][^>]*>/gi;
    var m;
    while ((m = re.exec(String(html || ''))) !== null) {
      var raw = m[0], url = (m[1] || '').trim();
      if (!isLocalAsset(url)) continue;
      if (/^<link\b/i.test(raw) && !/rel=["'][^"']*stylesheet/i.test(raw)) continue;
      if (!seen[url]) {
        seen[url] = 1;
        list.push(url);
      }
    }
    return list.sort();
  }

  function getCurrentDomAssets() {
    var seen = {}, list = [];
    document.querySelectorAll('link[rel="stylesheet"][href], script[src]').forEach(function (el) {
      var u = (el.getAttribute('href') || el.getAttribute('src') || '').trim();
      if (isLocalAsset(u) && !seen[u]) {
        seen[u] = 1;
        list.push(u);
      }
    });
    return list.sort();
  }

  function getDomSigFromList(list) {
    return list.length ? 'V-' + hashStr(list.join('|')) : 'V-INIT';
  }

  function readSavedSnap() {
    try {
      var raw = localStorage.getItem(KEY_SNAP);
      if (!raw) return null;
      var obj = JSON.parse(raw);
      return (obj && obj.sig && obj.files) ? obj : null;
    } catch (e) {
      return null;
    }
  }

  function saveSnap(snap) {
    if (!snap) return;
    try {
      localStorage.setItem(KEY_SNAP, JSON.stringify(snap));
      localStorage.setItem(KEY_VER_SIG, snap.sig);
    } catch (e) {}
  }

  function getDisplayVer() {
    var saved = readSavedSnap();
    if (saved && saved.sig) return saved.sig;
    return localStorage.getItem(KEY_VER_SIG) || getDomSigFromList(getCurrentDomAssets());
  }

  function isAutoCheckOn() { return localStorage.getItem(KEY_AUTO_CHECK) !== '0'; }
  function isStandalonePwa() {
    return !!(window.navigator.standalone || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches));
  }

  function calcStorageSize() {
    var bytes = 0, count = 0;
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i), v = localStorage.getItem(k) || '';
        bytes += (k.length + v.length) * 2;
        count++;
      }
    } catch (e) {}
    var kb = bytes / 1024;
    return { text: kb >= 1024 ? (kb / 1024).toFixed(2) + ' MB' : kb.toFixed(1) + ' KB', count: count };
  }

  function formatCheckTime(ts) {
    if (!ts) return '尚未检查';
    var d = new Date(Number(ts));
    if (isNaN(d.getTime())) return '尚未检查';
    return String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') + ' ' +
      String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }

  function runInBatches(items, batchSize, worker) {
    var idx = 0;
    function next() {
      if (idx >= items.length) return Promise.resolve();
      var slice = items.slice(idx, idx + batchSize);
      idx += batchSize;
      return Promise.all(slice.map(worker)).then(next);
    }
    return next();
  }

  function probeRemoteSnapshot() {
    var ts = Date.now();
    return fetch('./index.html?_chk=' + ts, { cache: 'no-store' })
      .then(function (res) {
        if (!res.ok) throw new Error('http_' + res.status);
        return res.text();
      })
      .then(function (html) {
        var normHtml = String(html || '').replace(/\r\n/g, '\n').trim();
        var htmlHash = hashStr(normHtml);
        var assets = extractAssetsFromHtml(normHtml);
        var files = {};
        return runInBatches(assets, 8, function (url) {
          var probeUrl = url + (url.indexOf('?') >= 0 ? '&' : '?') + '_chk=' + ts;
          return fetch(probeUrl, { method: 'HEAD', cache: 'no-store' })
            .then(function (r) {
              if (!r.ok) { files[url] = 'err_' + r.status; return; }
              var etag = (r.headers.get('etag') || '').trim();
              var lm = (r.headers.get('last-modified') || '').trim();
              var cl = (r.headers.get('content-length') || '').trim();
              files[url] = etag || (lm + ':' + cl) || 'ok';
            })
            .catch(function () { files[url] = 'net_err'; });
        }).then(function () {
          var tokens = assets.map(function (u) { return u + '=' + (files[u] || ''); });
          var sig = 'V-' + hashStr('HTML=' + htmlHash + '|' + tokens.join('|'));
          return {
            sig: sig,
            htmlHash: htmlHash,
            domSig: getDomSigFromList(assets),
            assets: assets,
            files: files
          };
        });
      });
  }

  var toastTimer = null;
  function showToast(msg) {
    var el = document.getElementById('stToast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2200);
  }

  function ensureUpdatePopup() {
    var existing = document.getElementById('stUpdatePopup');
    if (existing) return existing;
    var host = document.getElementById('phone') || document.body;
    var mask = document.createElement('div');
    mask.className = 'st-update-mask';
    mask.id = 'stUpdatePopup';
    mask.innerHTML =
      '<div class="st-update-box">' +
        '<div class="st-update-title">发现新版本</div>' +
        '<div class="st-update-desc" id="stUpdatePopupDesc">小手机有可用更新，更新不会清空本地聊天与数据。</div>' +
        '<div class="st-update-actions">' +
          '<button type="button" class="st-btn is-soft" id="stPopupLater">稍后再说</button>' +
          '<button type="button" class="st-btn" id="stPopupGoUpdate">更新</button>' +
        '</div>' +
      '</div>';
    host.appendChild(mask);
    bindTactileOn(mask, '.st-btn');
    mask.querySelector('#stPopupGoUpdate').addEventListener('click', function () {
      mask.classList.remove('open');
      applySoftReload(remoteSnap, changedUrls);
    });
    mask.querySelector('#stPopupLater').addEventListener('click', function () {
      mask.classList.remove('open');
    });
    mask.addEventListener('click', function (e) {
      if (e.target === mask) mask.classList.remove('open');
    });
    return mask;
  }

  function showUpdatePopup(newSig, count) {
    var mask = ensureUpdatePopup();
    var desc = mask.querySelector('#stUpdatePopupDesc');
    if (desc) {
      var extra = count > 0 ? ('（共 ' + count + ' 项文件变动）') : '';
      desc.textContent = '检测到新版本 ' + (newSig || '') + extra + '，点击即可原地更新（保留全部本地数据）。';
    }
    mask.classList.add('open');
  }

  function applySoftReload(nextSnap, targetUrls) {
    if (updating) return;
    updating = true;
    showToast('正在拉取最新代码（数据保留）...');

    if (nextSnap && nextSnap.sig) {
      saveSnap(nextSnap);
    } else {
      try { localStorage.removeItem(KEY_SNAP); } catch (e) {}
    }

    var urlsToReload = ['./', './index.html'];
    var list = (targetUrls && targetUrls.length) ? targetUrls : getCurrentDomAssets();
    list.forEach(function (u) {
      if (isLocalAsset(u) && urlsToReload.indexOf(u) === -1) urlsToReload.push(u);
    });

    var tasks = [];
    tasks.push(runInBatches(urlsToReload, 8, function (u) {
      return fetch(u, { cache: 'reload' }).catch(function () {});
    }));
    if (window.caches && typeof window.caches.keys === 'function') {
      tasks.push(window.caches.keys().then(function (keys) {
        return Promise.all(keys.map(function (k) { return window.caches.delete(k); }));
      }).catch(function () {}));
    }
    if (navigator.serviceWorker && typeof navigator.serviceWorker.getRegistrations === 'function') {
      tasks.push(navigator.serviceWorker.getRegistrations().then(function (regs) {
        return Promise.all(regs.map(function (r) { return r.update().catch(function () {}); }));
      }).catch(function () {}));
    }

    Promise.all(tasks).finally(function () {
      var base = location.origin + location.pathname;
      setTimeout(function () { location.replace(base + '?u=' + Date.now()); }, 180);
    });
  }

  function checkForUpdates(silent) {
    if (checking || updating) return;
    checking = true;
    if (!silent) render();

    var localDomSig = getDomSigFromList(getCurrentDomAssets());
    var savedSnap = readSavedSnap();

    probeRemoteSnapshot()
      .then(function (snap) {
        remoteSnap = snap;
        try { localStorage.setItem(KEY_LAST_CHECK, String(Date.now())); } catch (e) {}

        var diff = [];
        var domChanged = !!(snap.domSig && localDomSig && snap.domSig !== localDomSig);

        if (!savedSnap) {
          if (domChanged) {
            diff = snap.assets.slice();
            hasUpdate = true;
          } else {
            saveSnap(snap);
            hasUpdate = false;
          }
        } else {
          if (snap.htmlHash !== savedSnap.htmlHash || domChanged) {
            diff.push('./index.html');
          }
          var allKeys = {};
          Object.keys(snap.files || {}).forEach(function (k) { allKeys[k] = 1; });
          Object.keys(savedSnap.files || {}).forEach(function (k) { allKeys[k] = 1; });
          Object.keys(allKeys).forEach(function (k) {
            var nv = snap.files[k], ov = savedSnap.files[k];
            if (nv && nv !== 'net_err' && nv !== ov) diff.push(k);
          });
          hasUpdate = diff.length > 0 || domChanged;
        }

        changedUrls = diff;
        checking = false;
        render();

        if (hasUpdate) {
          showUpdatePopup(snap.sig, diff.length);
        } else if (!silent) {
          showToast('当前已是最新版本');
        }
      })
      .catch(function () {
        checking = false;
        render();
        if (!silent) showToast('检查失败，请确认网络正常');
      });
  }

  function exportAllBackup() {
    var dump = {};
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        dump[k] = localStorage.getItem(k);
      }
    } catch (e) {}
    var blob = new Blob([JSON.stringify({ app: 'XiaoShouJi', exportedAt: Date.now(), localStorage: dump }, null, 2)], { type: 'application/json;charset=utf-8' });
    var url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = 'xiaoshouji-backup-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 3000);
    showToast('已导出整机配置备份');
  }

  function render() {
    var verTxt = getDisplayVer();
    var lastCheck = formatCheckTime(localStorage.getItem(KEY_LAST_CHECK));
    var autoOn = isAutoCheckOn();
    var keepOn = isKeepAliveOn();
    var stor = calcStorageSize();
    var modeTxt = isStandalonePwa() ? '主屏幕独立模式 (PWA)' : 'Safari 浏览器模式';
    var badgeCls = 'st-badge' + (hasUpdate ? ' has-update' : '');
    var badgeTxt = checking ? '检查中...' : (hasUpdate ? '发现新版本' : '已是最新');

    root.innerHTML =
      '<div class="st-shell">' +
        '<div class="st-header">' +
          '<div class="st-header-left">' +
            '<div class="mu-back-sm" data-close-app><svg viewBox="0 0 24 24"><polyline points="15 18 9 12 15 6"></polyline></svg></div>' +
            '<div class="st-title">设置</div>' +
          '</div>' +
        '</div>' +
        '<div class="st-body">' +
          '<div class="st-sec-label">软件更新</div>' +
          '<div class="st-card st-card-pad">' +
            '<div class="st-ver-top">' +
              '<div><div class="st-ver-title">小手机版本 ' + verTxt + '</div><div class="st-ver-sub">上次检查：' + lastCheck + '</div></div>' +
              '<span class="' + badgeCls + '">' + badgeTxt + '</span>' +
            '</div>' +
            '<div class="st-btn-row">' +
              '<button type="button" class="st-btn is-soft" id="stCheckBtn">' + (checking ? '正在检查...' : '检查更新') + '</button>' +
              '<button type="button" class="st-btn" id="stUpdateBtn">更新</button>' +
            '</div>' +
          '</div>' +
          '<div class="st-card">' +
            '<div class="st-row" id="stAutoCheckRow">' +
              '<div class="st-row-main"><div class="st-row-title">打开时自动检查更新</div><div class="st-row-desc">后台对比，有新版本时弹窗提醒</div></div>' +
              '<div class="st-switch' + (autoOn ? ' on' : '') + '"><div class="st-switch-thumb"></div></div>' +
            '</div>' +
          '</div>' +
          '<div class="st-sec-label">数据安全与备份</div>' +
          '<div class="st-card">' +
            '<div class="st-row" id="stExportBtn"><div class="st-row-main"><div class="st-row-title">导出整机配置备份</div><div class="st-row-desc">保存聊天记录、档案、世界书与 API 配置</div></div><div class="st-row-right"><span>JSON</span><span>›</span></div></div>' +
            '<div class="st-row" id="stImportBtn"><div class="st-row-main"><div class="st-row-title">从备份恢复数据</div><div class="st-row-desc">导入之前保存的备份文件</div></div><div class="st-row-right"><span>导入</span><span>›</span></div></div>' +
            '<div class="st-row" style="cursor:default;"><div class="st-row-main"><div class="st-row-title">本地配置占用</div><div class="st-row-desc">共 ' + stor.count + ' 项本地配置（不含图片库）</div></div><div class="st-row-right"><span>' + stor.text + '</span></div></div>' +
          '</div>' +
          '<div class="st-sec-label">运行状态</div>' +
          '<div class="st-card">' +
            '<div class="st-row" id="stKeepAliveRow">' +
              '<div class="st-row-main"><div class="st-row-title">后台保活（静音音频）</div><div class="st-row-desc">切后台或等 AI 回复时减少断连，听歌时可关闭</div></div>' +
              '<div class="st-switch' + (keepOn ? ' on' : '') + '"><div class="st-switch-thumb"></div></div>' +
            '</div>' +
            '<div class="st-row" style="cursor:default;"><div class="st-row-main"><div class="st-row-title">当前运行环境</div></div><div class="st-row-right"><span>' + modeTxt + '</span></div></div>' +
          '</div>' +
        '</div>' +
        '<div class="st-modal" id="stRestoreModal">' +
          '<div class="st-sheet">' +
            '<div class="st-sheet-title">确认恢复备份</div>' +
            '<div class="st-sheet-desc" id="stRestoreDesc">恢复备份将覆盖当前的聊天与配置数据，完成后自动刷新页面。</div>' +
            '<button type="button" class="st-btn" id="stRestoreConfirm">确认恢复并刷新</button>' +
            '<button type="button" class="st-btn is-soft" id="stRestoreCancel">取消</button>' +
          '</div>' +
        '</div>' +
        '<div class="st-toast" id="stToast"></div>' +
        '<input type="file" id="stBackupInput" accept=".json,application/json" style="display:none;">' +
      '</div>';

    bindEvents();
  }

  function bindEvents() {
    var checkBtn = document.getElementById('stCheckBtn');
    var updateBtn = document.getElementById('stUpdateBtn');
    var autoRow = document.getElementById('stAutoCheckRow');
    var keepRow = document.getElementById('stKeepAliveRow');
    var exportBtn = document.getElementById('stExportBtn');
    var importBtn = document.getElementById('stImportBtn');
    var fileInput = document.getElementById('stBackupInput');
    var modal = document.getElementById('stRestoreModal');

    if (checkBtn) checkBtn.addEventListener('click', function () { checkForUpdates(false); });
    if (updateBtn) updateBtn.addEventListener('click', function () { applySoftReload(remoteSnap, changedUrls); });
    if (autoRow) autoRow.addEventListener('click', function () {
      localStorage.setItem(KEY_AUTO_CHECK, isAutoCheckOn() ? '0' : '1');
      render();
    });
    if (keepRow) keepRow.addEventListener('click', function () {
      var nextOn = !isKeepAliveOn();
      localStorage.setItem(KEY_KEEP_ALIVE, nextOn ? '1' : '0');
      if (nextOn) {
        startKeepAlive(true);
        showToast('已开启后台保活');
      } else {
        stopKeepAlive();
        showToast('已关闭后台保活');
      }
      render();
    });
    if (exportBtn) exportBtn.addEventListener('click', exportAllBackup);
    if (importBtn && fileInput) importBtn.addEventListener('click', function () { fileInput.click(); });
    if (fileInput) {
      fileInput.addEventListener('change', function () {
        var f = fileInput.files && fileInput.files[0];
        fileInput.value = '';
        if (!f) return;
        var rd = new FileReader();
        rd.onload = function () {
          try {
            var obj = JSON.parse(rd.result);
            if (!obj || typeof obj.localStorage !== 'object') { showToast('备份文件格式不对'); return; }
            pendingRestoreObj = obj.localStorage;
            var desc = document.getElementById('stRestoreDesc');
            if (desc) desc.textContent = '检测到 ' + Object.keys(pendingRestoreObj).length + ' 项配置数据，恢复后将覆盖当前配置并刷新小手机。';
            if (modal) modal.classList.add('open');
          } catch (e) { showToast('备份文件解析失败'); }
        };
        rd.readAsText(f, 'utf-8');
      });
    }
    var cancelBtn = document.getElementById('stRestoreCancel');
    var confirmBtn = document.getElementById('stRestoreConfirm');
    if (cancelBtn) cancelBtn.addEventListener('click', function () { pendingRestoreObj = null; if (modal) modal.classList.remove('open'); });
    if (confirmBtn) confirmBtn.addEventListener('click', function () {
      if (!pendingRestoreObj) return;
      Object.keys(pendingRestoreObj).forEach(function (k) { try { localStorage.setItem(k, pendingRestoreObj[k]); } catch (e) {} });
      pendingRestoreObj = null;
      if (modal) modal.classList.remove('open');
      applySoftReload(null, []);
    });
  }

  function bindTactileOn(el, sel) {
    var pressed = null, sx = 0, sy = 0;
    el.addEventListener('touchstart', function (e) {
      var t = e.target.closest(sel); if (!t) return;
      pressed = t; if (e.touches[0]) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }
      t.classList.add('is-pressed');
    }, { passive: true });
    el.addEventListener('touchmove', function (e) {
      if (!pressed || !e.touches[0]) return;
      if (Math.hypot(e.touches[0].clientX - sx, e.touches[0].clientY - sy) > 10) { pressed.classList.remove('is-pressed'); pressed = null; }
    }, { passive: true });
    var clear = function () { if (pressed) { pressed.classList.remove('is-pressed'); pressed = null; } };
    el.addEventListener('touchend', clear, { passive: true });
    el.addEventListener('touchcancel', clear, { passive: true });
  }

  bindTactileOn(root, '.st-btn, .st-row, .st-switch');
  window.PhoneSettings = {
    checkForUpdates: checkForUpdates,
    forceReload: applySoftReload,
    isKeepAliveOn: isKeepAliveOn,
    startKeepAlive: function () { startKeepAlive(true); },
    stopKeepAlive: stopKeepAlive
  };

  render();
  if (isKeepAliveOn()) {
    armKeepAliveOnFirstTouch();
  }
  if (isAutoCheckOn()) {
    setTimeout(function () { checkForUpdates(true); }, 1800);
  }
})();