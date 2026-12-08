/* =========================================================
   Chat 联系人页 (apps/chat-contacts.js)
   - 灰底白卡 + 模仿 P2 顶部分组胶囊栏（首个 Default，后续分组自动接在后面）
   - 保留搜索 + 字母分组 + 右侧索引条 + 底部总人数
   - 局部刷新防输入法断字，触控按压 .is-pressed
   ========================================================= */
(function () {
  var LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z'];
  var PINYIN_BOUNDS = '啊芭擦搭蛾发噶哈击喀垃妈拿哦啪期然撒塌挖昔压匝'.split('');
  var PINYIN_LETTERS = 'ABCDEFGHJKLMNOPQRSTWXYZ'.split('');
  var INDEX_ITEMS = ['🔍'].concat(LETTERS).concat(['#']);

  var keyword = '';
  var activeGroup = 'Default';
  var activeLetter = '';
  var rendering = false;

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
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

  function normalizeGroupName(g) {
    var s = String(g || '').trim();
    if (!s || s.toLowerCase() === 'default' || s === '默认' || s === '未分组') return 'Default';
    return s;
  }

  function getContactsData() {
    var chars = [];
    var ids = [];
    try {
      if (window.PhoneArchive && typeof window.PhoneArchive.getChars === 'function') {
        chars = window.PhoneArchive.getChars() || [];
      }
      if (window.PhoneChat && typeof window.PhoneChat.getContactIds === 'function') {
        ids = window.PhoneChat.getContactIds() || [];
      }
    } catch (e) {}
    var idSet = new Set(ids);
    return chars.filter(function (c) { return idSet.has(c.id); });
  }

  function getOrderedGroups(contacts) {
    var list = ['Default'];
    var seen = { Default: true };
    var pushGroup = function (g) {
      var name = normalizeGroupName(g);
      if (!seen[name]) {
        seen[name] = true;
        list.push(name);
      }
    };
    try {
      if (window.PhoneArchive && typeof window.PhoneArchive.getGroups === 'function') {
        var archiveGroups = window.PhoneArchive.getGroups() || [];
        archiveGroups.forEach(function (item) {
          pushGroup(typeof item === 'string' ? item : (item && item.name));
        });
      }
    } catch (e) {}
    (contacts || []).forEach(function (c) { pushGroup(c && c.group); });
    return list;
  }

  function getDisplayName(c) {
    return (c && (c.name || c.nickname)) || '未命名';
  }

  function getAvatarHtml(c) {
    var name = getDisplayName(c);
    var fallback = (c && c.id === 'assistant-shuixiaojiu') ? '九' : name.slice(0, 1);
    var av = '';
    try {
      if (window.PhoneArchive && typeof window.PhoneArchive.getCharAvatar === 'function') {
        av = window.PhoneArchive.getCharAvatar(c.id) || '';
      }
    } catch (e) {}
    if (!av && c && c.avatar) av = c.avatar;
    if (av) {
      return '<div class="ctc-avatar"><img src="' + escapeHtml(av) + '" onerror="this.parentNode.textContent=\'' + escapeHtml(fallback) + '\'" alt=""></div>';
    }
    return '<div class="ctc-avatar">' + escapeHtml(fallback) + '</div>';
  }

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
      if (sel) {
        sel.value = 'add';
        sel.dispatchEvent(new Event('change', { bubbles: true }));
        return;
      }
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
      if (normalizeGroupName(c && c.group) !== activeGroup) return false;
      if (!keyword) return true;
      return getDisplayName(c).toLowerCase().indexOf(keyword) !== -1;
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
      groups[k].sort(function (a, b) {
        return getDisplayName(a).localeCompare(getDisplayName(b), 'zh-CN');
      });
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
        var cid = row.getAttribute('data-ctc-id');
        var mirrorRow = document.querySelector('#ctMainScroll .ctc-legacy-mirror [data-contact-id="' + cid + '"]');
        if (mirrorRow) mirrorRow.click();
      });
    });
  }

  function refreshListOnly() {
    var listScroll = document.getElementById('ctcListScroll');
    if (!listScroll) return;
    var allContacts = getContactsData();
    listScroll.innerHTML = buildContactsListHtml(allContacts);
    bindRowClicks(listScroll);
  }

  function bindTactile(wrap) {
    if (!wrap || wrap.dataset.ctcTactile === '1') return;
    wrap.dataset.ctcTactile = '1';
    var pressed = null, sx = 0, sy = 0;
    wrap.addEventListener('touchstart', function (e) {
      var t = e.target.closest('.ctc-group-pill, .ctc-row');
      if (!t) return;
      pressed = t;
      if (e.touches[0]) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }
      t.classList.add('is-pressed');
    }, { passive: true });
    wrap.addEventListener('touchmove', function (e) {
      if (!pressed || !e.touches[0]) return;
      if (Math.hypot(e.touches[0].clientX - sx, e.touches[0].clientY - sy) > 10) {
        pressed.classList.remove('is-pressed');
        pressed = null;
      }
    }, { passive: true });
    var clear = function () { if (pressed) { pressed.classList.remove('is-pressed'); pressed = null; } };
    wrap.addEventListener('touchend', clear, { passive: true });
    wrap.addEventListener('touchcancel', clear, { passive: true });
  }

  function renderWeChatContacts() {
    var appEl = document.querySelector('#app-chat .ct-app');
    var scroll = document.getElementById('ctMainScroll');
    if (!appEl || !scroll) return;

    ensureTopbarAddBtn();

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
    var groupList = getOrderedGroups(allContacts);
    if (groupList.indexOf(activeGroup) === -1) activeGroup = 'Default';

    var groupBarHtml = groupList.map(function (g) {
      var cls = 'ctc-group-pill' + (activeGroup === g ? ' active' : '');
      return '<button type="button" class="' + cls + '" data-ctc-group="' + escapeHtml(g) + '">' + escapeHtml(g) + '</button>';
    }).join('');

    var indexHtml = INDEX_ITEMS.map(function (item) {
      var label = item === '🔍'
        ? '<svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>'
        : item;
      var cls = 'ctc-index-item' + (activeLetter === item ? ' active' : '');
      return '<div class="' + cls + '" data-ctc-idx="' + item + '">' + label + '</div>';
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
            '<input class="ctc-search-input" id="ctcSearchInput" value="' + escapeHtml(keyword) + '">' +
          '</div>' +
        '</div>' +
        '<div class="ctc-group-bar-wrap"><div class="ctc-group-bar" id="ctcGroupBar">' + groupBarHtml + '</div></div>' +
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

    if (showBubble && toast) {
      toast.textContent = letter;
      toast.classList.add('show');
    }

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

    bindTactile(wrap);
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
      groupBar.querySelectorAll('.ctc-group-pill').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var g = btn.getAttribute('data-ctc-group') || 'Default';
          if (activeGroup === g) return;
          activeGroup = g;
          groupBar.querySelectorAll('.ctc-group-pill').forEach(function (b) {
            b.classList.toggle('active', b === btn);
          });
          refreshListOnly();
        });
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

      indexBar.addEventListener('touchend', function () {
        if (toast) toast.classList.remove('show');
      });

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