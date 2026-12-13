/* ===== 转换器 App (apps/converter/converter.js) ===== */
(function () {
  var root = document.getElementById('app-converter');
  if (!root) return;

  var CFG_KEY = 'phone_converter_cfg_v1';
  var HIS_KEY = 'phone_converter_history_v1';
  var cfg = loadCfg();
  var imgHistory = loadHistory();
  var currentTab = 'image'; // 'image' | 'font' | 'novel' | 'st'
  var currentMode = cfg.mode === 'github' ? 'github' : 'catbox';
  var ghLoginTab = 'oauth'; // 'oauth' | 'token'
  var novelMode = 'epub2txt'; // 'epub2txt' | 'txt2epub' | 'txtfix'
  var stMode = 'char'; // 'char' | 'lore'
  var qualityVal = typeof cfg.quality === 'number' ? cfg.quality : (parseInt(cfg.quality, 10) || 85);
  var customFontName = cfg.fontName || '';
  var fontPreviewText = '山川湖海，月色温柔 · Abc 123456';
  var lastImageResult = null;
  var lastFontResult = null;
  var lastNovelResult = null;
  var stChar = { name: '', description: '', personality: '', scenario: '', first_mes: '', mes_example: '', creator_notes: '', tags: [], coverDataUrl: '' };
  var stLoreText = '';
  var isBusy = false;

  var SVG_IMAGES = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-images"><path d="m22 11-1.296-1.296a2.4 2.4 0 0 0-3.408 0L11 16"/><path d="M4 8a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2"/><circle cx="13" cy="7" r="1" fill="currentColor"/><rect x="8" y="2" width="14" height="14" rx="2"/></svg>';
  var SVG_WAND = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-wand"><path d="M15 4V2"/><path d="M15 16v-2"/><path d="M8 9h2"/><path d="M20 9h2"/><path d="M17.8 11.8 19 13"/><path d="M15 9h.01"/><path d="M17.8 6.2 19 5"/><path d="m3 21 9-9"/><path d="M12.2 6.2 11 5"/></svg>';
  var SVG_BOOK = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-book"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20"/></svg>';
  var SVG_TOOL = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-tool-case"><path d="M10 15h4"/><path d="m14.5 4.058.571-1.429a1 1 0 0 1 1.3-.558l5 2a1 1 0 0 1 .549.534.88.88 0 0 1 .01.765l-2.332 5.83"/><path d="M15.634 11a2 2 0 0 0-.186-.34l-1.17-1.757 1.31-1.656a2 2 0 0 0-2.109-3.165l-2.032.57-1.17-1.758a2 2 0 0 0-3.664 1.028l-.086 2.11-2.032.568a2 2 0 0 0-.155 3.8l1.617.6"/><path d="M4 12.006A1 1 0 0 1 4.994 11H19a1 1 0 0 1 1 1v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/></svg>';
  var SVG_USER = '<svg viewBox="0 0 24 24"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>';
  var SVG_CLOSE = '<svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';
  var SVG_CHEVRON = '<svg viewBox="0 0 24 24"><polyline points="9 18 15 12 9 6"/></svg>';

  function loadCfg() {
    try {
      var raw = JSON.parse(localStorage.getItem(CFG_KEY) || '{}');
      if (!raw || typeof raw !== 'object') return {};
      var src = raw.config || raw.data || raw.cfg || raw;
      return Object.assign({}, src, raw);
    } catch (e) { return {}; }
  }

  function saveCfg() {
    cfg.mode = currentMode;
    cfg.quality = qualityVal;
    cfg.fontName = customFontName;
    try { localStorage.setItem(CFG_KEY, JSON.stringify(cfg)); } catch (e) {}
  }

  function loadHistory() {
    try {
      var arr = JSON.parse(localStorage.getItem(HIS_KEY) || '[]');
      return Array.isArray(arr) ? arr.slice(0, 5) : [];
    } catch (e) { return []; }
  }

  function pushHistory(name, url, mode) {
    if (!url) return;
    imgHistory = imgHistory.filter(function (item) { return item && item.url !== url; });
    imgHistory.unshift({ name: name || 'image', url: url, mode: mode || 'catbox' });
    imgHistory = imgHistory.slice(0, 5);
    try { localStorage.setItem(HIS_KEY, JSON.stringify(imgHistory)); } catch (e) {}
  }

  function escapeHtml(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function formatSize(bytes) {
    if (!bytes) return '0 B';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  }

  function modeLabel(mode, isFont) {
    return mode === 'github' ? '个人仓库' : (isFont ? '公共托管' : '公共图床');
  }

  function arrayBufferToBase64(buffer) {
    var bytes = new Uint8Array(buffer);
    var chunks = [];
    for (var i = 0; i < bytes.length; i += 0x8000) {
      chunks.push(String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)));
    }
    return btoa(chunks.join(''));
  }

  function strToBase64(str) { return btoa(unescape(encodeURIComponent(str))); }

  var toastTimer = null;
  function showToast(msg) {
    var el = document.getElementById('cvToast');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('show');
    void el.offsetWidth;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2200);
  }

  function copyText(text, label) {
    if (!text) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        showToast('已复制' + (label || '内容'));
      }).catch(function () { fallbackCopy(text, label); });
    } else {
      fallbackCopy(text, label);
    }
  }

  function fallbackCopy(text, label) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast('已复制' + (label || '内容'));
    } catch (e) { showToast('复制失败，请手动复制'); }
    document.body.removeChild(ta);
  }

  function downloadBlob(blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  }

  function shareBlobFile(blob, filename, title) {
    if (!blob) return;
    if (navigator.share) {
      try {
        var file = new File([blob], filename, { type: blob.type || 'application/octet-stream' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          navigator.share({ files: [file], title: title || filename }).catch(function () {});
          return;
        }
      } catch (e) {}
    }
    downloadBlob(blob, filename);
    showToast('当前环境不支持文件分享，已改为下载');
  }

  /* ====== 原生 ZIP 读写 + EPUB / TXT 转换 ====== */
  var CRC_TABLE = (function () {
    var t = new Uint32Array(256);
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      t[n] = c >>> 0;
    }
    return t;
  })();

  function crc32(bytes) {
    var c = 0xffffffff;
    for (var i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }

  function inflateRaw(u8) {
    if (typeof DecompressionStream === 'undefined') return Promise.reject(new Error('当前浏览器不支持解压 EPUB'));
    var ds = new DecompressionStream('deflate-raw');
    var writer = ds.writable.getWriter();
    writer.write(u8);
    writer.close();
    return new Response(ds.readable).arrayBuffer().then(function (ab) { return new Uint8Array(ab); });
  }

  function readZipEntries(buffer) {
    var bytes = new Uint8Array(buffer);
    var dv = new DataView(buffer);
    var eocdOffset = -1;
    for (var i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) {
      if (dv.getUint32(i, true) === 0x06054b50) { eocdOffset = i; break; }
    }
    if (eocdOffset === -1) return Promise.reject(new Error('文件格式无效'));
    var totalEntries = dv.getUint16(eocdOffset + 10, true);
    var pos = dv.getUint32(eocdOffset + 16, true);
    var entries = [];
    for (var idx = 0; idx < totalEntries; idx++) {
      if (pos + 46 > bytes.length || dv.getUint32(pos, true) !== 0x02014b50) break;
      var fnLen = dv.getUint16(pos + 28, true);
      entries.push({
        name: new TextDecoder('utf-8').decode(bytes.subarray(pos + 46, pos + 46 + fnLen)),
        method: dv.getUint16(pos + 10, true),
        compSize: dv.getUint32(pos + 20, true),
        localOff: dv.getUint32(pos + 42, true)
      });
      pos += 46 + fnLen + dv.getUint16(pos + 30, true) + dv.getUint16(pos + 32, true);
    }
    var map = {};
    return Promise.all(entries.map(function (ent) {
      if (ent.name.endsWith('/')) return Promise.resolve();
      var start = ent.localOff + 30 + dv.getUint16(ent.localOff + 26, true) + dv.getUint16(ent.localOff + 28, true);
      var slice = bytes.subarray(start, start + ent.compSize);
      if (ent.method === 0) { map[ent.name] = slice; return Promise.resolve(); }
      if (ent.method === 8) return inflateRaw(slice).then(function (out) { map[ent.name] = out; }).catch(function () {});
      return Promise.resolve();
    })).then(function () { return map; });
  }

  function buildZipBlob(files) {
    var enc = new TextEncoder();
    var localParts = [];
    var cdParts = [];
    var offset = 0;
    files.forEach(function (f) {
      var nb = enc.encode(f.name);
      var db = typeof f.data === 'string' ? enc.encode(f.data) : f.data;
      var c = crc32(db);
      var lfh = new Uint8Array(30 + nb.length);
      var ldv = new DataView(lfh.buffer);
      ldv.setUint32(0, 0x04034b50, true); ldv.setUint16(4, 20, true); ldv.setUint32(14, c, true);
      ldv.setUint32(18, db.length, true); ldv.setUint32(22, db.length, true); ldv.setUint16(26, nb.length, true);
      lfh.set(nb, 30); localParts.push(lfh, db);
      var cdh = new Uint8Array(46 + nb.length);
      var cdv = new DataView(cdh.buffer);
      cdv.setUint32(0, 0x02014b50, true); cdv.setUint16(4, 20, true); cdv.setUint16(6, 20, true);
      cdv.setUint32(16, c, true); cdv.setUint32(20, db.length, true); cdv.setUint32(24, db.length, true);
      cdv.setUint16(28, nb.length, true); cdv.setUint32(42, offset, true);
      cdh.set(nb, 46); cdParts.push(cdh); offset += lfh.length + db.length;
    });
    var cdSize = cdParts.reduce(function (s, a) { return s + a.length; }, 0);
    var eocd = new Uint8Array(22);
    var edv = new DataView(eocd.buffer);
    edv.setUint32(0, 0x06054b50, true); edv.setUint16(8, files.length, true); edv.setUint16(10, files.length, true);
    edv.setUint32(12, cdSize, true); edv.setUint32(16, offset, true);
    return new Blob(localParts.concat(cdParts, [eocd]), { type: 'application/epub+zip' });
  }

  function decodeTextSmart(buffer) {
    var u8 = new Uint8Array(buffer);
    if (u8.length >= 3 && u8[0] === 0xef && u8[1] === 0xbb && u8[2] === 0xbf) {
      return { text: new TextDecoder('utf-8').decode(u8.subarray(3)), encoding: 'UTF-8' };
    }
    var utf8 = new TextDecoder('utf-8', { fatal: false }).decode(u8);
    if ((utf8.match(/\uFFFD/g) || []).length > 3) {
      try { return { text: new TextDecoder('gb18030').decode(u8), encoding: 'GBK/GB18030' }; } catch (e) {}
    }
    return { text: utf8, encoding: 'UTF-8' };
  }

  function extractHtmlText(htmlStr) {
    var doc = new DOMParser().parseFromString(htmlStr, 'text/html');
    if (!doc.body) return '';
    doc.body.querySelectorAll('script,style,nav').forEach(function (el) { el.remove(); });
    var lines = [];
    doc.body.querySelectorAll('h1,h2,h3,h4,p,div,li,blockquote').forEach(function (el) {
      if (el.querySelector('p,div,h1,h2,h3,h4,li')) return;
      var t = (el.textContent || '').replace(/\s+/g, ' ').trim();
      if (t) lines.push(t);
    });
    if (!lines.length) {
      lines = (doc.body.textContent || '').replace(/\r/g, '').split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
    }
    return lines.join('\n\n');
  }

  function resolvePath(baseDir, relPath) {
    var stack = [];
    ((baseDir ? baseDir + '/' : '') + relPath).split('/').forEach(function (p) {
      if (!p || p === '.') return;
      if (p === '..') stack.pop(); else stack.push(p);
    });
    return stack.join('/');
  }

  function convertEpubToTxt(file) {
    return file.arrayBuffer().then(readZipEntries).then(function (filesMap) {
      var dec = new TextDecoder('utf-8');
      var opfPath = '';
      if (filesMap['META-INF/container.xml']) {
        var m = dec.decode(filesMap['META-INF/container.xml']).match(/full-path=["']([^"']+)["']/i);
        if (m) opfPath = m[1];
      }
      if (!opfPath) opfPath = Object.keys(filesMap).find(function (k) { return /\.opf$/i.test(k); }) || '';
      var chapterPaths = [];
      var bookTitle = file.name.replace(/\.epub$/i, '');
      if (opfPath && filesMap[opfPath]) {
        var opfDoc = new DOMParser().parseFromString(dec.decode(filesMap[opfPath]), 'application/xml');
        var titleEl = opfDoc.querySelector('title');
        if (titleEl && titleEl.textContent.trim()) bookTitle = titleEl.textContent.trim();
        var opfDir = opfPath.indexOf('/') !== -1 ? opfPath.slice(0, opfPath.lastIndexOf('/')) : '';
        var manifest = {};
        opfDoc.querySelectorAll('manifest > item').forEach(function (item) {
          var id = item.getAttribute('id');
          var href = item.getAttribute('href');
          if (id && href && (/html/i.test(item.getAttribute('media-type') || '') || /\.(x?html?|htm)$/i.test(href))) {
            manifest[id] = resolvePath(opfDir, decodeURIComponent(href));
          }
        });
        opfDoc.querySelectorAll('spine > itemref').forEach(function (ref) {
          var idref = ref.getAttribute('idref');
          if (idref && manifest[idref]) chapterPaths.push(manifest[idref]);
        });
      }
      if (!chapterPaths.length) {
        chapterPaths = Object.keys(filesMap).filter(function (k) { return /\.(x?html?|htm)$/i.test(k) && !/toc|nav/i.test(k); }).sort();
      }
      var chapters = [];
      chapterPaths.forEach(function (p) {
        if (filesMap[p]) {
          var txt = extractHtmlText(dec.decode(filesMap[p]));
          if (txt) chapters.push(txt);
        }
      });
      if (!chapters.length) throw new Error('未能从该 EPUB 中提取到正文');
      var finalTxt = chapters.join('\n\n\n');
      var outBlob = new Blob([finalTxt], { type: 'text/plain;charset=utf-8' });
      return {
        blob: outBlob, filename: bookTitle + '.txt', title: bookTitle,
        meta: '已提取 ' + chapters.length + ' 章 · ' + formatSize(outBlob.size),
        preview: finalTxt.slice(0, 160).replace(/\n+/g, ' ')
      };
    });
  }

  function convertTxtToEpub(file) {
    return file.arrayBuffer().then(function (buf) {
      var decoded = decodeTextSmart(buf);
      var lines = decoded.text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
      var bookTitle = file.name.replace(/\.txt$/i, '').trim() || '未命名文本';
      var chapterRegex = /^\s*(第[零一二三四五六七八九十百千万两0-9]{1,8}[章回节卷集部篇].*|Chapter\s+\d+.*)$/i;
      var chapters = [];
      var curTitle = '正文';
      var curLines = [];
      lines.forEach(function (line) {
        var trimmed = line.trim();
        if (chapterRegex.test(trimmed) && trimmed.length <= 45) {
          if (curLines.length) chapters.push({ title: curTitle, body: curLines });
          curTitle = trimmed; curLines = [];
        } else if (trimmed) curLines.push(trimmed);
      });
      if (curLines.length) chapters.push({ title: curTitle, body: curLines });
      if (chapters.length === 1 && chapters[0].body.length > 120) {
        var allBody = chapters[0].body; chapters = [];
        for (var i = 0; i < allBody.length; i += 80) {
          chapters.push({ title: '第 ' + (chapters.length + 1) + ' 节', body: allBody.slice(i, i + 80) });
        }
      }
      if (!chapters.length) throw new Error('文本内容为空');
      var uid = 'urn:uuid:' + Date.now();
      var zipFiles = [
        { name: 'mimetype', data: 'application/epub+zip' },
        { name: 'META-INF/container.xml', data: '<?xml version="1.0" encoding="UTF-8"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>' }
      ];
      var manifestItems = '<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>';
      var spineItems = ''; var navPoints = '';
      chapters.forEach(function (ch, idx) {
        var num = idx + 1; var fname = 'ch_' + num + '.xhtml';
        manifestItems += '<item id="c' + num + '" href="' + fname + '" media-type="application/xhtml+xml"/>';
        spineItems += '<itemref idref="c' + num + '"/>';
        navPoints += '<navPoint id="n' + num + '" playOrder="' + num + '"><navLabel><text>' + escapeHtml(ch.title) + '</text></navLabel><content src="' + fname + '"/></navPoint>';
        var pHtml = ch.body.map(function (p) { return '<p>' + escapeHtml(p) + '</p>'; }).join('');
        zipFiles.push({
          name: 'OEBPS/' + fname,
          data: '<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE html><html xmlns="http://www.w3.org/1999/xhtml"><head><title>' + escapeHtml(ch.title) + '</title><style>body{line-height:1.8;padding:4%;font-family:sans-serif;}h2{font-size:1.2em;margin-bottom:1em;}p{text-indent:2em;margin:0.6em 0;}</style></head><body><h2>' + escapeHtml(ch.title) + '</h2>' + pHtml + '</body></html>'
        });
      });
      zipFiles.push({ name: 'OEBPS/content.opf', data: '<?xml version="1.0" encoding="UTF-8"?><package xmlns="http://www.idpf.org/2007/opf" unique-identifier="BookId" version="2.0"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>' + escapeHtml(bookTitle) + '</dc:title><dc:language>zh-CN</dc:language><dc:identifier id="BookId">' + uid + '</dc:identifier></metadata><manifest>' + manifestItems + '</manifest><spine toc="ncx">' + spineItems + '</spine></package>' });
      zipFiles.push({ name: 'OEBPS/toc.ncx', data: '<?xml version="1.0" encoding="UTF-8"?><ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1"><head><meta name="dtb:uid" content="' + uid + '"/></head><docTitle><text>' + escapeHtml(bookTitle) + '</text></docTitle><navMap>' + navPoints + '</navMap></ncx>' });
      var outBlob = buildZipBlob(zipFiles);
      return {
        blob: outBlob, filename: bookTitle + '.epub', title: bookTitle,
        meta: '已分章 ' + chapters.length + ' 章（原编码 ' + decoded.encoding + '）· ' + formatSize(outBlob.size),
        preview: (chapters[0].title + '：' + (chapters[0].body[0] || '')).slice(0, 140)
      };
    });
  }

  function fixTxtEncoding(file) {
    return file.arrayBuffer().then(function (buf) {
      var decoded = decodeTextSmart(buf);
      var clean = decoded.text.replace(/\r\n/g, '\n').replace(/\r/g, '\n')
        .split('\n').map(function (ln) { return ln.replace(/^[\u3000\s]+|[\u3000\s]+$/g, ''); })
        .join('\n').replace(/\n{3,}/g, '\n\n').trim();
      var outBlob = new Blob([clean], { type: 'text/plain;charset=utf-8' });
      var base = file.name.replace(/\.txt$/i, '').trim() || 'text';
      return {
        blob: outBlob, filename: base + '_UTF8.txt', title: base,
        meta: '原编码 ' + decoded.encoding + ' → UTF-8 · 已清理排版 · ' + formatSize(outBlob.size),
        preview: clean.slice(0, 160).replace(/\n+/g, ' ')
      };
    });
  }

  /* ====== GitHub 登录与上传 ====== */
  function ensureGithubRepo(token, repoNameOnly) {
    return fetch('https://api.github.com/user/repos', {
      method: 'POST',
      headers: { 'Authorization': 'Bearer ' + token, 'Accept': 'application/vnd.github+json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: repoNameOnly, description: 'File host for Phone', private: false, auto_init: true })
    }).then(function (res) { return res.ok || res.status === 422; }).catch(function () { return false; });
  }

  function connectGithubWithToken(token) {
    var clean = String(token || '').trim();
    if (!clean) { showToast('请输入 GitHub Token'); return Promise.resolve(); }
    showToast('正在验证 GitHub 令牌...');
    return fetch('https://api.github.com/user', {
      headers: { 'Authorization': 'Bearer ' + clean, 'Accept': 'application/vnd.github+json' }
    }).then(function (res) {
      return res.json().then(function (user) {
        if (!res.ok || !user || !user.login) throw new Error((user && user.message) || '令牌验证失败');
        cfg.ghToken = clean;
        cfg.ghUser = user.login;
        if (!cfg.ghRepo) cfg.ghRepo = user.login + '/phone-images';
        if (!cfg.ghBranch) cfg.ghBranch = 'main';
        currentMode = 'github';
        saveCfg();
        return ensureGithubRepo(clean, 'phone-images').then(function () {
          updateAccountButton();
          openGithubModal();
          renderActivePanel();
          showToast('已连接 GitHub：' + user.login);
        });
      });
    }).catch(function (err) {
      showToast((err && err.message) ? err.message : '验证失败');
    });
  }

  function handleOAuthCallback() {
    var hash = window.location.hash || '';
    if (!hash) return;
    if (hash.indexOf('gh_token=') !== -1) {
      var m = hash.match(/gh_token=([^&]+)/);
      var token = m ? decodeURIComponent(m[1]) : '';
      history.replaceState(null, '', window.location.pathname + window.