/* 自选股监控（M2） */
(function () {
  'use strict';
  const IW = window.IW = window.IW || {};
  const U = IW.util;
  const API = IW.api;
  const store = IW.store;

  const COLS = [
    { key: 'name', label: '名称 / 代码', align: 'left' },
    { key: 'price', label: '现价' },
    { key: 'pct', label: '涨跌幅' },
    { key: 'amount', label: '成交额' },
    { key: 'turnover', label: '换手率' },
    { key: 'volRatio', label: '量比' },
    { key: 'r5', label: '5 日涨幅' },
    { key: 'r20', label: '20 日涨幅' },
    { key: 'pe', label: 'PE(动)' },
    { key: 'flags', label: '异动', sortable: false }
  ];

  let S = null;

  function shell() {
    return '' +
      '<div class="view-sticky">' +
      '<div class="view-head">' +
        '<div class="vh-left"><h2>自选监控</h2><p>自选股实时行情、异动标记与快速详情 · 每 3 秒刷新</p></div>' +
        '<div class="vh-actions"><span class="vh-time" id="wl-time">—</span></div>' +
      '</div>' +
      '<div class="watch-toolbar">' +
        '<div class="group-tabs" id="group-tabs"></div>' +
        '<div class="watch-tools">' +
          '<span class="wl-sort-hint" id="sort-hint" hidden></span>' +
          '<div class="watch-filter">' + U.icon('search') + '<input id="watch-filter" type="text" placeholder="筛选名称 / 代码" autocomplete="off"></div>' +
          '<button class="btn btn-sm" data-action="analyze" title="技术面与投资价值批量分析">' + U.icon('chart', 'icon-sm') + '投资分析</button>' +
          '<button class="btn btn-sm btn-primary" data-action="add">' + U.icon('plus', 'icon-sm') + '添加</button>' +
        '</div>' +
      '</div>' +
      '</div>' +
      '<div class="card table-card" id="watch-table-card">' +
        '<div class="table-wrap" id="watch-table-wrap"></div>' +
        '<div class="wl-foot" id="watch-foot"></div>' +
      '</div>';
  }

  function mount(root) {
    S = {
      root: root, refs: {}, groupId: U.storage.get('watch.group', 'all'),
      sort: null, filter: '', quotes: [], metrics: {}, rowEls: {},
      unsubs: [], dragSecid: null, loaded: false, ac: new AbortController()
    };
    root.innerHTML = shell();
    S.refs.tabs = U.$('#group-tabs', root);
    S.refs.tableWrap = U.$('#watch-table-wrap', root);
    S.refs.card = U.$('#watch-table-card', root);
    S.refs.foot = U.$('#watch-foot', root);
    S.refs.time = U.$('#wl-time', root);
    S.refs.sortHint = U.$('#sort-hint', root);
    S.refs.filter = U.$('#watch-filter', root);

    if (store.loadWatchlist().groups.every(g => g.id !== S.groupId)) S.groupId = 'all';
    bind();
    renderTabs();
    renderSkeleton();
    syncFromApp();
    if (IW.app) { IW.app.refreshWatch(true); IW.app.loadMetrics(); }
    startClock();
    S.unsubs.push(U.bus.on('watch:quotes', data => {
      S.quotes = data.quotes || [];
      S.loaded = true;
      paintRows();
      S.refs.time.textContent = '更新于 ' + U.hms(new Date(data.at || Date.now()));
    }));
    S.unsubs.push(U.bus.on('watch:metrics', map => {
      S.metrics = map || {};
      paintRows();
    }));
    S.unsubs.push(U.bus.on('watchlist:change', () => {
      renderTabs();
      renderTable();
      if (IW.app) IW.app.refreshWatch(true);
    }));
  }

  function startClock() {
    S.clock && clearInterval(S.clock);
    S.clock = setInterval(() => {
      if (!document.hidden && S && S.refs.time) S.refs.time.textContent = '更新于 ' + U.hms();
    }, 1000);
  }

  function bind() {
    S.root.addEventListener('click', e => {
      const del = e.target.closest('[data-del]');
      if (del) {
        e.stopPropagation();
        const secid = del.getAttribute('data-del');
        const item = store.findItem(secid);
        if (item && store.removeStock(secid)) {
          IW.ui.toast({ title: '已移出自选', desc: item.name + ' ' + item.code, type: 'success' });
          if (IW.app) IW.app.refreshWatch(true);
        }
        return;
      }
      if (e.target.closest('[data-action="add-group"]')) {
        openGroupModal();
        return;
      }
      const tab = e.target.closest('[data-group]');
      if (tab) {
        S.groupId = tab.getAttribute('data-group');
        U.storage.set('watch.group', S.groupId);
        renderTabs();
        renderTable();
        return;
      }
      const sortTh = e.target.closest('[data-sort]');
      if (sortTh) {
        const key = sortTh.getAttribute('data-sort');
        if (key === 'flags') return;
        if (!S.sort || S.sort.key !== key) S.sort = { key: key, dir: 'desc' };
        else if (S.sort.dir === 'desc') S.sort = { key: key, dir: 'asc' };
        else S.sort = null;
        renderTable();
        return;
      }
      const clear = e.target.closest('[data-action="clear-sort"]');
      if (clear) { S.sort = null; renderTable(); return; }
      const action = e.target.closest('[data-action]');
      if (action && action.getAttribute('data-action') === 'add') {
        openAddModal(S.groupId === 'all' ? null : S.groupId);
        return;
      }
      if (action && action.getAttribute('data-action') === 'analyze') {
        IW.watchAnalysis.open();
        return;
      }
      if (e.target.closest('.wl-grip')) return;
      const row = e.target.closest('.wl-row');
      if (row) {
        const secid = row.getAttribute('data-secid');
        if (secid) IW.app.openStock(secid);
      }
    }, { signal: S.ac.signal });

    S.refs.filter.addEventListener('input', U.debounce(() => {
      S.filter = S.refs.filter.value.trim().toLowerCase();
      renderTable();
    }, 150));

    // 拖拽排序
    S.refs.tableWrap.addEventListener('dragstart', e => {
      const row = e.target.closest('.wl-row');
      if (!row || !row.draggable) return;
      S.dragSecid = row.getAttribute('data-secid');
      row.classList.add('is-dragging');
      try { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', S.dragSecid); } catch (err) {}
    });
    S.refs.tableWrap.addEventListener('dragover', e => {
      if (!S.dragSecid) return;
      const row = e.target.closest('.wl-row');
      if (!row || row.getAttribute('data-secid') === S.dragSecid) return;
      e.preventDefault();
      U.$$('.wl-row.is-drag-over', S.refs.tableWrap).forEach(r => r.classList.remove('is-drag-over'));
      row.classList.add('is-drag-over');
    });
    S.refs.tableWrap.addEventListener('drop', e => {
      if (!S.dragSecid) return;
      e.preventDefault();
      const row = e.target.closest('.wl-row');
      if (!row) return;
      const target = row.getAttribute('data-secid');
      const group = S.groupId;
      if (!group || group === 'all' || S.sort) return;
      const g = store.loadWatchlist().groups.find(x => x.id === group);
      if (!g) return;
      const ids = g.items.map(it => it.secid);
      const from = ids.indexOf(S.dragSecid);
      let to = ids.indexOf(target);
      if (from < 0 || to < 0 || from === to) return;
      ids.splice(from, 1);
      to = ids.indexOf(target);
      ids.splice(to, 0, S.dragSecid);
      store.reorder(group, ids);
      renderTable();
      IW.ui.toast({ title: '顺序已保存', desc: '拖拽排序已写入本地', type: 'success', duration: 2200 });
    });
    S.refs.tableWrap.addEventListener('dragend', () => {
      S.dragSecid = null;
      U.$$('.wl-row', S.refs.tableWrap).forEach(r => r.classList.remove('is-dragging', 'is-drag-over'));
    });
  }

  function syncFromApp() {
    if (!IW.app) return;
    const q = IW.app.getWatchQuotes();
    if (q && q.length) { S.quotes = q; S.loaded = true; }
    const m = IW.app.getMetrics();
    if (m) S.metrics = m;
  }

  function currentGroup() {
    return store.loadWatchlist().groups.find(g => g.id === S.groupId) || null;
  }

  function itemsInView() {
    let items;
    if (S.groupId === 'all') items = store.allItems();
    else {
      const g = currentGroup();
      items = g ? g.items.map(it => Object.assign({ groupId: g.id, groupName: g.name }, it)) : [];
    }
    if (S.filter) {
      items = items.filter(it => (it.name || '').toLowerCase().includes(S.filter) || (it.code || '').toLowerCase().includes(S.filter));
    }
    if (S.sort) {
      const key = S.sort.key, dir = S.sort.dir === 'asc' ? 1 : -1;
      items = items.slice().sort((a, b) => {
        const va = sortValue(a, key), vb = sortValue(b, key);
        if (va == null && vb == null) return 0;
        if (va == null) return 1;
        if (vb == null) return -1;
        if (typeof va === 'string') return va.localeCompare(vb, 'zh-CN') * dir;
        return (va - vb) * dir;
      });
    }
    return items;
  }

  function sortValue(item, key) {
    if (key === 'name') return item.name || item.code;
    const q = quoteOf(item.secid);
    const m = S.metrics[item.secid];
    if (key === 'r5') return m ? m.r5 : null;
    if (key === 'r20') return m ? m.r20 : null;
    if (!q) return null;
    return q[key] == null ? null : q[key];
  }

  function quoteOf(secid) { return S.quotes.find(q => q.secid === secid) || null; }

  function renderTabs() {
    if (!S || !S.refs.tabs) return;
    const wl = store.loadWatchlist();
    let html = '<button class="group-tab' + (S.groupId === 'all' ? ' is-active' : '') + '" data-group="all">全部 <em>' + store.watchCount() + '</em></button>';
    wl.groups.forEach(g => {
      html += '<button class="group-tab' + (S.groupId === g.id ? ' is-active' : '') + '" data-group="' + g.id + '">' + U.escapeHtml(g.name) + ' <em>' + g.items.length + '</em></button>';
    });
    html += '<button class="group-tab group-add" type="button" data-action="add-group" title="新建分组">' + U.icon('plus', 'icon-sm') + '</button>';
    S.refs.tabs.innerHTML = html;
    const nav = document.getElementById('nav-watch-count');
    if (nav) nav.textContent = store.watchCount() || '';
  }

  function renderSkeleton() {
    if (!S.refs.tableWrap) return;
    let rows = '';
    for (let i = 0; i < 6; i++) {
      rows += '<tr><td colspan="10"><div class="skeleton sk-line" style="margin:9px 0;width:' + (60 + (i % 3) * 12) + '%"></div></td></tr>';
    }
    S.refs.tableWrap.innerHTML = '<table class="data wl-table"><thead>' + headHtml() + '</thead><tbody>' + rows + '</tbody></table>';
    S.refs.foot.innerHTML = '<span>正在加载自选行情…</span>';
  }

  function headHtml() {
    return '<tr>' + COLS.map(c => {
      const sorted = S.sort && S.sort.key === c.key;
      const arrow = sorted ? (S.sort.dir === 'asc' ? '↑' : '↓') : '↕';
      return '<th class="' + (c.sortable === false ? '' : 'sortable') + (sorted ? ' is-sorted' : '') + '" ' +
        (c.sortable === false ? '' : 'data-sort="' + c.key + '"') + ' style="text-align:' + (c.align || 'right') + '">' +
        '<span class="th-sort">' + c.label + (c.sortable === false ? '' : ' <i class="th-arrow">' + arrow + '</i>') + '</span></th>';
    }).join('') + '</tr>';
  }

  function renderTable() {
    if (!S || !S.refs) return;
    const items = itemsInView();
    const wl = store.loadWatchlist();
    const total = store.watchCount();

    if (!total) {
      S.refs.tableWrap.innerHTML = '<div class="empty watch-empty"><div class="empty-graphic">' + U.icon('star') + '</div>' +
        '<h3>自选池还是空的</h3><p>添加你关注的股票，行情、异动与规则解读会在这里汇总。支持输入代码、名称或拼音首字母，也支持粘贴多行代码批量添加。</p>' +
        '<button class="btn btn-primary" data-action="add">' + U.icon('plus', 'icon-sm') + '添加第一只股票</button></div>';
      S.refs.foot.innerHTML = '<span>默认分组：核心持仓 / 观察池</span>';
      S.rowEls = {};
      return;
    }
    if (!items.length) {
      const groupName = S.groupId === 'all' ? '' : (currentGroup() || {}).name || '';
      S.refs.tableWrap.innerHTML = '<div class="empty watch-empty"><div class="empty-graphic">' + U.icon('search') + '</div>' +
        '<h3>' + (S.filter ? '没有匹配的股票' : (groupName ? '「' + U.escapeHtml(groupName) + '」暂无股票' : '暂无股票')) + '</h3>' +
        '<p>' + (S.filter ? '换个名称或代码试试。' : '可以把股票添加到这个分组，或用「添加」按钮新建。') + '</p>' +
        '<button class="btn btn-soft" data-action="add">' + U.icon('plus', 'icon-sm') + '添加股票</button></div>';
      S.refs.foot.innerHTML = '<span>共 ' + total + ' 只自选</span>';
      S.rowEls = {};
      return;
    }

    let rows = '';
    items.forEach((item, idx) => {
      const q = quoteOf(item.secid);
      const m = S.metrics[item.secid];
      const pct = q ? q.pct : null;
      const dir = U.dirOf(pct);
      const flags = q ? IW.rules.detectAnomalies(q, m, store.getSettings().anomaly) : [];
      const anomaly = flags.length > 0;
      const digits = item.market === 116 ? 3 : 2;
      rows += '<tr class="wl-row ' + (anomaly ? 'is-anomaly ' : '') + 'tone-' + dir + '" data-secid="' + item.secid + '"' +
        ((S.groupId !== 'all' && !S.sort) ? ' draggable="true"' : '') + '>' +
        '<td><div class="wl-name-cell">' +
          '<span class="wl-grip" title="拖拽排序">' + U.icon('grip', 'icon-sm') + '</span>' +
          '<div class="wl-name-main"><b>' + U.escapeHtml(item.name || item.code) + '</b><span>' + item.code + (item.market === 1 ? '.SH' : item.market === 0 ? '.SZ' : '.HK') + '</span></div>' +
          '<button class="wl-del" data-del="' + item.secid + '" title="移出自选">' + U.icon('close', 'icon-sm') + '</button>' +
        '</div></td>' +
        '<td class="wl-price wl-num ' + dir + '" data-f="price">' + (q ? U.fmtPrice(q.price, digits) : '—') + '</td>' +
        '<td data-f="pct"><span class="wl-num ' + dir + '">' + (q ? '<span class="arrow">' + U.arrowOf(q.pct) + '</span>' + U.fmtPct(q.pct) : '—') + '</span></td>' +
        '<td class="wl-num" data-f="amount">' + (q ? U.fmtAmount(q.amount) : '—') + '</td>' +
        '<td class="wl-num" data-f="turnover">' + (q && q.turnover != null ? q.turnover.toFixed(2) + '%' : '—') + '</td>' +
        '<td class="wl-num" data-f="volRatio">' + (q && (q.volRatio != null ? q.volRatio : (m && m.volRatioCalc)) != null ? (q.volRatio != null ? q.volRatio : m.volRatioCalc).toFixed(2) : '—') + '</td>' +
        '<td class="wl-num ' + (m ? U.dirOf(m.r5) : '') + '" data-f="r5">' + (m && m.r5 != null ? U.fmtPct(m.r5) : '<span class="wl-metrics-loading">···</span>') + '</td>' +
        '<td class="wl-num ' + (m ? U.dirOf(m.r20) : '') + '" data-f="r20">' + (m && m.r20 != null ? U.fmtPct(m.r20) : '<span class="wl-metrics-loading">···</span>') + '</td>' +
        '<td class="wl-num" data-f="pe">' + (q && q.pe != null ? q.pe.toFixed(1) : '—') + '</td>' +
        '<td class="wl-flags-cell" data-f="flags"><span class="wl-flags">' + flagsHtml(flags) + '</span></td>' +
      '</tr>';
    });

    S.refs.tableWrap.innerHTML = '<table class="data wl-table"><thead>' + headHtml() + '</thead><tbody>' + rows + '</tbody></table>';
    S.rowEls = {};
    U.$$('.wl-row', S.refs.tableWrap).forEach(row => { S.rowEls[row.getAttribute('data-secid')] = row; });

    S.refs.foot.innerHTML = '<span>共 ' + total + ' 只 · 当前显示 ' + items.length + ' 只</span>' +
      '<span class="wl-sort-hint">' + (S.sort ? '排序中，拖拽已暂停' : (S.groupId === 'all' ? '进入具体分组后可拖拽排序' : '拖拽左侧手柄调整顺序')) + '</span>';

    if (S.sort && S.refs.sortHint) {
      const label = (COLS.find(c => c.key === S.sort.key) || {}).label || S.sort.key;
      S.refs.sortHint.hidden = false;
      S.refs.sortHint.innerHTML = '按' + label + (S.sort.dir === 'asc' ? '升序' : '降序') + ' <button type="button" data-action="clear-sort">取消</button>';
    } else if (S.refs.sortHint) {
      S.refs.sortHint.hidden = true;
    }
    S.lastIds = items.map(it => it.secid).join('|');
    paintRows();
  }

  function flagsHtml(flags) {
    if (!flags || !flags.length) return '';
    const cls = { chg: '', vol: 'flag-vol', ma20: 'flag-ma', high: 'flag-ext', low: 'flag-ext' };
    return flags.slice(0, 4).map(f => {
      const tone = f.kind === 'chg' ? (f.tone === 'up' ? 'flag-up' : 'flag-down') : (cls[f.kind] || 'flag-neutral');
      return '<span class="flag ' + tone + '" title="' + U.escapeHtml(f.title) + '">' + f.icon + '</span>';
    }).join('');
  }

  function paintRows() {
    if (!S || !S.rowEls || !S.refs.tableWrap) return;
    const items = itemsInView();
    const settings = store.getSettings();
    // 行集合变化时重建
    const ids = items.map(i => i.secid).join('|');
    if (S.lastIds !== ids) { S.lastIds = ids; renderTable(); return; }

    items.forEach(item => {
      const row = S.rowEls[item.secid];
      const q = quoteOf(item.secid);
      if (!row || !q) return;
      const m = S.metrics[item.secid];
      const dir = U.dirOf(q.pct);
      row.classList.remove('tone-up', 'tone-down', 'tone-flat');
      row.classList.add('tone-' + dir);
      const flags = IW.rules.detectAnomalies(q, m, settings.anomaly);
      row.classList.toggle('is-anomaly', flags.length > 0);
      const digits = item.market === 116 ? 3 : 2;
      setCell(row, 'price', U.fmtPrice(q.price, digits), 'wl-price wl-num ' + dir);
      const pctCell = row.querySelector('[data-f="pct"]');
      if (pctCell) pctCell.innerHTML = '<span class="wl-num ' + dir + '"><span class="arrow">' + U.arrowOf(q.pct) + '</span>' + U.fmtPct(q.pct) + '</span>';
      setCell(row, 'amount', U.fmtAmount(q.amount));
      setCell(row, 'turnover', q.turnover != null ? q.turnover.toFixed(2) + '%' : '—');
      const vr = q.volRatio != null ? q.volRatio : (m && m.volRatioCalc);
      setCell(row, 'volRatio', vr != null ? vr.toFixed(2) : '—');
      if (m) {
        setCell(row, 'r5', m.r5 != null ? U.fmtPct(m.r5) : '—', 'wl-num ' + U.dirOf(m.r5));
        setCell(row, 'r20', m.r20 != null ? U.fmtPct(m.r20) : '—', 'wl-num ' + U.dirOf(m.r20));
      }
      setCell(row, 'pe', q.pe != null ? q.pe.toFixed(1) : '—');
      const flagCell = row.querySelector('[data-f="flags"]');
      if (flagCell) flagCell.innerHTML = '<span class="wl-flags">' + flagsHtml(flags) + '</span>';
    });
  }

  function setCell(row, field, text, cls) {
    const el = row.querySelector('[data-f="' + field + '"]');
    if (!el) return;
    el.textContent = text;
    if (cls != null) el.className = cls;
  }

  /* ---------------- 新建分组 ---------------- */
  function openGroupModal() {
    if (!IW.ui || !IW.ui.modal) return;
    IW.ui.modal({
      title: '新建分组',
      icon: 'star',
      width: 420,
      body: '<div class="field"><label>分组名称</label><input class="input" id="new-group-name" type="text" maxlength="12" placeholder="例如：短线观察、港股、ETF"></div>' +
        '<div class="form-hint" style="margin-top:6px">分组用于归类自选股，添加股票时可选择目标分组。</div>',
      footer: [
        { label: '取消', onClick: close => close() },
        {
          label: '创建', primary: true, onClick: (close) => {
            const input = U.$('#new-group-name');
            const name = input ? input.value.trim() : '';
            if (!name) {
              IW.ui.toast({ title: '请输入分组名称', type: 'alert', duration: 2200 });
              return;
            }
            const g = store.addGroup(name);
            if (!g) {
              IW.ui.toast({ title: '分组已存在', desc: name, type: 'alert', duration: 2200 });
              return;
            }
            S.groupId = g.id;
            U.storage.set('watch.group', g.id);
            close();
            renderTabs();
            renderTable();
            IW.ui.toast({ title: '分组已创建', desc: '「' + name + '」，可把新股票加入其中', type: 'success', duration: 2600 });
          }
        }
      ],
      onMount: body => { const input = U.$('#new-group-name', body); if (input) setTimeout(() => input.focus(), 30); }
    });
  }

  /* ---------------- 添加自选股 ---------------- */
  function openAddModal(defaultGroup) {
    if (!IW.ui || !IW.ui.modal) return;
    const groups = store.loadWatchlist().groups;
    const groupId = defaultGroup || (groups[0] && groups[0].id) || 'core';
    const body = '' +
      '<div class="add-tabs"><button type="button" data-tab="single" class="is-active">单个添加</button><button type="button" data-tab="batch">批量粘贴</button></div>' +
      '<div data-pane="single">' +
        '<div class="field"><label>搜索股票</label>' +
          '<div class="add-search"><input class="input" id="add-search" type="text" placeholder="代码、名称或拼音首字母，如 600519 / gzmt" autocomplete="off"></div>' +
          '<div class="add-results" id="add-results"><div class="search-empty">输入关键词开始搜索</div></div>' +
          '<div class="selected-chips" id="add-chips"></div>' +
        '</div>' +
      '</div>' +
      '<div data-pane="batch" hidden>' +
        '<div class="field"><label>批量粘贴代码</label>' +
          '<textarea class="textarea" id="batch-input" placeholder="每行一个代码，支持：&#10;600519 / 600519.SH&#10;000001.SZ&#10;00700.HK 或 00700&#10;也用逗号、空格分隔"></textarea>' +
          '<div class="batch-hint">添加时会向行情接口校验代码并获取名称；无法识别的代码会跳过。</div>' +
        '</div>' +
      '</div>' +
      '<div class="field" style="margin-top:14px"><label>加入分组</label><select class="select" id="add-group">' +
        groups.map(g => '<option value="' + g.id + '"' + (g.id === groupId ? ' selected' : '') + '>' + U.escapeHtml(g.name) + '</option>').join('') +
      '</select></div>';

    const selected = [];
    let activeTab = 'single';
    let submitHandler = null;

    const modal = IW.ui.modal({
      title: '添加自选股',
      icon: 'plus',
      width: 600,
      body: body,
      footer: [
        { label: '取消', onClick: close => close() },
        { label: '添加', primary: true, onClick: (close, btn) => { if (submitHandler) submitHandler(close, btn); } }
      ],
      onMount: (bodyEl, close) => {
        const input = U.$('#add-search', bodyEl);
        const results = U.$('#add-results', bodyEl);
        const chips = U.$('#add-chips', bodyEl);
        const groupSelect = U.$('#add-group', bodyEl);
        const batch = U.$('#batch-input', bodyEl);

        const renderChips = () => {
          chips.innerHTML = selected.map(s =>
            '<span class="sel-chip">' + U.escapeHtml(s.name) + ' <button type="button" data-remove="' + s.secid + '">' + U.icon('close', 'icon-sm') + '</button></span>'
          ).join('');
        };

        const doSearch = U.debounce(async () => {
          const q = input.value.trim();
          if (!q) {
            results.innerHTML = '<div class="search-empty">输入关键词开始搜索</div>';
            return;
          }
          results.innerHTML = '<div class="search-empty">搜索中…</div>';
          let list = await API.suggest(q);
          list = (list || []).filter(it => it.type !== 'index' && it.secid);
          if (!input.value.trim()) return;
          if (!list.length) {
            results.innerHTML = '<div class="search-empty">没有找到匹配的 A 股 / 港股</div>';
            return;
          }
          results.innerHTML = list.map((it, i) =>
            '<button type="button" class="add-result" data-idx="' + i + '">' +
              '<div><div class="ar-name">' + U.escapeHtml(it.name) + '</div><div class="ar-code">' + it.code + ' · ' + it.marketName + '</div></div>' +
              '<span class="ar-add">' + (selected.some(s => s.secid === it.secid) ? '已选择' : '选择') + '</span>' +
            '</button>'
          ).join('');
          U.$$('.add-result', results).forEach(btn => {
            btn.addEventListener('click', () => {
              const it = list[+btn.getAttribute('data-idx')];
              if (!it || selected.some(s => s.secid === it.secid)) return;
              selected.push(it);
              renderChips();
              U.$$('.add-result', results).forEach(b => { b.querySelector('.ar-add').textContent = '选择'; });
              U.$$('.add-result', results).forEach(b => {
                const item = list[+b.getAttribute('data-idx')];
                if (selected.some(s => s.secid === item.secid)) b.querySelector('.ar-add').textContent = '已选择';
              });
            });
          });
        }, 260);

        input.addEventListener('input', doSearch);
        input.focus();

        chips.addEventListener('click', e => {
          const btn = e.target.closest('[data-remove]');
          if (!btn) return;
          const secid = btn.getAttribute('data-remove');
          const idx = selected.findIndex(s => s.secid === secid);
          if (idx >= 0) selected.splice(idx, 1);
          renderChips();
        });

        U.$$('[data-tab]', bodyEl).forEach(tabBtn => {
          tabBtn.addEventListener('click', () => {
            activeTab = tabBtn.getAttribute('data-tab');
            U.$$('[data-tab]', bodyEl).forEach(b => b.classList.toggle('is-active', b.getAttribute('data-tab') === activeTab));
            U.$$('[data-pane]', bodyEl).forEach(p => { p.hidden = p.getAttribute('data-pane') !== activeTab; });
            const footBtn = document.querySelector('.modal-foot .btn-primary');
            if (footBtn) footBtn.textContent = activeTab === 'batch' ? '批量添加' : '添加';
          });
        });

        submitHandler = async function (close, btn) {
          if (activeTab === 'single') {
            if (!selected.length) {
              IW.ui.toast({ title: '还没有选择股票', desc: '搜索后点击结果即可选中', type: 'alert', duration: 2600 });
              return;
            }
            const gid = groupSelect.value;
            let added = 0, exists = 0;
            selected.forEach(s => {
              const r = store.addStock(s, gid);
              if (r.ok) added++; else if (r.reason === 'exists') exists++;
            });
            close();
            renderTabs();
            renderTable();
            IW.ui.toast({ title: '已添加 ' + added + ' 只自选', desc: exists ? exists + ' 只已在自选池中' : '行情将在 3 秒内刷新', type: 'success' });
            if (IW.app) IW.app.refreshWatch(true);
            return;
          }
          // 批量
          const raw = String(batch.value || '');
          const tokens = raw.split(/[\s,，;；]+/).map(t => t.trim()).filter(Boolean);
          if (!tokens.length) {
            IW.ui.toast({ title: '请输入至少一个代码', desc: '支持每行一个或用逗号分隔', type: 'alert', duration: 2600 });
            return;
          }
          const metas = [];
          tokens.forEach(t => {
            const m = parseCode(t);
            if (m && !metas.some(x => x.secid === m.secid)) metas.push(m);
          });
          if (!metas.length) {
            IW.ui.toast({ title: '代码格式无法识别', desc: '示例：600519、000001.SZ、00700.HK', type: 'alert', duration: 3200 });
            return;
          }
          btn.disabled = true;
          btn.textContent = '校验中…';
          let quotes = [];
          try { quotes = await API.quotes(metas); } catch (e) { quotes = []; }
          let added = 0, skipped = tokens.length - metas.length;
          metas.forEach(m => {
            const q = quotes.find(x => x.secid === m.secid);
            if (!q || !q.name) { skipped++; return; }
            const r = store.addStock({ secid: m.secid, code: m.code, name: q.name, market: m.market, industry: q.industry }, groupSelect.value);
            if (r.ok) added++; else skipped++;
          });
          close();
          renderTabs();
          renderTable();
          IW.ui.toast({
            title: added ? '已添加 ' + added + ' 只自选' : '没有添加成功',
            desc: skipped ? skipped + ' 个代码已跳过（重复或无法识别）' : '行情将在 3 秒内刷新',
            type: added ? 'success' : 'alert'
          });
          if (IW.app) IW.app.refreshWatch(true);
        }
      }
    });
    // 让 footer 主按钮触发当前 pane 的提交（modal 内部已绑定 onClick）
    return modal;
  }

  function parseCode(raw) {
    let s = String(raw || '').trim().toUpperCase().replace(/\s+/g, '');
    if (!s) return null;
    let m;
    if ((m = s.match(/^(SH|SZ)(\d{6})$/))) return { code: m[2], market: m[1] === 'SH' ? 1 : 0, secid: (m[1] === 'SH' ? '1.' : '0.') + m[2], name: '' };
    if ((m = s.match(/^(HK)(\d{5})$/))) return { code: m[2], market: 116, secid: '116.' + m[2], name: '' };
    if ((m = s.match(/^(\d{6})\.(SH|SZ)$/))) return { code: m[1], market: m[2] === 'SH' ? 1 : 0, secid: (m[2] === 'SH' ? '1.' : '0.') + m[1], name: '' };
    if ((m = s.match(/^(\d{5})\.HK$/))) return { code: m[1], market: 116, secid: '116.' + m[1], name: '' };
    if ((m = s.match(/^(\d{6})$/))) return { code: m[1], market: /^[69]/.test(m[1]) ? 1 : 0, secid: (/^[69]/.test(m[1]) ? '1.' : '0.') + m[1], name: '' };
    if ((m = s.match(/^(\d{5})$/))) return { code: m[1], market: 116, secid: '116.' + m[1], name: '' };
    return null;
  }

  function unmount() {
    if (!S) return;
    if (S.clock) clearInterval(S.clock);
    S.unsubs.forEach(fn => fn());
    if (S.ac) S.ac.abort();
    S = null;
  }

  IW.views = IW.views || {};
  IW.views.watchlist = { mount, unmount, pause() {}, resume() {}, openAddModal };
})();
