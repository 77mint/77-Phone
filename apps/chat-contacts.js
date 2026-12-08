/* =========================================================
   Chat 联系人页 (apps/chat-contacts.js)
   - 与档案分组彻底解耦：独立存储微信联系人分组与归属
   - 分组栏：首个 Default + 自定义分组（选中态 ··· 原生 <select> 液态玻璃菜单 + 长按拖动排序）+ 右侧 + 新建
   - 点击联系人进入个人主页（ID 下方展示签名 / 备注 / 原生分组切换 / 朋友圈动态 / 同步底栏首图标发消息）
   ========================================================= */
(function () {
  var LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  var PINYIN_BOUNDS = '啊芭擦搭蛾发噶哈击喀垃妈拿哦啪期然撒塌挖昔压匝'.split('');
  var PINYIN_LETTERS = 'ABCDEFGHJKLMNOPQRSTWXYZ'.split('');
  var INDEX_ITEMS = ['🔍'].concat(LETTERS).concat(['#']);

  var GROUPS_KEY = 'chat_contact_groups_v1';
  var GROUP_MAP_KEY = 'chat_contact_group_map_v1';
  var REMARKS_KEY = 'chat_contact_remarks_v1';
  var MOMENTS_KEY = 'chat_moments_v1';
  var NO_AUTO = ' autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"';

  var SVG_MORE = '<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="2"></circle><circle cx="12" cy="12" r="2"></circle><circle cx="19" cy="12" r="2"></circle></svg>';
  var SVG_PLUS = '<svg viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>';
  var SVG_BACK = '<svg viewBox="0 0 24 24"><polyline points="15 18 9 12 15 6"></polyline></svg>';
  var SVG_CHEV = '<svg class="ctc-prof-chev" viewBox="0 0 24 24"><polyline points="9 18 15 12 9 6"></polyline></svg>';
  var SVG_MSG = '<svg viewBox="0 0 24 24"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path></svg>';

  var keyword = '';
  var activeGroup = 'Default';
  var activeLetter = '';
  var rendering = false;
  var profileCharId = '';
  var modalCtx = null;

  function escapeHtml(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function getCharInitial(str) {
    var s = String(str || '').trim();
    if (!s) return '#';
    var ch = s.charAt(0);
    if (/^[a-zA-Z]$/.test(ch)) return ch.toUpperCase();
    if (/^[\u4e00-\u9fa5]$/.test(ch)) {
      try {
        for (var i = PINYIN_BOUNDS.length - 1; i >= 0; i--) {
          if (ch.localeCompare(PINYIN_BOUNDS[i], 'zh-CN') >= 0) return PINYIN_LETTERS[i];
        }
      } catch (e) {}
    }
    return '#';
  }

  function getChatsTabIconHtml() {
    var orig = document.querySelector('#app-chat .ct-tab-btn[data-tab="chats"] svg') ||
               document.querySelector('#app-chat .ct-tab-btn svg');
    if (!orig) return SVG_MSG;
    var clone = orig.cloneNode(true);
    clone.removeAttribute('class');
    var cs = window.getComputedStyle ? window.getComputedStyle(orig) : null;
    var fillVal = orig.getAttribute('fill') || (cs && cs.fill) || '';
    var strokeVal = orig.getAttribute('stroke') || (cs && cs.stroke) || '';
    var styleStr = 'width:18px;height:18px;flex-shrink:0;';
    if (fillVal === 'none') styleStr += 'fill:none;';
    else if (fillVal) styleStr += 'fill:currentColor;';
    if (strokeVal === 'none') styleStr += 'stroke:none;';
    else if (strokeVal) styleStr += 'stroke:currentColor;';
    clone.setAttribute('style', styleStr);
    return clone.outerHTML;
  }

  /* ---------------- 独立微信联系人分组 & 备注存储 ---------------- */
  function getChatGroups() {
    try {
      var arr = JSON.parse(localStorage.getItem(GROUPS_KEY) || '["Default"]');
      if (!Array.isArray(arr) || !arr.length) return ['Default'];
      var out = ['Default'];
      arr.forEach(function (g) {
        var s = String(g || '').trim();
        if (s && s !== 'Default' && out.indexOf(s) === -1) out.push(s);
      });
      return out;
    } catch (e) { return ['Default']; }
  }
  function saveChatGroups(list) { localStorage.setItem(GROUPS_KEY, JSON.stringify(list)); }

  function getGroupMap() {
    try { var m = JSON.parse(localStorage.getItem(GROUP_MAP_KEY) || '{}'); return (m && typeof m === 'object') ? m : {}; }
    catch (e) { return {}; }
  }
  function saveGroupMap(map) { localStorage.setItem(GROUP_MAP_KEY, JSON.stringify(map)); }

  function getContactGroup(cid) {
    var groups = getChatGroups();
    var g = getGroupMap()[cid] || 'Default';
    return groups.indexOf(g) !== -1 ? g : 'Default';
  }
  function setContactGroup(cid, groupName) {
    var map = getGroupMap();
    if (!groupName || groupName === 'Default') delete map[cid];
    else map[cid] = groupName;
    saveGroupMap(map);
  }

  function getRemarksMap() {
    try { var m = JSON.parse(localStorage.getItem(REMARKS_KEY) || '{}'); return (m && typeof m === 'object') ? m : {}; }
    catch (e) { return {}; }
  }
  function setContactRemark(cid, val) {
    var map = getRemarksMap(), s = String(val || '').trim();
    if (!s) delete map[cid]; else map[cid] = s;
    localStorage.setItem(REMARKS_KEY, JSON.stringify(map));
  }

  function getContactsData() {
    var chars = [], ids = [];
    try {
      if (window.PhoneArchive && typeof window.PhoneArchive.getChars === 'function') chars = window.PhoneArchive.getChars() || [];
      if (window.PhoneChat && typeof window.PhoneChat.getContactIds === 'function') ids = window.PhoneChat.getContactIds() || [];
    } catch (e) {}
    var idSet = new Set(ids);
    return chars.filter(function (c) { return idSet.has(c.id); });
  }

  function getOrigName(c) { return (c && (c.name || c.nickname)) || '未命名'; }
  function getDisplayName(c) {
    if (!c) return '未命名';
    var remark = getRemarksMap()[c.id];
    return remark || getOrigName(c);
  }

  function getAvatarUrl(c) {
    var av = '';
    try {
      if (window.PhoneArchive && typeof window.PhoneArchive.getCharAvatar === 'function') av = window.PhoneArchive.getCharAvatar(c.id) || '';
    } catch (e) {}
    if (!av && c && c.avatar) av = c.avatar;
    return av;
  }

  function getAvatarHtml(c, cls) {
    var name = getDisplayName(c);
    var fallback = (c && c.id === 'assistant-shuixiaojiu') ? '九' : name.slice(0, 1);
    var av = getAvatarUrl(c);
    var cName = cls || 'ctc-avatar';
    if (av) return '<div class="' + cName + '"><img src="' + escapeHtml(av) + '" onerror="this.parentNode.textContent=\'' + escapeHtml(fallback) + '\'" alt=""></div>';
    return '<div class="' + cName + '">' + escapeHtml(fallback) + '</div>';
  }

  /* ---------------- 浮层：联系人个人主页 & 通用输入弹窗 ---------------- */
  function ensureOverlays() {
    var appEl = document.querySelector('#app-chat .ct-app');
    if (!appEl) return;

    if (!document.getElementById('ctcProfileOverlay')) {
      var prof = document.createElement('div');
      prof.className = 'ctc-profile-overlay';
      prof.id = 'ctcProfileOverlay';
      prof.innerHTML =
        '<div class="ctc-prof-top">' +
          '<div class="ctc-prof-back" id="ctcProfBack">' + SVG_BACK + '</div>' +
          '<div></div>' +
        '</div>' +
        '<div class="ctc-prof-body" id="ctcProfBody"></div>';
      appEl.appendChild(prof);
      document.getElementById('ctcProfBack').addEventListener('click', closeContactProfile);
      bindOverlayTactile(prof);
    }

    if (!document.getElementById('ctcInputModal')) {
      var modal = document.createElement('div');
      modal.className = 'ctc-modal';
      modal.id = 'ctcInputModal';
      modal.innerHTML =
        '<div class="ctc-dialog">' +
          '<div class="ctc-dialog-title" id="ctcModalTitle">新建分组</div>' +
          '<div class="ctc-dialog-inp-wrap"><input type="text" class="ctc-dialog-inp" id="ctcModalInp"' + NO_AUTO + '></div>' +
          '<div class="ctc-dialog-btns">' +
            '<button type="button" class="ctc-modal-btn is-cancel" id="ctcModalCancel">取消</button>' +
            '<button type="button" class="ctc-modal-btn is-ok" id="ctcModalOk">保存</button>' +
          '</div>' +
        '</div>';
      appEl.appendChild(modal);
      modal.addEventListener('click', function (e) { if (e.target === modal) closeInputModal(); });
      document.getElementById('ctcModalCancel').addEventListener('click', closeInputModal);
      document.getElementById('ctcModalOk').addEventListener('click', submitInputModal);
      bindOverlayTactile(modal);
    }
  }

  function syncModalKbViewport() {
    var modal = document.getElementById('ctcInputModal');
    if (!modal || !modal.classList.contains('open')) return;
    var vv = window.visualViewport, vh = vv ? vv.height : window.innerHeight;
    var kbOpen = vv ? ((window.innerHeight - vh) > 80) : false;
    modal.style.height = kbOpen ? (vh + 'px') : '';
    modal.style.bottom = kbOpen ? 'auto' : '';
    modal.classList.toggle('is-kb-open', kbOpen);
  }
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', syncModalKbViewport);
    window.visualViewport.addEventListener('scroll', syncModalKbViewport);
  }

  function openInputModal(cfg) {
    ensureOverlays();
    modalCtx = cfg;
    var modal = document.getElementById('ctcInputModal');
    var inp = document.getElementById('ctcModalInp');
    document.getElementById('ctcModalTitle').textContent = cfg.title || '';
    inp.placeholder = cfg.placeholder || '';
    inp.value = cfg.value || '';
    modal.classList.add('open');
    setTimeout(function () { inp.focus(); syncModalKbViewport(); }, 80);
  }

  function closeInputModal() {
    var modal = document.getElementById('ctcInputModal');
    if (modal) {
      modal.classList.remove('open', 'is-kb-open');
      modal.style.height = ''; modal.style.bottom = '';
    }
    modalCtx = null;
  }

  function submitInputModal() {
    var ctx = modalCtx;
    var val = (document.getElementById('ctcModalInp').value || '').trim();
    closeInputModal();
    if (!ctx) return;
    if (ctx.type === 'add_group') {
      if (!val || val === 'Default') return;
      var groups = getChatGroups();
      if (groups.indexOf(val) === -1) { groups.push(val); saveChatGroups(groups); }
      activeGroup = val;
      renderWeChatContacts();
    } else if (ctx.type === 'rename_group') {
      var oldName = ctx.oldName;
      if (!oldName || !val || val === oldName || val === 'Default') return;
      var list = getChatGroups();
      if (list.indexOf(val) !== -1) return;
      var idx = list.indexOf(oldName);
      if (idx !== -1) { list[idx] = val; saveChatGroups(list); }
      var map = getGroupMap(), changed = false;
      Object.keys(map).forEach(function (cid) { if (map[cid] === oldName) { map[cid] = val; changed = true; } });
      if (changed) saveGroupMap(map);
      if (activeGroup === oldName) activeGroup = val;
      renderWeChatContacts();
    } else if (ctx.type === 'remark') {
      setContactRemark(ctx.charId, val);
      refreshListOnly();
      if (profileCharId === ctx.charId) renderContactProfile(ctx.charId);
    }
  }

  function deleteChatGroup(gName) {
    if (!gName || gName === 'Default') return;
    if (!confirm('确定删除分组「' + gName + '」吗？该分组下的联系人将归回 Default。')) return;
    saveChatGroups(getChatGroups().filter(function (x) { return x !== gName; }));
    var map = getGroupMap(), changed = false;
    Object.keys(map).forEach(function (cid) { if (map[cid] === gName) { delete map[cid]; changed = true; } });
    if (changed) saveGroupMap(map);
    if (activeGroup === gName) activeGroup = 'Default';
    renderWeChatContacts();
  }

  function getCharMomentsPreview(cid) {
    try {
      var arr = JSON.parse(localStorage.getItem(MOMENTS_KEY) || '[]');
      if (!Array.isArray(arr)) return { images: [], texts: [] };
      var mine = arr.filter(function (p) { return p && (p.authorId === cid || p.charId === cid); });
      var images = [], texts = [];
      mine.forEach(function (p) {
        if (Array.isArray(p.images)) {
          p.images.forEach(function (img) { if (img && images.length < 4) images.push(img); });
        }
        if (p.text && texts.length < 2) texts.push(String(p.text).trim());
      });
      return { images: images, texts: texts };
    } catch (e) { return { images: [], texts: [] }; }
  }

  function renderContactProfile(cid) {
    var body = document.getElementById('ctcProfBody');
    if (!body) return;
    var c = getContactsData().find(function (x) { return x.id === cid; });
    if (!c) { closeContactProfile(); return; }

    var displayName = getDisplayName(c);
    var remark = getRemarksMap()[cid] || '';
    var curGroup = getContactGroup(cid);
    var groups = getChatGroups();
    var idText = c.handle ? c.handle : '未设置';

    var moments = getCharMomentsPreview(cid);
    var momentsHtml = '';
    if (moments.images.length) {
      momentsHtml += '<div class="ctc-prof-moments-grid">' + moments.images.map(function (src) {
        return '<img class="ctc-prof-moment-img" src="' + escapeHtml(src) + '" alt="">';
      }).join('') + '</div>';
    }
    if (moments.texts.length) {
      momentsHtml += moments.texts.map(function (t) { return '<div class="ctc-prof-moment-txt">' + escapeHtml(t) + '</div>'; }).join('');
    }
    if (!momentsHtml) momentsHtml = '<div class="ctc-prof-moment-txt" style="color:var(--ctc-muted);">暂无朋友圈动态</div>';

    var groupOpts = groups.map(function (g) {
      return '<option value="' + escapeHtml(g) + '"' + (g === curGroup ? ' selected' : '') + '>' + escapeHtml(g) + '</option>';
    }).join('');

    body.innerHTML =
      '<div class="ctc-prof-card">' +
        '<div class="ctc-prof-hero">' +
          getAvatarHtml(c, 'ctc-prof-avatar') +
          '<div class="ctc-prof-meta">' +
            '<div class="ctc-prof-name">' + escapeHtml(displayName) + '</div>' +
            '<div class="ctc-prof-sub">ID：' + escapeHtml(idText) + '</div>' +
            (c.bio ? '<div class="ctc-prof-bio">' + escapeHtml(c.bio) + '</div>' : '') +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="ctc-prof-card">' +
        '<div class="ctc-prof-row" id="ctcProfRemarkRow">' +
          '<div class="ctc-prof-label">备注名</div>' +
          '<div class="ctc-prof-val"><span class="ctc-prof-val-text">' + escapeHtml(remark || '未设置') + '</span>' + SVG_CHEV + '</div>' +
        '</div>' +
        '<div class="ctc-prof-row" id="ctcProfGroupRow">' +
          '<div class="ctc-prof-label">分组</div>' +
          '<div class="ctc-prof-val"><span class="ctc-prof-val-text" id="ctcProfGroupVal">' + escapeHtml(curGroup) + '</span>' + SVG_CHEV + '</div>' +
          '<select class="ctc-native-select" id="ctcProfGroupSelect">' + groupOpts + '</select>' +
        '</div>' +
      '</div>' +
      '<div class="ctc-prof-card">' +
        '<div class="ctc-prof-moments">' +
          '<div class="ctc-prof-label">朋友圈</div>' +
          momentsHtml +
        '</div>' +
      '</div>' +
      '<button type="button" class="ctc-prof-msg-btn" id="ctcProfSendMsgBtn">' + getChatsTabIconHtml() + '<span>发消息</span></button>';

    document.getElementById('ctcProfRemarkRow').addEventListener('click', function () {
      openInputModal({ type: 'remark', charId: cid, title: '设置备注名', placeholder: '留空则恢复原名', value: remark });
    });

    document.getElementById('ctcProfGroupSelect').addEventListener('change', function () {
      var nextG = this.value || 'Default';
      setContactGroup(cid, nextG);
      var lbl = document.getElementById('ctcProfGroupVal');
      if (lbl) lbl.textContent = nextG;
      refreshListOnly();
    });

    document.getElementById('ctcProfSendMsgBtn').addEventListener('click', function () {
      closeContactProfile();
      var mirrorRow = document.querySelector('#ctMainScroll .ctc-legacy-mirror [data-contact-id="' + cid + '"]');
      if (mirrorRow) mirrorRow.click();
    });
  }

  function openContactProfile(cid) {
    ensureOverlays();
    profileCharId = cid;
    renderContactProfile(cid);
    var prof = document.getElementById('ctcProfileOverlay');
    if (!prof) return;
    prof.classList.add('is-mounted');
    requestAnimationFrame(function () { prof.classList.add('open'); });
  }

  function closeContactProfile() {
    var prof = document.getElementById('ctcProfileOverlay');
    profileCharId = '';
    if (!prof) return;
    prof.classList.remove('open');
    setTimeout(function () { if (!prof.classList.contains('open')) prof.classList.remove('is-mounted'); }, 300);
  }

  /* ---------------- 顶部按钮与列表渲染 ---------------- */
  function ensureTopbarAddBtn() {
    var topbarRight = document.querySelector('#app-chat .ct-topbar-right') || document.querySelector('#app-chat .ct-topbar');
    if (!topbarRight || document.getElementById('ctcAddFriendBtn')) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'ctc-add-btn';
    btn.id = 'ctcAddFriendBtn';
    btn.setAttribute('aria-label', '添加朋友');
    btn.innerHTML =
      '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' +
        '<path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>' +
        '<circle cx="8.5" cy="7" r="4"/>' +
        '<line x1="20" y1="8" x2="20" y2="14"/>' +
        '<line x1="23" y1="11" x2="17" y2="11"/>' +
      '</svg>';
    btn.addEventListener('click', function () {
      var sel = document.getElementById('ctPlusNativeSelect');
      if (sel) { sel.value = 'add'; sel.dispatchEvent(new Event('change', { bubbles: true })); return; }
      var trigger = document.getElementById('ctMenuAddContact');
      if (trigger) trigger.click();
    });
    topbarRight.appendChild(btn);
  }

  function isContactsTabActive() {
    var tab = document.querySelector('#app-chat .ct-tab-btn[data-tab="contacts"]');
    return !!(tab && tab.classList.contains('active'));
  }

  function buildContactsListHtml(allContacts) {
    var filtered = allContacts.filter(function (c) {
      if (getContactGroup(c.id) !== activeGroup) return false;
      if (!keyword) return true;
      var hay = (getDisplayName(c) + ' ' + getOrigName(c) + ' ' + (c.handle || '')).toLowerCase();
      return hay.indexOf(keyword) !== -1;
    });

    var groups = {};
    filtered.forEach(function (c) {
      var letter = getCharInitial(getDisplayName(c));
      if (!groups[letter]) groups[letter] = [];
      groups[letter].push(c);
    });

    var orderedKeys = Object.keys(groups).sort(function (a, b) {
      if (a === '#') return 1;
      if (b === '#') return -1;
      return a.localeCompare(b);
    });

    orderedKeys.forEach(function (k) {
      groups[k].sort(function (a, b) { return getDisplayName(a).localeCompare(getDisplayName(b), 'zh-CN'); });
    });

    if (filtered.length === 0) {
      return '<div class="ctc-empty">' + (keyword ? '没有找到匹配的联系人' : '该分组下暂无联系人') + '</div>';
    }

    var html = '';
    orderedKeys.forEach(function (k) {
      html += '<div class="ctc-sec-head" data-ctc-sec="' + k + '">' + k + '</div>';
      html += '<div class="ctc-sec-group">';
      groups[k].forEach(function (c) {
        html +=
          '<div class="ctc-row" data-ctc-id="' + escapeHtml(c.id) + '">' +
            getAvatarHtml(c) +
            '<div class="ctc-name">' + escapeHtml(getDisplayName(c)) + '</div>' +
          '</div>';
      });
      html += '</div>';
    });
    html += '<div class="ctc-total">' + filtered.length + ' 位联系人</div>';
    return html;
  }

  function bindRowClicks(listScroll) {
    if (!listScroll) return;
    listScroll.querySelectorAll('.ctc-row[data-ctc-id]').forEach(function (row) {
      row.addEventListener('click', function () {
        openContactProfile(row.getAttribute('data-ctc-id'));
      });
    });
  }

  function refreshListOnly() {
    var listScroll = document.getElementById('ctcListScroll');
    if (!listScroll) return;
    listScroll.innerHTML = buildContactsListHtml(getContactsData());
    bindRowClicks(listScroll);
  }

  function bindOverlayTactile(el) {
    if (!el || el.dataset.ctcTactile === '1') return;
    el.dataset.ctcTactile = '1';
    var pressed = null, sx = 0, sy = 0;
    var SEL = '.ctc-group-pill, .ctc-pill-more, .ctc-group-add-pill, .ctc-row, .ctc-prof-back, .ctc-prof-row, .ctc-prof-msg-btn, .ctc-modal-btn';
    el.addEventListener('touchstart', function (e) {
      var t = e.target.closest(SEL);
      if (!t) return;
      pressed = t;
      if (e.touches[0]) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }
      t.classList.add('is-pressed');
    }, { passive: true });
    el.addEventListener('touchmove', function (e) {
      if (!pressed || !e.touches[0]) return;
      if (Math.hypot(e.touches[0].clientX - sx, e.touches[0].clientY - sy) > 10) {
        pressed.classList.remove('is-pressed'); pressed = null;
      }
    }, { passive: true });
    var clear = function () { if (pressed) { pressed.classList.remove('is-pressed'); pressed = null; } };
    el.addEventListener('touchend', clear, { passive: true });
    el.addEventListener('touchcancel', clear, { passive: true });
  }

  function buildGroupBarHtml(groupList) {
    var html = groupList.map(function (g) {
      var isActive = activeGroup === g;
      var canManage = isActive && g !== 'Default';
      var moreHtml = canManage
        ? '<span class="ctc-pill-more" aria-label="分组操作">' + SVG_MORE +
            '<select class="ctc-native-select" data-ctc-group-menu="' + escapeHtml(g) + '">' +
              '<option value="" disabled selected hidden>分组操作</option>' +
              '<option value="edit">编辑</option>' +
              '<option value="delete">删除</option>' +
            '</select>' +
          '</span>'
        : '';
      return '<div class="ctc-group-pill' + (isActive ? ' active' : '') + (canManage ? ' has-more' : '') + '" data-ctc-group="' + escapeHtml(g) + '"><span>' + escapeHtml(g) + '</span>' + moreHtml + '</div>';
    }).join('');
    html += '<button type="button" class="ctc-group-add-pill" id="ctcAddGroupBtn" aria-label="新建分组">' + SVG_PLUS + '</button>';
    return html;
  }

  function renderWeChatContacts() {
    var appEl = document.querySelector('#app-chat .ct-app');
    var scroll = document.getElementById('ctMainScroll');
    if (!appEl || !scroll) return;

    ensureTopbarAddBtn();
    ensureOverlays();

    if (!isContactsTabActive()) {
      appEl.classList.remove('is-contacts-tab');
      return;
    }

    appEl.classList.add('is-contacts-tab');
    rendering = true;

    var existingMirror = scroll.querySelector('.ctc-legacy-mirror');
    var mirrorHtml = existingMirror
      ? existingMirror.outerHTML
      : '<div class="ctc-legacy-mirror" style="display:none;">' + scroll.innerHTML + '</div>';

    var allContacts = getContactsData();
    var groupList = getChatGroups();
    if (groupList.indexOf(activeGroup) === -1) activeGroup = 'Default';

    var indexHtml = INDEX_ITEMS.map(function (item) {
      var label = item === '🔍'
        ? '<svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>'
        : item;
      return '<div class="ctc-index-item' + (activeLetter === item ? ' active' : '') + '" data-ctc-idx="' + item + '">' + label + '</div>';
    }).join('');

    scroll.innerHTML =
      mirrorHtml +
      '<div class="ctc-wrap" id="ctcWrap">' +
        '<div class="ctc-search-bar">' +
          '<div class="ctc-search-box ' + (keyword ? 'has-val' : '') + '" id="ctcSearchBox">' +
            '<div class="ctc-search-placeholder">' +
              '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>' +
              '<span>搜索</span>' +
            '</div>' +
            '<input class="ctc-search-input" id="ctcSearchInput" value="' + escapeHtml(keyword) + '"' + NO_AUTO + '>' +
          '</div>' +
        '</div>' +
        '<div class="ctc-group-bar-wrap"><div class="ctc-group-bar" id="ctcGroupBar">' + buildGroupBarHtml(groupList) + '</div></div>' +
        '<div class="ctc-list-scroll" id="ctcListScroll">' + buildContactsListHtml(allContacts) + '</div>' +
        '<div class="ctc-index-bar" id="ctcIndexBar">' + indexHtml + '</div>' +
        '<div class="ctc-index-toast" id="ctcIndexToast"></div>' +
      '</div>';

    bindContactsEvents();
    rendering = false;
  }

  function jumpToLetter(letter, showBubble) {
    var listScroll = document.getElementById('ctcListScroll');
    var toast = document.getElementById('ctcIndexToast');
    var bar = document.getElementById('ctcIndexBar');
    if (!listScroll) return;

    activeLetter = letter;
    if (bar) {
      bar.querySelectorAll('.ctc-index-item').forEach(function (el) {
        el.classList.toggle('active', el.getAttribute('data-ctc-idx') === letter);
      });
    }

    if (letter === '🔍') {
      listScroll.scrollTop = 0;
      var inp = document.getElementById('ctcSearchInput');
      if (inp) inp.focus();
      if (toast) toast.classList.remove('show');
      return;
    }

    if (showBubble && toast) { toast.textContent = letter; toast.classList.add('show'); }
    var target = listScroll.querySelector('[data-ctc-sec="' + letter + '"]');
    if (target) listScroll.scrollTop = target.offsetTop;
  }

  function bindContactsEvents() {
    var wrap = document.getElementById('ctcWrap');
    var searchBox = document.getElementById('ctcSearchBox');
    var searchInput = document.getElementById('ctcSearchInput');
    var groupBar = document.getElementById('ctcGroupBar');
    var listScroll = document.getElementById('ctcListScroll');
    var indexBar = document.getElementById('ctcIndexBar');
    var toast = document.getElementById('ctcIndexToast');

    bindOverlayTactile(wrap);
    bindRowClicks(listScroll);

    if (searchInput) {
      searchInput.addEventListener('focus', function () { searchBox.classList.add('is-focus'); });
      searchInput.addEventListener('blur', function () { searchBox.classList.remove('is-focus'); });
      searchInput.addEventListener('input', function (e) {
        keyword = e.target.value.trim().toLowerCase();
        searchBox.classList.toggle('has-val', keyword.length > 0);
        refreshListOnly();
      });
    }

    if (groupBar) {
      var holdTimer = null, holdPill = null, dragReady = false, didDrag = false, suppressClick = false, sx = 0, sy = 0;
      var clearHold = function () {
        if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; }
        if (holdPill) holdPill.classList.remove('is-holding');
      };

      groupBar.addEventListener('touchstart', function (e) {
        if (e.target.closest('.ctc-pill-more') || e.target.closest('#ctcAddGroupBtn')) return;
        var pill = e.target.closest('.ctc-group-pill[data-ctc-group]');
        if (!pill || e.touches.length !== 1) return;
        var g = pill.getAttribute('data-ctc-group');
        if (g === 'Default') return;
        sx = e.touches[0].clientX; sy = e.touches[0].clientY;
        holdPill = pill; dragReady = false; didDrag = false; suppressClick = false;
        clearHold();
        holdTimer = setTimeout(function () {
          dragReady = true;
          pill.classList.remove('is-pressed');
          pill.classList.add('is-holding');
          if (navigator.vibrate) { try { navigator.vibrate(14); } catch (err) {} }
        }, 320);
      }, { passive: true });

      groupBar.addEventListener('touchmove', function (e) {
        if (!holdPill || e.touches.length !== 1) return;
        var tx = e.touches[0].clientX, ty = e.touches[0].clientY;
        if (!dragReady) {
          if (Math.hypot(tx - sx, ty - sy) > 10) { clearHold(); holdPill = null; }
          return;
        }
        e.preventDefault();
        if (Math.hypot(tx - sx, ty - sy) > 10) didDrag = true;
        var siblings = Array.prototype.slice.call(groupBar.querySelectorAll('.ctc-group-pill[data-ctc-group]')).filter(function (el) {
          return el.getAttribute('data-ctc-group') !== 'Default';
        });
        for (var i = 0; i < siblings.length; i++) {
          var other = siblings[i];
          if (other === holdPill) continue;
          var rect = other.getBoundingClientRect(), mid = rect.left + rect.width / 2;
          if (tx < mid && (holdPill.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_PRECEDING)) {
            groupBar.insertBefore(holdPill, other); break;
          }
          if (tx > mid && (holdPill.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING)) {
            groupBar.insertBefore(holdPill, other.nextSibling); break;
          }
        }
      }, { passive: false });

      var finishDrag = function () {
        var pill = holdPill, wasReady = dragReady, wasDragged = didDrag;
        clearHold(); holdPill = null; dragReady = false; didDrag = false;
        if (!pill || !wasReady) return;
        suppressClick = true;
        if (wasDragged) {
          var customOrder = Array.prototype.slice.call(groupBar.querySelectorAll('.ctc-group-pill[data-ctc-group]'))
            .map(function (el) { return el.getAttribute('data-ctc-group'); })
            .filter(function (g) { return g && g !== 'Default'; });
          saveChatGroups(['Default'].concat(customOrder));
        }
      };
      groupBar.addEventListener('touchend', finishDrag, { passive: true });
      groupBar.addEventListener('touchcancel', finishDrag, { passive: true });

      groupBar.addEventListener('change', function (e) {
        var sel = e.target.closest('.ctc-native-select[data-ctc-group-menu]');
        if (!sel) return;
        var act = sel.value, gName = sel.getAttribute('data-ctc-group-menu');
        sel.value = '';
        if (act === 'edit') openInputModal({ type: 'rename_group', oldName: gName, title: '编辑分组', placeholder: '分组名称', value: gName });
        else if (act === 'delete') deleteChatGroup(gName);
      });

      groupBar.addEventListener('click', function (e) {
        if (e.target.closest('.ctc-pill-more')) return;
        if (e.target.closest('#ctcAddGroupBtn')) {
          openInputModal({ type: 'add_group', title: '新建分组', placeholder: '输入分组名称', value: '' });
          return;
        }
        if (suppressClick) { suppressClick = false; e.stopPropagation(); e.preventDefault(); return; }
        var pill = e.target.closest('.ctc-group-pill[data-ctc-group]');
        if (!pill) return;
        var g = pill.getAttribute('data-ctc-group') || 'Default';
        if (activeGroup === g) return;
        activeGroup = g;
        groupBar.innerHTML = buildGroupBarHtml(getChatGroups());
        refreshListOnly();
      });
    }

    if (indexBar) {
      var pickFromPoint = function (clientY, showBubble) {
        var rect = indexBar.getBoundingClientRect();
        var ratio = (clientY - rect.top) / (rect.height || 1);
        var idx = Math.max(0, Math.min(INDEX_ITEMS.length - 1, Math.floor(ratio * INDEX_ITEMS.length)));
        jumpToLetter(INDEX_ITEMS[idx], showBubble);
      };
      indexBar.addEventListener('touchstart', function (e) {
        if (e.cancelable) e.preventDefault();
        if (e.touches[0]) pickFromPoint(e.touches[0].clientY, true);
      }, { passive: false });
      indexBar.addEventListener('touchmove', function (e) {
        if (e.cancelable) e.preventDefault();
        if (e.touches[0]) pickFromPoint(e.touches[0].clientY, true);
      }, { passive: false });
      indexBar.addEventListener('touchend', function () { if (toast) toast.classList.remove('show'); });
      indexBar.addEventListener('click', function (e) {
        var item = e.target.closest('.ctc-index-item');
        if (item) jumpToLetter(item.getAttribute('data-ctc-idx'), false);
      });
    }
  }

  function init() {
    var scroll = document.getElementById('ctMainScroll');
    if (!scroll) return;
    var observer = new MutationObserver(function () {
      if (rendering) return;
      if (isContactsTabActive()) {
        if (!scroll.querySelector('.ctc-wrap')) renderWeChatContacts();
      } else {
        var appEl = document.querySelector('#app-chat .ct-app');
        if (appEl) appEl.classList.remove('is-contacts-tab');
      }
    });
    observer.observe(scroll, { childList: true });
    renderWeChatContacts();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();