/* =========================================================
   角色记忆详情页 (apps/memory/memory-detail.js ?v=1)
   - 上半屏挂载独立 3D 小行星引擎 (memory-planet-3d.js)
   - 下半屏承接当下状态卡 + 核心/短期/长期联动列表 + 一键沉淀
   ========================================================= */
(function () {
  var NO_AUTO = 'autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"';
  var SVG_CLOSE = '<svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';

  var viewEl = null;
  var stateModalEl = null;
  var planetCtrl = null;
  var curCharId = '';
  var curLayer = 'all';
  var highlightId = '';
  var distilling = false;
  var hooks = {};

  function esc(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function formatDate(ts) {
    var d = new Date(ts || Date.now());
    return (d.getMonth() + 1) + '月' + d.getDate() + '日 ' +
      String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }

  function bindPress(el) {
    if (hooks.bindPress) hooks.bindPress(el);
  }

  function toast(msg) {
    if (hooks.showToast) hooks.showToast(msg);
  }

  function copyStr(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast('已复制记忆内容'); }).catch(function () {});
    } else {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch (e) {}
      ta.remove();
      toast('已复制记忆内容');
    }
  }

  function getCharMemories() {
    var Core = window._PhoneMemoryCore;
    if (!Core) return [];
    return Core.getMemories().filter(function (m) { return m.charId === curCharId; });
  }

  function renderLayerBar(list) {
    var bar = viewEl && viewEl.querySelector('#mmPlanetLayerBar');
    if (!bar) return;
    var cCore = 0, cShort = 0, cLong = 0;
    list.forEach(function (m) {
      if (m.layer === 'core') cCore++;
      else if (m.layer === 'short') cShort++;
      else cLong++;
    });

    var tabs = [
      { id: 'all', label: '全部 ' + list.length },
      { id: 'core', label: '核心 ' + cCore },
      { id: 'short', label: '短期 ' + cShort },
      { id: 'long', label: '长期 ' + cLong }
    ];

    bar.innerHTML =
      '<div class="mm-layer-pills">' +
        tabs.map(function (t) {
          return '<button class="mm-layer-pill' + (curLayer === t.id ? ' active' : '') + '" data-p-layer="' + t.id + '" type="button">' + t.label + '</button>';
        }).join('') +
      '</div>' +
      (cShort > 0 ? '<button class="mm-distill-btn" id="mmDistillBtn" type="button">' + (distilling ? '沉淀中…' : '沉淀短期') + '</button>' : '');

    bar.querySelectorAll('button').forEach(bindPress);
  }

  function renderListBody(list) {
    var scroll = viewEl && viewEl.querySelector('#mmPlanetScroll');
    var Core = window._PhoneMemoryCore;
    if (!scroll || !Core) return;

    var stateHtml = '';
    if (curLayer === 'all' || curLayer === 'core') {
      var st = Core.getCharState(curCharId);
      stateHtml =
        '<div class="mm-state-card" id="mmStateCard">' +
          '<div class="mm-state-head">' +
            '<span class="mm-state-title">当下状态卡</span>' +
            '<button class="mm-mini-btn" id="mmEditStateBtn" type="button">编辑</button>' +
          '</div>' +
          '<div class="mm-state-grid">' +
            '<div class="mm-state-box"><div class="mm-state-k">关系状态</div><div class="mm-state-v">' + esc(st.relation || '未记录') + '</div></div>' +
            '<div class="mm-state-box"><div class="mm-state-k">近期情绪</div><div class="mm-state-v">' + esc(st.mood || '平稳') + '</div></div>' +
            '<div class="mm-state-box is-full"><div class="mm-state-k">当下动态 / 近期约定</div><div class="mm-state-v">' + esc(st.current || '点击右上角编辑，记录此刻状态') + '</div></div>' +
          '</div>' +
        '</div>';
    }

    var filtered = curLayer === 'all'
      ? list.slice()
      : list.filter(function (m) { return m.layer === curLayer; });

    var orderMap = { core: 0, short: 1, long: 2 };
    filtered.sort(function (a, b) {
      if (orderMap[a.layer] !== orderMap[b.layer]) return orderMap[a.layer] - orderMap[b.layer];
      return (b.createdAt || 0) - (a.createdAt || 0);
    });

    if (!filtered.length) {
      var emptyHint = curLayer === 'short'
        ? '聊天触发自动记忆后会先落入短期，攒够可一键沉淀到长期。'
        : '点右上角「+ 记一笔」录入记忆，上方 3D 小行星会实时生成。';
      scroll.innerHTML = stateHtml +
        '<div class="mm-empty">' +
          '<div class="mm-empty-title">当前层级暂无记忆</div>' +
          '<div class="mm-empty-sub">' + emptyHint + '</div>' +
        '</div>';
    } else {
      scroll.innerHTML = stateHtml + '<div class="mm-mem-list">' + filtered.map(function (m) {
        var layerName = m.layer === 'core' ? '核心' : (m.layer === 'short' ? '短期' : '长期');
        var kws = Array.isArray(m.keywords) ? m.keywords : [];
        var isHi = highlightId === m.id;
        return (
          '<div class="mm-mem-card' + (isHi ? ' is-highlight' : '') + '" data-mem-card="' + esc(m.id) + '">' +
            '<div class="mm-mem-top">' +
              '<div class="mm-tags">' +
                '<span class="mm-tag' + (m.layer === 'core' ? ' is-core' : '') + '">' + layerName + '</span>' +
                (m.isArc ? '<span class="mm-tag is-arc">未完约定</span>' : '') +
                (m.hasVector ? '<span class="mm-tag">向量</span>' : '') +
              '</div>' +
              '<span class="mm-date">' + esc(formatDate(m.createdAt)) + '</span>' +
            '</div>' +
            '<div class="mm-mem-text">' + esc(m.content) + '</div>' +
            (kws.length ? '<div class="mm-kw-row">' + kws.map(function (k) { return '<span class="mm-kw-chip">#' + esc(k) + '</span>'; }).join('') + '</div>' : '') +
            '<div class="mm-mem-foot">' +
              '<div class="mm-foot-group">' +
                '<button class="mm-mini-btn' + (m.layer === 'core' ? ' is-active' : '') + '" data-p-core="' + esc(m.id) + '" type="button">' + (m.layer === 'core' ? '已置核心' : '升为核心') + '</button>' +
                '<button class="mm-mini-btn' + (m.isArc ? ' is-active' : '') + '" data-p-arc="' + esc(m.id) + '" type="button">' + (m.isArc ? '已兑现' : '未完约定') + '</button>' +
              '</div>' +
              '<div class="mm-foot-group">' +
                '<button class="mm-mini-btn" data-p-copy="' + esc(m.id) + '" type="button">复制</button>' +
                '<button class="mm-mini-btn" data-p-edit="' + esc(m.id) + '" type="button">编辑</button>' +
                '<button class="mm-mini-btn is-danger" data-p-del="' + esc(m.id) + '" type="button">删除</button>' +
              '</div>' +
            '</div>' +
          '</div>'
        );
      }).join('') + '</div>';
    }

    scroll.querySelectorAll('button').forEach(bindPress);
  }

  function refresh() {
    if (!viewEl || !viewEl.classList.contains('is-open') || !curCharId) return;
    var Core = window._PhoneMemoryCore;
    var list = getCharMemories();
    renderLayerBar(list);
    renderListBody(list);
    if (planetCtrl) {
      planetCtrl.update({
        memories: list,
        activeLayer: curLayer,
        selectedId: highlightId,
        avatar: Core.getCharAvatar(curCharId),
        fallbackChar: Core.getCharName(curCharId)
      });
    }
  }

  function handlePlanetSelect(id) {
    highlightId = id;
    if (id === 'core') {
      curLayer = 'core';
      refresh();
      var sc = viewEl.querySelector('#mmPlanetScroll');
      if (sc) sc.scrollTop = 0;
      return;
    }
    var hit = getCharMemories().find(function (m) { return m.id === id; });
    if (hit && curLayer !== 'all' && curLayer !== hit.layer) curLayer = hit.layer;
    refresh();
    setTimeout(function () {
      var card = viewEl && viewEl.querySelector('[data-mem-card="' + id + '"]');
      if (card) card.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 40);
  }

  function openStateModal() {
    var Core = window._PhoneMemoryCore;
    if (!Core || !stateModalEl) return;
    var st = Core.getCharState(curCharId);
    stateModalEl.querySelector('#mmStateRelation').value = st.relation;
    stateModalEl.querySelector('#mmStateMood').value = st.mood;
    stateModalEl.querySelector('#mmStateCurrent').value = st.current;
    stateModalEl.classList.add('open');
  }

  function closeStateModal() {
    if (stateModalEl) stateModalEl.classList.remove('open', 'is-kb-open');
  }

  function open(charId) {
    var Core = window._PhoneMemoryCore;
    if (!viewEl || !Core) return;
    curCharId = charId || 'global';
    curLayer = 'all';
    highlightId = '';

    var titleEl = viewEl.querySelector('#mmPlanetTitle');
    if (titleEl) titleEl.textContent = Core.getCharName(curCharId);

    viewEl.classList.add('is-mounted');
    requestAnimationFrame(function () {
      viewEl.classList.add('is-open');
      if (planetCtrl) { planetCtrl.destroy(); planetCtrl = null; }
      var canvas = viewEl.querySelector('#mmPlanetCanvas');
      if (window._PhoneMemoryPlanet3D && canvas) {
        planetCtrl = window._PhoneMemoryPlanet3D.create(canvas, { onSelect: handlePlanetSelect });
      }
      refresh();
    });
  }

  function close() {
    if (planetCtrl) { planetCtrl.destroy(); planetCtrl = null; }
    if (viewEl) {
      viewEl.classList.remove('is-open');
      setTimeout(function () {
        if (viewEl && !viewEl.classList.contains('is-open')) viewEl.classList.remove('is-mounted');
      }, 310);
    }
    curCharId = '';
  }

  function mount(wrapEl, optHooks) {
    hooks = optHooks || {};
    if (!wrapEl) return;

    var div = document.createElement('div');
    div.className = 'mm-planet-view';
    div.id = 'mmPlanetView';
    div.innerHTML =
      '<div class="mm-header">' +
        '<div class="mm-header-left">' +
          '<div class="mu-back-sm" id="mmPlanetBackBtn" aria-label="返回">' +
            '<svg viewBox="0 0 24 24"><polyline points="15 18 9 12 15 6"></polyline></svg>' +
          '</div>' +
          '<div class="mm-title" id="mmPlanetTitle">角色记忆</div>' +
        '</div>' +
        '<div class="mm-header-actions">' +
          '<button class="mm-pill-btn" id="mmPlanetAddBtn" type="button">+ 记一笔</button>' +
        '</div>' +
      '</div>' +
      '<div class="mm-planet-stage">' +
        '<canvas class="mm-planet-canvas" id="mmPlanetCanvas"></canvas>' +
        '<div class="mm-planet-legend"><span>主星 核心</span><span>内轨 短期</span><span>外轨 长期</span></div>' +
        '<div class="mm-planet-hint">拖动旋转 · 点击星体</div>' +
      '</div>' +
      '<div class="mm-layer-bar" id="mmPlanetLayerBar"></div>' +
      '<div class="mm-planet-scroll" id="mmPlanetScroll"></div>';

    var stModal = document.createElement('div');
    stModal.className = 'mm-modal';
    stModal.id = 'mmStateModal';
    stModal.innerHTML =
      '<div class="mm-dialog">' +
        '<div class="mm-dialog-head">' +
          '<div class="mm-dialog-title">编辑当下状态卡</div>' +
          '<button class="mm-icon-circle" id="mmCloseStateModal" type="button" aria-label="关闭">' + SVG_CLOSE + '</button>' +
        '</div>' +
        '<div class="mm-field" style="margin-top:0;"><div class="mm-label">关系状态</div><div class="mm-input-box"><input type="text" class="mm-input" id="mmStateRelation" placeholder="例如：刚和好 / 热恋期 / 搭档" ' + NO_AUTO + ' /></div></div>' +
        '<div class="mm-field"><div class="mm-label">近期情绪</div><div class="mm-input-box"><input type="text" class="mm-input" id="mmStateMood" placeholder="例如：有点粘人 / 平静" ' + NO_AUTO + ' /></div></div>' +
        '<div class="mm-field"><div class="mm-label">当下动态 / 近期约定</div><div class="mm-input-box"><textarea class="mm-textarea" id="mmStateCurrent" placeholder="例如：约好周末去吃热关东煮" ' + NO_AUTO + '></textarea></div></div>' +
        '<button class="mm-primary-btn" id="mmSaveStateBtn" type="button">保存状态</button>' +
      '</div>';

    wrapEl.appendChild(div);
    wrapEl.appendChild(stModal);
    viewEl = div;
    stateModalEl = stModal;

    bindPress(div.querySelector('#mmPlanetBackBtn'));
    bindPress(div.querySelector('#mmPlanetAddBtn'));
    bindPress(stModal.querySelector('#mmCloseStateModal'));
    bindPress(stModal.querySelector('#mmSaveStateBtn'));

    div.querySelector('#mmPlanetBackBtn').addEventListener('click', close);
    div.querySelector('#mmPlanetAddBtn').addEventListener('click', function () {
      if (hooks.openMemoryModal) hooks.openMemoryModal(null, curCharId, curLayer === 'all' ? 'long' : curLayer);
    });

    stModal.querySelector('#mmCloseStateModal').addEventListener('click', closeStateModal);
    stModal.addEventListener('click', function (e) { if (e.target === stModal) closeStateModal(); });
    stModal.querySelector('#mmSaveStateBtn').addEventListener('click', function () {
      var Core = window._PhoneMemoryCore;
      if (!Core) return;
      Core.setCharState(curCharId, {
        relation: stModal.querySelector('#mmStateRelation').value.trim(),
        mood: stModal.querySelector('#mmStateMood').value.trim(),
        current: stModal.querySelector('#mmStateCurrent').value.trim()
      });
      closeStateModal();
      refresh();
      toast('已更新当下状态');
    });

    div.querySelector('#mmPlanetLayerBar').addEventListener('click', function (e) {
      var pill = e.target.closest('[data-p-layer]');
      if (pill) {
        curLayer = pill.getAttribute('data-p-layer');
        highlightId = '';
        refresh();
        return;
      }
      if (e.target.closest('#mmDistillBtn') && !distilling) {
        var Core = window._PhoneMemoryCore;
        if (!Core) return;
        distilling = true;
        refresh();
        toast('正在沉淀短期记忆…');
        Core.distillShortToLong(curCharId).then(function () {
          distilling = false;
          curLayer = 'long';
          refresh();
          toast('已沉淀为长期记忆');
        }).catch(function (err) {
          distilling = false;
          refresh();
          toast((err && err.message) || '沉淀失败');
        });
      }
    });

    div.querySelector('#mmPlanetScroll').addEventListener('click', function (e) {
      var Core = window._PhoneMemoryCore;
      if (!Core) return;
      if (e.target.closest('#mmEditStateBtn')) { openStateModal(); return; }

      var coreBtn = e.target.closest('[data-p-core]');
      if (coreBtn) {
        var cid = coreBtn.getAttribute('data-p-core');
        var item = getCharMemories().find(function (m) { return m.id === cid; });
        if (item) {
          Core.updateMemory(cid, { layer: item.layer === 'core' ? 'long' : 'core' }).then(refresh);
        }
        return;
      }

      var arcBtn = e.target.closest('[data-p-arc]');
      if (arcBtn) {
        var aid = arcBtn.getAttribute('data-p-arc');
        var aItem = getCharMemories().find(function (m) { return m.id === aid; });
        if (aItem) Core.updateMemory(aid, { isArc: !aItem.isArc }).then(refresh);
        return;
      }

      var copyBtn = e.target.closest('[data-p-copy]');
      if (copyBtn) {
        var cpItem = getCharMemories().find(function (m) { return m.id === copyBtn.getAttribute('data-p-copy'); });
        if (cpItem) copyStr(cpItem.content);
        return;
      }

      var editBtn = e.target.closest('[data-p-edit]');
      if (editBtn) {
        var eItem = getCharMemories().find(function (m) { return m.id === editBtn.getAttribute('data-p-edit'); });
        if (eItem && hooks.openMemoryModal) hooks.openMemoryModal(eItem, curCharId, eItem.layer);
        return;
      }

      var delBtn = e.target.closest('[data-p-del]');
      if (delBtn) {
        if (!confirm('确定删除这条记忆吗？')) return;
        Core.deleteMemory(delBtn.getAttribute('data-p-del'));
        refresh();
        toast('已删除记忆');
      }
    });
  }

  window._PhoneMemoryDetail = { mount: mount, open: open, close: close, refresh: refresh };
})();
