/* 记忆应用主入口：记忆本（默认首页） + 极简记忆设置 (?v=4) */
(function () {
  const SVG = {
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg>',
    chev: '<svg class="mem-collapse-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>',
    tabBook: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M2 6h4"/><path d="M2 10h4"/><path d="M2 14h4"/><path d="M2 18h4"/><rect width="16" height="20" x="4" y="2" rx="2"/><path d="M9.5 8h5"/><path d="M9.5 12H16"/><path d="M9.5 16H14"/></svg>',
    tabCfg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" x2="12.01" y1="17" y2="17"/></svg>'
  };

  let rootEl = null;
  let activeTab = 'book';
  let advOpen = false;
  let toastTimer = null;

  function C() {
    return window._PhoneMemoryCore;
  }

  function D() {
    return window._PhoneMemoryDetail;
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
  }

  function showToast(msg) {
    if (!rootEl) return;
    const el = rootEl.querySelector('.mem-toast');
    if (!el) return;
    el.textContent = String(msg || '');
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2000);
  }

  function closeMemoryApp() {
    if (D() && typeof D().close === 'function') D().close();
    if (typeof window.closeApp === 'function') {
      window.closeApp('memory');
    } else if (window.PhoneApp && typeof window.PhoneApp.close === 'function') {
      window.PhoneApp.close('memory');
    } else if (rootEl) {
      rootEl.classList.remove('active', 'open');
    }
  }

  function bindPress(container) {
    if (!container || container._memMainPress) return;
    container._memMainPress = true;
    let activeBtn = null;
    const clear = () => {
      if (activeBtn) {
        activeBtn.classList.remove('is-pressed');
        activeBtn = null;
      }
    };
    container.addEventListener('pointerdown', e => {
      const btn = e.target.closest('button, .mem-char-card');
      if (!btn) return;
      clear();
      activeBtn = btn;
      btn.classList.add('is-pressed');
    });
    container.addEventListener('pointerup', clear);
    container.addEventListener('pointercancel', clear);
    container.addEventListener('pointerleave', clear);
  }

  function computeCharStats(charId) {
    const allForChar = C().getMemories(charId);
    const memCount = allForChar.length;
    const vecCount = allForChar.filter(it => it.hasVector).length;
    let days = 0;
    if (memCount > 0) {
      let oldest = Date.now();
      allForChar.forEach(it => {
        if (it.createdAt && it.createdAt < oldest) oldest = it.createdAt;
      });
      days = Math.max(1, Math.floor((Date.now() - oldest) / 86400000) + 1);
    }
    return { days, memCount, vecCount };
  }

  function renderBookView() {
    const wrap = rootEl && rootEl.querySelector('#memViewBook');
    if (!wrap) return;
    const chars = C().getCharacters();
    if (!chars.length) {
      wrap.innerHTML = '<div class="mem-empty">还没有角色档案，先去「档案」应用创建角色吧。</div>';
      return;
    }

    const cards = chars.map(ch => {
      const st = computeCharStats(ch.id);
      const initial = String(ch.name || '?').trim().slice(0, 1);
      const avatarHtml = ch.avatar
        ? '<img src="' + esc(ch.avatar) + '" alt="">'
        : '<span>' + esc(initial) + '</span>';
      return (
        '<div class="mem-char-card" data-char-id="' + esc(ch.id) + '">' +
          '<div class="mem-char-avatar">' + avatarHtml + '</div>' +
          '<div class="mem-char-name">' + esc(ch.name || '未命名角色') + '</div>' +
          '<div class="mem-char-stats">' +
            '<div><div class="mem-stat-val">' + st.days + '</div><div class="mem-stat-lbl">Day</div></div>' +
            '<div><div class="mem-stat-val">' + st.memCount + '</div><div class="mem-stat-lbl">Mem</div></div>' +
            '<div><div class="mem-stat-val">' + st.vecCount + '</div><div class="mem-stat-lbl">Vector</div></div>' +
          '</div>' +
          '<button type="button" class="mem-char-add" data-quick-add="' + esc(ch.id) + '" aria-label="快速新增记忆">' + SVG.plus + '</button>' +
        '</div>'
      );
    }).join('');

    wrap.innerHTML = '<div class="mem-char-grid">' + cards + '</div>';
  }

  function renderSettingsView() {
    const wrap = rootEl && rootEl.querySelector('#memViewSettings');
    if (!wrap) return;
    const cfg = C().getConfig();
    const chars = C().getCharacters();
    const charOpts = chars.length
      ? chars.map(ch => '<option value="' + esc(ch.id) + '">' + esc(ch.name || '未命名角色') + '</option>').join('')
      : '<option value="">暂无角色</option>';

    wrap.innerHTML =
      '<div class="mem-card">' +
        '<div class="mem-row">' +
          '<div class="mem-row-info">' +
            '<div class="mem-row-title">AI 摘要总结</div>' +
            '<div class="mem-row-sub">聊满设定句数后，自动调用 API 里的模型提炼重点并记入记忆</div>' +
          '</div>' +
          '<button type="button" class="mem-switch' + (cfg.autoSummarize ? ' on' : '') + '" data-cfg="autoSummarize" aria-label="AI 摘要总结"></button>' +
        '</div>' +
        '<div class="mem-model-hint">' + esc(C().getActiveModelHint()) + '</div>' +

        '<div class="mem-block">' +
          '<div class="mem-label">记录周期</div>' +
          '<div class="mem-seg">' +
            [10, 15, 20].map(n =>
              '<button type="button" class="mem-seg-btn' + (cfg.autoEvery === n ? ' active' : '') + '" data-every="' + n + '">每 ' + n + ' 句</button>'
            ).join('') +
          '</div>' +
        '</div>' +

        '<div class="mem-block">' +
          '<div class="mem-label">额外唤醒旧记忆</div>' +
          '<div class="mem-row-sub" style="margin:-3px 0 9px;">核心与最近记忆默认带上，此处设置额外翻找的长期记忆条数</div>' +
          '<div class="mem-seg">' +
            [3, 4, 6].map(n =>
              '<button type="button" class="mem-seg-btn' + (cfg.topK === n ? ' active' : '') + '" data-topk="' + n + '">' + n + ' 条</button>'
            ).join('') +
          '</div>' +
        '</div>' +

        '<div class="mem-block">' +
          '<div class="mem-row">' +
            '<div class="mem-row-info">' +
              '<div class="mem-row-title">线上与线下默认互通</div>' +
              '<div class="mem-row-sub">开启后两边共享记忆，关闭则各自独立；也可在角色页单独设置</div>' +
            '</div>' +
            '<button type="button" class="mem-switch' + (cfg.syncOnlineOffline ? ' on' : '') + '" data-cfg="syncOnlineOffline" aria-label="线上与线下默认互通"></button>' +
          '</div>' +
        '</div>' +
      '</div>' +

      '<div class="mem-card' + (advOpen ? ' is-open' : '') + '" id="memAdvCard">' +
        '<button type="button" class="mem-collapse-head" data-act="toggle-adv">' +
          '<div class="mem-row-info">' +
            '<div class="mem-row-title">高级与测试</div>' +
            '<div class="mem-row-sub">向量检索配置与回忆效果测试</div>' +
          '</div>' +
          SVG.chev +
        '</button>' +
        '<div class="mem-collapse-body">' +
          '<div class="mem-row">' +
            '<div class="mem-row-info">' +
              '<div class="mem-row-title">向量检索 (Embedding)</div>' +
              '<div class="mem-row-sub">按语义相似度辅助翻找长期记忆</div>' +
            '</div>' +
            '<button type="button" class="mem-switch' + (cfg.embedEnabled ? ' on' : '') + '" data-cfg="embedEnabled" aria-label="向量检索"></button>' +
          '</div>' +
          (cfg.embedEnabled
            ? '<div class="mem-block">' +
                '<div class="mem-field"><div class="mem-label">接口地址</div><input type="text" class="mem-input" data-embed="embedUrl" autocomplete="off" placeholder="https://api.openai.com/v1" value="' + esc(cfg.embedUrl) + '"></div>' +
                '<div class="mem-field"><div class="mem-label">API Key</div><input type="password" class="mem-input" data-embed="embedKey" autocomplete="off" placeholder="sk-..." value="' + esc(cfg.embedKey) + '"></div>' +
                '<div class="mem-field"><div class="mem-label">模型名称</div><input type="text" class="mem-input" data-embed="embedModel" autocomplete="off" placeholder="text-embedding-3-small" value="' + esc(cfg.embedModel) + '"></div>' +
              '</div>'
            : '') +
          '<div class="mem-block">' +
            '<div class="mem-label">测试回忆效果</div>' +
            '<div class="mem-field"><select class="mem-select" id="memTestChar">' + charOpts + '</select></div>' +
            '<div class="mem-field">' +
              '<div class="mem-seg cols-2">' +
                '<button type="button" class="mem-seg-btn active" data-test-ch="online">模拟线上</button>' +
                '<button type="button" class="mem-seg-btn" data-test-ch="offline">模拟线下</button>' +
              '</div>' +
            '</div>' +
            '<div class="mem-field"><input type="text" class="mem-input" id="memTestQuery" autocomplete="off" placeholder="输入一句聊天内容，预览会想起哪些记忆"></div>' +
            '<button type="button" class="mem-btn mem-btn-primary" style="width:100%;" data-act="run-test">查看唤醒结果</button>' +
            '<div class="mem-test-res" id="memTestRes"></div>' +
          '</div>' +
        '</div>' +
      '</div>';
  }

  function updateTabUI() {
    if (!rootEl) return;
    const isBook = activeTab === 'book';
    const titleEl = rootEl.querySelector('.mem-main-title');
    if (titleEl) titleEl.textContent = isBook ? '记忆本' : '记忆设置';

    const bookView = rootEl.querySelector('#memViewBook');
    const cfgView = rootEl.querySelector('#memViewSettings');
    if (bookView) bookView.classList.toggle('active', isBook);
    if (cfgView) cfgView.classList.toggle('active', !isBook);

    const dock = rootEl.querySelector('.mem-dock');
    if (dock) dock.setAttribute('data-active', isBook ? '0' : '1');
    rootEl.querySelectorAll('.mem-dock-btn').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-tab') === activeTab);
    });

    if (isBook) renderBookView();
    else renderSettingsView();
  }

  function bindEvents() {
    if (!rootEl || rootEl._memBound) return;
    rootEl._memBound = true;
    let testChannel = 'online';

    rootEl.addEventListener('click', async e => {
      if (e.target.closest('.mem-detail') || e.target.closest('.mem-modal-mask')) return;

      const backBtn = e.target.closest('.mem-back[data-main-back]');
      if (backBtn) {
        closeMemoryApp();
        return;
      }

      const tabBtn = e.target.closest('.mem-dock-btn[data-tab]');
      if (tabBtn) {
        activeTab = tabBtn.getAttribute('data-tab') || 'book';
        updateTabUI();
        return;
      }

      const quickAdd = e.target.closest('.mem-char-add[data-quick-add]');
      if (quickAdd) {
        e.stopPropagation();
        const cid = quickAdd.getAttribute('data-quick-add');
        const ch = C().getCharacters().find(x => String(x.id) === String(cid));
        if (ch && D() && typeof D().openAddModal === 'function') D().openAddModal(ch, null);
        return;
      }

      const card = e.target.closest('.mem-char-card[data-char-id]');
      if (card) {
        const cid = card.getAttribute('data-char-id');
        const ch = C().getCharacters().find(x => String(x.id) === String(cid));
        if (ch && D() && typeof D().open === 'function') D().open(ch);
        return;
      }

      const sw = e.target.closest('.mem-switch[data-cfg]');
      if (sw) {
        const key = sw.getAttribute('data-cfg');
        const cur = C().getConfig();
        const patch = {};
        patch[key] = !cur[key];
        C().saveConfig(patch);
        renderSettingsView();
        return;
      }

      const everyBtn = e.target.closest('[data-every]');
      if (everyBtn) {
        C().saveConfig({ autoEvery: Number(everyBtn.getAttribute('data-every')) });
        renderSettingsView();
        return;
      }

      const topkBtn = e.target.closest('[data-topk]');
      if (topkBtn) {
        C().saveConfig({ topK: Number(topkBtn.getAttribute('data-topk')) });
        renderSettingsView();
        return;
      }

      const testChBtn = e.target.closest('[data-test-ch]');
      if (testChBtn) {
        testChannel = testChBtn.getAttribute('data-test-ch') || 'online';
        rootEl.querySelectorAll('[data-test-ch]').forEach(b => b.classList.toggle('active', b === testChBtn));
        return;
      }

      const actEl = e.target.closest('[data-act]');
      if (!actEl) return;
      const act = actEl.getAttribute('data-act');

      if (act === 'toggle-adv') {
        advOpen = !advOpen;
        const advCard = rootEl.querySelector('#memAdvCard');
        if (advCard) advCard.classList.toggle('is-open', advOpen);
      } else if (act === 'run-test') {
        const sel = rootEl.querySelector('#memTestChar');
        const inp = rootEl.querySelector('#memTestQuery');
        const out = rootEl.querySelector('#memTestRes');
        const cid = sel ? sel.value : '';
        if (!cid) {
          showToast('请先选择角色');
          return;
        }
        out.innerHTML = '<div class="mem-test-item">正在检索当前回合记忆…</div>';
        const res = await C().search(cid, inp ? inp.value : '', { channel: testChannel, recordHits: false });
        if (!res.all.length) {
          out.innerHTML = '<div class="mem-test-item">当前回合及场景下暂无命中的记忆。</div>';
          return;
        }
        const layerMap = { core: '核心', short: '短期', long: '长期' };
        const chMap = { all: '通用', online: '线上', offline: '线下' };
        out.innerHTML = res.all.map(it =>
          '<div class="mem-test-item">' +
            '<div class="mem-test-meta">' + (layerMap[it.layer] || '长期') + ' · ' + (chMap[it.channel] || '通用') + '</div>' +
            '<div>' + esc(it.content) + '</div>' +
          '</div>'
        ).join('');
      }
    });

    rootEl.addEventListener('change', e => {
      const emb = e.target.closest('[data-embed]');
      if (!emb) return;
      const key = emb.getAttribute('data-embed');
      const patch = {};
      patch[key] = emb.value.trim();
      C().saveConfig(patch);
    });
  }

  function bindViewport() {
    if (!window.visualViewport || window._memVvBound) return;
    window._memVvBound = true;
    window.visualViewport.addEventListener('resize', () => {
      if (!rootEl) return;
      const active = document.activeElement;
      if (active && rootEl.contains(active) && /INPUT|TEXTAREA|SELECT/.test(active.tagName)) {
        setTimeout(() => {
          try { active.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {}
        }, 80);
      }
    });
  }

  function init() {
    rootEl = document.getElementById('app-memory');
    if (!rootEl || !C()) return;

    rootEl.innerHTML =
      '<div class="mem-header">' +
        '<div class="mem-header-left">' +
          '<button type="button" class="mem-back" data-main-back="1" aria-label="返回桌面">' + SVG.back + '</button>' +
          '<h1 class="mem-title mem-main-title">记忆本</h1>' +
        '</div>' +
      '</div>' +
      '<div class="mem-body">' +
        '<div class="mem-view active" id="memViewBook"></div>' +
        '<div class="mem-view" id="memViewSettings"></div>' +
      '</div>' +
      '<div class="lg-bottom-bar mem-dock" data-active="0">' +
        '<div class="mem-dock-indicator"></div>' +
        '<button type="button" class="mem-dock-btn active" data-tab="book">' + SVG.tabBook + '<span>记忆本</span></button>' +
        '<button type="button" class="mem-dock-btn" data-tab="settings">' + SVG.tabCfg + '<span>设置</span></button>' +
      '</div>' +
      '<div class="mem-toast"></div>';

    if (D() && typeof D().mount === 'function') {
      D().mount(rootEl, {
        onChanged: () => renderBookView(),
        showToast
      });
    }

    bindPress(rootEl);
    bindEvents();
    bindViewport();
    updateTabUI();

    const obs = new MutationObserver(() => {
      const isOpen = rootEl.classList.contains('open') || rootEl.classList.contains('active');
      if (isOpen) {
        updateTabUI();
      } else if (D() && typeof D().close === 'function') {
        D().close();
      }
    });
    obs.observe(rootEl, { attributes: true, attributeFilter: ['class'] });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();