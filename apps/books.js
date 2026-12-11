(function () {
  var root = document.getElementById('app-books');
  if (!root) return;

  var DEFAULT_BOOKS = [
    {
      id: 'bk_little_prince',
      title: '小王子',
      author: '安托万·德·圣-埃克苏佩里',
      cover: 'https://covers.openlibrary.org/b/isbn/9780156012195-L.jpg?default=false',
      progress: 0
    },
    {
      id: 'bk_moon_sixpence',
      title: '月亮与六便士',
      author: '毛姆',
      cover: 'https://covers.openlibrary.org/b/isbn/0143039342-L.jpg?default=false',
      progress: 0
    },
    {
      id: 'bk_pride_prejudice',
      title: '傲慢与偏见',
      author: '简·奥斯汀',
      cover: 'https://covers.openlibrary.org/b/isbn/9780141439518-L.jpg?default=false',
      progress: 0
    },
    {
      id: 'bk_walden',
      title: '瓦尔登湖',
      author: '亨利·戴维·梭罗',
      cover: 'https://covers.openlibrary.org/b/isbn/9780140390445-L.jpg?default=false',
      progress: 0
    },
    {
      id: 'bk_1984',
      title: '1984',
      author: '乔治·奥威尔',
      cover: 'https://covers.openlibrary.org/b/isbn/9780451524935-L.jpg?default=false',
      progress: 0
    }
  ];

  var ARC_LEN = 339.292;
  var TAB_INDEX = { home: 0, library: 1, stats: 2, notes: 3 };
  var TAB_TITLES = { home: '主页', library: '书库', stats: '统计', notes: '笔记' };

  var customCoverMap = {};
  var activeTab = 'home';
  var activeActionBookId = '';
  var activeNoteId = '';
  var editingNoteId = '';
  var pendingNoteMeta = null;
  var noteFilterBook = 'all';
  var txtReplaceBookId = '';
  var tempGoalMinutes = 60;

  function getBooks() {
    try {
      var saved = JSON.parse(localStorage.getItem('phone_books_list') || 'null');
      if (Array.isArray(saved)) {
        var changed = false;
        saved.forEach(function (b) {
          if (b.id === 'bk_moon_sixpence' && b.cover && b.cover.indexOf('9780141187136') !== -1) {
            b.cover = 'https://covers.openlibrary.org/b/isbn/0143039342-L.jpg?default=false';
            changed = true;
          }
        });
        if (changed) localStorage.setItem('phone_books_list', JSON.stringify(saved));
        return saved;
      }
    } catch (e) {}
    return DEFAULT_BOOKS.slice();
  }

  function saveBooks(list) {
    localStorage.setItem('phone_books_list', JSON.stringify(list));
  }

  function getBookById(id) {
    return getBooks().find(function (b) { return b.id === id; }) || null;
  }

  function getRecentIds(books) {
    try {
      var arr = JSON.parse(localStorage.getItem('phone_books_recent') || 'null');
      if (Array.isArray(arr) && arr.length) {
        var valid = arr.filter(function (id) {
          return books.some(function (b) { return b.id === id; });
        });
        books.forEach(function (b) {
          if (valid.indexOf(b.id) === -1) valid.push(b.id);
        });
        return valid;
      }
    } catch (e) {}
    return books.map(function (b) { return b.id; });
  }

  function setRecentTop(bookId) {
    var books = getBooks();
    var recent = getRecentIds(books).filter(function (id) { return id !== bookId; });
    recent.unshift(bookId);
    localStorage.setItem('phone_books_recent', JSON.stringify(recent));
  }

  function rotateShelf(direction) {
    var books = getBooks();
    var recent = getRecentIds(books);
    if (recent.length < 2) return;
    var five = recent.slice(0, 5);
    var rest = recent.slice(5);
    if (direction > 0) five.unshift(five.pop());
    else five.push(five.shift());
    localStorage.setItem('phone_books_recent', JSON.stringify(five.concat(rest)));
  }

  function getGoalMinutes() {
    var v = parseInt(localStorage.getItem('phone_books_goal_min') || '60', 10);
    return isNaN(v) || v < 5 ? 60 : v;
  }

  function dateKey(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function getHistoryMap() {
    try {
      var map = JSON.parse(localStorage.getItem('phone_books_history') || '{}');
      return map && typeof map === 'object' ? map : {};
    } catch (e) {
      return {};
    }
  }

  function getTodayMinutes() {
    var today = dateKey(new Date());
    var hist = getHistoryMap();
    if (typeof hist[today] === 'number') return hist[today];
    if (localStorage.getItem('phone_books_today_date') !== today) return 0;
    var m = parseInt(localStorage.getItem('phone_books_today_min') || '0', 10);
    return isNaN(m) ? 0 : m;
  }

  function addReadingMinutes(delta) {
    var add = Math.max(0, Math.round(delta || 0));
    if (!add) return;
    var today = dateKey(new Date());
    var hist = getHistoryMap();
    var next = (typeof hist[today] === 'number' ? hist[today] : getTodayMinutes()) + add;
    hist[today] = next;
    localStorage.setItem('phone_books_history', JSON.stringify(hist));
    localStorage.setItem('phone_books_today_date', today);
    localStorage.setItem('phone_books_today_min', String(next));
    renderShelfAndGoal(false);
    renderStats();
  }

  function updateBookProgress(bookId, pct) {
    var books = getBooks();
    var p = Math.max(0, Math.min(100, Math.round(pct || 0)));
    var hit = false;
    books.forEach(function (b) {
      if (b.id === bookId) {
        b.progress = p;
        hit = true;
      }
    });
    if (hit) {
      saveBooks(books);
      renderLibrary();
    }
  }

  function getNotes() {
    try {
      var arr = JSON.parse(localStorage.getItem('phone_books_notes_v1') || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      return [];
    }
  }

  function saveNotes(list) {
    localStorage.setItem('phone_books_notes_v1', JSON.stringify(list));
  }

  function formatDuration(mins) {
    return Math.floor(mins / 60) + ':' + String(mins % 60).padStart(2, '0');
  }

  function formatTotalHours(mins) {
    if (mins < 60) return mins + ' 分钟';
    var h = Math.floor(mins / 60);
    var m = mins % 60;
    return m > 0 ? (h + ' 小时 ' + m + ' 分') : (h + ' 小时');
  }

  function formatNoteDate(ts) {
    var d = new Date(ts || Date.now());
    return (d.getMonth() + 1) + '月' + d.getDate() + '日';
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // 自动识别 UTF-8 / GB18030 防中文 TXT 乱码
  function decodeTxtBuffer(buffer) {
    try {
      return new TextDecoder('utf-8', { fatal: true }).decode(buffer);
    } catch (e) {
      try {
        return new TextDecoder('gb18030').decode(buffer);
      } catch (e2) {
        return new TextDecoder('utf-8').decode(buffer);
      }
    }
  }

  // Canvas 压缩书封（最大 420x630 JPEG 0.82）
  function compressCoverFile(file, cb) {
    var reader = new FileReader();
    reader.onload = function () {
      var img = new Image();
      img.onload = function () {
        var maxW = 420;
        var maxH = 630;
        var w = img.naturalWidth || maxW;
        var h = img.naturalHeight || maxH;
        var ratio = Math.min(1, maxW / w, maxH / h);
        var cw = Math.max(1, Math.round(w * ratio));
        var ch = Math.max(1, Math.round(h * ratio));
        var canvas = document.createElement('canvas');
        canvas.width = cw;
        canvas.height = ch;
        var ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, cw, ch);
        try {
          cb(canvas.toDataURL('image/jpeg', 0.82));
        } catch (e) {
          cb(reader.result);
        }
      };
      img.onerror = function () { cb(reader.result); };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  // 通用 90ms 最短按压保持 + touchmove > 10px 滑动取消
  function bindPress(container, selector) {
    var sel = selector || '.bk-pressable, .bk-icon-btn, .bk-tab';
    var activeEl = null;
    var startX = 0;
    var startY = 0;
    var startTime = 0;
    var releaseTimer = null;

    function clearPress(el) {
      if (!el) return;
      var elapsed = Date.now() - startTime;
      var wait = Math.max(0, 90 - elapsed);
      clearTimeout(releaseTimer);
      releaseTimer = setTimeout(function () {
        el.classList.remove('is-pressed');
      }, wait);
    }

    container.addEventListener('touchstart', function (e) {
      var t = e.target.closest(sel);
      if (!t) return;
      activeEl = t;
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      startTime = Date.now();
      clearTimeout(releaseTimer);
      t.classList.add('is-pressed');
    }, { passive: true });

    container.addEventListener('touchmove', function (e) {
      if (!activeEl) return;
      var dx = e.touches[0].clientX - startX;
      var dy = e.touches[0].clientY - startY;
      if (Math.abs(dx) > 10 || Math.abs(dy) > 10) {
        activeEl.classList.remove('is-pressed');
        activeEl = null;
      }
    }, { passive: true });

    container.addEventListener('touchend', function () {
      if (!activeEl) return;
      clearPress(activeEl);
      activeEl = null;
    }, { passive: true });

    container.addEventListener('touchcancel', function () {
      if (activeEl) activeEl.classList.remove('is-pressed');
      activeEl = null;
    }, { passive: true });
  }

  root.innerHTML =
    '<div class="bk-shell" id="bkShell">' +
      '<div class="bk-header">' +
        '<div class="bk-header-left">' +
          '<div class="bk-back bk-icon-btn" data-close-app>' +
            '<svg viewBox="0 0 24 24"><polyline points="15 18 9 12 15 6"></polyline></svg>' +
          '</div>' +
          '<div class="bk-title" id="bkHeaderTitle">主页</div>' +
        '</div>' +
        '<div class="bk-top-pill bk-pressable" id="bkTopActionBtn">' +
          '<svg viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>' +
          '<span id="bkTopActionLabel">导入</span>' +
        '</div>' +
      '</div>' +

      '<div class="bk-body" id="bkBody">' +
        '<div class="bk-panel active" id="bkPanelHome">' +
          '<div class="bk-shelf-wrap" id="bkShelfWrap">' +
            '<div class="bk-shelf-row" id="bkShelfRow"></div>' +
            '<div class="bk-shelf-ledge"></div>' +
          '</div>' +

          '<div class="bk-goal-card">' +
            '<div class="bk-goal-heading">阅读目标</div>' +
            '<div class="bk-goal-desc">坚持每天阅读，提升你的数据，以激励你读完更多图书。</div>' +
            '<div class="bk-arc-box">' +
              '<svg class="bk-arc-svg" viewBox="0 0 260 150">' +
                '<path class="bk-arc-track" d="M 22 130 A 108 108 0 0 1 238 130" fill="none" stroke-width="10" stroke-linecap="round"></path>' +
                '<path class="bk-arc-fill" id="bkHomeArcFill" d="M 22 130 A 108 108 0 0 1 238 130" fill="none" stroke-width="10" stroke-linecap="round" stroke-dasharray="339.292" stroke-dashoffset="339.292" style="opacity:0;"></path>' +
              '</svg>' +
              '<div class="bk-arc-inner">' +
                '<div class="bk-arc-label">今日阅读进度</div>' +
                '<div class="bk-arc-time" id="bkHomeTime">0:00</div>' +
                '<div class="bk-arc-target-btn bk-pressable" id="bkOpenGoalModal">' +
                  '<span id="bkHomeTargetText">(目标 60 分钟)</span>' +
                  '<svg viewBox="0 0 24 24"><polyline points="9 18 15 12 9 6"></polyline></svg>' +
                '</div>' +
              '</div>' +
            '</div>' +
            '<div class="bk-primary-btn bk-pressable" id="bkContinueBtn">' +
              '<div class="bk-continue-main">继续阅读</div>' +
              '<div class="bk-continue-sub" id="bkContinueTitle">小王子</div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="bk-panel" id="bkPanelLibrary">' +
          '<div class="bk-lib-list" id="bkLibList"></div>' +
        '</div>' +

        '<div class="bk-panel" id="bkPanelStats">' +
          '<div class="bk-stats-stack" id="bkStatsContent"></div>' +
        '</div>' +

        '<div class="bk-panel" id="bkPanelNotes">' +
          '<div class="bk-notes-filters" id="bkNotesFilters"></div>' +
          '<div class="bk-notes-list" id="bkNotesList"></div>' +
        '</div>' +
      '</div>' +

      '<div class="bk-bottom-bar" id="bkBottomBar">' +
        '<div class="bk-tab-indicator" id="bkTabIndicator"></div>' +
        '<div class="bk-tab active" data-bk-tab="home">主页</div>' +
        '<div class="bk-tab" data-bk-tab="library">书库</div>' +
        '<div class="bk-tab" data-bk-tab="stats">统计</div>' +
        '<div class="bk-tab" data-bk-tab="notes">笔记</div>' +
      '</div>' +

      '<div class="bk-goal-modal" id="bkGoalModal">' +
        '<div class="bk-goal-modal-top">' +
          '<div class="bk-close-circle bk-icon-btn" id="bkCloseGoalModal">' +
            '<svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>' +
          '</div>' +
        '</div>' +
        '<div class="bk-goal-modal-body">' +
          '<div class="bk-arc-box">' +
            '<svg class="bk-arc-svg" viewBox="0 0 260 150">' +
              '<path class="bk-arc-track" d="M 22 130 A 108 108 0 0 1 238 130" fill="none" stroke-width="10" stroke-linecap="round"></path>' +
              '<path class="bk-arc-fill" id="bkModalArcFill" d="M 22 130 A 108 108 0 0 1 238 130" fill="none" stroke-width="10" stroke-linecap="round" stroke-dasharray="339.292" stroke-dashoffset="339.292" style="opacity:0;"></path>' +
            '</svg>' +
            '<div class="bk-arc-inner">' +
              '<div class="bk-arc-time" id="bkModalTime">0:00</div>' +
              '<div class="bk-arc-target-btn" style="cursor:default;"><span id="bkModalTargetText">(目标 60 分钟)</span></div>' +
            '</div>' +
          '</div>' +
          '<div class="bk-goal-divider"></div>' +
          '<div class="bk-modal-stat-title">今日阅读进度</div>' +
          '<div class="bk-modal-stat-remain" id="bkModalRemainText">还需 60 分钟</div>' +
          '<div class="bk-modal-stat-sub" id="bkModalSubText">你正朝着每日目标奋进</div>' +
        '</div>' +
        '<div class="bk-goal-modal-actions">' +
          '<div class="bk-primary-btn bk-share-btn bk-pressable" id="bkShareBtn">分享</div>' +
          '<div class="bk-adjust-btn bk-pressable" id="bkOpenAdjustModal">调整目标</div>' +
        '</div>' +
      '</div>' +

      '<div class="bk-center-modal" id="bkAdjustModal">' +
        '<div class="bk-dialog">' +
          '<div class="bk-dialog-close bk-icon-btn" id="bkCloseAdjustModal">' +
            '<svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>' +
          '</div>' +
          '<div class="bk-dialog-title">设定每日阅读目标</div>' +
          '<div class="bk-stepper">' +
            '<div class="bk-step-btn bk-icon-btn" id="bkStepMinus">' +
              '<svg viewBox="0 0 24 24"><line x1="5" y1="12" x2="19" y2="12"></line></svg>' +
            '</div>' +
            '<div class="bk-step-val" id="bkStepVal">60 分钟</div>' +
            '<div class="bk-step-btn bk-icon-btn" id="bkStepPlus">' +
              '<svg viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>' +
            '</div>' +
          '</div>' +
          '<div class="bk-presets" id="bkPresets">' +
            '<div class="bk-preset-chip bk-pressable" data-min="15">15分钟</div>' +
            '<div class="bk-preset-chip bk-pressable" data-min="30">30分钟</div>' +
            '<div class="bk-preset-chip bk-pressable" data-min="45">45分钟</div>' +
            '<div class="bk-preset-chip bk-pressable" data-min="60">60分钟</div>' +
            '<div class="bk-preset-chip bk-pressable" data-min="90">90分钟</div>' +
            '<div class="bk-preset-chip bk-pressable" data-min="120">120分钟</div>' +
          '</div>' +
          '<div class="bk-primary-btn bk-save-btn bk-pressable" id="bkSaveGoalBtn">保存目标</div>' +
        '</div>' +
      '</div>' +

      '<div class="bk-center-modal" id="bkBookMenuModal">' +
        '<div class="bk-dialog">' +
          '<div class="bk-dialog-close bk-icon-btn" id="bkCloseBookMenu">' +
            '<svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>' +
          '</div>' +
          '<div class="bk-dialog-title" id="bkMenuBookTitle">图书操作</div>' +
          '<div class="bk-menu-list">' +
            '<div class="bk-menu-btn bk-pressable" id="bkMenuSetCurrent">设为当前在读</div>' +
            '<div class="bk-menu-btn bk-pressable" id="bkMenuEditInfo">编辑书名与作者</div>' +
            '<div class="bk-menu-btn bk-pressable" id="bkMenuEditCover">更换书封图片</div>' +
            '<div class="bk-menu-btn bk-pressable" id="bkMenuImportTxt">导入 TXT 替换正文</div>' +
            '<div class="bk-menu-btn is-danger bk-pressable" id="bkMenuDeleteBook">删除图书</div>' +
          '</div>' +
        '</div>' +
      '</div>' +

      '<div class="bk-center-modal bk-input-modal" id="bkEditBookModal">' +
        '<div class="bk-dialog">' +
          '<div class="bk-dialog-close bk-icon-btn" id="bkCloseEditBook">' +
            '<svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>' +
          '</div>' +
          '<div class="bk-dialog-title">编辑图书信息</div>' +
          '<div class="bk-form">' +
            '<div><label class="bk-field-label">书名</label><input class="bk-input" id="bkEditTitleInput" type="text" placeholder="输入书名" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"></div>' +
            '<div><label class="bk-field-label">作者</label><input class="bk-input" id="bkEditAuthorInput" type="text" placeholder="输入作者" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"></div>' +
          '</div>' +
          '<div class="bk-primary-btn bk-save-btn bk-pressable" id="bkSaveEditBookBtn">保存修改</div>' +
        '</div>' +
      '</div>' +

      '<div class="bk-center-modal bk-input-modal" id="bkNoteModal">' +
        '<div class="bk-dialog">' +
          '<div class="bk-dialog-close bk-icon-btn" id="bkCloseNoteModal">' +
            '<svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>' +
          '</div>' +
          '<div class="bk-dialog-title" id="bkNoteModalTitle">记一笔</div>' +
          '<div class="bk-form">' +
            '<div><label class="bk-field-label">所属图书</label><select class="bk-select" id="bkNoteBookSelect"></select></div>' +
            '<div id="bkNoteCustomBookWrap" style="display:none;"><input class="bk-input" id="bkNoteCustomBookInput" type="text" placeholder="输入自定义书名" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"></div>' +
            '<div><label class="bk-field-label">原文摘录（选填）</label><textarea class="bk-textarea" id="bkNoteQuoteInput" rows="2" placeholder="摘录一句喜欢的原文…" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"></textarea></div>' +
            '<div><label class="bk-field-label">我的想法</label><textarea class="bk-textarea" id="bkNoteThoughtInput" rows="3" placeholder="写下此刻的感受或批注…" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"></textarea></div>' +
          '</div>' +
          '<div class="bk-primary-btn bk-save-btn bk-pressable" id="bkSaveNoteBtn">保存笔记</div>' +
        '</div>' +
      '</div>' +

      '<div class="bk-center-modal" id="bkNoteMenuModal">' +
        '<div class="bk-dialog">' +
          '<div class="bk-dialog-close bk-icon-btn" id="bkCloseNoteMenu">' +
            '<svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>' +
          '</div>' +
          '<div class="bk-dialog-title">笔记操作</div>' +
          '<div class="bk-menu-list">' +
            '<div class="bk-menu-btn bk-pressable" id="bkNoteMenuEdit">编辑笔记</div>' +
            '<div class="bk-menu-btn bk-pressable" id="bkNoteMenuShare">分享书摘</div>' +
            '<div class="bk-menu-btn is-danger bk-pressable" id="bkNoteMenuDelete">删除笔记</div>' +
          '</div>' +
        '</div>' +
      '</div>' +

      '<div class="bk-toast" id="bkToast"></div>' +
      '<input type="file" id="bkInputCover" accept="image/*" style="display:none;">' +
      '<input type="file" id="bkInputTxt" accept=".txt,text/plain" style="display:none;">' +
    '</div>';

  var shellEl = document.getElementById('bkShell');
  bindPress(shellEl);

  // 键盘适配：visualViewport 监听并切换 .bk-kb-open
  if (window.visualViewport) {
    var syncKb = function () {
      var diff = window.innerHeight - window.visualViewport.height;
      shellEl.classList.toggle('bk-kb-open', diff > 120);
    };
    window.visualViewport.addEventListener('resize', syncKb);
  }

  var toastTimer = null;
  function showToast(msg) {
    var el = document.getElementById('bkToast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove('show');
    }, 1800);
  }

  function shareTextNative(title, text, fallbackMsg) {
    if (navigator.share) {
      navigator.share({ title: title, text: text }).catch(function () {});
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        showToast(fallbackMsg || '已复制');
      }).catch(function () {
        showToast(text);
      });
    } else {
      showToast(text);
    }
  }

  function buildCoverHtml(book) {
    var url = customCoverMap[book.id] || book.cover || '';
    var imgTag = url
      ? '<img class="bk-cover-img" src="' + escapeHtml(url) + '" alt="" loading="lazy">'
      : '';
    return (
      '<div class="bk-cover-3d">' +
        imgTag +
        '<div class="bk-cover-fallback">' +
          '<div class="bk-fb-title">' + escapeHtml(book.title) + '</div>' +
          '<div class="bk-fb-author">' + escapeHtml(book.author || '本地图书') + '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function bindCoverImages(container) {
    container.querySelectorAll('.bk-cover-img').forEach(function (img) {
      function checkLoaded() {
        var box = img.closest('.bk-cover-3d');
        if (!box) return;
        box.classList.toggle('has-cover', img.naturalWidth > 10 && img.naturalHeight > 10);
      }
      if (img.complete) checkLoaded();
      else {
        img.addEventListener('load', checkLoaded);
        img.addEventListener('error', function () {
          var box = img.closest('.bk-cover-3d');
          if (box) box.classList.remove('has-cover');
        });
      }
    });
  }

  function openBookInReader(bookId, jumpMeta) {
    var book = getBookById(bookId);
    if (!book) {
      showToast('书库中暂无图书');
      return;
    }
    setRecentTop(book.id);
    renderShelfAndGoal(false);
    renderLibrary();
    if (window.PhoneBooksReader && typeof window.PhoneBooksReader.open === 'function') {
      window.PhoneBooksReader.open(book, jumpMeta || null);
    } else {
      showToast('请先添加 books-reader.js 以开启阅读器');
    }
  }

  function renderShelfAndGoal(animateFlip) {
    var shelfEl = document.getElementById('bkShelfRow');
    var oldRects = {};
    if (animateFlip) {
      shelfEl.querySelectorAll('[data-shelf-book]').forEach(function (el) {
        oldRects[el.getAttribute('data-shelf-book')] = el.getBoundingClientRect();
      });
    }

    var books = getBooks();
    var recentIds = getRecentIds(books);
    var five = recentIds.slice(0, 5).map(function (id) {
      return books.find(function (b) { return b.id === id; });
    }).filter(Boolean);

    if (!five.length) {
      shelfEl.innerHTML = '<div class="bk-shelf-empty">书架空空的，去「书库」导入一本 TXT 吧</div>';
    } else {
      var ordered = [];
      if (five.length >= 5) {
        ordered = [
          { book: five[3], size: 'is-xs' },
          { book: five[1], size: 'is-md' },
          { book: five[0], size: 'is-lg' },
          { book: five[2], size: 'is-md' },
          { book: five[4], size: 'is-xs' }
        ];
      } else {
        five.forEach(function (b, idx) {
          ordered.push({ book: b, size: idx === 0 ? 'is-lg' : 'is-md' });
        });
      }

      shelfEl.innerHTML = ordered.map(function (item) {
        return (
          '<div class="bk-book-slot ' + item.size + '" data-shelf-book="' + item.book.id + '">' +
            buildCoverHtml(item.book) +
          '</div>'
        );
      }).join('');
      bindCoverImages(shelfEl);

      if (animateFlip) {
        var slots = shelfEl.querySelectorAll('[data-shelf-book]');
        slots.forEach(function (el) {
          var bid = el.getAttribute('data-shelf-book');
          var oldR = oldRects[bid];
          if (!oldR) return;
          var newR = el.getBoundingClientRect();
          if (!newR.width || !newR.height) return;
          var dx = (oldR.left + oldR.width / 2) - (newR.left + newR.width / 2);
          var dy = oldR.bottom - newR.bottom;
          var scale = oldR.width / newR.width;
          el.style.transition = 'none';
          el.style.transform = 'translate3d(' + dx + 'px, ' + dy + 'px, 0) scale(' + scale + ')';
        });
        void shelfEl.offsetWidth;
        slots.forEach(function (el) {
          el.style.transition = 'transform 0.36s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.36s ease';
          el.style.transform = '';
        });
      }
    }

    var topBook = five[0] || books[0];
    var titleEl = document.getElementById('bkContinueTitle');
    titleEl.style.opacity = '0';
    setTimeout(function () {
      titleEl.textContent = topBook ? topBook.title : '暂无图书';
      titleEl.style.opacity = '1';
    }, animateFlip ? 100 : 0);

    var goal = getGoalMinutes();
    var today = getTodayMinutes();
    var remain = Math.max(0, goal - today);
    var pct = Math.min(1, today / goal);
    var offset = ARC_LEN * (1 - pct);

    var timeStr = formatDuration(today);
    document.getElementById('bkHomeTime').textContent = timeStr;
    document.getElementById('bkHomeTargetText').textContent = '(目标 ' + goal + ' 分钟)';
    document.getElementById('bkModalTime').textContent = timeStr;
    document.getElementById('bkModalTargetText').textContent = '(目标 ' + goal + ' 分钟)';
    document.getElementById('bkModalRemainText').textContent = remain > 0 ? ('还需 ' + remain + ' 分钟') : '今日目标已完成';
    document.getElementById('bkModalSubText').textContent = remain > 0 ? '你正朝着每日目标奋进' : '已达成今日阅读计划';

    ['bkHomeArcFill', 'bkModalArcFill'].forEach(function (id) {
      var arc = document.getElementById(id);
      if (!arc) return;
      arc.style.strokeDashoffset = String(offset);
      arc.style.opacity = today > 0 ? '1' : '0';
    });
  }

  function renderLibrary() {
    var books = getBooks();
    var recent = getRecentIds(books);
    var currentId = recent[0];
    var listEl = document.getElementById('bkLibList');

    if (!books.length) {
      listEl.innerHTML =
        '<div class="bk-notes-empty">' +
          '<div class="bk-notes-title">书库为空</div>' +
          '<div class="bk-notes-sub">点击右上角「导入」添加本地 TXT 电子书</div>' +
        '</div>';
      return;
    }

    listEl.innerHTML = books.map(function (b) {
      var isCurrent = b.id === currentId;
      var pct = Math.max(0, Math.min(100, parseInt(b.progress || 0, 10) || 0));
      return (
        '<div class="bk-lib-card bk-pressable" data-lib-book="' + b.id + '">' +
          '<div class="bk-lib-thumb">' + buildCoverHtml(b) + '</div>' +
          '<div class="bk-lib-info">' +
            '<div class="bk-lib-top">' +
              '<div class="bk-lib-title-row">' +
                '<div class="bk-lib-name">' + escapeHtml(b.title) + '</div>' +
                (isCurrent ? '<span class="bk-lib-badge">在读</span>' : '') +
              '</div>' +
              '<div class="bk-lib-author">' + escapeHtml(b.author || '本地导入') + '</div>' +
            '</div>' +
            '<div class="bk-lib-bottom">' +
              '<div class="bk-lib-progress">' +
                '<div class="bk-lib-bar"><div class="bk-lib-bar-fill" style="width:' + pct + '%;"></div></div>' +
                '<span class="bk-lib-pct">' + pct + '%</span>' +
              '</div>' +
              '<div class="bk-lib-more bk-icon-btn" data-more-book="' + b.id + '" title="更多">' +
                '<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="2"></circle><circle cx="12" cy="12" r="2"></circle><circle cx="19" cy="12" r="2"></circle></svg>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }).join('');
    bindCoverImages(listEl);
  }

  function renderStats() {
    var books = getBooks();
    var goal = getGoalMinutes();
    var hist = getHistoryMap();
    var today = new Date();
    var todayKey = dateKey(today);
    hist[todayKey] = getTodayMinutes();

    var totalMins = 0;
    Object.keys(hist).forEach(function (k) {
      if (typeof hist[k] === 'number' && hist[k] > 0) totalMins += hist[k];
    });

    var streak = 0;
    var cursor = new Date(today);
    while (true) {
      if ((hist[dateKey(cursor)] || 0) > 0) {
        streak++;
        cursor.setDate(cursor.getDate() - 1);
      } else break;
    }

    var dayOfWeek = today.getDay();
    var mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    var weekLabels = ['一', '二', '三', '四', '五', '六', '日'];
    var weekDays = [];
    var weekTotal = 0;
    var maxVal = goal;

    for (var i = 0; i < 7; i++) {
      var d = new Date(today);
      d.setDate(today.getDate() + mondayOffset + i);
      var dk = dateKey(d);
      var mins = hist[dk] || 0;
      weekTotal += mins;
      if (mins > maxVal) maxVal = mins;
      weekDays.push({ label: weekLabels[i], mins: mins, isToday: dk === todayKey });
    }

    var goalLineBottom = Math.round((goal / maxVal) * 100);
    var todayPct = Math.min(100, Math.round((getTodayMinutes() / goal) * 100));
    var avgWeek = Math.round(weekTotal / 7);

    var barsHtml = weekDays.map(function (wd) {
      var hPct = wd.mins > 0 ? Math.max(6, Math.round((wd.mins / maxVal) * 100)) : 4;
      var cls = 'bk-bar-col' + (wd.isToday ? ' is-today' : '') + (wd.mins > 0 ? ' has-val' : '');
      return (
        '<div class="' + cls + '">' +
          '<div class="bk-bar-track"><div class="bk-bar-fill" style="height:' + hPct + '%;"></div></div>' +
          '<div class="bk-bar-day">' + wd.label + '</div>' +
        '</div>'
      );
    }).join('');

    document.getElementById('bkStatsContent').innerHTML =
      '<div class="bk-stats-pair">' +
        '<div class="bk-stat-kpi">' +
          '<div class="bk-stat-kpi-label">连续阅读</div>' +
          '<div class="bk-stat-kpi-val">' + streak + ' 天</div>' +
          '<div class="bk-stat-kpi-sub">每日坚持打卡</div>' +
        '</div>' +
        '<div class="bk-stat-kpi">' +
          '<div class="bk-stat-kpi-label">累计阅读</div>' +
          '<div class="bk-stat-kpi-val">' + formatTotalHours(totalMins) + '</div>' +
          '<div class="bk-stat-kpi-sub">书库共 ' + books.length + ' 本</div>' +
        '</div>' +
      '</div>' +
      '<div class="bk-chart-card">' +
        '<div class="bk-chart-head">' +
          '<div class="bk-chart-title">本周阅读</div>' +
          '<div class="bk-chart-pill">共 ' + weekTotal + ' 分钟</div>' +
        '</div>' +
        '<div class="bk-chart-area">' +
          '<div class="bk-chart-goal-line" style="bottom:' + goalLineBottom + '%;">' +
            '<span class="bk-chart-goal-tag">目标 ' + goal + 'm</span>' +
          '</div>' +
          barsHtml +
        '</div>' +
      '</div>' +
      '<div class="bk-habit-card">' +
        '<div class="bk-habit-row"><div class="bk-habit-label">今日目标达成</div><div class="bk-habit-val">' + todayPct + '%</div></div>' +
        '<div class="bk-habit-row"><div class="bk-habit-label">本周日均阅读</div><div class="bk-habit-val">' + avgWeek + ' 分钟</div></div>' +
        '<div class="bk-habit-row bk-pressable" id="bkStatsGoalRow" style="cursor:pointer;">' +
          '<div class="bk-habit-label">每日阅读目标</div>' +
          '<div class="bk-habit-val"><span>' + goal + ' 分钟</span><svg viewBox="0 0 24 24"><polyline points="9 18 15 12 9 6"></polyline></svg></div>' +
        '</div>' +
      '</div>';

    var goalRow = document.getElementById('bkStatsGoalRow');
    if (goalRow) {
      goalRow.addEventListener('click', function () {
        document.getElementById('bkOpenAdjustModal').click();
      });
    }
  }

  function renderNotes() {
    var notes = getNotes();
    var filtersEl = document.getElementById('bkNotesFilters');
    var listEl = document.getElementById('bkNotesList');

    var bookNames = [];
    notes.forEach(function (n) {
      var name = n.bookTitle || '未归类';
      if (bookNames.indexOf(name) === -1) bookNames.push(name);
    });
    if (noteFilterBook !== 'all' && bookNames.indexOf(noteFilterBook) === -1) {
      noteFilterBook = 'all';
    }

    if (bookNames.length) {
      var chips = ['<div class="bk-filter-chip bk-pressable' + (noteFilterBook === 'all' ? ' active' : '') + '" data-note-filter="all">全部 (' + notes.length + ')</div>'];
      bookNames.forEach(function (name) {
        chips.push('<div class="bk-filter-chip bk-pressable' + (noteFilterBook === name ? ' active' : '') + '" data-note-filter="' + escapeHtml(name) + '">' + escapeHtml(name) + '</div>');
      });
      filtersEl.innerHTML = chips.join('');
      filtersEl.style.display = 'flex';
    } else {
      filtersEl.innerHTML = '';
      filtersEl.style.display = 'none';
    }

    var visible = notes.filter(function (n) {
      return noteFilterBook === 'all' || (n.bookTitle || '未归类') === noteFilterBook;
    });

    if (!visible.length) {
      listEl.innerHTML =
        '<div class="bk-notes-empty">' +
          '<div class="bk-notes-icon"><svg viewBox="0 0 24 24"><path d="M12 20h9"></path><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"></path></svg></div>' +
          '<div class="bk-notes-title">读书笔记</div>' +
          '<div class="bk-notes-sub">随时记录书摘与想法，阅读器里的划线也会自动汇总到这里</div>' +
          '<div class="bk-empty-cta bk-pressable" id="bkEmptyAddNoteBtn">记第一笔</div>' +
        '</div>';
      var cta = document.getElementById('bkEmptyAddNoteBtn');
      if (cta) cta.addEventListener('click', function () { openNoteModal(); });
      return;
    }

    listEl.innerHTML = visible.map(function (n) {
      return (
        '<div class="bk-note-card bk-pressable" data-note-id="' + n.id + '">' +
          '<div class="bk-note-head">' +
            '<div class="bk-note-meta">' +
              '<span class="bk-note-book-tag">' + escapeHtml(n.bookTitle || '未归类') + '</span>' +
              '<span class="bk-note-date">' + formatNoteDate(n.createdAt) + '</span>' +
            '</div>' +
            '<div class="bk-note-more bk-icon-btn" data-more-note="' + n.id + '">' +
              '<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="2"></circle><circle cx="12" cy="12" r="2"></circle><circle cx="19" cy="12" r="2"></circle></svg>' +
            '</div>' +
          '</div>' +
          (n.quote ? '<div class="bk-note-quote">' + escapeHtml(n.quote) + '</div>' : '') +
          (n.thought ? '<div class="bk-note-thought">' + escapeHtml(n.thought) + '</div>' : '') +
        '</div>'
      );
    }).join('');
  }

  // 打开新建/编辑笔记弹窗（支持阅读器传参）
  var noteModal = document.getElementById('bkNoteModal');
  var noteBookSelect = document.getElementById('bkNoteBookSelect');
  var noteCustomWrap = document.getElementById('bkNoteCustomBookWrap');
  var noteCustomInput = document.getElementById('bkNoteCustomBookInput');
  var noteQuoteInput = document.getElementById('bkNoteQuoteInput');
  var noteThoughtInput = document.getElementById('bkNoteThoughtInput');

  function openNoteModal(opts) {
    opts = opts || {};
    editingNoteId = opts.editId || '';
    pendingNoteMeta = opts.jumpMeta || null;
    document.getElementById('bkNoteModalTitle').textContent = editingNoteId ? '编辑笔记' : '记一笔';

    var books = getBooks();
    var optionsHtml = books.map(function (b) {
      return '<option value="' + escapeHtml(b.id) + '">' + escapeHtml(b.title) + '</option>';
    }).join('') + '<option value="__custom__">自定义书名…</option>';
    noteBookSelect.innerHTML = optionsHtml;

    var targetBookId = opts.bookId || '';
    var hasInList = targetBookId && books.some(function (b) { return b.id === targetBookId; });
    if (hasInList) {
      noteBookSelect.value = targetBookId;
      noteCustomWrap.style.display = 'none';
      noteCustomInput.value = '';
    } else if (opts.bookTitle) {
      noteBookSelect.value = '__custom__';
      noteCustomWrap.style.display = 'block';
      noteCustomInput.value = opts.bookTitle;
    } else if (books.length) {
      noteBookSelect.value = getRecentIds(books)[0] || books[0].id;
      noteCustomWrap.style.display = 'none';
      noteCustomInput.value = '';
    } else {
      noteBookSelect.value = '__custom__';
      noteCustomWrap.style.display = 'block';
      noteCustomInput.value = '';
    }

    noteQuoteInput.value = opts.quote || '';
    noteThoughtInput.value = opts.thought || '';
    noteModal.classList.add('open');
  }

  noteBookSelect.addEventListener('change', function () {
    noteCustomWrap.style.display = this.value === '__custom__' ? 'block' : 'none';
  });

  document.getElementById('bkCloseNoteModal').addEventListener('click', function () {
    noteModal.classList.remove('open');
  });

  document.getElementById('bkSaveNoteBtn').addEventListener('click', function () {
    var quote = (noteQuoteInput.value || '').trim();
    var thought = (noteThoughtInput.value || '').trim();
    if (!quote && !thought) {
      showToast('原文摘录或想法至少写一项哦');
      return;
    }
    var selVal = noteBookSelect.value;
    var bookId = '';
    var bookTitle = '';
    if (selVal === '__custom__') {
      bookTitle = (noteCustomInput.value || '').trim() || '随手书摘';
    } else {
      var b = getBookById(selVal);
      bookId = b ? b.id : '';
      bookTitle = b ? b.title : '随手书摘';
    }

    var notes = getNotes();
    if (editingNoteId) {
      notes.forEach(function (n) {
        if (n.id === editingNoteId) {
          n.bookId = bookId;
          n.bookTitle = bookTitle;
          n.quote = quote;
          n.thought = thought;
        }
      });
      showToast('笔记已更新');
    } else {
      notes.unshift({
        id: 'bkn_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
        bookId: bookId,
        bookTitle: bookTitle,
        quote: quote,
        thought: thought,
        jumpMeta: pendingNoteMeta || null,
        createdAt: Date.now()
      });
      showToast('已保存到笔记');
    }
    saveNotes(notes);
    noteModal.classList.remove('open');
    renderNotes();
  });

  // 顶部右侧胶囊按钮（书库=导入 / 笔记=记一笔）
  var topActionBtn = document.getElementById('bkTopActionBtn');
  var topActionLabel = document.getElementById('bkTopActionLabel');

  function syncTopAction(tab) {
    if (tab === 'library') {
      topActionLabel.textContent = '导入';
      topActionBtn.classList.add('show');
    } else if (tab === 'notes') {
      topActionLabel.textContent = '记一笔';
      topActionBtn.classList.add('show');
    } else {
      topActionBtn.classList.remove('show');
    }
  }

  topActionBtn.addEventListener('click', function () {
    if (activeTab === 'library') {
      txtReplaceBookId = '';
      document.getElementById('bkInputTxt').click();
    } else if (activeTab === 'notes') {
      openNoteModal();
    }
  });

  // 底栏 4 Tab 切换
  var indicator = document.getElementById('bkTabIndicator');
  var headerTitle = document.getElementById('bkHeaderTitle');
  var panelMap = { home: 'bkPanelHome', library: 'bkPanelLibrary', stats: 'bkPanelStats', notes: 'bkPanelNotes' };

  root.querySelectorAll('.bk-tab').forEach(function (tab) {
    tab.addEventListener('click', function () {
      var target = tab.getAttribute('data-bk-tab');
      activeTab = target;
      var idx = TAB_INDEX[target] || 0;
      root.querySelectorAll('.bk-tab').forEach(function (t) { t.classList.remove('active'); });
      tab.classList.add('active');
      indicator.style.transform = 'translateX(' + (idx * 100) + '%)';
      headerTitle.textContent = TAB_TITLES[target] || '主页';
      syncTopAction(target);
      Object.keys(panelMap).forEach(function (k) {
        document.getElementById(panelMap[k]).classList.toggle('active', k === target);
      });
      document.getElementById('bkBody').scrollTop = 0;
      if (target === 'stats') renderStats();
      if (target === 'library') renderLibrary();
      if (target === 'notes') renderNotes();
    });
  });

  // 书架左右滑切书
  var shelfWrap = document.getElementById('bkShelfWrap');
  var touchStartX = 0;
  var touchStartY = 0;
  shelfWrap.addEventListener('touchstart', function (e) {
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
  }, { passive: true });
  shelfWrap.addEventListener('touchend', function (e) {
    var dx = e.changedTouches[0].clientX - touchStartX;
    var dy = e.changedTouches[0].clientY - touchStartY;
    if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy)) {
      rotateShelf(dx > 0 ? 1 : -1);
      renderShelfAndGoal(true);
      renderLibrary();
    }
  }, { passive: true });

  // 统一点击代理
  var bookMenuModal = document.getElementById('bkBookMenuModal');
  var editBookModal = document.getElementById('bkEditBookModal');
  var noteMenuModal = document.getElementById('bkNoteMenuModal');

  root.addEventListener('click', function (e) {
    var filterChip = e.target.closest('[data-note-filter]');
    if (filterChip) {
      noteFilterBook = filterChip.getAttribute('data-note-filter');
      renderNotes();
      return;
    }

    var moreNote = e.target.closest('[data-more-note]');
    if (moreNote) {
      e.stopPropagation();
      activeNoteId = moreNote.getAttribute('data-more-note');
      noteMenuModal.classList.add('open');
      return;
    }

    var noteCard = e.target.closest('[data-note-id]');
    if (noteCard) {
      var nid = noteCard.getAttribute('data-note-id');
      var note = getNotes().find(function (x) { return x.id === nid; });
      if (note && note.bookId && getBookById(note.bookId)) {
        openBookInReader(note.bookId, note.jumpMeta || null);
      } else if (note) {
        openNoteModal({ editId: note.id, bookId: note.bookId, bookTitle: note.bookTitle, quote: note.quote, thought: note.thought, jumpMeta: note.jumpMeta });
      }
      return;
    }

    var moreBook = e.target.closest('[data-more-book]');
    if (moreBook) {
      e.stopPropagation();
      activeActionBookId = moreBook.getAttribute('data-more-book');
      var mb = getBookById(activeActionBookId);
      document.getElementById('bkMenuBookTitle').textContent = mb ? ('《' + mb.title + '》') : '图书操作';
      bookMenuModal.classList.add('open');
      return;
    }

    var shelfBook = e.target.closest('[data-shelf-book]');
    if (shelfBook) {
      var sid = shelfBook.getAttribute('data-shelf-book');
      var currentTop = getRecentIds(getBooks())[0];
      if (sid === currentTop) {
        openBookInReader(sid);
        return;
      }
      setRecentTop(sid);
      renderShelfAndGoal(true);
      renderLibrary();
      return;
    }

    var libBook = e.target.closest('[data-lib-book]');
    if (libBook) {
      openBookInReader(libBook.getAttribute('data-lib-book'));
    }
  });

  // 图书菜单操作
  document.getElementById('bkCloseBookMenu').addEventListener('click', function () { bookMenuModal.classList.remove('open'); });
  document.getElementById('bkMenuSetCurrent').addEventListener('click', function () {
    if (!activeActionBookId) return;
    setRecentTop(activeActionBookId);
    bookMenuModal.classList.remove('open');
    renderShelfAndGoal(false);
    renderLibrary();
    showToast('已设为当前在读');
  });
  document.getElementById('bkMenuEditInfo').addEventListener('click', function () {
    var b = getBookById(activeActionBookId);
    if (!b) return;
    bookMenuModal.classList.remove('open');
    document.getElementById('bkEditTitleInput').value = b.title || '';
    document.getElementById('bkEditAuthorInput').value = b.author || '';
    editBookModal.classList.add('open');
  });
  document.getElementById('bkCloseEditBook').addEventListener('click', function () { editBookModal.classList.remove('open'); });
  document.getElementById('bkSaveEditBookBtn').addEventListener('click', function () {
    var nt = (document.getElementById('bkEditTitleInput').value || '').trim();
    var na = (document.getElementById('bkEditAuthorInput').value || '').trim();
    if (!nt) { showToast('书名不能为空'); return; }
    var books = getBooks();
    books.forEach(function (b) {
      if (b.id === activeActionBookId) {
        b.title = nt;
        b.author = na || '佚名';
      }
    });
    saveBooks(books);
    editBookModal.classList.remove('open');
    renderShelfAndGoal(false);
    renderLibrary();
    showToast('图书信息已更新');
  });
  document.getElementById('bkMenuEditCover').addEventListener('click', function () {
    bookMenuModal.classList.remove('open');
    document.getElementById('bkInputCover').click();
  });
  document.getElementById('bkMenuImportTxt').addEventListener('click', function () {
    bookMenuModal.classList.remove('open');
    txtReplaceBookId = activeActionBookId;
    document.getElementById('bkInputTxt').click();
  });
  document.getElementById('bkMenuDeleteBook').addEventListener('click', function () {
    var b = getBookById(activeActionBookId);
    if (!b) return;
    bookMenuModal.classList.remove('open');
    if (!confirm('确定删除《' + b.title + '》吗？读书笔记仍会保留。')) return;
    var books = getBooks().filter(function (x) { return x.id !== b.id; });
    saveBooks(books);
    delete customCoverMap[b.id];
    if (window.PhoneDB && PhoneDB.del) {
      PhoneDB.del('book_cover_' + b.id);
      PhoneDB.del('book_text_' + b.id);
    }
    renderShelfAndGoal(false);
    renderLibrary();
    renderStats();
    showToast('已删除《' + b.title + '》');
  });

  // 笔记菜单操作
  document.getElementById('bkCloseNoteMenu').addEventListener('click', function () { noteMenuModal.classList.remove('open'); });
  document.getElementById('bkNoteMenuEdit').addEventListener('click', function () {
    var n = getNotes().find(function (x) { return x.id === activeNoteId; });
    noteMenuModal.classList.remove('open');
    if (!n) return;
    openNoteModal({ editId: n.id, bookId: n.bookId, bookTitle: n.bookTitle, quote: n.quote, thought: n.thought, jumpMeta: n.jumpMeta });
  });
  document.getElementById('bkNoteMenuShare').addEventListener('click', function () {
    var n = getNotes().find(function (x) { return x.id === activeNoteId; });
    noteMenuModal.classList.remove('open');
    if (!n) return;
    var parts = [];
    if (n.quote) parts.push('「' + n.quote + '」');
    if (n.thought) parts.push(n.thought);
    parts.push('——《' + (n.bookTitle || '读书笔记') + '》');
    shareTextNative(n.bookTitle || '读书笔记', parts.join('\n'), '已复制书摘');
  });
  document.getElementById('bkNoteMenuDelete').addEventListener('click', function () {
    noteMenuModal.classList.remove('open');
    var notes = getNotes().filter(function (x) { return x.id !== activeNoteId; });
    saveNotes(notes);
    renderNotes();
    showToast('已删除笔记');
  });

  // 主页「继续阅读」
  document.getElementById('bkContinueBtn').addEventListener('click', function () {
    var books = getBooks();
    var topId = getRecentIds(books)[0] || (books[0] && books[0].id);
    openBookInReader(topId);
  });

  // 目标详情全屏弹窗 & 调整目标弹窗
  var goalModal = document.getElementById('bkGoalModal');
  document.getElementById('bkOpenGoalModal').addEventListener('click', function () {
    renderShelfAndGoal(false);
    goalModal.classList.add('open');
  });
  document.getElementById('bkCloseGoalModal').addEventListener('click', function () {
    goalModal.classList.remove('open');
  });
  document.getElementById('bkShareBtn').addEventListener('click', function () {
    var text = '今日阅读进度：' + getTodayMinutes() + ' / ' + getGoalMinutes() + ' 分钟';
    shareTextNative('今日阅读进度', text, '已复制阅读进度');
  });

  var adjustModal = document.getElementById('bkAdjustModal');
  function syncAdjustUI() {
    document.getElementById('bkStepVal').textContent = tempGoalMinutes + ' 分钟';
    document.querySelectorAll('#bkPresets .bk-preset-chip').forEach(function (chip) {
      chip.classList.toggle('active', parseInt(chip.getAttribute('data-min'), 10) === tempGoalMinutes);
    });
  }
  document.getElementById('bkOpenAdjustModal').addEventListener('click', function () {
    tempGoalMinutes = getGoalMinutes();
    syncAdjustUI();
    adjustModal.classList.add('open');
  });
  document.getElementById('bkCloseAdjustModal').addEventListener('click', function () { adjustModal.classList.remove('open'); });
  document.getElementById('bkStepMinus').addEventListener('click', function () { tempGoalMinutes = Math.max(5, tempGoalMinutes - 5); syncAdjustUI(); });
  document.getElementById('bkStepPlus').addEventListener('click', function () { tempGoalMinutes = Math.min(240, tempGoalMinutes + 5); syncAdjustUI(); });
  document.getElementById('bkPresets').addEventListener('click', function (e) {
    var chip = e.target.closest('.bk-preset-chip');
    if (!chip) return;
    tempGoalMinutes = parseInt(chip.getAttribute('data-min'), 10);
    syncAdjustUI();
  });
  document.getElementById('bkSaveGoalBtn').addEventListener('click', function () {
    localStorage.setItem('phone_books_goal_min', String(tempGoalMinutes));
    adjustModal.classList.remove('open');
    renderShelfAndGoal(false);
    renderStats();
    showToast('每日目标已设为 ' + tempGoalMinutes + ' 分钟');
  });

  // 自定义封面上传（Canvas 压缩后存 PhoneDB）
  document.getElementById('bkInputCover').addEventListener('change', function () {
    var file = this.files && this.files[0];
    if (!file || !activeActionBookId) return;
    var bid = activeActionBookId;
    compressCoverFile(file, function (url) {
      customCoverMap[bid] = url;
      PhoneDB.set('book_cover_' + bid, url);
      renderShelfAndGoal(false);
      renderLibrary();
      showToast('封面已更新');
    });
    this.value = '';
  });

  // 导入本地 TXT（支持自动识别 UTF-8 / GB18030，支持新建或替换正文）
  document.getElementById('bkInputTxt').addEventListener('change', function () {
    var file = this.files && this.files[0];
    if (!file) return;
    var replaceId = txtReplaceBookId;
    txtReplaceBookId = '';
    var reader = new FileReader();
    reader.onload = function () {
      var text = decodeTxtBuffer(reader.result);
      if (replaceId && getBookById(replaceId)) {
        PhoneDB.set('book_text_' + replaceId, text);
        showToast('已更新正文内容');
        return;
      }
      var id = 'bk_local_' + Date.now();
      var title = file.name.replace(/\.txt$/i, '');
      var books = getBooks();
      books.unshift({ id: id, title: title, author: '本地导入', cover: '', progress: 0 });
      saveBooks(books);
      PhoneDB.set('book_text_' + id, text);
      setRecentTop(id);
      renderShelfAndGoal(false);
      renderLibrary();
      renderStats();
      showToast('已导入《' + title + '》');
    };
    reader.readAsArrayBuffer(file);
    this.value = '';
  });

  // 暴露接口给 apps/books-reader.js
  window.PhoneBooks = {
    getBooks: getBooks,
    getBookById: getBookById,
    updateBookProgress: updateBookProgress,
    addReadingMinutes: addReadingMinutes,
    getNotes: getNotes,
    saveNotes: saveNotes,
    openNoteModal: openNoteModal,
    refreshAll: function () {
      renderShelfAndGoal(false);
      renderLibrary();
      renderStats();
      renderNotes();
    },
    showToast: showToast,
    bindPress: bindPress
  };

  function loadCustomCovers() {
    var books = getBooks();
    return Promise.all(books.map(function (b) {
      return PhoneDB.get('book_cover_' + b.id).then(function (url) {
        if (url) customCoverMap[b.id] = url;
      });
    }));
  }

  loadCustomCovers().then(function () {
    renderShelfAndGoal(false);
    renderLibrary();
    renderStats();
    renderNotes();
  });
})();