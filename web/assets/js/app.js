/* 投资工作台 · 应用外壳、路由、轮询与全局交互 */
(function () {
  'use strict';
  const IW = window.IW = window.IW || {};
  const U = IW.util;
  const API = IW.api;
  const store = IW.store;

  const VIEW_META = {
    overview: { title: '市场总览', subtitle: '指数、情绪与板块结构' },
    watchlist: { title: '自选监控', subtitle: '自选股行情、异动与详情' },
    reports: { title: '研报追踪', subtitle: '持仓与观察个股的券商研报、评级和预测汇总' },
    announcements: { title: '公告追踪', subtitle: '持仓与观察个股的交易所披露公告与规则归纳' },
    screener: { title: '价值筛选', subtitle: 'A 股 / 港股 · 自定义规则 · 巴菲特 / 格雷厄姆 / 龟龟投资法' }
  };

  let activeName = '';
  let activeView = null;
  let updatedAt = 0;
  let watchTimer = null;
  let metricsTimer = null;
  let statusTimer = null;
  let watchPromise = null;
  let watchQuotes = [];
  let metricsMap = {};
  let metricsAt = 0;
  let metricsBusy = false;
  let statusCache = '';
  let lastWatchMode = '';

  const BASE_TITLE = '投资工作台';
  let pageTitle = BASE_TITLE;

  /* =========================================================
     UI：toast / modal
     ========================================================= */
  const ui = {};
  ui.toast = function (opts) {
    const o = opts || {};
    const root = document.getElementById('toast-root');
    if (!root) return;
    const type = o.type || '';
    const iconName = type === 'alert' ? 'warning' : (type === 'success' ? 'check' : 'info');
    const node = document.createElement('div');
    node.className = 'toast ' + (type ? 'is-' + type : '');
    node.innerHTML = '<div class="toast-icon">' + U.icon(iconName) + '</div>' +
      '<div class="toast-main"><div class="toast-title">' + U.escapeHtml(o.title || '') + '</div>' +
      (o.desc ? '<div class="toast-desc">' + U.escapeHtml(o.desc) + '</div>' : '') + '</div>' +
      '<button class="toast-close" aria-label="关闭">' + U.icon('close', 'icon-sm') + '</button>';
    const close = () => {
      if (!node.parentNode) return;
      node.classList.add('is-out');
      setTimeout(() => node.remove(), 220);
    };
    node.querySelector('.toast-close').addEventListener('click', close);
    root.appendChild(node);
    while (root.children.length > 4) root.firstElementChild.remove();
    setTimeout(close, o.duration || 4200);
  };

  ui.closeModal = function () {
    const back = document.querySelector('.modal-backdrop');
    if (!back) return;
    if (typeof back._close === 'function') back._close();
    else back.remove();
    document.body.style.overflow = document.querySelector('.drawer.is-open') ? 'hidden' : '';
  };

  ui.modal = function (opts) {
    ui.closeModal();
    const back = document.createElement('div');
    back.className = 'modal-backdrop';
    const box = document.createElement('div');
    box.className = 'modal';
    box.style.width = (opts.width || 560) + 'px';
    box.innerHTML = '<div class="modal-head"><h2>' + U.escapeHtml(opts.title || '') + '</h2>' +
      '<button class="icon-btn" data-close aria-label="关闭">' + U.icon('close') + '</button></div>' +
      '<div class="modal-body"></div>' +
      '<div class="modal-foot"></div>';
    const bodyEl = box.querySelector('.modal-body');
    const footEl = box.querySelector('.modal-foot');
    bodyEl.innerHTML = opts.body || '';
    let keyHandler = null;
    const close = () => {
      if (keyHandler) document.removeEventListener('keydown', keyHandler);
      keyHandler = null;
      back.remove();
      document.body.style.overflow = document.querySelector('.drawer.is-open') ? 'hidden' : '';
      if (opts.onClose) opts.onClose();
    };
    back._close = close;
    (opts.footer || []).forEach(btn => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn ' + (btn.primary ? 'btn-primary' : '');
      b.textContent = btn.label;
      b.addEventListener('click', () => {
        if (btn.onClick) btn.onClick(close, b);
        else close();
      });
      footEl.appendChild(b);
    });
    back.appendChild(box);
    document.getElementById('modal-root').appendChild(back);
    document.body.style.overflow = 'hidden';
    back.addEventListener('click', e => { if (e.target === back) close(); });
    box.querySelector('[data-close]').addEventListener('click', close);
    keyHandler = e => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', keyHandler);
    if (opts.onMount) opts.onMount(bodyEl, close);
    return { close: close, el: box };
  };

  IW.ui = ui;

  /* =========================================================
     数据轮询
     ========================================================= */
  function mergedMetas() {
    const map = {};
    store.allItems().forEach(it => {
      map[it.secid] = { secid: it.secid, code: it.code, name: it.name, market: it.market, industry: it.industry };
    });
    return Object.keys(map).map(k => map[k]);
  }

  function refreshWatch(force) {
    if (document.hidden && !force) return Promise.resolve(watchQuotes);
    if (watchPromise) return watchPromise;
    const metas = mergedMetas();
    if (!metas.length) {
      watchQuotes = [];
      U.bus.emit('watch:quotes', { quotes: [], at: Date.now() });
      return Promise.resolve([]);
    }
    watchPromise = API.quotes(metas).then(quotes => {
      watchQuotes = quotes || [];
      updatedAt = Date.now();
      const mode = API.state.mode;
      U.bus.emit('watch:quotes', { quotes: watchQuotes, at: updatedAt });
      updateStatus();
      if (!metricsAt) loadMetrics();
      else if (lastWatchMode && lastWatchMode !== mode) loadMetrics(true);
      lastWatchMode = mode;
      return watchQuotes;
    }).catch(err => {
      API.state.lastError = err.message || '行情刷新失败';
      return watchQuotes;
    }).finally(() => { watchPromise = null; });
    return watchPromise;
  }

  async function loadMetrics(force) {
    if (metricsBusy) return;
    if (!force && metricsAt && Date.now() - metricsAt < 5 * 60 * 1000) return;
    const items = store.allItems();
    if (!items.length) return;
    metricsBusy = true;
    try {
      const results = await Promise.all(items.map(async it => {
        try {
          const bars = await API.kline(it, 101, 140, 5 * 60 * 1000);
          const q = watchQuotes.find(x => x.secid === it.secid) || null;
          return [it.secid, IW.rules.computeMetrics(bars, q)];
        } catch (e) { return [it.secid, null]; }
      }));
      const map = API.state.mode === 'live' ? {} : Object.assign({}, metricsMap);
      results.forEach(r => { if (r[1]) map[r[0]] = r[1]; });
      metricsMap = map;
      metricsAt = Date.now();
      U.bus.emit('watch:metrics', map);
    } finally {
      metricsBusy = false;
    }
  }

  function startLoops() {
    stopLoops();
    watchTimer = setInterval(() => { if (!document.hidden) refreshWatch(); }, 3000);
    metricsTimer = setInterval(() => { if (!document.hidden) loadMetrics(true); }, 5 * 60 * 1000);
  }
  function stopLoops() {
    if (watchTimer) clearInterval(watchTimer);
    if (metricsTimer) clearInterval(metricsTimer);
    watchTimer = null;
    metricsTimer = null;
  }

  /* =========================================================
     状态与徽标
     ========================================================= */
  function updateStatus() {
    const st = API.statusInfo();
    const pill = document.getElementById('data-status');
    const light = document.getElementById('source-dot');
    const name = document.getElementById('source-name');
    const desc = document.getElementById('source-desc');
    if (pill) {
      pill.className = 'status-pill ' + (st.cls || '');
      const txt = pill.querySelector('.status-text');
      if (txt) txt.textContent = st.label;
      pill.title = st.title;
    }
    if (light) light.className = 'source-dot ' + (st.mode === 'live' ? 'live' : (st.mode === 'demo' ? 'demo' : ''));
    if (name) name.textContent = st.mode === 'live' ? '公开行情' : (st.mode === 'demo' ? '演示数据' : '正在连接行情源');
    if (desc) desc.textContent = st.mode === 'demo' ? '离线兜底 · 仅界面演示' : (st.mode === 'live' ? '公开接口 · 免密钥' : '公开接口 · 自动切换数据源');
    const upd = document.getElementById('updated-at');
    if (upd) upd.textContent = updatedAt ? U.hms(new Date(updatedAt)) : '—';
    const p = U.partsInCN();
    const session = U.marketSession();
    const dateEl = document.getElementById('topbar-date');
    const sessEl = document.getElementById('topbar-session');
    if (dateEl) dateEl.textContent = IW.embed ? '投资工作台' : (p.month + '月' + p.day + '日 ' + p.weekday);
    if (sessEl) sessEl.textContent = (IW.embed ? ((VIEW_META[activeName] || VIEW_META.overview).title + ' · ') : '') + session.label + ' · ' + (st.mode === 'demo' ? '演示数据' : (st.mode === 'live' ? '公开行情' : '连接行情源'));
    statusCache = st.label + '|' + st.mode + '|' + (updatedAt ? Math.floor(updatedAt / 1000) : 0);
  }

  function updateNavBadge() {
    const nav = document.getElementById('nav-watch-count');
    if (nav) nav.textContent = store.watchCount() || '';
  }

  function markUpdated(ts) {
    updatedAt = ts || Date.now();
    const upd = document.getElementById('updated-at');
    if (upd) upd.textContent = U.hms(new Date(updatedAt));
  }

  /* =========================================================
     路由
     ========================================================= */
  function parseRoute() {
    const hash = IW.embed ? ((IW.nav && IW.nav.hash) || '#/overview') : (location.hash || '');
    const raw = hash.replace(/^#\/?/, '').split('?')[0];
    return VIEW_META[raw] ? raw : 'overview';
  }

  function route() {
    const name = parseRoute();
    if (name === activeName) return;
    if (activeView && activeView.unmount) activeView.unmount();
    activeName = name;
    const root = document.getElementById('view-root');
    root.innerHTML = '';
    const meta = VIEW_META[name];
    pageTitle = BASE_TITLE + ' · ' + meta.title;
    if (!IW.embed) document.title = pageTitle;
    U.$$('.nav-item').forEach(a => a.classList.toggle('is-active', a.getAttribute('data-view') === name));
    if (IW.drawer) IW.drawer.close(true);
    // The investment-analysis overlay lives in #drawer-root, outside the view,
    // so it must be dismissed explicitly or it would cover the next view.
    if (IW.watchAnalysis) { try { IW.watchAnalysis.close(true); } catch (e) {} }
    activeView = IW.views[name];
    try {
      activeView.mount(root);
    } catch (e) {
      root.innerHTML = U.errorState('页面渲染失败：' + (e.message || e), 'reload-page');
      console.error(e);
    }
    if (IW.embed) root.scrollTop = 0;
    else window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function navigate(name) {
    if (!VIEW_META[name]) return;
    if (IW.embed) {
      IW.nav = { hash: '#/' + name };
      route();
    } else {
      location.hash = '#/' + name;
    }
  }

  /* =========================================================
     全局搜索
     ========================================================= */
  function setupSearch() {
    const input = document.getElementById('global-search');
    const panel = document.getElementById('search-panel');
    const list = document.getElementById('search-list');
    const wrap = document.getElementById('search');
    if (!input || !panel || !list) return;
    let seq = 0;
    let activeIdx = -1;

    function hide() {
      panel.hidden = true;
      activeIdx = -1;
    }
    function show() { panel.hidden = false; }

    function indexMatches(q) {
      const s = q.toLowerCase();
      return API.INDEX_META.filter(m =>
        m.name.toLowerCase().includes(s) || m.short.toLowerCase().includes(s) ||
        m.code.toLowerCase().includes(s) || (s === 'hs' && m.secid === '100.HSI')
      );
    }

    function paint(indices, stocks, q) {
      let html = '';
      if (indices.length) {
        html += '<div class="search-group-label">指数</div>';
        html += indices.map(m => {
          const suffix = m.code + (m.market === 1 ? '.SH' : m.market === 0 ? '.SZ' : '');
          return '<div class="search-item" data-secid="' + m.secid + '" data-type="index" tabindex="0">' +
            '<div class="si-main"><div class="si-name">' + U.escapeHtml(m.name) + '</div><div class="si-meta">' + suffix + ' · 打开市场总览</div></div>' +
            '</div>';
        }).join('');
      }
      if (stocks.length) {
        html += '<div class="search-group-label">股票</div>';
        html += stocks.map(it => {
          const inWatch = store.findItem(it.secid);
          return '<div class="search-item" data-secid="' + it.secid + '" data-type="stock" data-name="' + U.escapeHtml(it.name) + '" tabindex="0">' +
            '<div class="si-main"><div class="si-name">' + U.escapeHtml(it.name) + '</div><div class="si-meta">' + it.code + ' · ' + (it.marketName || '') + '</div></div>' +
            (inWatch ? '<span class="tag tag-blue">已自选</span>' : '<button class="si-add" data-add="' + it.secid + '" title="加入自选">' + U.icon('plus', 'icon-sm') + '</button>') +
            '</div>';
        }).join('');
      }
      if (!indices.length && !stocks.length) {
        html = '<div class="search-empty">没有找到「' + U.escapeHtml(q) + '」<br>试试股票代码、名称或拼音首字母</div>';
      }
      list.innerHTML = html;
    }

    const run = U.debounce(async () => {
      const q = input.value.trim();
      if (!q) { hide(); return; }
      const my = ++seq;
      list.innerHTML = '<div class="search-empty">搜索中…</div>';
      show();
      const indices = indexMatches(q).slice(0, 2);
      let stocks = [];
      try { stocks = await API.suggest(q); } catch (e) { stocks = []; }
      if (my !== seq) return;
      stocks = stocks.filter(s => s.type !== 'index' && !indices.some(i => i.secid === s.secid));
      paint(indices, stocks.slice(0, 8), q);
      activeIdx = -1;
    }, 220);

    input.addEventListener('input', run);
    input.addEventListener('focus', () => { if (input.value.trim()) run(); });
    input.addEventListener('keydown', e => {
      const items = U.$$('.search-item', list);
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (!items.length) return;
        activeIdx = (activeIdx + 1) % items.length;
        items.forEach((it, i) => it.classList.toggle('is-active', i === activeIdx));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (!items.length) return;
        activeIdx = activeIdx <= 0 ? items.length - 1 : activeIdx - 1;
        items.forEach((it, i) => it.classList.toggle('is-active', i === activeIdx));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const target = items[activeIdx >= 0 ? activeIdx : 0];
        if (target) select(target);
      } else if (e.key === 'Escape') {
        hide();
        input.blur();
      }
    });

    function select(item) {
      const secid = item.getAttribute('data-secid');
      const type = item.getAttribute('data-type');
      hide();
      input.value = '';
      if (type === 'index') {
        navigate('overview');
        setTimeout(() => flashIndex(secid), 80);
      } else {
        IW.drawer.open(secid);
      }
    }

    function openGroupPicker(secid, name, code, market, addBtn) {
      if (!ui || !ui.modal) return;
      const groups = store.loadWatchlist().groups;
      const lastGroup = U.storage.get('watch.group', '');
      const initial = groups.some(g => g.id === lastGroup) ? lastGroup : (groups[0] && groups[0].id) || 'core';
      const body = '' +
        '<div class="search-add-target"><b>' + U.escapeHtml(name) + '</b><span>' + U.escapeHtml(code) + ' · ' + (market === 116 ? '港股' : market === 1 ? '沪市' : '深市') + '</span></div>' +
        '<div class="field"><label>加入哪个分组</label>' +
          '<div class="group-choice-list">' +
            groups.map(g => '<label class="group-choice">' +
              '<input type="radio" name="search-add-group" value="' + g.id + '"' + (g.id === initial ? ' checked' : '') + '>' +
              '<span>' + U.escapeHtml(g.name) + '</span><em>' + g.items.length + ' 只</em>' +
            '</label>').join('') +
          '</div>' +
        '</div>' +
        '<div class="form-hint">默认记住上一次选择的分组；也可以先到「自选监控」里新建分组。</div>';
      ui.modal({
        title: '加入自选分组',
        icon: 'star',
        width: 420,
        body: body,
        footer: [
          { label: '取消', onClick: close => close() },
          {
            label: '加入自选', primary: true, onClick: (close) => {
              const checked = U.$('input[name="search-add-group"]:checked');
              const groupId = checked ? checked.value : initial;
              const r = store.addStock({ secid: secid, code: code, name: name, market: market }, groupId);
              if (r.ok) {
                U.storage.set('watch.group', groupId);
                ui.toast({ title: '已加入自选', desc: name + ' · ' + r.group, type: 'success', duration: 2400 });
                if (addBtn && addBtn.isConnected) addBtn.outerHTML = '<span class="tag tag-blue">已自选</span>';
                refreshWatch(true);
                updateNavBadge();
                close();
              } else {
                ui.toast({ title: '已在自选池中', desc: name, type: 'alert', duration: 2200 });
              }
            }
          }
        ],
        onMount: body => {
          const checked = U.$('input[name="search-add-group"]:checked', body);
          if (checked) setTimeout(() => checked.focus(), 30);
        }
      });
    }

    list.addEventListener('mousedown', e => {
      // mousedown 抢在 input blur 之前处理
      e.preventDefault();
      const addBtn = e.target.closest('[data-add]');
      if (addBtn) {
        e.stopPropagation();
        const item = addBtn.closest('.search-item');
        const secid = addBtn.getAttribute('data-add');
        const name = item.getAttribute('data-name');
        const code = (U.$('.si-meta', item) || {}).textContent || '';
        const market = U.toNum(String(secid).split('.')[0]);
        openGroupPicker(secid, name, String(code).split(' ')[0].split('·')[0].trim(), market, addBtn);
        return;
      }
      const item = e.target.closest('.search-item');
      if (item) select(item);
    });

    onDocument('click', e => {
      if (!wrap.contains(e.target)) hide();
    });
  }

  function flashIndex(secid) {
    let tries = 0;
    const tick = () => {
      const card = document.querySelector('.index-card[data-secid="' + secid + '"]');
      if (!card) {
        if (tries++ < 10) setTimeout(tick, 300);
        return;
      }
      card.classList.add('is-focus');
      card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(() => card.classList.remove('is-focus'), 1800);
    };
    tick();
  }

  /* =========================================================
     设置
     ========================================================= */
  function openSettings() {
    const s = store.getSettings();
    const st = API.statusInfo();
    const body = '' +
      '<div class="settings-section">' +
        '<div class="settings-title">' + U.icon('alert') + '自选股异动阈值</div>' +
        '<div class="settings-grid">' +
          '<div class="field"><label>单日涨跌幅超过（%）</label><input class="input" id="set-chg" type="number" min="0.5" step="0.5" value="' + s.anomaly.chg + '"></div>' +
          '<div class="field"><label>放量超过（量比倍数）</label><input class="input" id="set-vol" type="number" min="0.5" step="0.1" value="' + s.anomaly.vol + '"></div>' +
        '</div>' +
        '<div class="setting-row" style="margin-top:6px"><div class="sr-main"><div class="sr-title">MA20 突破提醒</div><div class="sr-desc">站上或跌破 20 日均线时，在自选列表行内高亮并打标</div></div>' +
          '<label class="switch"><input type="checkbox" id="set-ma20" ' + (s.anomaly.ma20 ? 'checked' : '') + '><span></span></label></div>' +
        '<div class="setting-row"><div class="sr-main"><div class="sr-title">20 日新高 / 新低提醒</div><div class="sr-desc">创 20 日新高或新低时打标</div></div>' +
          '<label class="switch"><input type="checkbox" id="set-extreme" ' + (s.anomaly.extreme ? 'checked' : '') + '><span></span></label></div>' +
      '</div>' +
      '<div class="settings-section">' +
        '<div class="settings-title">' + U.icon('refresh') + '数据源</div>' +
        '<div class="field"><label>行情模式</label><select class="select" id="set-mode">' +
          '<option value="auto"' + (s.dataMode === 'auto' ? ' selected' : '') + '>自动 · 优先实时行情，失败时降级演示</option>' +
          '<option value="demo"' + (s.dataMode === 'demo' ? ' selected' : '') + '>仅演示数据 · 不请求外部接口</option>' +
        '</select></div>' +
        '<div class="settings-note" style="margin-top:9px">当前状态：' + U.escapeHtml(st.label) + '（' + U.escapeHtml(st.title) + '）<br>行情优先使用东方财富公开接口，历史行情在必要时自动切换腾讯公开接口；两者都不可用时降级为演示数据。北向资金实时净买额自 2024 年起不再逐笔披露，无有效数据时显示 “—”。</div>' +
      '</div>' +
      '<div class="settings-section">' +
        '<div class="settings-title">' + U.icon('info') + '刷新频率</div>' +
        '<div class="settings-note">指数 5 秒 · 自选股 3 秒 · K 线与新闻 60 秒。<br>页面隐藏（切换标签页）时暂停所有轮询，回到前台立即刷新一次。</div>' +
      '</div>' +
      '<div class="settings-about">投资工作台 v1.0 · 所有规则与结论均在浏览器内计算，数据仅保存在本地 localStorage。</div>';

    ui.modal({
      title: '设置',
      icon: 'settings',
      width: 580,
      body: body,
      footer: [
        {
          label: '重置阈值', onClick: (close, btn) => {
            const d = store.resetSettings();
            U.$('#set-chg').value = d.anomaly.chg;
            U.$('#set-vol').value = d.anomaly.vol;
            U.$('#set-ma20').checked = d.anomaly.ma20;
            U.$('#set-extreme').checked = d.anomaly.extreme;
            U.$('#set-mode').value = d.dataMode;
            ui.toast({ title: '已恢复默认阈值', type: 'success', duration: 2200 });
          }
        },
        {
          label: '保存', primary: true, onClick: (close) => {
            const chg = parseFloat(U.$('#set-chg').value);
            const vol = parseFloat(U.$('#set-vol').value);
            const mode = U.$('#set-mode').value;
            const anomaly = {
              chg: isFinite(chg) && chg > 0 ? chg : 5,
              vol: isFinite(vol) && vol > 0 ? vol : 2,
              ma20: U.$('#set-ma20').checked,
              extreme: U.$('#set-extreme').checked
            };
            store.saveSettings({ anomaly: anomaly, dataMode: mode });
            close();
            const wasDemo = API.state.mode === 'demo';
            if (mode === 'demo') API.setForcedDemo(true);
            else if (wasDemo || API.state.forcedDemo) { API.setForcedDemo(false); API.resetConnection(); }
            refreshWatch(true);
            loadMetrics(true);
            if (activeView && activeView.refreshAll) activeView.refreshAll();
            updateStatus();
            ui.toast({ title: '设置已保存', desc: mode === 'demo' ? '已切换为演示数据' : '异动阈值已生效', type: 'success' });
          }
        }
      ]
    });
  }

  /* =========================================================
     启动
     ========================================================= */
  function reconnect() {
    if (store.getSettings().dataMode === 'demo') {
      ui.toast({ title: '当前为“仅演示数据”模式', desc: '在设置中切换为自动行情后即可重新连接', type: 'alert', duration: 3600 });
      openSettings();
      return;
    }
    API.setForcedDemo(false);
    API.resetConnection();
    updateStatus();
    ui.toast({ title: '正在重新连接行情源', desc: '请稍候…', duration: 2200 });
    refreshWatch(true);
    loadMetrics(true);
    if (activeView && activeView.refreshAll) activeView.refreshAll();
  }

  function setupTopbar() {
    const refreshBtn = document.getElementById('refresh-btn');
    if (refreshBtn) {
      refreshBtn.addEventListener('click', () => {
        refreshBtn.classList.add('is-spinning');
        refreshWatch(true);
        loadMetrics(true);
        if (activeView && activeView.refreshAll) activeView.refreshAll();
        setTimeout(() => refreshBtn.classList.remove('is-spinning'), 900);
        ui.toast({ title: '正在刷新', desc: '指数、自选与图表数据', duration: 1600 });
      });
    }
    const settingsBtn = document.getElementById('settings-btn');
    if (settingsBtn) settingsBtn.addEventListener('click', openSettings);
    const status = document.getElementById('data-status');
    if (status) {
      status.addEventListener('click', () => {
        if (API.state.mode === 'demo') reconnect();
        else if (API.state.mode === 'live' && API.state.lastError) reconnect();
        else openSettings();
      });
    }
    onDocument('keydown', e => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        const input = document.getElementById('global-search');
        if (input) input.focus();
      }
    });
  }

  const windowCleanups = [];
  function onWindow(type, fn) {
    window.addEventListener(type, fn);
    windowCleanups.push(() => window.removeEventListener(type, fn));
  }
  /** Same as onWindow for listeners that must live on the shadow document. */
  function onDocument(type, fn) {
    document.addEventListener(type, fn);
    windowCleanups.push(() => document.removeEventListener(type, fn));
  }

  function setupVisibility() {
    // Visibility is a document-level event; a shadow root does not receive it.
    const onVisibility = () => {
      if (window.document.hidden) {
        stopLoops();
        if (activeView && activeView.pause) activeView.pause();
      } else {
        startLoops();
        if (activeView && activeView.resume) activeView.resume();
        refreshWatch(true);
        loadMetrics();
        updateStatus();
      }
    };
    window.document.addEventListener('visibilitychange', onVisibility);
    windowCleanups.push(() => window.document.removeEventListener('visibilitychange', onVisibility));
  }

  function init() {
    const settings = store.getSettings();
    if (settings.dataMode === 'demo') API.setForcedDemo(true);

    setupTopbar();
    setupSearch();
    setupVisibility();
    setupRouting();

    const nav = document.getElementById('nav-watch-count');
    if (nav) nav.textContent = store.watchCount() || '';
    updateNavBadge();
    updateStatus();

    busOffs.push(U.bus.on('watchlist:change', () => {
      updateNavBadge();
      refreshWatch(true);
      loadMetrics(true);
    }));


    if (!IW.embed && !location.hash) {
      history.replaceState(null, '', '#/overview');
    }
    route();
    startLoops();
    refreshWatch(true);
    loadMetrics();

    statusTimer = setInterval(updateStatus, 1000);
  }

  function setupRouting() {
    if (!IW.embed) onWindow('hashchange', route);
    onDocument('click', e => {
      const link = e.target.closest('a[href^="#/"]');
      if (link && IW.embed) {
        e.preventDefault();
        navigate(link.getAttribute('href').replace(/^#\//, ''));
        return;
      }
      const reload = e.target.closest('[data-action="reload-page"]');
      if (reload) {
        if (IW.embed) { activeName = ''; route(); }
        else location.reload();
      }
    });
  }

  /* 暴露给视图 */
  const busOffs = [];
  IW.app = {
    markUpdated,
    reconnect,
    openStock(secid) { IW.drawer.open(secid); },
    refreshWatch,
    loadMetrics,
    getWatchQuotes() { return watchQuotes; },
    getMetrics() { return metricsMap; },
    navigate,
    openSettings,
    refreshActive() { if (activeView && activeView.refreshAll) activeView.refreshAll(); },
    destroy() {
      stopLoops();
      if (statusTimer) clearInterval(statusTimer);
      statusTimer = null;
      if (activeView && activeView.unmount) { try { activeView.unmount(); } catch (e) {} }
      activeView = null;
      if (IW.drawer) { try { IW.drawer.close(true); } catch (e) {} }
      if (IW.watchAnalysis) { try { IW.watchAnalysis.close(true); } catch (e) {} }
      try { ui.closeModal(); } catch (e) {}
      busOffs.splice(0).forEach(off => { try { off(); } catch (e) {} });
      windowCleanups.splice(0).forEach(off => { try { off(); } catch (e) {} });
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
