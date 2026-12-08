/* =========================================================
   设置 App (apps/settings.js)
   - 检查更新 & 发现新版本居中弹窗（原地无损更新，绝不清空数据）
   - 整机配置一键备份 / 恢复 (JSON) + 本地存储占用查看
   ========================================================= */
(function () {
  var root = document.getElementById('app-settings');
  if (!root) return;

  var KEY_VER_SIG = 'phone_app_ver_sig_v1';
  var KEY_LAST_CHECK = 'phone_app_last_check_v1';
  var KEY_AUTO_CHECK = 'phone_app_auto_check_v1';

  var remoteSig = '';
  var hasUpdate = false;
  var checking = false;
  var pendingRestoreObj = null;

  function hashStr(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(36).toUpperCase();
  }

  function extractSigFromHtml(html) {
    var re = /(?:href|src)=["']([^"']+\?v=[^"']+)["']/gi;
    var items = [], m;
    while ((m = re.exec(String(html || ''))) !== null) {
      if (m[1]) items.push(m[1].trim());
    }
    if (items.length) return 'V-' + hashStr(items.sort().join('|'));
    return 'V-' + hashStr(String(html || '').slice(0, 8000));
  }

  function getCurrentDomSig() {
    var items = [];
    document.querySelectorAll('link[href*="?v="], script[src*="?v="]').forEach(function (el) {
      var u = el.getAttribute('href') || el.getAttribute('src') || '';
      if (u) items.push(u.trim());
    });
    if (items.length) return 'V-' + hashStr(items.sort().join('|'));
    return localStorage.getItem(KEY_VER_SIG) || 'V-INIT';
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

  var toastTimer = null;
  function showToast(msg) {
    var el = document.getElementById('stToast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2000);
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
        '<button type="button" class="st-btn" id="stPopupGoUpdate">更新</button>' +
        '<button type="button" class="st-btn is-soft" id="stPopupLater">稍后再说</button>' +
      '</div>';
    host.appendChild(mask);
    bindTactileOn(mask, '.st-btn');
    mask.querySelector('#stPopupGoUpdate').addEventListener('click', function () {
      mask.classList.remove('open');
      applySoftReload(remoteSig || getCurrentDomSig());
    });
    mask.querySelector('#stPopupLater').addEventListener('click', function () {
      mask.classList.remove('open');
    });
    mask.addEventListener('click', function (e) {
      if (e.target === mask) mask.classList.remove('open');
    });
    return mask;
  }

  function showUpdatePopup(newSig) {
    var mask = ensureUpdatePopup();
    var desc = mask.querySelector('#stUpdatePopupDesc');
    if (desc) desc.textContent = '检测到新版本 ' + (newSig || '') + '，点击即可原地更新（保留全部本地数据）。';
    mask.classList.add('open');
  }

  function applySoftReload(nextSig) {
    showToast('正在更新（数据保留）...');
    if (nextSig) { try { localStorage.setItem(KEY_VER_SIG, nextSig); } catch (e) {} }
    var cleanTasks = [];
    if (window.caches && typeof window.caches.keys === 'function') {
      cleanTasks.push(window.caches.keys().then(function (keys) {
        return Promise.all(keys.map(function (k) { return window.caches.delete(k); }));
      }).catch(function () {}));
    }
    if (navigator.serviceWorker && typeof navigator.serviceWorker.getRegistrations === 'function') {
      cleanTasks.push(navigator.serviceWorker.getRegistrations().then(function (regs) {
        return Promise.all(regs.map(function (r) { return r.update().catch(function () {}); }));
      }).catch(function () {}));
    }
    Promise.all(cleanTasks).finally(function () {
      var base = location.origin + location.pathname;
      setTimeout(function () { location.replace(base + '?u=' + Date.now()); }, 200);
    });
  }

  function checkForUpdates(silent) {
    if (checking) return;
    checking = true;
    if (!silent) render();
    var localSig = getCurrentDomSig();
    fetch('./index.html?t=' + Date.now(), { cache: 'no-store' })
      .then(function (res) { if (!res.ok) throw new Error('http_' + res.status); return res.text(); })
      .then(function (html) {
        remoteSig = extractSigFromHtml(html);
        try { localStorage.setItem(KEY_LAST_CHECK, String(Date.now())); } catch (e) {}
        hasUpdate = !!(remoteSig && remoteSig !== localSig);
        checking = false;
        render();
        if (hasUpdate) showUpdatePopup(remoteSig);
        else if (!silent) showToast('当前已是最新版本');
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
    var localSig = getCurrentDomSig();
    var lastCheck = formatCheckTime(localStorage.getItem(KEY_LAST_CHECK));
    var autoOn = isAutoCheckOn();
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
              '<div><div class="st-ver-title">小手机版本 ' + localSig + '</div><div class="st-ver-sub">上次检查：' + lastCheck + '</div></div>' +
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
    var exportBtn = document.getElementById('stExportBtn');
    var importBtn = document.getElementById('stImportBtn');
    var fileInput = document.getElementById('stBackupInput');
    var modal = document.getElementById('stRestoreModal');

    if (checkBtn) checkBtn.addEventListener('click', function () { checkForUpdates(false); });
    if (updateBtn) updateBtn.addEventListener('click', function () { applySoftReload(remoteSig || getCurrentDomSig()); });
    if (autoRow) autoRow.addEventListener('click', function () {
      localStorage.setItem(KEY_AUTO_CHECK, isAutoCheckOn() ? '0' : '1');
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
      applySoftReload(getCurrentDomSig());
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
  window.PhoneSettings = { checkForUpdates: checkForUpdates, forceReload: applySoftReload };

  render();
  if (isAutoCheckOn()) {
    setTimeout(function () { checkForUpdates(true); }, 1800);
  }
})();