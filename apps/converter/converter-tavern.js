/* ===== 转换器 · ST 酒馆双向互转引擎（角色卡 PNG/JSON/TXT + 世界书 JSON/TXT） ===== */
(function () {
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

  function utf8ToBase64(str) {
    var bytes = new TextEncoder().encode(String(str || ''));
    var chunkSize = 0x8000;
    var parts = [];
    for (var i = 0; i < bytes.length; i += chunkSize) {
      parts.push(String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize)));
    }
    return btoa(parts.join(''));
  }

  function base64ToUtf8(b64) {
    var bin = atob(String(b64 || '').replace(/\s+/g, ''));
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder('utf-8').decode(bytes);
  }

  function decodeBufferSmart(buffer) {
    var u8 = new Uint8Array(buffer);
    if (u8.length >= 3 && u8[0] === 0xef && u8[1] === 0xbb && u8[2] === 0xbf) {
      return new TextDecoder('utf-8').decode(u8.subarray(3));
    }
    var utf8 = new TextDecoder('utf-8', { fatal: false }).decode(u8);
    if ((utf8.match(/\uFFFD/g) || []).length > 3) {
      try {
        return new TextDecoder('gb18030').decode(u8);
      } catch (e) {}
    }
    return utf8;
  }

  function emptyCharacter() {
    return {
      name: '',
      description: '',
      personality: '',
      scenario: '',
      first_mes: '',
      mes_example: '',
      creator_notes: '',
      tags: [],
      coverDataUrl: ''
    };
  }

  function normalizeCharacterJson(raw, coverDataUrl) {
    if (!raw || typeof raw !== 'object') throw new Error('无法识别的角色卡 JSON 格式');
    var src = (raw.spec === 'chara_card_v2' && raw.data && typeof raw.data === 'object')
      ? raw.data
      : (raw.data && typeof raw.data === 'object' && (raw.data.name || raw.data.description) ? raw.data : raw);

    var tags = [];
    if (Array.isArray(src.tags)) {
      tags = src.tags.map(function (t) { return String(t || '').trim(); }).filter(Boolean);
    }
    return {
      name: String(src.name || raw.name || '').trim(),
      description: String(src.description || raw.description || '').trim(),
      personality: String(src.personality || raw.personality || '').trim(),
      scenario: String(src.scenario || raw.scenario || '').trim(),
      first_mes: String(src.first_mes || raw.first_mes || '').trim(),
      mes_example: String(src.mes_example || raw.mes_example || '').trim(),
      creator_notes: String(src.creator_notes || raw.creator_notes || '').trim(),
      tags: tags,
      coverDataUrl: coverDataUrl || ''
    };
  }

  function readPngCharaJson(buffer) {
    var bytes = new Uint8Array(buffer);
    var dv = new DataView(buffer);
    var sig = [137, 80, 78, 71, 13, 10, 26, 10];
    if (bytes.length < 24) throw new Error('无效的 PNG 文件');
    for (var s = 0; s < 8; s++) {
      if (bytes[s] !== sig[s]) throw new Error('该文件不是标准 PNG 图片');
    }

    var pos = 8;
    var charaB64 = '';
    while (pos + 12 <= bytes.length) {
      var len = dv.getUint32(pos, false);
      var type = String.fromCharCode(bytes[pos + 4], bytes[pos + 5], bytes[pos + 6], bytes[pos + 7]);
      var dataStart = pos + 8;
      var dataEnd = dataStart + len;
      if (dataEnd > bytes.length) break;

      if (type === 'tEXt') {
        var zeroIdx = -1;
        for (var i = dataStart; i < dataEnd; i++) {
          if (bytes[i] === 0) { zeroIdx = i; break; }
        }
        if (zeroIdx !== -1) {
          var key = new TextDecoder('latin1').decode(bytes.subarray(dataStart, zeroIdx));
          if (key === 'chara' || key === 'ccv3') {
            charaB64 = new TextDecoder('latin1').decode(bytes.subarray(zeroIdx + 1, dataEnd));
            if (key === 'chara') break;
          }
        }
      } else if (type === 'iTXt') {
        var z1 = -1;
        for (var j = dataStart; j < dataEnd; j++) {
          if (bytes[j] === 0) { z1 = j; break; }
        }
        if (z1 !== -1) {
          var iKey = new TextDecoder('latin1').decode(bytes.subarray(dataStart, z1));
          if (iKey === 'chara' && z1 + 3 < dataEnd && bytes[z1 + 1] === 0) {
            var p = z1 + 3;
            while (p < dataEnd && bytes[p] !== 0) p++;
            p++;
            while (p < dataEnd && bytes[p] !== 0) p++;
            p++;
            if (p < dataEnd) {
              charaB64 = new TextDecoder('utf-8').decode(bytes.subarray(p, dataEnd));
              break;
            }
          }
        }
      }
      pos = dataEnd + 4;
    }

    if (!charaB64) throw new Error('未在该 PNG 中检测到酒馆角色卡数据（chara）');
    var jsonStr = base64ToUtf8(charaB64);
    return JSON.parse(jsonStr);
  }

  function injectCharaIntoPng(pngBuffer, jsonStr) {
    var bytes = new Uint8Array(pngBuffer);
    var dv = new DataView(pngBuffer);
    var sig = [137, 80, 78, 71, 13, 10, 26, 10];
    for (var s = 0; s < 8; s++) {
      if (bytes[s] !== sig[s]) throw new Error('封面转换 PNG 失败');
    }

    var chunks = [bytes.subarray(0, 8)];
    var pos = 8;
    var iendChunk = null;

    while (pos + 12 <= bytes.length) {
      var len = dv.getUint32(pos, false);
      var type = String.fromCharCode(bytes[pos + 4], bytes[pos + 5], bytes[pos + 6], bytes[pos + 7]);
      var chunkEnd = pos + 12 + len;
      if (chunkEnd > bytes.length) break;

      var skip = false;
      if (type === 'tEXt' || type === 'iTXt') {
        var prefix = new TextDecoder('latin1').decode(bytes.subarray(pos + 8, Math.min(pos + 16, chunkEnd - 4)));
        if (prefix.indexOf('chara\0') === 0 || prefix.indexOf('ccv3\0') === 0) skip = true;
      }

      if (type === 'IEND') {
        iendChunk = bytes.subarray(pos, chunkEnd);
        break;
      } else if (!skip) {
        chunks.push(bytes.subarray(pos, chunkEnd));
      }
      pos = chunkEnd;
    }

    var keyBytes = new TextEncoder().encode('chara');
    var valBytes = new TextEncoder().encode(utf8ToBase64(jsonStr));
    var data = new Uint8Array(keyBytes.length + 1 + valBytes.length);
    data.set(keyBytes, 0);
    data[keyBytes.length] = 0;
    data.set(valBytes, keyBytes.length + 1);

    var typeAndData = new Uint8Array(4 + data.length);
    typeAndData[0] = 0x74; // t
    typeAndData[1] = 0x45; // E
    typeAndData[2] = 0x58; // X
    typeAndData[3] = 0x74; // t
    typeAndData.set(data, 4);

    var textChunk = new Uint8Array(12 + data.length);
    var tdv = new DataView(textChunk.buffer);
    tdv.setUint32(0, data.length, false);
    textChunk.set(typeAndData, 4);
    tdv.setUint32(8 + data.length, crc32(typeAndData), false);

    chunks.push(textChunk);
    if (iendChunk) chunks.push(iendChunk);

    return new Blob(chunks, { type: 'image/png' });
  }

  function renderCoverToPngBuffer(coverSource, fallbackName) {
    return new Promise(function (resolve, reject) {
      if (!coverSource) {
        var c0 = document.createElement('canvas');
        c0.width = 512;
        c0.height = 512;
        var ctx0 = c0.getContext('2d');
        ctx0.fillStyle = '#2c2c2e';
        ctx0.fillRect(0, 0, 512, 512);
        ctx0.fillStyle = '#f2f2f7';
        ctx0.font = 'bold 180px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
        ctx0.textAlign = 'center';
        ctx0.textBaseline = 'middle';
        var initial = String(fallbackName || 'ST').trim().slice(0, 1).toUpperCase() || 'S';
        ctx0.fillText(initial, 256, 266);
        c0.toBlob(function (b) {
          if (!b) { reject(new Error('生成默认封面失败')); return; }
          b.arrayBuffer().then(resolve).catch(reject);
        }, 'image/png');
        return;
      }

      var img = new Image();
      img.onload = function () {
        var maxSide = 1200;
        var w = img.width;
        var h = img.height;
        if (w > maxSide || h > maxSide) {
          var r = Math.min(maxSide / w, maxSide / h);
          w = Math.round(w * r);
          h = Math.round(h * r);
        }
        var c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        c.toBlob(function (b) {
          if (!b) { reject(new Error('封面编码失败')); return; }
          b.arrayBuffer().then(resolve).catch(reject);
        }, 'image/png');
      };
      img.onerror = function () { reject(new Error('封面图片加载失败')); };
      img.src = coverSource;
    });
  }

  function parseCharacterText(text, fallbackName) {
    var out = emptyCharacter();
    var raw = String(text || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
    if (!raw) return out;

    var map = [
      { key: 'name', re: /^(?:[#*>\-\s【\[]*)(?:角色名称\vert{}角色名\vert{}姓名\vert{}名称\vert{}名字\vert{}name)(?:[】\]\*]*)\s*[:：]?\s*(.*)$/i },
      { key: 'description', re: /^(?:[#*>\-\s【\[]*)(?:角色描述\vert{}角色设定\vert{}人物设定\vert{}人设\vert{}简介\vert{}描述\vert{}description)(?:[】\]\*]*)\s*[:：]?\s*(.*)$/i },
      { key: 'personality', re: /^(?:[#*>\-\s【\[]*)(?:性格特征\vert{}性格\vert{}personality)(?:[】\]\*]*)\s*[:：]?\s*(.*)$/i },
      { key: 'scenario', re: /^(?:[#*>\-\s【\[]*)(?:场景设定\vert{}背景设定\vert{}场景\vert{}背景\vert{}scenario)(?:[】\]\*]*)\s*[:：]?\s*(.*)$/i },
      { key: 'first_mes', re: /^(?:[#*>\-\s【\[]*)(?:开场白\vert{}首句\vert{}问候语\vert{}first_mes\vert{}first message)(?:[】\]\*]*)\s*[:：]?\s*(.*)$/i },
      { key: 'mes_example', re: /^(?:[#*>\-\s【\[]*)(?:对话示例\vert{}示例对话\vert{}语录\vert{}mes_example\vert{}example)(?:[】\]\*]*)\s*[:：]?\s*(.*)$/i },
      { key: 'creator_notes', re: /^(?:[#*>\-\s【\[]*)(?:创作者备注\vert{}作者备注\vert{}备注\vert{}creator_notes\vert{}notes)(?:[】\]\*]*)\s*[:：]?\s*(.*)$/i }
    ];

    var lines = raw.split('\n');
    var buckets = { name: [], description: [], personality: [], scenario: [], first_mes: [], mes_example: [], creator_notes: [] };
    var currentKey = '';
    var matchedHeader = false;

    lines.forEach(function (line) {
      var trimmed = line.trim();
      var hit = null;
      if (trimmed.length <= 42) {
        for (var i = 0; i < map.length; i++) {
          var m = trimmed.match(map[i].re);
          if (m) {
            hit = { key: map[i].key, rest: (m[1] || '').trim() };
            break;
          }
        }
      }
      if (hit) {
        matchedHeader = true;
        currentKey = hit.key;
        if (hit.rest) buckets[currentKey].push(hit.rest);
      } else if (currentKey) {
        buckets[currentKey].push(line);
      } else {
        buckets.description.push(line);
      }
    });

    if (!matchedHeader) {
      out.name = String(fallbackName || '').trim();
      out.description = raw;
      return out;
    }

    out.name = buckets.name.join(' ').trim() || String(fallbackName || '').trim();
    out.description = buckets.description.join('\n').trim();
    out.personality = buckets.personality.join('\n').trim();
    out.scenario = buckets.scenario.join('\n').trim();
    out.first_mes = buckets.first_mes.join('\n').trim();
    out.mes_example = buckets.mes_example.join('\n').trim();
    out.creator_notes = buckets.creator_notes.join('\n').trim();
    return out;
  }

  function buildTavernJson(charObj) {
    var c = charObj || emptyCharacter();
    var name = String(c.name || '').trim() || '未命名角色';
    var description = String(c.description || '').trim();
    var personality = String(c.personality || '').trim();
    var scenario = String(c.scenario || '').trim();
    var firstMes = String(c.first_mes || '').trim();
    var mesExample = String(c.mes_example || '').trim();
    var creatorNotes = String(c.creator_notes || '').trim();
    var tags = Array.isArray(c.tags) ? c.tags : [];

    var payload = {
      name: name,
      description: description,
      personality: personality,
      scenario: scenario,
      first_mes: firstMes,
      mes_example: mesExample,
      creatorcomment: creatorNotes,
      tags: tags,
      spec: 'chara_card_v2',
      spec_version: '2.0',
      data: {
        name: name,
        description: description,
        personality: personality,
        scenario: scenario,
        first_mes: firstMes,
        mes_example: mesExample,
        creator_notes: creatorNotes,
        system_prompt: '',
        post_history_instructions: '',
        alternate_greetings: [],
        tags: tags,
        creator: '',
        character_version: '1.0',
        extensions: {}
      }
    };
    return JSON.stringify(payload, null, 2);
  }

  function buildCharacterText(charObj) {
    var c = charObj || emptyCharacter();
    var parts = [];
    if (c.name) parts.push('【角色名称】\n' + c.name.trim());
    if (c.description) parts.push('【角色描述】\n' + c.description.trim());
    if (c.personality) parts.push('【性格特征】\n' + c.personality.trim());
    if (c.scenario) parts.push('【场景设定】\n' + c.scenario.trim());
    if (c.first_mes) parts.push('【开场白】\n' + c.first_mes.trim());
    if (c.mes_example) parts.push('【对话示例】\n' + c.mes_example.trim());
    if (c.creator_notes) parts.push('【创作者备注】\n' + c.creator_notes.trim());
    return parts.join('\n\n');
  }

  function parseCharacterFile(file) {
    var nameLower = (file.name || '').toLowerCase();
    var baseName = (file.name || '').replace(/\.[^.]+$/, '').trim();

    if (/\.png$/i.test(nameLower) || file.type === 'image/png') {
      return Promise.all([
        file.arrayBuffer(),
        new Promise(function (resolve) {
          var r = new FileReader();
          r.onload = function () { resolve(r.result || ''); };
          r.onerror = function () { resolve(''); };
          r.readAsDataURL(file);
        })
      ]).then(function (res) {
        var json = readPngCharaJson(res[0]);
        var charObj = normalizeCharacterJson(json, res[1]);
        if (!charObj.name) charObj.name = baseName;
        return { sourceType: 'png', character: charObj };
      });
    }

    return file.arrayBuffer().then(function (buf) {
      var text = decodeBufferSmart(buf);
      if (/\.json$/i.test(nameLower) || /^\s*\{/.test(text)) {
        try {
          var parsed = JSON.parse(text);
          var charObj = normalizeCharacterJson(parsed, '');
          if (!charObj.name) charObj.name = baseName;
          return { sourceType: 'json', character: charObj };
        } catch (e) {
          if (/\.json$/i.test(nameLower)) throw new Error('JSON 解析失败，请检查文件格式');
        }
      }
      return { sourceType: 'text', character: parseCharacterText(text, baseName) };
    });
  }

  function buildTavernPngBlob(charObj) {
    var jsonStr = buildTavernJson(charObj);
    return renderCoverToPngBuffer(charObj && charObj.coverDataUrl, charObj && charObj.name).then(function (pngBuf) {
      return injectCharaIntoPng(pngBuf, jsonStr);
    });
  }

  /* ====== 世界书双向互转（JSON ↔ TXT） ====== */
  function parseLorebookJson(raw) {
    if (!raw || typeof raw !== 'object') throw new Error('无法识别的世界书 JSON');
    var list = [];
    var entries = raw.entries;
    if (Array.isArray(entries)) {
      list = entries;
    } else if (entries && typeof entries === 'object') {
      list = Object.keys(entries).map(function (k) { return entries[k]; });
    } else if (Array.isArray(raw)) {
      list = raw;
    }
    return list.filter(Boolean).map(function (item, idx) {
      var keys = Array.isArray(item.key) ? item.key : (Array.isArray(item.keys) ? item.keys : []);
      return {
        comment: String(item.comment || item.name || ('条目 ' + (idx + 1))).trim(),
        keys: keys.map(function (k) { return String(k || '').trim(); }).filter(Boolean),
        content: String(item.content || '').trim()
      };
    }).filter(function (e) { return e.comment || e.content; });
  }

  function parseLorebookText(text) {
    var raw = String(text || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
    if (!raw) return [];

    var blocks = raw.split(/\n(?=\s*(?:【[^】]+】|##+\s+.+))/g);
    var entries = [];

    blocks.forEach(function (blk, idx) {
      var lines = blk.trim().split('\n');
      if (!lines.length) return;
      var first = lines[0].trim();
      var title = '';
      var bodyLines = lines;

      var m1 = first.match(/^【([^】]+)】(.*)$/);
      var m2 = first.match(/^##+\s+(.+)$/);
      if (m1) {
        title = m1[1].trim();
        bodyLines = (m1[2] && m1[2].trim() ? [m1[2].trim()] : []).concat(lines.slice(1));
      } else if (m2) {
        title = m2[1].trim();
        bodyLines = lines.slice(1);
      } else {
        title = '条目 ' + (idx + 1);
      }

      var keys = [];
      var contentLines = [];
      bodyLines.forEach(function (ln) {
        var t = ln.trim();
        var km = t.match(/^(?:关键词|触发词|keys?|keywords?)\s*[:：]\s*(.+)$/i);
        var cm = t.match(/^(?:内容|正文|content)\s*[:：]\s*(.*)$/i);
        if (km && !keys.length) {
          keys = km[1].split(/[,，、;；]/).map(function (s) { return s.trim(); }).filter(Boolean);
        } else if (cm && !contentLines.length) {
          if (cm[1].trim()) contentLines.push(cm[1].trim());
        } else {
          contentLines.push(ln);
        }
      });

      var content = contentLines.join('\n').trim();
      if (!keys.length && title) keys = [title];
      if (content || title) {
        entries.push({ comment: title || ('条目 ' + (entries.length + 1)), keys: keys, content: content });
      }
    });

    return entries;
  }

  function buildLorebookText(entries) {
    return (entries || []).map(function (e, idx) {
      var title = (e.comment || ('条目 ' + (idx + 1))).trim();
      var keysStr = (e.keys || []).join('，');
      var lines = ['【' + title + '】'];
      if (keysStr) lines.push('关键词：' + keysStr);
      if (e.content) lines.push('内容：' + e.content.trim());
      return lines.join('\n');
    }).join('\n\n');
  }

  function buildLorebookJson(entries) {
    var map = {};
    (entries || []).forEach(function (e, idx) {
      map[String(idx)] = {
        uid: idx,
        key: Array.isArray(e.keys) ? e.keys : [],
        keysecondary: [],
        comment: String(e.comment || ('条目 ' + (idx + 1))),
        content: String(e.content || ''),
        constant: false,
        selective: true,
        selectiveLogic: 0,
        addMemo: true,
        order: 100,
        position: 0,
        disable: false,
        probability: 100,
        useProbability: true
      };
    });
    return JSON.stringify({ entries: map }, null, 2);
  }

  function parseLorebookFile(file) {
    var nameLower = (file.name || '').toLowerCase();
    return file.arrayBuffer().then(function (buf) {
      var text = decodeBufferSmart(buf);
      if (/\.json$/i.test(nameLower) || /^\s*[\{\[]/.test(text)) {
        try {
          var entries = parseLorebookJson(JSON.parse(text));
          return { sourceType: 'json', entries: entries, text: buildLorebookText(entries) };
        } catch (e) {
          if (/\.json$/i.test(nameLower)) throw new Error('世界书 JSON 解析失败');
        }
      }
      var list = parseLorebookText(text);
      return { sourceType: 'text', entries: list, text: text.trim() };
    });
  }

  window.PhoneConverterTavern = {
    emptyCharacter: emptyCharacter,
    parseCharacterFile: parseCharacterFile,
    parseCharacterText: parseCharacterText,
    buildTavernJson: buildTavernJson,
    buildCharacterText: buildCharacterText,
    buildTavernPngBlob: buildTavernPngBlob,
    parseLorebookFile: parseLorebookFile,
    parseLorebookText: parseLorebookText,
    buildLorebookText: buildLorebookText,
    buildLorebookJson: buildLorebookJson
  };
})();
