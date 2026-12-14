/* 角色记忆详情页：极简卡片列表 + 记忆搜索 + 回合管理 (?v=5) */
(function () {
  const SVG = {
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg>',
    down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6L6 18M6 6l12 12"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>'
  };

  const LAYER_LABEL = { core: '核心', short: '短期', long: '长期' };
  const CHANNEL_LABEL = { all: '通用', online: '线上', offline: '线下' };
  const FILTERS = [
    ['all', '全部'],
    ['core', '核心'],
    ['short', '短期'],
    ['long', '长期'],
    ['arc', '伏笔'],
    ['online', '线上'],
    ['offline', '线下']
  ];

  let rootEl = null;
  let detailEl = null;
  let modalMask = null;
  let curChar = null;
  let curFilter = 'all';
  let curQuery = '';
  let composing = false;
  let hooks = { onChanged: null, showToast: null };

  function C() {
    return window._PhoneMemoryCore;
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
  }

  function fmtDate(ts) {
    if (!ts) return '';
    const d = new Date(ts);
    return String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function toast(msg) {
    if (hooks.showToast) hooks.showToast(msg);
  }

  function notifyChanged() {
    if (hooks.onChanged) hooks.onChanged();
  }

  async function copyText(text) {
    const val = String(text || '');
    if (!val) return false;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(val);
        return true;
      }
    } catch (e) {}
    try {
      const ta = document.createElement('textarea');
      ta.value = val;
      ta.setAttribute('readonly', 'readonly');
      ta.style.cssText = 'position:fixed;top:-9999px;left:-9999px;opacity:0;';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return !!ok;
    } catch (e) {
      return false;
    }
  }

  function bindPress(container) {
    if (!container || container._memPressBound) return;
    container._memPressBound = true;
    let activeBtn = null;
    let startX = 0;
    let startY = 0;

    const clear = () => {
      if (activeBtn) {
        activeBtn.classList.remove('is-pressed');
        activeBtn = null;
      }
    };

    container.addEventListener('touchstart', e => {
      const btn = e.target.closest('button, .mem-session-item');
      if (!btn || !e.touches || !e.touches[0]) return;
      clear();
      activeBtn = btn;
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      btn.classList.add('is-pressed');
    }, { passive: true });

    container.addEventListener('touchmove', e => {
      if (!activeBtn || !e.touches || !e.touches[0]) return;
      const dx = Math.abs(e.touches[0].clientX - startX);
      const dy = Math.abs(e.touches[0].clientY - startY);
      if (dx > 10 || dy > 10) clear();
    }, { passive: true });

    container.addEventListener('touchend', clear, { passive: true });
    container.addEventListener('touchcancel', clear, { passive: true });

    container.addEventListener('mousedown', e => {
      const btn = e.target.closest('button, .mem-session-item');
      if (!btn) return;
      clear();
      activeBtn = btn;
      btn.classList.add('is-pressed');
    });
    container.addEventListener('mouseup', clear);
    container.addEventListener('mouseleave', clear);
  }

  function ensureShell() {
    if (!detailEl || detailEl._shellReady) return;
    detailEl._shellReady = true;
    detailEl.innerHTML =
      '<div class="mem-header">' +
        '<div class="mem-header-left">' +
          '<button type="button" class="mem-back" data-act="back" aria-label="返回">' + SVG.back + '</button>' +
          '<h2 class="mem-title" id="memDetailName"></h2>' +
        '</div>' +
        '<div class="mem-header-actions">' +
          '<button type="button" class="mem-pill-btn" data-act="sessions"><span id="memDetailSess">回合 1</span>' + SVG.down + '</button>' +
          '<button type="button" class="mem-icon-btn" data-act="add" aria-label="新增记忆">' + SVG.plus + '</button>' +
        '</div>' +
      '</div>' +
      '<div class="mem-detail-body">' +
        '<div class="mem-detail-hero" id="memDetailHero"></div>' +
        '<div class="mem-search-box">' +
          SVG.search +
          '<input type="text" class="mem-search-input" id="memSearchInput" autocomplete="off" placeholder="搜索记忆内容或关键词">' +
          '<button type="button" class="mem-search-clear" id="memSearchClear" data-act="clear-search" aria-label="清空搜索">' + SVG.close + '</button>' +
        '</div>' +
        '<div class="mem-filter-row" id="memFilterRow"></div>' +
        '<div class="mem-list-wrap" id="memListWrap"></div>' +
      '</div>';

    const searchInp = detailEl.querySelector('#memSearchInput');
    if (searchInp) {
      searchInp.addEventListener('compositionstart', () => { composing = true; });
      searchInp.addEventListener('compositionend', () => {
        composing = false;
        curQuery = searchInp.value.trim();
        syncSearchClear();
        renderListOnly();
      });
      searchInp.addEventListener('input', () => {
        if (composing) return;
        curQuery = searchInp.value.trim();
        syncSearchClear();
        renderListOnly();
      });
    }

    bindDetailEvents();
  }

  function syncSearchClear() {
    if (!detailEl) return;
    const clearBtn = detailEl.querySelector('#memSearchClear');
    if (clearBtn) clearBtn.classList.toggle('show', !!curQuery);
  }

  function mount(root, callbacks) {
    rootEl = root;
    hooks = Object.assign({ onChanged: null, showToast: null }, callbacks || {});

    detailEl = rootEl.querySelector('.mem-detail');
    if (!detailEl) {
      detailEl = document.createElement('div');
      detailEl.className = 'mem-detail';
      rootEl.appendChild(detailEl);
    }

    modalMask = rootEl.querySelector('.mem-modal-mask');
    if (!modalMask) {
      modalMask = document.createElement('div');
      modalMask.className = 'mem-modal-mask';
      rootEl.appendChild(modalMask);
      modalMask.addEventListener('click', e => {
        if (e.target === modalMask) closeModal();
      });
    }

    ensureShell();
    bindPress(detailEl);
    bindPress(modalMask);
  }

  function getActiveSessionInfo(charId) {
    const cCfg = C().getCharCfg(charId);
    const active = cCfg.sessions.find(s => s.id === cCfg.activeSessionId) || cCfg.sessions[0];
    return { cCfg, active };
  }

  function filterMemories(list) {
    let out = list;
    if (curFilter === 'arc') out = out.filter(it => it.isArc);
    else if (curFilter === 'online' || curFilter === 'offline') out = out.filter(it => it.channel === curFilter);
    else if (curFilter !== 'all') out = out.filter(it => it.layer === curFilter);

    if (curQuery) {
      const q = curQuery.toLowerCase();
      out = out.filter(it => {
        if ((it.content || '').toLowerCase().includes(q)) return true;
        return (it.keywords || []).some(k => String(k || '').toLowerCase().includes(q));
      });
    }
    return out;
  }

  function renderMemoryCard(it) {
    const tags = [];
    tags.push('<span class="mem-tag is-strong">' + (LAYER_LABEL[it.layer] || '长期') + '</span>');
    tags.push('<span class="mem-tag">' + (CHANNEL_LABEL[it.channel] || '通用') + '</span>');
    if (it.layer === 'core' && it.crossSession) tags.push('<span class="mem-tag">跨回合</span>');
    if (it.isArc) tags.push('<span class="mem-tag">未完伏笔</span>');
    if (it.pinned && it.layer !== 'core') tags.push('<span class="mem-tag">置顶</span>');

    const kws = (it.keywords || []).map(k => '<span class="mem-kw">#' + esc(k) + '</span>').join('');
    const hits = it.hits ? '<span class="mem-kw">命中 ' + it.hits + ' 次</span>' : '';

    return (
      '<div class="mem-item" data-id="' + esc(it.id) + '">' +
        '<div class="mem-item-top">' +
          '<div class="mem-tags">' + tags.join('') + '</div>' +
          '<div class="mem-item-time">' + esc(fmtDate(it.createdAt)) + '</div>' +
        '</div>' +
        '<div class="mem-item-text">' + esc(it.content) + '</div>' +
        '<div class="mem-item-foot">' +
          '<div class="mem-kw-list">' + kws + hits + '</div>' +
          '<div class="mem-item-ops">' +
            '<button type="button" class="mem-op-btn" data-op="copy" data-id="' + esc(it.id) + '">复制</button>' +
            '<button type="button" class="mem-op-btn" data-op="pin" data-id="' + esc(it.id) + '">' + (it.pinned ? '取消置顶' : '置顶') + '</button>' +
            '<button type="button" class="mem-op-btn" data-op="edit" data-id="' + esc(it.id) + '">编辑</button>' +
            '<button type="button" class="mem-op-btn is-danger" data-op="del" data-id="' + esc(it.id) + '">删除</button>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function renderListOnly() {
    if (!detailEl || !curChar) return;
    const listWrap = detailEl.querySelector('#memListWrap');
    const filterWrap = detailEl.querySelector('#memFilterRow');
    if (!listWrap) return;

    const allScoped = C().getMemories(curChar.id);
    const filtered = filterMemories(allScoped);

    if (filterWrap) {
      filterWrap.innerHTML = FILTERS.map(([id, label]) =>
        '<button type="button" class="mem-chip' + (curFilter === id ? ' active' : '') + '" data-filter="' + id + '">' + label + '</button>'
      ).join('');
    }

    if (!filtered.length) {
      listWrap.innerHTML = '<div class="mem-empty">' +
        (curQuery ? '未检索到匹配记忆。' : '当前筛选下暂无记忆，可点击右上角新增。') +
      '</div>';
    } else {
      listWrap.innerHTML = filtered.map(renderMemoryCard).join('');
    }
  }

  function applyHeroAvatar(avatarUrl) {
    if (!detailEl || !curChar || !avatarUrl) return;
    const box = detailEl.querySelector('#memDetailAvatar');
    if (!box) return;
    const initial = String(curChar.name || '?').trim().slice(0, 1);
    const img = document.createElement('img');
    img.src = avatarUrl;
    img.alt = '';
    img.onerror = () => {
      box.innerHTML = '<span>' + esc(initial) + '</span>';
    };
    box.innerHTML = '';
    box.appendChild(img);
  }

  function render() {
    if (!detailEl || !curChar) return;
    ensureShell();
    const { cCfg, active } = getActiveSessionInfo(curChar.id);
    const memories = C().getMemories(curChar.id);
    const effectiveSync = C().getEffectiveSync(curChar.id);
    const isOverride = typeof cCfg.syncOnlineOffline === 'boolean';

    const coreCnt = memories.filter(m => m.layer === 'core').length;
    const shortCnt = memories.filter(m => m.layer === 'short').length;
    const longCnt = memories.filter(m => m.layer === 'long').length;
    const arcCnt = memories.filter(m => m.isArc).length;

    const nameEl = detailEl.querySelector('#memDetailName');
    const sessEl = detailEl.querySelector('#memDetailSess');
    const heroEl = detailEl.querySelector('#memDetailHero');

    if (nameEl) nameEl.textContent = curChar.name || '未命名角色';
    if (sessEl) sessEl.textContent = active.name;

    const initial = String(curChar.name || '?').trim().slice(0, 1);
    const syncAvatar = typeof C().getSyncAvatar === 'function' ? C().getSyncAvatar(curChar) : (curChar.avatar || '');
    const avatarHtml = syncAvatar
      ? '<img src="' + esc(syncAvatar) + '" alt="">'
      : '<span>' + esc(initial) + '</span>';

    if (heroEl) {
      heroEl.innerHTML =
        '<div class="mem-detail-hero-top">' +
          '<div class="mem-detail-avatar" id="memDetailAvatar">' + avatarHtml + '</div>' +
          '<div class="mem-detail-meta">' +
            '<div class="mem-detail-sub">' + esc(active.name) + ' · 共 ' + memories.length + ' 条记忆</div>' +
            '<div class="mem-detail-counts">' +
              '<span>核心 ' + coreCnt + '</span>' +
              '<span>短期 ' + shortCnt + '</span>' +
              '<span>长期 ' + longCnt + '</span>' +
              '<span>伏笔 ' + arcCnt + '</span>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="mem-quick-row">' +
          '<button type="button" class="mem-quick-pill' + (effectiveSync ? ' is-on' : '') + '" data-act="toggle-sync">线上线下：' + (effectiveSync ? '互通' : '独立') + '</button>' +
          (isOverride ? '<button type="button" class="mem-quick-pill" data-act="reset-sync">恢复默认</button>' : '') +
          '<button type="button" class="mem-quick-pill" data-act="distill">整理短期</button>' +
        '</div>';
    }

    if (!syncAvatar && typeof C().resolveAvatar === 'function') {
      const targetId = curChar.id;
      C().resolveAvatar(curChar).then(url => {
        if (url && curChar && curChar.id === targetId) applyHeroAvatar(url);
      });
    }

    syncSearchClear();
    renderListOnly();
  }

  function bindDetailEvents() {
    if (!detailEl || detailEl._memClickBound) return;
    detailEl._memClickBound = true;
    detailEl.addEventListener('click', async e => {
      if (!curChar) return;

      const filterBtn = e.target.closest('.mem-chip[data-filter]');
      if (filterBtn) {
        curFilter = filterBtn.getAttribute('data-filter') || 'all';
        renderListOnly();
        return;
      }

      const opBtn = e.target.closest('.mem-op-btn[data-op]');
      if (opBtn) {
        const op = opBtn.getAttribute('data-op');
        const id = opBtn.getAttribute('data-id');
        const item = C().getMemories(curChar.id).find(x => x.id === id);
        if (!item) return;
        if (op === 'copy') {
          const ok = await copyText(item.content);
          toast(ok ? '已复制记忆' : '复制失败');
        } else if (op === 'pin') {
          C().updateMemory(id, { pinned: !item.pinned });
          toast(item.pinned ? '已取消置顶' : '已置顶');
          render();
          notifyChanged();
        } else if (op === 'edit') {
          openMemoryModal(curChar, item);
        } else if (op === 'del') {
          if (window.confirm('确认删除此条记忆？')) {
            C().deleteMemory(id);
            toast('已删除记忆');
            render();
            notifyChanged();
          }
        }
        return;
      }

      const actBtn = e.target.closest('[data-act]');
      if (!actBtn) return;
      const act = actBtn.getAttribute('data-act');

      if (act === 'back') {
        close();
      } else if (act === 'clear-search') {
        curQuery = '';
        const inp = detailEl.querySelector('#memSearchInput');
        if (inp) inp.value = '';
        syncSearchClear();
        renderListOnly();
      } else if (act === 'add') {
        openMemoryModal(curChar, null);
      } else if (act === 'sessions') {
        openSessionModal();
      } else if (act === 'toggle-sync') {
        const next = !C().getEffectiveSync(curChar.id);
        C().setCharSync(curChar.id, next);
        toast(next ? '已开启本角色线上线下互通' : '已设为本角色线上线下独立');
        render();
      } else if (act === 'reset-sync') {
        C().setCharSync(curChar.id, null);
        toast('已恢复跟随全局设置');
        render();
      } else if (act === 'distill') {
        actBtn.disabled = true;
        const oldText = actBtn.textContent;
        actBtn.textContent = '整理中…';
        const res = await C().distillShortToLong(curChar.id);
        actBtn.disabled = false;
        actBtn.textContent = oldText;
        if (res.ok) {
          toast(res.merged ? ('已将 ' + res.count + ' 条短期记忆提炼为长期记忆') : ('已将 ' + res.count + ' 条短期记忆归入长期'));
          render();
          notifyChanged();
        } else {
          toast(res.error || '暂无可整理的短期记忆');
        }
      }
    });
  }

  /* 弹窗控制 */
  function openModal(html) {
    if (!modalMask) return;
    modalMask.innerHTML = '<div class="mem-modal">' + html + '</div>';
    modalMask.classList.add('open');
  }

  function closeModal() {
    if (!modalMask) return;
    modalMask.classList.remove('open');
    modalMask.innerHTML = '';
  }

  function openMemoryModal(charObj, editItem) {
    const target = charObj || curChar;
    if (!target) return;
    const isEdit = !!editItem;
    let layer = isEdit ? editItem.layer : 'long';
    let channel = isEdit ? editItem.channel : 'all';
    let isArc = isEdit ? !!editItem.isArc : false;
    let crossSession = isEdit ? !!editItem.crossSession : (layer === 'core');

    const draw = () => {
      openModal(
        '<div class="mem-modal-head">' +
          '<div class="mem-modal-title">' + (isEdit ? '编辑记忆' : '新增记忆 · ' + esc(target.name || '')) + '</div>' +
          '<button type="button" class="mem-modal-close" data-mact="close" aria-label="关闭">' + SVG.close + '</button>' +
        '</div>' +
        '<div class="mem-field">' +
          '<div class="mem-label">记忆层级</div>' +
          '<div class="mem-seg">' +
            ['core', 'short', 'long'].map(k =>
              '<button type="button" class="mem-seg-btn' + (layer === k ? ' active' : '') + '" data-mlayer="' + k + '">' + LAYER_LABEL[k] + '</button>'
            ).join('') +
          '</div>' +
        '</div>' +
        '<div class="mem-field">' +
          '<div class="mem-label">记忆来源</div>' +
          '<div class="mem-seg">' +
            ['all', 'online', 'offline'].map(k =>
              '<button type="button" class="mem-seg-btn' + (channel === k ? ' active' : '') + '" data-mch="' + k + '">' + CHANNEL_LABEL[k] + '</button>'
            ).join('') +
          '</div>' +
        '</div>' +
        '<div class="mem-field">' +
          '<div class="mem-label">记忆内容</div>' +
          '<textarea class="mem-textarea" id="memEditContent" autocomplete="off" placeholder="输入记忆内容">' + esc(isEdit ? editItem.content : '') + '</textarea>' +
        '</div>' +
        '<div class="mem-field">' +
          '<div class="mem-label">关键词（选填，空格分隔）</div>' +
          '<input type="text" class="mem-input" id="memEditKw" autocomplete="off" placeholder="例如：咖啡 约定 生日" value="' + esc(isEdit ? (editItem.keywords || []).join(' ') : '') + '">' +
        '</div>' +
        '<div class="mem-check-row">' +
          '<span class="mem-row-title" style="font-size:calc(var(--app-font-size,15px) - 1px);">标记为未完伏笔</span>' +
          '<button type="button" class="mem-switch' + (isArc ? ' on' : '') + '" data-mact="arc" aria-label="标记为未完伏笔"></button>' +
        '</div>' +
        (layer === 'core'
          ? '<div class="mem-check-row">' +
              '<span class="mem-row-title" style="font-size:calc(var(--app-font-size,15px) - 1px);">跨回合保留核心记忆</span>' +
              '<button type="button" class="mem-switch' + (crossSession ? ' on' : '') + '" data-mact="cross" aria-label="跨回合保留核心记忆"></button>' +
            '</div>'
          : '') +
        '<div class="mem-btn-row">' +
          '<button type="button" class="mem-btn mem-btn-soft" data-mact="close">取消</button>' +
          '<button type="button" class="mem-btn mem-btn-primary" data-mact="save">保存</button>' +
        '</div>'
      );

      const modal = modalMask.querySelector('.mem-modal');
      modal.addEventListener('click', e => {
        const lBtn = e.target.closest('[data-mlayer]');
        if (lBtn) {
          const prevText = modal.querySelector('#memEditContent').value;
          const prevKw = modal.querySelector('#memEditKw').value;
          layer = lBtn.getAttribute('data-mlayer');
          if (layer === 'core' && !isEdit) {
            channel = 'all';
            crossSession = true;
          }
          draw();
          modalMask.querySelector('#memEditContent').value = prevText;
          modalMask.querySelector('#memEditKw').value = prevKw;
          return;
        }
        const cBtn = e.target.closest('[data-mch]');
        if (cBtn) {
          channel = cBtn.getAttribute('data-mch');
          modal.querySelectorAll('[data-mch]').forEach(b => b.classList.toggle('active', b === cBtn));
          return;
        }
        const aBtn = e.target.closest('[data-mact]');
        if (!aBtn) return;
        const a = aBtn.getAttribute('data-mact');
        if (a === 'close') {
          closeModal();
        } else if (a === 'arc') {
          isArc = !isArc;
          aBtn.classList.toggle('on', isArc);
        } else if (a === 'cross') {
          crossSession = !crossSession;
          aBtn.classList.toggle('on', crossSession);
        } else if (a === 'save') {
          const content = modal.querySelector('#memEditContent').value.trim();
          if (!content) {
            toast('请填写记忆内容');
            return;
          }
          const keywords = C().parseKeywords(modal.querySelector('#memEditKw').value);
          if (isEdit) {
            C().updateMemory(editItem.id, {
              content, layer, channel, isArc, keywords,
              crossSession: layer === 'core' ? crossSession : false
            });
            toast('已更新记忆');
          } else {
            C().addMemory({
              charId: target.id,
              content, layer, channel, isArc, keywords,
              crossSession: layer === 'core' ? crossSession : false
            });
            toast('已记入记忆本');
          }
          closeModal();
          if (curChar && curChar.id === target.id && detailEl.classList.contains('open')) render();
          notifyChanged();
        }
      });
    };

    draw();
  }

  function openSessionModal() {
    if (!curChar) return;
    const draw = () => {
      const cCfg = C().getCharCfg(curChar.id);
      const rows = cCfg.sessions.map(s => {
        const isAct = s.id === cCfg.activeSessionId;
        const cnt = C().getSessionMemoryCount(curChar.id, s.id);
        const canDel = s.id !== C().DEFAULT_SESSION_ID;
        return (
          '<div class="mem-session-item' + (isAct ? ' active' : '') + '" data-sid="' + esc(s.id) + '">' +
            '<div>' +
              '<div class="mem-session-name">' + esc(s.name) + (isAct ? '（当前）' : '') + '</div>' +
              '<div class="mem-session-meta">' + cnt + ' 条本回合记忆</div>' +
            '</div>' +
            '<div class="mem-session-ops">' +
              '<button type="button" class="mem-op-btn" data-sop="rename" data-sid="' + esc(s.id) + '">重命名</button>' +
              (canDel ? '<button type="button" class="mem-op-btn is-danger" data-sop="del" data-sid="' + esc(s.id) + '">删除</button>' : '') +
            '</div>' +
          '</div>'
        );
      }).join('');

      openModal(
        '<div class="mem-modal-head">' +
          '<div class="mem-modal-title">回合管理</div>' +
          '<button type="button" class="mem-modal-close" data-sact="close" aria-label="关闭">' + SVG.close + '</button>' +
        '</div>' +
        '<div class="mem-row-sub" style="margin:-6px 0 12px;">不同回合记忆相互独立；跨回合核心记忆将自动保留。</div>' +
        '<div class="mem-session-list">' + rows + '</div>' +
        '<div class="mem-field">' +
          '<input type="text" class="mem-input" id="memNewSessionName" autocomplete="off" placeholder="回合名称（选填）">' +
        '</div>' +
        '<div class="mem-btn-row">' +
          '<button type="button" class="mem-btn mem-btn-soft" data-sact="close">关闭</button>' +
          '<button type="button" class="mem-btn mem-btn-primary" data-sact="create">新建并切换</button>' +
        '</div>'
      );

      const modal = modalMask.querySelector('.mem-modal');
      modal.addEventListener('click', e => {
        const opBtn = e.target.closest('[data-sop]');
        if (opBtn) {
          e.stopPropagation();
          const sop = opBtn.getAttribute('data-sop');
          const sid = opBtn.getAttribute('data-sid');
          const cur = C().getCharCfg(curChar.id).sessions.find(x => x.id === sid);
          if (sop === 'rename' && cur) {
            const nextName = window.prompt('修改回合名称', cur.name);
            if (nextName && nextName.trim()) {
              C().renameSession(curChar.id, sid, nextName.trim());
              toast('已重命名');
              draw();
              render();
            }
          } else if (sop === 'del' && cur) {
            if (window.confirm('删除「' + cur.name + '」将同步清空该回合记忆，确认继续？')) {
              C().deleteSession(curChar.id, sid);
              toast('已删除回合');
              draw();
              render();
              notifyChanged();
            }
          }
          return;
        }

        const sRow = e.target.closest('.mem-session-item[data-sid]');
        if (sRow) {
          C().switchSession(curChar.id, sRow.getAttribute('data-sid'));
          curFilter = 'all';
          closeModal();
          render();
          notifyChanged();
          toast('已切换回合');
          return;
        }

        const act = e.target.closest('[data-sact]');
        if (!act) return;
        const a = act.getAttribute('data-sact');
        if (a === 'close') closeModal();
        else if (a === 'create') {
          const name = modal.querySelector('#memNewSessionName').value.trim();
          const created = C().createSession(curChar.id, name);
          curFilter = 'all';
          closeModal();
          render();
          notifyChanged();
          toast('已切换至「' + created.name + '」');
        }
      });
    };
    draw();
  }

  function open(charObj) {
    if (!detailEl || !charObj) return;
    curChar = charObj;
    curFilter = 'all';
    curQuery = '';
    const inp = detailEl.querySelector('#memSearchInput');
    if (inp) inp.value = '';
    detailEl.classList.add('open');
    render();
  }

  function close() {
    closeModal();
    if (detailEl) detailEl.classList.remove('open');
    curChar = null;
  }

  function refresh() {
    if (curChar && detailEl && detailEl.classList.contains('open')) render();
  }

  window._PhoneMemoryDetail = {
    mount,
    open,
    close,
    refresh,
    openAddModal: openMemoryModal
  };
})();