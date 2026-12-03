/* 公告追踪：自选池个股的交易所披露公告汇总与规则归纳 */
(function () {
  'use strict';
  const IW = window.IW = window.IW || {};
  const U = IW.util;
  const API = IW.api;
  const store = IW.store;
  let S = null;

  function mount(root) {
    S = {
      root,
      group: U.storage.get('ann.group', 'all') || 'all',
      range: Number(U.storage.get('ann.days', 90)) || 90,
      items: store.allItems(),
      results: {},
      loading: true,
      expanded: new Set(),
      ac: new AbortController(),
    };
    root.innerHTML = shell();
    bind();
    load();
  }

  function unmount() {
    if (!S) return;
    if (S.ac) S.ac.abort();
    S = null;
  }

  function shell() {
    const groups = store.loadWatchlist().groups;
    return '' +
      '<div class="view-sticky">' +
      '<div class="view-head">' +
        '<div><div class="view-title">公告追踪</div><div class="view-sub">当前持仓 / 观察池个股的交易所披露公告与规则归纳</div></div>' +
        '<div class="view-head-actions">' +
          '<select class="input report-select" id="ann-group">' +
            '<option value="all">全部分组</option>' +
            groups.map(g => '<option value="' + g.id + '"' + (S.group === g.id ? ' selected' : '') + '>' + U.escapeHtml(g.name) + '</option>').join('') +
          '</select>' +
          '<button class="btn btn-sm" data-action="refresh">' + U.icon('refresh', 'icon-sm') + '刷新</button>' +
        '</div>' +
      '</div>' +
      '</div>' +
      '<div id="ann-overview"></div>' +
      '<div id="ann-cards"></div>';
  }

  function bind() {
    const groupSel = U.$('#ann-group', S.root);
    if (groupSel) {
      groupSel.addEventListener('change', () => {
        S.group = groupSel.value;
        U.storage.set('ann.group', S.group);
        render();
      }, { signal: S.ac.signal });
    }
    S.root.addEventListener('click', e => {
      if (e.target.closest('[data-action="refresh"]')) {
        load(true);
        return;
      }
      const open = e.target.closest('[data-action="open-stock"]');
      if (open) {
        IW.drawer.open(open.getAttribute('data-secid'));
        return;
      }
      const toggle = e.target.closest('[data-toggle]');
      if (toggle) {
        const secid = toggle.getAttribute('data-toggle');
        if (S.expanded.has(secid)) S.expanded.delete(secid);
        else S.expanded.add(secid);
        render();
      }
    }, { signal: S.ac.signal });
  }

  function visibleItems() {
    return S.items.filter(item => S.group === 'all' || item.groupId === S.group);
  }

  async function load(force) {
    if (!S) return;
    const st = S;
    st.loading = true;
    st.results = {};
    render();
    await Promise.all(st.items.map(async item => {
      let entry;
      try {
        entry = { data: await API.announcements(item.secid, 20) };
      } catch (error) {
        entry = { error: error && error.message ? error.message : '公告接口不可用' };
      }
      if (!S || S !== st) return;
      st.results[item.secid] = entry;
      render();
    }));
    if (!S || S !== st) return;
    st.loading = false;
    render();
  }

  function render() {
    if (!S) return;
    const items = visibleItems();
    paintOverview(items);
    const box = U.$('#ann-cards', S.root);
    if (!box) return;
    if (!items.length) {
      box.innerHTML = '<div class="card report-empty">' + U.icon('report') + '<b>没有可追踪的个股</b><span>先在「自选监控」中添加股票。</span></div>';
      return;
    }
    if (S.loading && Object.keys(S.results).length === 0) {
      box.innerHTML = '<div class="report-skeletons">' + items.map(() => '<div class="card report-skeleton"><div class="skeleton sk-line w40"></div><div class="skeleton sk-line w70"></div></div>').join('') + '</div>';
      return;
    }
    box.innerHTML = '<div class="report-cards">' + items.map(card).join('') + '</div>';
  }

  function paintOverview(items) {
    const el = U.$('#ann-overview', S.root);
    if (!el) return;
    if (S.loading && Object.keys(S.results).length === 0) {
      el.innerHTML = '<div class="report-loading"><div class="spinner"></div><b>正在读取公告</b><span>逐个读取持仓 / 观察池个股的交易所披露</span></div>';
      return;
    }
    let total = 0;
    let covered = 0;
    let risk = 0;
    let dividend = 0;
    let earnings = 0;
    let latest = { date: '', name: '', title: '' };
    const touched = new Set();
    items.forEach(item => {
      const entry = S.results[item.secid];
      if (!entry || !entry.data) return;
      const list = entry.data.list || [];
      if (!list.length) return;
      covered += 1;
      total += list.length;
      touched.add(item.secid);
      list.forEach(one => {
        if (one.category === 'risk') risk += 1;
        if (one.category === 'dividend') dividend += 1;
        if (one.category === 'earnings') earnings += 1;
        if (one.date > latest.date) latest = { date: one.date, name: item.name, title: one.title };
      });
    });
    const core = items.filter(i => i.groupId === 'core').length;
    const watch = items.filter(i => i.groupId === 'watch').length;
    let text = '当前追踪 ' + items.length + ' 只（核心 ' + core + ' / 观察 ' + watch + '）。';
    if (total) {
      text += covered + ' 只有公告，合计 ' + total + ' 条；分红派息 ' + dividend + ' 条、业绩 ' + earnings + ' 条';
      text += risk ? '，其中风险类 ' + risk + ' 条需重点核对' : '，未发现风险类公告';
      text += '；最新 ' + latest.date + ' ' + latest.name + '「' + (latest.title.length > 24 ? latest.title.slice(0, 24) + '…' : latest.title) + '」。';
    } else {
      text += '近期没有取到公告。';
    }
    el.innerHTML = '<div class="report-summary-card">' +
      '<div class="report-stats">' +
        '<div><b>' + items.length + '</b><span>追踪个股</span></div>' +
        '<div><b>' + covered + '</b><span>有公告</span></div>' +
        '<div><b>' + total + '</b><span>公告总数</span></div>' +
        '<div><b class="up">' + dividend + '</b><span>分红派息</span></div>' +
        '<div><b class="' + (risk ? 'down' : '') + '">' + risk + '</b><span>风险类</span></div>' +
      '</div>' +
      '<div class="report-overall">' + U.escapeHtml(text) + '</div>' +
      '</div>';
  }

  function card(item) {
    const entry = S.results[item.secid];
    const groupTag = '<span class="tag tag-outline">' + U.escapeHtml(item.groupName || '') + '</span>';
    const nameHtml = '<div class="report-name">' + U.escapeHtml(item.name) + ' <span>' + item.code + (item.market === 116 ? '.HK' : (item.secid.startsWith('1.') ? '.SH' : '.SZ')) + '</span></div>';
    if (!entry) {
      return '<div class="card report-card"><div class="report-card-head">' + nameHtml + groupTag + '</div><div class="report-card-empty">等待公告数据…</div></div>';
    }
    if (entry.error) {
      return '<div class="card report-card"><div class="report-card-head">' + nameHtml + groupTag + '</div><div class="report-card-empty">公告读取失败：' + U.escapeHtml(entry.error) + '</div></div>';
    }
    const data = entry.data;
    const list = data.list || [];
    if (!list.length) {
      return '<div class="card report-card"><div class="report-card-head">' + nameHtml + groupTag + '</div><div class="report-card-empty">近期没有披露公告。</div></div>';
    }
    const riskCount = list.filter(one => one.category === 'risk').length;
    const head = '<div class="report-card-head" data-toggle="' + item.secid + '">' + nameHtml + groupTag +
      (riskCount ? '<span class="tag tag-down">风险 ' + riskCount + '</span>' : '') +
      '<div class="report-head-stats"><b>' + list.length + '</b> 条 · ' + U.escapeHtml(list[0].date) + '</div>' +
      '<button class="icon-btn report-open" data-action="open-stock" data-secid="' + item.secid + '" title="打开个股">' + U.icon('chevron', 'icon-sm') + '</button>' +
      '</div>';
    const expanded = S.expanded.has(item.secid);
    const shown = expanded ? list : list.slice(0, 3);
    const rows = shown.map(one =>
      '<a class="ann-item" href="' + U.escapeHtml(one.url) + '" target="_blank" rel="noopener noreferrer">' +
        '<span class="ann-date">' + U.escapeHtml(String(one.date || '').slice(5)) + '</span>' +
        '<span class="ann-main"><span class="ann-title">' + U.escapeHtml(one.title) + '</span>' +
        '<span class="ann-meta"><span class="ann-tag is-' + one.category + '">' + U.escapeHtml(one.categoryLabel) + '</span></span></span>' +
      '</a>').join('');
    return '<div class="card report-card' + (expanded ? ' is-expanded' : '') + '">' + head +
      '<div class="report-card-summary">' + U.escapeHtml(data.summary || '') + '</div>' +
      '<div class="ann-list">' + rows + '</div>' +
      (list.length > 3
        ? '<button class="btn btn-sm report-expand" data-toggle="' + item.secid + '">' + (expanded ? '收起公告' : '展开全部 ' + list.length + ' 条') + '</button>'
        : '') +
      '</div>';
  }

  IW.views.announcements = { mount, unmount };
})();
