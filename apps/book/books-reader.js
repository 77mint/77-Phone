(function () {
  var shell = document.getElementById('bkShell');
  if (!shell || !window.PhoneBooks) return;

  var THEMES = {
    original: { label: '原始', isDark: false, lineHeight: 1.85, font: 'sans', bold: false },
    quiet:    { label: '安静', isDark: true,  lineHeight: 1.88, font: 'sans', bold: false },
    paper:    { label: '纸张', isDark: false, lineHeight: 1.88, font: 'serif', bold: false },
    bold:     { label: '易读', isDark: false, lineHeight: 1.9,  font: 'sans', bold: true },
    calm:     { label: '平静', isDark: false, lineHeight: 1.9,  font: 'serif', bold: false },
    focus:    { label: '专注', isDark: false, lineHeight: 2.02, font: 'sans', bold: false }
  };

  var FONT_STACKS = {
    sans:  'var(--app-font, -apple-system, BlinkMacSystemFont, "PingFang SC", "Helvetica Neue", sans-serif)',
    serif: '"Songti SC", "STSong", "Noto Serif SC", "Source Han Serif SC", Georgia, serif',
    kai:   '"Kaiti SC", "STKaiti", "BiauKai", "KaiTi", serif',
    round: '"Yuanti SC", "STYuanti", "PingFang SC", "Hiragino Maru Gothic ProN", sans-serif'
  };

  var DEFAULT_CFG = {
    theme: 'auto',
    lastLightTheme: 'original',
    fontDelta: 2,
    brightness: 100,
    fontFamily: 'auto',
    lineHeight: 0,
    marginX: 22,
    boldMode: 'auto',
    indent: true
  };

  var currentBook = null;
  var chapters = [];
  var chapIdx = 0;
  var selectedPIdx = -1;
  var readSeconds = 0;
  var timerId = null;

  /* =======================================================
     纯原生 ZIP 解压 + EPUB 解析（零外部 CDN 依赖）
     ======================================================= */
  function normalizePath(path) {
    var parts = String(path || '').replace(/\\/g, '/').split('/');
    var out = [];
    parts.forEach(function (p) {
      if (!p || p === '.') return;
      if (p === '..') out.pop();
      else out.push(p);
    });
    return out.join('/');
  }

  function resolvePath(baseDir, rel) {
    var clean = String(rel || '').split('#')[0].split('?')[0];
    try { clean = decodeURIComponent(clean); } catch (e) {}
    return normalizePath((baseDir ? baseDir + '/' : '') + clean);
  }

  function encodeFilePath(path) {
    return String(path || '').split('/').map(function (seg) {
      return encodeURIComponent(seg);
    }).join('/');
  }

  function indexZip(buffer) {
    var view = new DataView(buffer);
    var len = buffer.byteLength;
    var eocd = -1;
    var minOff = Math.max(0, len - 65557);
    for (var i = len - 22; i >= minOff; i--) {
      if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error('无效的 EPUB 压缩包');

    var total = view.getUint16(eocd + 10, true);
    var cdOffset = view.getUint32(eocd + 16, true);
    var dec = new TextDecoder('utf-8');
    var entries = {};
    var pos = cdOffset;

    for (var n = 0; n < total; n++) {
      if (pos + 46 > len || view.getUint32(pos, true) !== 0x02014b50) break;
      var method = view.getUint16(pos + 10, true);
      var compSize = view.getUint32(pos + 20, true);
      var nameLen = view.getUint16(pos + 28, true);
      var extraLen = view.getUint16(pos + 30, true);
      var commentLen = view.getUint16(pos + 32, true);
      var localOff = view.getUint32(pos + 42, true);
      var name = normalizePath(dec.decode(new Uint8Array(buffer, pos + 46, nameLen)));
      entries[name] = { method: method, compSize: compSize, localOff: localOff };
      pos += 46 + nameLen + extraLen + commentLen;
    }

    function readBytes(path) {
      var key = normalizePath(path);
      var ent = entries[key];
      if (!ent) {
        var lower = key.toLowerCase();
        var hit = Object.keys(entries).find(function (k) { return k.toLowerCase() === lower; });
        if (hit) ent = entries[hit];
      }
      if (!ent) return Promise.resolve(null);
      var lo = ent.localOff;
      if (view.getUint32(lo, true) !== 0x04034b50) return Promise.resolve(null);
      var lNameLen = view.getUint16(lo + 26, true);
      var lExtraLen = view.getUint16(lo + 28, true);
      var dataStart = lo + 30 + lNameLen + lExtraLen;
      var raw = new Uint8Array(buffer, dataStart, ent.compSize);

      if (ent.method === 0) return Promise.resolve(raw);
      if (ent.method === 8) {
        if (typeof DecompressionStream === 'undefined') {
          return Promise.reject(new Error('当前浏览器版本不支持原生 EPUB 解压'));
        }
        var stream = new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
        return new Response(stream).arrayBuffer().then(function (ab) { return new Uint8Array(ab); });
      }
      return Promise.reject(new Error('暂不支持该 EPUB 压缩方式'));
    }

    function readText(path) {
      return readBytes(path).then(function (u8) {
        return u8 ? new TextDecoder('utf-8').decode(u8) : '';
      });
    }

    return { entries: entries, readBytes: readBytes, readText: readText };
  }

  function extractChapterFromHtml(htmlStr, fallbackTitle) {
    var doc = new DOMParser().parseFromString(htmlStr || '', 'text/html');
    var headingEl = doc.querySelector('h1, h2, h3, title');
    var title = (headingEl && headingEl.textContent || '').replace(/\s+/g, ' ').trim();
    if (!title || title.length > 48) title = fallbackTitle;

    var paras = [];
    var body = doc.body || doc.documentElement;
    if (body) {
      var blocks = body.querySelectorAll('p, h1, h2, h3, h4, blockquote, li, div');
      blocks.forEach(function (el) {
        if (el.tagName === 'DIV' && el.querySelector('p, div, h1, h2, h3, h4, blockquote, li')) return;
        var t = (el.textContent || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
        if (t) paras.push(t);
      });
      if (!paras.length) {
        var raw = (body.textContent || '').trim();
        if (raw) {
          raw.split(/\n+/).forEach(function (line) {
            var s = line.trim();
            if (s) paras.push(s);
          });
        }
      }
    }
    return { title: title || fallbackTitle, paras: paras };
  }

  function parseEpubBuffer(buffer, fallbackTitle) {
    var zip = indexZip(buffer);
    return zip.readText('META-INF/encryption.xml').then(function (encXml) {
      if (encXml && /EncryptedData/i.test(encXml) && !/font/i.test(encXml)) {
        throw new Error('该 EPUB 带版权加密（DRM），暂无法解析');
      }
      return zip.readText('META-INF/container.xml');
    }).then(function (containerXml) {
      if (!containerXml) throw new Error('未找到 EPUB 目录结构');
      var cDoc = new DOMParser().parseFromString(containerXml, 'application/xml');
      var rootEl = cDoc.querySelector('rootfile');
      var opfPath = normalizePath(rootEl && rootEl.getAttribute('full-path') || '');
      if (!opfPath) throw new Error('EPUB 缺少 OPF 清单');
      var opfDir = opfPath.indexOf('/') !== -1 ? opfPath.slice(0, opfPath.lastIndexOf('/')) : '';

      return zip.readText(opfPath).then(function (opfXml) {
        if (!opfXml) throw new Error('无法读取 EPUB 元数据');
        var oDoc = new DOMParser().parseFromString(opfXml, 'application/xml');
        var titleEl = oDoc.querySelector('metadata title, title');
        var authorEl = oDoc.querySelector('metadata creator, creator');
        var bookTitle = (titleEl && titleEl.textContent || '').trim() || fallbackTitle;
        var bookAuthor = (authorEl && authorEl.textContent || '').trim() || 'EPUB 导入';

        var manifest = {};
        var coverId = '';
        var ncxId = '';
        var navHref = '';
        var metaCover = oDoc.querySelector('meta[name="cover"]');
        if (metaCover) coverId = metaCover.getAttribute('content') || '';

        oDoc.querySelectorAll('manifest item').forEach(function (it) {
          var id = it.getAttribute('id') || '';
          var href = it.getAttribute('href') || '';
          var mt = it.getAttribute('media-type') || '';
          var props = it.getAttribute('properties') || '';
          manifest[id] = { href: href, mediaType: mt, properties: props };
          if (props.indexOf('cover-image') !== -1) coverId = id;
          if (props.indexOf('nav') !== -1) navHref = href;
          if (mt === 'application/x-dtbncx+xml') ncxId = id;
        });

        if (!coverId) {
          var guess = Object.keys(manifest).find(function (k) {
            var m = manifest[k];
            return /^image\//i.test(m.mediaType) && /cover/i.test(k + ' ' + m.href);
          });
          if (guess) coverId = guess;
        }

        var spineItems = [];
        oDoc.querySelectorAll('spine itemref').forEach(function (ref) {
          var idref = ref.getAttribute('idref') || '';
          if (manifest[idref] && manifest[idref].href) {
            spineItems.push(resolvePath(opfDir, manifest[idref].href));
          }
        });

        var tocMap = {};
        var tocPromise = Promise.resolve();
        if (navHref) {
          var navPath = resolvePath(opfDir, navHref);
          var navDir = navPath.indexOf('/') !== -1 ? navPath.slice(0, navPath.lastIndexOf('/')) : '';
          tocPromise = zip.readText(navPath).then(function (navHtml) {
            if (!navHtml) return;
            var nd = new DOMParser().parseFromString(navHtml, 'text/html');
            nd.querySelectorAll('a[href]').forEach(function (a) {
              var hp = resolvePath(navDir, a.getAttribute('href'));
              var txt = (a.textContent || '').replace(/\s+/g, ' ').trim();
              if (hp && txt && !tocMap[hp]) tocMap[hp] = txt;
            });
          });
        } else if (ncxId && manifest[ncxId]) {
          var ncxPath = resolvePath(opfDir, manifest[ncxId].href);
          var ncxDir = ncxPath.indexOf('/') !== -1 ? ncxPath.slice(0, ncxPath.lastIndexOf('/')) : '';
          tocPromise = zip.readText(ncxPath).then(function (ncxXml) {
            if (!ncxXml) return;
            var xd = new DOMParser().parseFromString(ncxXml, 'application/xml');
            xd.querySelectorAll('navPoint').forEach(function (np) {
              var lbl = (np.querySelector('navLabel text') && np.querySelector('navLabel text').textContent || '').trim();
              var src = np.querySelector('content') && np.querySelector('content').getAttribute('src') || '';
              var hp = resolvePath(ncxDir, src);
              if (hp && lbl && !tocMap[hp]) tocMap[hp] = lbl;
            });
          });
        }

        var coverPromise = Promise.resolve('');
        if (coverId && manifest[coverId]) {
          var covPath = resolvePath(opfDir, manifest[coverId].href);
          var covMime = manifest[coverId].mediaType || 'image/jpeg';
          coverPromise = zip.readBytes(covPath).then(function (u8) {
            if (!u8 || !u8.length) return '';
            return new Promise(function (resolve) {
              var url = URL.createObjectURL(new Blob([u8], { type: covMime }));
              window.PhoneBooks.compressImageSource(url, function (dataUrl) {
                URL.revokeObjectURL(url);
                resolve(dataUrl || '');
              });
            });
          });
        }

        return Promise.all([tocPromise, coverPromise]).then(function (res) {
          var coverDataUrl = res[1] || '';
          return Promise.all(spineItems.map(function (sp, idx) {
            return zip.readText(sp).then(function (htmlStr) {
              var ch = extractChapterFromHtml(htmlStr, tocMap[sp] || ('第 ' + (idx + 1) + ' 章'));
              if (tocMap[sp]) ch.title = tocMap[sp];
              return ch;
            });
          })).then(function (list) {
            var valid = list.filter(function (c) { return c.paras && c.paras.length > 0; });
            if (!valid.length) throw new Error('未能提取到有效正文内容');
            return { title: bookTitle, author: bookAuthor, coverDataUrl: coverDataUrl, chapters: valid };
          });
        });
      });
    });
  }

  /* =======================================================
     阅读器配置、状态与渲染
     ======================================================= */
  function loadCfg() {
    try {
      var raw = JSON.parse(localStorage.getItem('phone_books_reader_cfg_v1') || 'null') || {};
      var cfg = Object.assign({}, DEFAULT_CFG, raw);
      if (cfg.theme === 'light') cfg.theme = 'original';
      if (cfg.theme === 'warm') cfg.theme = 'calm';
      if (cfg.theme === 'dark') cfg.theme = 'quiet';
      return cfg;
    } catch (e) {
      return Object.assign({}, DEFAULT_CFG);
    }
  }

  function saveCfg(cfg) { localStorage.setItem('phone_books_reader_cfg_v1', JSON.stringify(cfg)); }

  function isAppDark() {
    var dt = document.documentElement.getAttribute('data-theme');
    if (dt === 'dark') return true;
    if (dt === 'light') return false;
    return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  }

  function getResolvedTheme(cfg) {
    if (cfg.theme && THEMES[cfg.theme]) return cfg.theme;
    return isAppDark() ? 'quiet' : 'original';
  }

  function getPosMap() {
    try { return JSON.parse(localStorage.getItem('phone_books_pos_v1') || '{}') || {}; }
    catch (e) { return {}; }
  }

  function savePos(bookId, idx, ratio) {
    var map = getPosMap();
    map[bookId] = { chapIdx: idx, scrollRatio: Math.max(0, Math.min(1, ratio || 0)) };
    localStorage.setItem('phone_books_pos_v1', JSON.stringify(map));
  }

  function getHlMap() {
    try { return JSON.parse(localStorage.getItem('phone_books_hl_v1') || '{}') || {}; }
    catch (e) { return {}; }
  }

  function isHighlighted(bookId, cIdx, pIdx) {
    var map = getHlMap();
    return !!(map[bookId] && map[bookId][cIdx + ':' + pIdx]);
  }

  function setHighlight(bookId, cIdx, pIdx, flag) {
    var map = getHlMap();
    if (!map[bookId]) map[bookId] = {};
    var key = cIdx + ':' + pIdx;
    if (flag) map[bookId][key] = true;
    else delete map[bookId][key];
    localStorage.setItem('phone_books_hl_v1', JSON.stringify(map));
  }

  function escapeHtml(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function parseChapters(rawText, bookTitle) {
    var text = String(rawText || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
    if (!text) {
      return [{ title: bookTitle || '正文', paras: ['这本书还没有正文内容，可以在书库点击「···」导入本地 TXT 或 EPUB 文件。'] }];
    }

    var lines = text.split('\n');
    var headingRe = /^\s*(第[零一二三四五六七八九十百千万两0-9]+[章节回卷集部篇][\s：:.、\-—]*.*|Chapter\s+\d+.*|CHAPTER\s+\d+.*|序[章言]?|前言|楔子|尾声|番外.*)\s*$/;
    var found = [];
    var curTitle = bookTitle || '序';
    var curParas = [];

    lines.forEach(function (line) {
      var t = line.trim();
      if (!t) return;
      if (t.length <= 42 && headingRe.test(t)) {
        if (curParas.length) found.push({ title: curTitle, paras: curParas });
        curTitle = t;
        curParas = [];
      } else {
        curParas.push(t);
      }
    });
    if (curParas.length) found.push({ title: curTitle, paras: curParas });
    if (found.length >= 2) return found;

    var allParas = found.length === 1 ? found[0].paras : lines.map(function (l) { return l.trim(); }).filter(Boolean);
    var chunks = [];
    var buf = [];
    var charCount = 0;
    allParas.forEach(function (p) {
      buf.push(p);
      charCount += p.length;
      if (charCount >= 2800) {
        chunks.push({ title: '第 ' + (chunks.length + 1) + ' 节', paras: buf });
        buf = [];
        charCount = 0;
      }
    });
    if (buf.length) chunks.push({ title: chunks.length ? ('第 ' + (chunks.length + 1) + ' 节') : (bookTitle || '正文'), paras: buf });
    return chunks.length ? chunks : [{ title: bookTitle || '正文', paras: ['暂无正文内容'] }];
  }

  var THEME_CARDS_HTML = Object.keys(THEMES).map(function (key) {
    return (
      '<div class="bkr-theme-card is-' + key + ' bk-pressable" data-r-theme="' + key + '">' +
        '<span class="bkr-tc-star">*</span>' +
        '<div class="bkr-tc-aa"><span class="is-big">大</span><span class="is-sm">小</span></div>' +
        '<div class="bkr-tc-name">' + THEMES[key].label + '</div>' +
      '</div>'
    );
  }).join('');

  var overlay = document.createElement('div');
  overlay.className = 'bkr-overlay';
  overlay.id = 'bkReaderOverlay';
  overlay.innerHTML =
    '<div class="bkr-mini-top"><div class="bkr-mini-title" id="bkrMiniChap"></div></div>' +
    '<div class="bkr-scroll-stage" id="bkrStage"></div>' +
    '<div class="bkr-mini-bottom"><div id="bkrMiniPct">0%</div></div>' +
    '<div class="bkr-dim-layer" id="bkrDimLayer"></div>' +
    '<div class="bkr-topbar">' +
      '<div class="bkr-circle-btn bk-icon-btn" id="bkrCloseBtn"><svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg></div>' +
      '<div class="bkr-top-hint" id="bkrTopHint"></div>' +
      '<div class="bkr-circle-btn bk-icon-btn" id="bkrBtnNote"><svg viewBox="0 0 24 24"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path></svg></div>' +
    '</div>' +
    '<div class="bkr-bottombar">' +
      '<div class="bkr-prog-wrap">' +
        '<input type="range" class="bkr-slider" id="bkrSlider" min="0" max="0" value="0">' +
        '<div class="bkr-prog-sub" id="bkrProgSub">第 1 章</div>' +
      '</div>' +
      '<div class="bkr-circle-btn is-dots bk-icon-btn" id="bkrMoreBtn"><svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.8"></circle><circle cx="12" cy="12" r="1.8"></circle><circle cx="19" cy="12" r="1.8"></circle></svg></div>' +
    '</div>' +
    '<div class="bkr-tools-dock">' +
      '<div class="bkr-dock-pill">' +
        '<div class="bkr-dock-btn bk-pressable" id="bkrBtnToc"><svg viewBox="0 0 24 24"><line x1="4" y1="6" x2="20" y2="6"></line><line x1="4" y1="12" x2="20" y2="12"></line><line x1="4" y1="18" x2="14" y2="18"></line></svg><span>目录</span></div>' +
        '<div class="bkr-dock-btn bk-pressable" id="bkrBtnStyle"><svg viewBox="0 0 24 24"><path d="M4 20h16"></path><path d="M9.5 4h5L19 16"></path><path d="M5 16L9.5 4"></path><path d="M7 11h10"></path></svg><span>排版</span></div>' +
        '<div class="bkr-dock-btn bk-pressable" id="bkrBtnNight"><svg viewBox="0 0 24 24"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg><span id="bkrNightLabel">夜间</span></div>' +
        '<div class="bkr-dock-btn bk-pressable" id="bkrDockNote"><svg viewBox="0 0 24 24"><path d="M12 20h9"></path><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"></path></svg><span>记笔记</span></div>' +
      '</div>' +
      '<div class="bkr-circle-btn bk-icon-btn" id="bkrDockCloseBtn"><svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg></div>' +
    '</div>' +
    '<div class="bkr-pop" id="bkrPop"><div class="bkr-pop-btn bk-pressable" id="bkrPopHl">划线</div><div class="bkr-pop-btn bk-pressable" id="bkrPopNote">写笔记</div><div class="bkr-pop-btn bk-pressable" id="bkrPopCopy">复制</div></div>' +
    '<div class="bkr-sheet-mask" id="bkrTocMask">' +
      '<div class="bkr-sheet bkr-toc-sheet">' +
        '<div class="bkr-sheet-head">' +
          '<div class="bkr-sheet-close bk-icon-btn" id="bkrTocCloseBtn"><svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg></div>' +
          '<div class="bkr-sheet-title">目录</div>' +
        '</div>' +
        '<div class="bkr-toc-list" id="bkrTocList"></div>' +
      '</div>' +
    '</div>' +
    '<div class="bkr-sheet-mask" id="bkrStyleMask">' +
      '<div class="bkr-style-sheet">' +
        '<div class="bkr-style-view" id="bkrStyleMain">' +
          '<div class="bkr-sheet-head">' +
            '<div class="bkr-sheet-close bk-icon-btn" id="bkrStyleCloseBtn"><svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg></div>' +
            '<div class="bkr-sheet-title">主题与设定</div>' +
          '</div>' +
          '<div class="bkr-ctrl-row">' +
            '<div class="bkr-pill-seg">' +
              '<div class="bkr-seg-half is-sm-txt bk-pressable" id="bkrFontDec">小</div>' +
              '<div class="bkr-seg-div"></div>' +
              '<div class="bkr-seg-half is-lg-txt bk-pressable" id="bkrFontInc">大</div>' +
            '</div>' +
            '<div class="bkr-pill-seg">' +
              '<div class="bkr-seg-half bk-pressable" id="bkrIndentBtn" title="段落缩进"><svg viewBox="0 0 24 24"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"></path><path d="M14 3v5h5"></path></svg></div>' +
              '<div class="bkr-seg-half bk-pressable" id="bkrContrastBtn" title="日夜切换"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"></circle><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" stroke="none"></path></svg></div>' +
            '</div>' +
          '</div>' +
          '<div class="bkr-bright-row">' +
            '<svg class="bkr-sun-sm" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.2"></circle><path d="M12 4v2M12 18v2M4 12h2M18 12h2M6.3 6.3l1.4 1.4M16.3 16.3l1.4 1.4M17.7 6.3l-1.4 1.4M7.7 16.3l-1.4 1.4"></path></svg>' +
            '<input type="range" class="bkr-bright-slider" id="bkrBrightSlider" min="35" max="100" value="100">' +
            '<svg class="bkr-sun-lg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M19.1 4.9l-1.8 1.8M6.7 17.3l-1.8 1.8"></path></svg>' +
          '</div>' +
          '<div class="bkr-theme-grid">' + THEME_CARDS_HTML + '</div>' +
          '<div class="bkr-custom-btn bk-pressable" id="bkrCustomOpenBtn">' +
            '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>' +
            '<span>自定义</span>' +
          '</div>' +
        '</div>' +
        '<div class="bkr-style-view bkr-custom-view" id="bkrStyleCustom">' +
          '<div class="bkr-sheet-head">' +
            '<div class="bkr-sheet-close bk-icon-btn" id="bkrCustomBackBtn"><svg viewBox="0 0 24 24"><polyline points="15 18 9 12 15 6"></polyline></svg></div>' +
            '<div class="bkr-sheet-title">自定义</div>' +
            '<div class="bkr-sheet-reset bk-pressable" id="bkrCustomResetBtn">重置</div>' +
          '</div>' +
          '<div class="bkr-set-row"><div class="bkr-set-label">字体</div><div class="bkr-seg-group"><div class="bkr-seg-btn bk-pressable" data-r-font="auto">默认</div><div class="bkr-seg-btn bk-pressable" data-r-font="sans">黑体</div><div class="bkr-seg-btn bk-pressable" data-r-font="serif">宋体</div><div class="bkr-seg-btn bk-pressable" data-r-font="kai">楷体</div><div class="bkr-seg-btn bk-pressable" data-r-font="round">圆体</div></div></div>' +
          '<div class="bkr-set-row"><div class="bkr-set-label">行距</div><div class="bkr-seg-group"><div class="bkr-seg-btn bk-pressable" data-r-lh="0">默认</div><div class="bkr-seg-btn bk-pressable" data-r-lh="1.6">紧凑</div><div class="bkr-seg-btn bk-pressable" data-r-lh="1.9">适中</div><div class="bkr-seg-btn bk-pressable" data-r-lh="2.2">宽松</div></div></div>' +
          '<div class="bkr-set-row"><div class="bkr-set-label">边距</div><div class="bkr-seg-group"><div class="bkr-seg-btn bk-pressable" data-r-mx="14">窄</div><div class="bkr-seg-btn bk-pressable" data-r-mx="22">标准</div><div class="bkr-seg-btn bk-pressable" data-r-mx="32">宽</div></div></div>' +
          '<div class="bkr-set-row"><div class="bkr-set-label">字重</div><div class="bkr-seg-group"><div class="bkr-seg-btn bk-pressable" data-r-bold="auto">默认</div><div class="bkr-seg-btn bk-pressable" data-r-bold="normal">标准</div><div class="bkr-seg-btn bk-pressable" data-r-bold="bold">加粗</div></div></div>' +
          '<div class="bkr-set-row"><div class="bkr-set-label">段落</div><div class="bkr-seg-group"><div class="bkr-seg-btn bk-pressable" data-r-indent="1">首行缩进</div><div class="bkr-seg-btn bk-pressable" data-r-indent="0">现代段距</div></div></div>' +
        '</div>' +
      '</div>' +
    '</div>';

  shell.appendChild(overlay);
  window.PhoneBooks.bindPress(overlay, '.bk-pressable, .bk-icon-btn');

  var stage = document.getElementById('bkrStage');
  var slider = document.getElementById('bkrSlider');
  var brightSlider = document.getElementById('bkrBrightSlider');
  var dimLayer = document.getElementById('bkrDimLayer');
  var popEl = document.getElementById('bkrPop');
  var tocMask = document.getElementById('bkrTocMask');
  var styleMask = document.getElementById('bkrStyleMask');
  var styleMain = document.getElementById('bkrStyleMain');
  var styleCustom = document.getElementById('bkrStyleCustom');

  function setStyleSubView(showCustom) {
    styleMain.style.display = showCustom ? 'none' : 'flex';
    styleCustom.style.display = showCustom ? 'flex' : 'none';
  }

  function applyReaderStyle() {
    var cfg = loadCfg();
    var thKey = getResolvedTheme(cfg);
    var th = THEMES[thKey] || THEMES.original;

    overlay.classList.remove(
      'theme-original', 'theme-quiet', 'theme-paper', 'theme-bold', 'theme-calm', 'theme-focus',
      'theme-warm', 'theme-dark', 'is-dark-ui', 'is-no-indent'
    );
    overlay.classList.add('theme-' + thKey);
    if (th.isDark) overlay.classList.add('theme-dark', 'is-dark-ui');
    if (cfg.indent === false) overlay.classList.add('is-no-indent');

    var fontKey = (cfg.fontFamily && cfg.fontFamily !== 'auto') ? cfg.fontFamily : th.font;
    var lh = (cfg.lineHeight && cfg.lineHeight > 0) ? cfg.lineHeight : th.lineHeight;
    var mx = cfg.marginX || (thKey === 'focus' ? 28 : 22);
    var isBold = cfg.boldMode === 'bold' ? true : (cfg.boldMode === 'normal' ? false : th.bold);
    var bright = Math.max(35, Math.min(100, typeof cfg.brightness === 'number' ? cfg.brightness : 100));

    stage.style.fontFamily = FONT_STACKS[fontKey] || FONT_STACKS.sans;
    stage.style.fontSize = 'calc(var(--app-font-size, 15px) + ' + (cfg.fontDelta || 0) + 'px)';
    stage.style.lineHeight = String(lh);
    stage.style.fontWeight = isBold ? '500' : '400';
    stage.style.paddingLeft = mx + 'px';
    stage.style.paddingRight = mx + 'px';

    dimLayer.style.opacity = String(((100 - bright) / 65 * 0.56).toFixed(3));
    brightSlider.value = String(bright);
    brightSlider.style.setProperty('--bkr-bright', Math.round(((bright - 35) / 65) * 100) + '%');

    document.getElementById('bkrNightLabel').textContent = th.isDark ? '日间' : '夜间';
    document.getElementById('bkrFontDec').classList.toggle('is-disabled', (cfg.fontDelta || 0) <= -2);
    document.getElementById('bkrFontInc').classList.toggle('is-disabled', (cfg.fontDelta || 0) >= 10);
    document.getElementById('bkrIndentBtn').classList.toggle('is-active', cfg.indent === false);
    document.getElementById('bkrContrastBtn').classList.toggle('is-active', th.isDark);

    styleMask.querySelectorAll('[data-r-theme]').forEach(function (card) {
      card.classList.toggle('active', card.getAttribute('data-r-theme') === thKey);
    });
    styleMask.querySelectorAll('[data-r-font]').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-r-font') === (cfg.fontFamily || 'auto'));
    });
    styleMask.querySelectorAll('[data-r-lh]').forEach(function (btn) {
      btn.classList.toggle('active', Math.abs(parseFloat(btn.getAttribute('data-r-lh')) - (cfg.lineHeight || 0)) < 0.05);
    });
    styleMask.querySelectorAll('[data-r-mx]').forEach(function (btn) {
      btn.classList.toggle('active', parseInt(btn.getAttribute('data-r-mx'), 10) === (cfg.marginX || 22));
    });
    styleMask.querySelectorAll('[data-r-bold]').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-r-bold') === (cfg.boldMode || 'auto'));
    });
    styleMask.querySelectorAll('[data-r-indent]').forEach(function (btn) {
      btn.classList.toggle('active', (btn.getAttribute('data-r-indent') === '1') === (cfg.indent !== false));
    });
  }

  function toggleDarkMode() {
    var cfg = loadCfg();
    var cur = getResolvedTheme(cfg);
    if (THEMES[cur] && THEMES[cur].isDark) {
      cfg.theme = (cfg.lastLightTheme && THEMES[cfg.lastLightTheme] && !THEMES[cfg.lastLightTheme].isDark)
        ? cfg.lastLightTheme
        : 'original';
    } else {
      cfg.lastLightTheme = cur;
      cfg.theme = 'quiet';
    }
    saveCfg(cfg);
    applyReaderStyle();
  }

  function clearSelection() {
    selectedPIdx = -1;
    popEl.classList.remove('open');
    stage.querySelectorAll('.bkr-p.is-selected').forEach(function (el) { el.classList.remove('is-selected'); });
  }

  function updateProgressUI() {
    if (!currentBook || !chapters.length) return;
    var maxScroll = Math.max(1, stage.scrollHeight - stage.clientHeight);
    var ratio = stage.scrollHeight <= stage.clientHeight ? 1 : (stage.scrollTop / maxScroll);
    var totalPct = Math.max(0, Math.min(100, Math.round(((chapIdx + ratio) / chapters.length) * 100)));
    var sliderPct = chapters.length > 1 ? Math.round((chapIdx / (chapters.length - 1)) * 100) : totalPct;

    document.getElementById('bkrMiniPct').textContent = totalPct + '%';
    document.getElementById('bkrTopHint').textContent = currentBook.title || '';
    document.getElementById('bkrProgSub').textContent = '第 ' + (chapIdx + 1) + ' 章（共 ' + chapters.length + ' 章）· ' + totalPct + '%';
    slider.max = String(Math.max(0, chapters.length - 1));
    slider.value = String(chapIdx);
    slider.style.setProperty('--bkr-pct', sliderPct + '%');
    savePos(currentBook.id, chapIdx, ratio);
    window.PhoneBooks.updateBookProgress(currentBook.id, totalPct);
  }

  function renderChapter(idx, jumpPIdx, savedRatio) {
    if (!chapters.length) return;
    chapIdx = Math.max(0, Math.min(chapters.length - 1, idx));
    clearSelection();

    var chap = chapters[chapIdx];
    document.getElementById('bkrMiniChap').textContent = chap.title || '';

    stage.innerHTML =
      '<div class="bkr-chapter-heading">' + escapeHtml(chap.title) + '</div>' +
      chap.paras.map(function (p, i) {
        var hlCls = (currentBook && isHighlighted(currentBook.id, chapIdx, i)) ? ' is-hl' : '';
        return '<p class="bkr-p' + hlCls + '" data-p-idx="' + i + '">' + escapeHtml(p) + '</p>';
      }).join('') +
      '<div class="bkr-chapter-nav">' +
        '<div class="bkr-chap-btn bk-pressable' + (chapIdx <= 0 ? ' disabled' : '') + '" id="bkrPrevChap">上一章</div>' +
        '<div class="bkr-chap-btn bk-pressable' + (chapIdx >= chapters.length - 1 ? ' disabled' : '') + '" id="bkrNextChap">下一章</div>' +
      '</div>';

    if (typeof jumpPIdx === 'number' && jumpPIdx >= 0) {
      var targetEl = stage.querySelector('[data-p-idx="' + jumpPIdx + '"]');
      stage.scrollTop = targetEl ? Math.max(0, targetEl.offsetTop - 32) : 0;
      if (targetEl) { targetEl.classList.add('is-selected'); setTimeout(function () { targetEl.classList.remove('is-selected'); }, 1200); }
    } else if (typeof savedRatio === 'number' && savedRatio > 0) {
      stage.scrollTop = Math.round(Math.max(0, stage.scrollHeight - stage.clientHeight) * savedRatio);
    } else {
      stage.scrollTop = 0;
    }

    var prevBtn = document.getElementById('bkrPrevChap');
    var nextBtn = document.getElementById('bkrNextChap');
    if (prevBtn) prevBtn.addEventListener('click', function (e) { e.stopPropagation(); renderChapter(chapIdx - 1); });
    if (nextBtn) nextBtn.addEventListener('click', function (e) { e.stopPropagation(); renderChapter(chapIdx + 1); });
    updateProgressUI();
  }

  function renderToc() {
    var listEl = document.getElementById('bkrTocList');
    listEl.innerHTML = chapters.map(function (c, i) {
      return '<div class="bkr-toc-item bk-pressable' + (i === chapIdx ? ' active' : '') + '" data-toc-idx="' + i + '">' + escapeHtml(c.title) + '</div>';
    }).join('');
    requestAnimationFrame(function () {
      var act = listEl.querySelector('.bkr-toc-item.active');
      if (act) listEl.scrollTop = Math.max(0, act.offsetTop - 90);
    });
  }

  function flushReadingTime() {
    if (readSeconds >= 60) {
      var mins = Math.floor(readSeconds / 60);
      readSeconds = readSeconds % 60;
      window.PhoneBooks.addReadingMinutes(mins);
    }
  }

  function startTimer() {
    stopTimer();
    timerId = setInterval(function () {
      if (document.visibilityState === 'visible' && overlay.classList.contains('open')) {
        readSeconds += 5;
        if (readSeconds >= 60) flushReadingTime();
      }
    }, 5000);
  }

  function stopTimer() {
    if (timerId) { clearInterval(timerId); timerId = null; }
    flushReadingTime();
  }

  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') flushReadingTime();
  });

  function loadBookChapters(book) {
    return PhoneDB.get('book_chapters_' + book.id).then(function (chList) {
      if (Array.isArray(chList) && chList.length) return chList;
      return PhoneDB.get('book_text_' + book.id).then(function (localText) {
        if (localText && String(localText).trim()) return parseChapters(localText, book.title);
        if (book.file) {
          return fetch(encodeFilePath(book.file)).then(function (res) {
            if (!res.ok) throw new Error('HTTP ' + res.status);
            return res.arrayBuffer();
          }).then(function (buf) {
            if (/\.epub$/i.test(book.file)) {
              return parseEpubBuffer(buf, book.title).then(function (parsed) {
                PhoneDB.set('book_chapters_' + book.id, parsed.chapters);
                if (parsed.coverDataUrl && window.PhoneBooks.setBookCover) {
                  window.PhoneBooks.setBookCover(book.id, parsed.coverDataUrl);
                }
                return parsed.chapters;
              });
            }
            var txt = window.PhoneBooks.decodeTxtBuffer(buf);
            PhoneDB.set('book_text_' + book.id, txt);
            return parseChapters(txt, book.title);
          });
        }
        return parseChapters('', book.title);
      });
    });
  }

  function openReader(book, jumpMeta) {
    currentBook = book;
    chapters = [];
    setStyleSubView(false);
    applyReaderStyle();
    overlay.classList.remove('chrome-open', 'more-open');
    overlay.classList.add('open');
    stage.innerHTML = '<div style="padding:60px 0;text-align:center;color:#8e8e93;">正在打开…</div>';

    loadBookChapters(book).then(function (loaded) {
      if (!currentBook || currentBook.id !== book.id || !overlay.classList.contains('open')) return;
      chapters = loaded;
      if (jumpMeta && typeof jumpMeta.chapIdx === 'number') {
        renderChapter(jumpMeta.chapIdx, jumpMeta.pIdx);
      } else {
        var pos = getPosMap()[book.id];
        if (pos && typeof pos.chapIdx === 'number') renderChapter(pos.chapIdx, null, pos.scrollRatio || 0);
        else renderChapter(0);
      }
      startTimer();
    }).catch(function (err) {
      if (!currentBook || currentBook.id !== book.id || !overlay.classList.contains('open')) return;
      chapters = [{ title: book.title || '加载失败', paras: ['未能加载图书内容（' + ((err && err.message) || '文件未找到') + '），请重试。'] }];
      renderChapter(0);
    });
  }

  function closeReader() {
    updateProgressUI();
    stopTimer();
    clearSelection();
    tocMask.classList.remove('open');
    styleMask.classList.remove('open');
    overlay.classList.remove('chrome-open', 'more-open');
    overlay.classList.remove('open');
    currentBook = null;
  }

  var scrollTick = null;
  stage.addEventListener('scroll', function () { clearTimeout(scrollTick); scrollTick = setTimeout(updateProgressUI, 160); }, { passive: true });

  stage.addEventListener('click', function (e) {
    if (e.target.closest('.bkr-chap-btn')) return;
    var pEl = e.target.closest('.bkr-p');
    if (pEl && !overlay.classList.contains('chrome-open')) {
      var idx = parseInt(pEl.getAttribute('data-p-idx'), 10);
      if (selectedPIdx === idx) { clearSelection(); overlay.classList.add('chrome-open'); return; }
      clearSelection();
      selectedPIdx = idx;
      pEl.classList.add('is-selected');
      document.getElementById('bkrPopHl').textContent = (currentBook && isHighlighted(currentBook.id, chapIdx, idx)) ? '取消划线' : '划线';
      popEl.classList.add('open');
      return;
    }
    clearSelection();
    if (overlay.classList.contains('chrome-open')) {
      overlay.classList.remove('chrome-open', 'more-open');
    } else {
      overlay.classList.add('chrome-open');
    }
  });

  document.getElementById('bkrCloseBtn').addEventListener('click', closeReader);
  document.getElementById('bkrMoreBtn').addEventListener('click', function () { overlay.classList.add('more-open'); });
  document.getElementById('bkrDockCloseBtn').addEventListener('click', function () { overlay.classList.remove('more-open'); });

  slider.addEventListener('input', function () {
    var val = parseInt(this.value, 10) || 0;
    var pct = chapters.length > 1 ? Math.round((val / (chapters.length - 1)) * 100) : 0;
    this.style.setProperty('--bkr-pct', pct + '%');
    document.getElementById('bkrProgSub').textContent = '第 ' + (val + 1) + ' 章（共 ' + chapters.length + ' 章）';
  });
  slider.addEventListener('change', function () { renderChapter(parseInt(this.value, 10) || 0); });

  document.getElementById('bkrBtnToc').addEventListener('click', function () {
    tocMask.classList.add('open');
    renderToc();
  });
  document.getElementById('bkrTocCloseBtn').addEventListener('click', function () { tocMask.classList.remove('open'); });
  document.getElementById('bkrTocList').addEventListener('click', function (e) {
    var item = e.target.closest('[data-toc-idx]');
    if (!item) return;
    tocMask.classList.remove('open');
    overlay.classList.remove('chrome-open', 'more-open');
    renderChapter(parseInt(item.getAttribute('data-toc-idx'), 10) || 0);
  });
  tocMask.addEventListener('click', function (e) { if (e.target === tocMask) tocMask.classList.remove('open'); });

  document.getElementById('bkrBtnStyle').addEventListener('click', function () {
    setStyleSubView(false);
    applyReaderStyle();
    styleMask.classList.add('open');
  });
  document.getElementById('bkrStyleCloseBtn').addEventListener('click', function () { styleMask.classList.remove('open'); });
  document.getElementById('bkrCustomOpenBtn').addEventListener('click', function () { setStyleSubView(true); });
  document.getElementById('bkrCustomBackBtn').addEventListener('click', function () { setStyleSubView(false); });
  document.getElementById('bkrCustomResetBtn').addEventListener('click', function () {
    saveCfg(Object.assign({}, DEFAULT_CFG));
    applyReaderStyle();
    window.PhoneBooks.showToast('已恢复默认排版');
  });

  document.getElementById('bkrBtnNight').addEventListener('click', toggleDarkMode);
  document.getElementById('bkrContrastBtn').addEventListener('click', toggleDarkMode);
  document.getElementById('bkrIndentBtn').addEventListener('click', function () {
    var c = loadCfg();
    c.indent = c.indent === false;
    saveCfg(c);
    applyReaderStyle();
    window.PhoneBooks.showToast(c.indent ? '已切回首行缩进' : '已切换现代段距');
  });

  brightSlider.addEventListener('input', function () {
    var val = Math.max(35, Math.min(100, parseInt(this.value, 10) || 100));
    var c = loadCfg();
    c.brightness = val;
    saveCfg(c);
    dimLayer.style.opacity = String(((100 - val) / 65 * 0.56).toFixed(3));
    this.style.setProperty('--bkr-bright', Math.round(((val - 35) / 65) * 100) + '%');
  });

  document.getElementById('bkrFontDec').addEventListener('click', function () {
    var c = loadCfg();
    c.fontDelta = Math.max(-2, (c.fontDelta || 0) - 1);
    saveCfg(c);
    applyReaderStyle();
  });
  document.getElementById('bkrFontInc').addEventListener('click', function () {
    var c = loadCfg();
    c.fontDelta = Math.min(10, (c.fontDelta || 0) + 1);
    saveCfg(c);
    applyReaderStyle();
  });

  styleMask.addEventListener('click', function (e) {
    if (e.target === styleMask) { styleMask.classList.remove('open'); return; }
    var card = e.target.closest('[data-r-theme]');
    if (card) {
      var tk = card.getAttribute('data-r-theme');
      var c1 = loadCfg();
      c1.theme = tk;
      if (THEMES[tk] && !THEMES[tk].isDark) c1.lastLightTheme = tk;
      saveCfg(c1);
      applyReaderStyle();
      return;
    }
    var fBtn = e.target.closest('[data-r-font]');
    if (fBtn) { var c2 = loadCfg(); c2.fontFamily = fBtn.getAttribute('data-r-font'); saveCfg(c2); applyReaderStyle(); return; }
    var lhBtn = e.target.closest('[data-r-lh]');
    if (lhBtn) { var c3 = loadCfg(); c3.lineHeight = parseFloat(lhBtn.getAttribute('data-r-lh')) || 0; saveCfg(c3); applyReaderStyle(); return; }
    var mxBtn = e.target.closest('[data-r-mx]');
    if (mxBtn) { var c4 = loadCfg(); c4.marginX = parseInt(mxBtn.getAttribute('data-r-mx'), 10) || 22; saveCfg(c4); applyReaderStyle(); return; }
    var bBtn = e.target.closest('[data-r-bold]');
    if (bBtn) { var c5 = loadCfg(); c5.boldMode = bBtn.getAttribute('data-r-bold'); saveCfg(c5); applyReaderStyle(); return; }
    var iBtn = e.target.closest('[data-r-indent]');
    if (iBtn) { var c6 = loadCfg(); c6.indent = iBtn.getAttribute('data-r-indent') === '1'; saveCfg(c6); applyReaderStyle(); }
  });

  function openReaderNote() {
    if (!currentBook) return;
    overlay.classList.remove('chrome-open', 'more-open');
    window.PhoneBooks.openNoteModal({ bookId: currentBook.id, bookTitle: currentBook.title, jumpMeta: { chapIdx: chapIdx, pIdx: 0 } });
  }
  document.getElementById('bkrBtnNote').addEventListener('click', openReaderNote);
  document.getElementById('bkrDockNote').addEventListener('click', openReaderNote);

  document.getElementById('bkrPopHl').addEventListener('click', function () {
    if (!currentBook || selectedPIdx < 0) return;
    var next = !isHighlighted(currentBook.id, chapIdx, selectedPIdx);
    setHighlight(currentBook.id, chapIdx, selectedPIdx, next);
    var pEl = stage.querySelector('[data-p-idx="' + selectedPIdx + '"]');
    if (pEl) pEl.classList.toggle('is-hl', next);
    clearSelection();
    window.PhoneBooks.showToast(next ? '已划线' : '已取消划线');
  });

  document.getElementById('bkrPopNote').addEventListener('click', function () {
    if (!currentBook || selectedPIdx < 0) return;
    var pIdx = selectedPIdx;
    var quote = (chapters[chapIdx] && chapters[chapIdx].paras[pIdx]) || '';
    setHighlight(currentBook.id, chapIdx, pIdx, true);
    var pEl = stage.querySelector('[data-p-idx="' + pIdx + '"]');
    if (pEl) pEl.classList.add('is-hl');
    clearSelection();
    window.PhoneBooks.openNoteModal({ bookId: currentBook.id, bookTitle: currentBook.title, quote: quote, jumpMeta: { chapIdx: chapIdx, pIdx: pIdx } });
  });

  document.getElementById('bkrPopCopy').addEventListener('click', function () {
    if (selectedPIdx < 0) return;
    var txt = (chapters[chapIdx] && chapters[chapIdx].paras[selectedPIdx]) || '';
    clearSelection();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(function () { window.PhoneBooks.showToast('已复制段落'); });
    } else {
      window.PhoneBooks.showToast('已复制');
    }
  });

  window.PhoneBooksReader = { open: openReader, close: closeReader, parseEpub: parseEpubBuffer };
})();